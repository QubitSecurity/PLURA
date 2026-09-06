#!/usr/bin/env python3
"""Offline UI regression tests. Requires Python + Playwright; not needed to install.
Run: python tests/smoke.py [--browser /path/to/chromium]
Uses about:blank + sample DOM; does NOT visit logged-in or real service pages.
"""
from __future__ import annotations
import argparse
import json
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
SOURCE = (ROOT / 'content.js').read_text(encoding='utf-8')
HTML = (ROOT / 'preview.html').read_text(encoding='utf-8').replace('<script src="content.js"></script>', '')
RESULTS: list[tuple[str, str]] = []

def passed(name: str, detail: str = '') -> None:
    RESULTS.append((name, detail))
    print(f'PASS  {name}')

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--browser', default=shutil.which('chromium'))
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8'))
    assert manifest['manifest_version'] == 3
    assert set(manifest['content_scripts'][0]['matches']) == {
        'https://chatgpt.com/*', 'https://chat.openai.com/*', 'https://claude.ai/*'}
    assert not any(k in manifest for k in ('permissions', 'host_permissions', 'background'))
    for resource in [*manifest['icons'].values(), *manifest['content_scripts'][0]['js']]:
        assert (ROOT / resource).is_file(), resource
    passed('Manifest JSON 및 참조 파일', '대상 3개 호스트, 불필요한 권한·백그라운드 없음')
    assert not re.search(r'\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon)\s*\(', SOURCE)
    assert not re.search(r'(navigator\.clipboard|localStorage|sessionStorage|chrome\.storage|document\.cookie)', SOURCE)
    passed('통신·클립보드·저장소 API 부재 정적 확인')

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=args.browser, headless=True, args=['--no-sandbox'])
        page = browser.new_page(viewport={'width': 1060, 'height': 900})
        page.set_default_timeout(2500)
        errors: list[str] = []
        requests: list[str] = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('request', lambda request: requests.append(request.url))
        page.set_content(HTML)
        page.add_script_tag(content=SOURCE)
        hosts = page.locator('xtrace-ui-mvp')
        expect(hosts).to_have_count(2)
        passed('ChatGPT형·Claude형 예시 답변 각각에 아이콘 삽입')
        assert page.evaluate("""() => [...document.querySelectorAll('xtrace-ui-mvp')].every(h =>
          h.previousElementSibling?.matches('button[data-testid="copy-turn-action-button"], span'))""")
        passed('복사 버튼 바로 오른쪽 배치 및 래퍼 대응')
        expect(page.locator('button.native')).to_have_count(7)
        passed('기존 7개 버튼 유지')

        x = hosts.first.locator('button')
        label = hosts.first.locator('[role="tooltip"]')
        expect(label).not_to_be_visible()
        x.hover()
        expect(label).to_be_visible()
        expect(label).to_have_text('xtrace 저장')
        passed('호버 시 정확한 문구 표시')
        page.mouse.move(1020, 850)
        expect(label).not_to_be_visible()
        passed('호버 해제 시 닫기')
        x.click()
        page.mouse.move(1020, 850)
        expect(x).to_have_attribute('aria-pressed', 'true')
        expect(label).to_be_visible()
        passed('첫 클릭: 문구 고정')
        x.click()
        expect(x).to_have_attribute('aria-pressed', 'false')
        expect(label).not_to_be_visible()
        passed('두 번째 클릭: 닫기')
        x.click()
        page.locator('h1').click()
        expect(label).not_to_be_visible()
        passed('바깥 클릭: 닫기')
        x.click()
        page.keyboard.press('Escape')
        expect(label).not_to_be_visible()
        passed('Esc: 닫기')
        page.locator('h1').click()
        x.focus()
        expect(label).to_be_visible()
        x.press('Enter')
        expect(x).to_have_attribute('aria-pressed', 'true')
        x.press('Space')
        expect(x).to_have_attribute('aria-pressed', 'false')
        expect(label).not_to_be_visible()
        passed('키보드 포커스 및 Enter·Space 토글')
        x.click()
        other = hosts.nth(1).locator('button')
        other.click()
        expect(x).to_have_attribute('aria-pressed', 'false')
        expect(other).to_have_attribute('aria-pressed', 'true')
        passed('다른 답변 클릭 시 기존 고정 문구 닫기')
        page.keyboard.press('Escape')

        page.evaluate("""() => {
          window.nativeClicks = 0;
          document.querySelector('button.native').addEventListener('click', () => { window.nativeClicks++; });
        }""")
        x.click()
        assert page.evaluate('window.nativeClicks') == 0
        page.locator('button.native').first.click()
        assert page.evaluate('window.nativeClicks') == 1
        passed('x 클릭은 복사 핸들러를 호출하지 않으며 원래 복사는 유지')

        page.add_script_tag(content=SOURCE)
        expect(hosts).to_have_count(2)
        passed('스크립트 중복 실행 방지')
        page.evaluate("""() => {
          const original = document.querySelector('article');
          const clone = original.cloneNode(true);
          clone.querySelectorAll('xtrace-ui-mvp').forEach(n => n.remove());
          clone.id = 'new-response';
          original.parentElement.append(clone);
        }""")
        expect(hosts).to_have_count(3)
        passed('동적으로 추가된 새 답변에 삽입')
        page.evaluate("""() => {
          const row = document.querySelector('#new-response .toolbar');
          const copy = row.cloneNode(true);
          copy.querySelectorAll('xtrace-ui-mvp').forEach(n => n.remove());
          row.replaceWith(copy);
        }""")
        expect(page.locator('#new-response xtrace-ui-mvp')).to_have_count(1)
        expect(hosts).to_have_count(3)
        passed('도구 줄 전체 재렌더링 후 복구·중복 없음')
        page.evaluate("document.querySelector('#new-response xtrace-ui-mvp').remove()")
        expect(page.locator('#new-response xtrace-ui-mvp')).to_have_count(1)
        passed('호스트 페이지가 삽입 아이콘만 제거한 경우 복구')
        page.locator('#new-response xtrace-ui-mvp button').click()
        page.evaluate("document.querySelector('#new-response').remove()")
        expect(hosts).to_have_count(2)
        page.wait_for_timeout(180)
        passed('답변 제거 시 아이콘·고정 문구 정리')

        page.evaluate("""() => {
          const main = document.querySelector('main');
          main.insertAdjacentHTML('beforeend', `
            <article id="user"><div data-message-author-role="user">질문 예시</div>
              <div class="toolbar"><button aria-label="Copy">c</button><button aria-label="Edit">e</button></div></article>
            <article id="code"><div data-message-author-role="assistant">답변 예시</div>
              <div class="code-block"><div class="toolbar"><button aria-label="Copy">c</button><button aria-label="Run">r</button></div></div></article>
            <aside id="aside"><div class="toolbar"><button aria-label="Copy">c</button><button aria-label="Retry">r</button></div></aside>
            <div id="unrelated" class="toolbar"><button aria-label="Copy">c</button><button aria-label="Edit">e</button></div>
          `);
        }""")
        page.wait_for_timeout(250)
        expect(page.locator('#user xtrace-ui-mvp')).to_have_count(0)
        passed('사용자 질문의 복사 버튼 제외')
        expect(page.locator('#code xtrace-ui-mvp')).to_have_count(0)
        passed('코드 블록 복사 버튼 제외')
        expect(page.locator('#aside xtrace-ui-mvp')).to_have_count(0)
        passed('사이드바 복사 버튼 제외')
        expect(page.locator('#unrelated xtrace-ui-mvp')).to_have_count(0)
        passed('답변으로 식별되지 않는 일반 복사 도구 제외')
        page.evaluate("""() => {
          document.querySelector('main').insertAdjacentHTML('beforeend', `
            <article id="semantic"><div class="toolbar"><button aria-label="Copy">c</button>
              <button aria-label="Give positive feedback">+</button></div></article>
            <article id="ko"><div data-message-author-role="assistant">예시</div><div class="toolbar">
              <button aria-label="답변 복사">c</button><button aria-label="좋은 응답">+</button></div></article>
            <article id="ja"><div data-message-author-role="assistant">예시</div><div class="toolbar">
              <button aria-label="コピー">c</button><button aria-label="再生成">r</button></div></article>
          `);
        }""")
        expect(page.locator('#semantic xtrace-ui-mvp')).to_have_count(1)
        expect(page.locator('#ko xtrace-ui-mvp')).to_have_count(1)
        expect(page.locator('#ja xtrace-ui-mvp')).to_have_count(1)
        passed('응답 액션 기반 대체 탐색 및 한국어·일본어 라벨')
        copy = page.locator('button[data-testid="copy-turn-action-button"]').first
        copy.evaluate("b => b.setAttribute('aria-label', 'Copied!')")
        page.wait_for_timeout(200)
        expect(page.locator('article').first.locator('xtrace-ui-mvp')).to_have_count(1)
        passed('복사 완료 라벨로 일시 변경되어도 아이콘 유지')

        # Return to the clean visual fixture for theme and viewport tests.
        visual = browser.new_page(viewport={'width': 1060, 'height': 900})
        visual.set_content(HTML)
        visual.add_script_tag(content=SOURCE)
        visual.locator('xtrace-ui-mvp button').first.hover()
        visual.screenshot(path=str(ROOT / 'tests' / 'preview-light.png'))
        visual.emulate_media(color_scheme='dark')
        visual.screenshot(path=str(ROOT / 'tests' / 'preview-dark.png'))
        assert visual.locator('xtrace-ui-mvp').first.evaluate("e => getComputedStyle(e).color") != 'rgb(0, 0, 0)'
        passed('라이트·다크 예시 스크린샷 및 상속 색상 확인')
        visual.set_viewport_size({'width': 390, 'height': 844})
        vx = visual.locator('xtrace-ui-mvp button').first
        vx.click()
        bounds = visual.locator('xtrace-ui-mvp [role="tooltip"]').first.bounding_box()
        assert bounds and bounds['x'] >= 0 and bounds['x'] + bounds['width'] <= 390
        visual.screenshot(path=str(ROOT / 'tests' / 'preview-mobile.png'))
        passed('390px 예시 화면에서 문구가 화면 폭을 벗어나지 않음')
        visual.close()
        assert not requests, requests
        passed('예시 실행 및 클릭 중 페이지 네트워크 요청 0회')
        assert not errors, errors
        passed('회귀 테스트 중 브라우저 스크립트 오류 0건')
        version = browser.version
        browser.close()

    lines = [
        '# xTrace UI MVP 0.1.0 — 검증 결과', '',
        '검증일: 2026-09-06', f'환경: Chromium {version} / Playwright / Linux / headless', '',
        f'**로컬 예시 기반 {len(RESULTS)}개 검사 PASS.**', '',
        '## 검증 방법과 한계', '',
        '`about:blank`의 로컬 예시 DOM에 배포본 content.js를 변경 없이 주입하여 검사했습니다. '
        '실제 사이트 접속이나 로그인 데이터는 사용하지 않았습니다.', '',
        '실서비스 ChatGPT·Claude의 현재 DOM, Windows Chrome/Edge의 설치·동작, '
        'Manifest에 따른 실제 사이트 자동 주입은 미검증입니다. '
        '이 실행 환경에서 URL 탐색이 관리 정책에 의해 제한되어 실제 사이트 테스트는 수행하지 않았습니다. '
        '예시 DOM 통과가 모든 실제 화면의 호환성을 보장하지 않습니다.', '',
        '## 결과', '', '| 검사 | 결과 | 비고 |', '|---|---|---|',
        *[f'| {name} | PASS | {detail or "—"} |' for name, detail in RESULTS], '',
        '## 재현', '', 'Python 환경에 Playwright가 설치되어 있을 때:', '',
        '```sh', 'python tests/smoke.py --browser /path/to/chromium', '```', '',
        '일반 사용자는 이 테스트를 실행할 필요가 없습니다. '
        'manifest.json이 있는 폴더를 확장 프로그램으로 로드하면 됩니다.', ''
    ]
    (ROOT / 'TEST-RESULTS.md').write_text('\n'.join(lines), encoding='utf-8')
    print(f'\n{len(RESULTS)} / {len(RESULTS)} PASS')

if __name__ == '__main__':
    main()
