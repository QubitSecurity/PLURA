# xTrace UI MVP 0.1.0

ChatGPT·Claude의 답변 복사 버튼 바로 오른쪽에 작은 `x` 아이콘을 추가합니다.
**API·인증 없이 UI만 확인하는 버전입니다.**

## 동작

- 마우스 올리기 또는 키보드 포커스: `xtrace 저장` 문구 표시.
- `x` 클릭: 문구를 열린 상태로 유지. 다시 클릭: 닫기.
- 바깥 영역 클릭 또는 `Esc`: 닫기. `Enter`/`Space`로도 토글 가능.
- 기존 복사 버튼과 다른 서비스 기능은 그대로 둡니다.
- 새 답변에 복사 도구가 추가되면 다시 탐색합니다. 같은 도구 줄에 중복 삽입하지 않습니다.

클릭은 **문구 표시만** 토글합니다. 저장 예약이나 저장 성공을 뜻하지 않습니다.
아이콘의 고정 상태도 브라우저 저장소에 기록하지 않습니다.

## 설치: 별도 개발 환경 불필요

1. ZIP을 압축 해제합니다. 예: `C:\tools\xtrace-ui-mvp\`.
2. Chrome 주소창에 `chrome://extensions/`를 입력합니다.
3. 오른쪽 위 **개발자 모드**를 켭니다.
4. **압축해제된 확장 프로그램을 로드합니다**를 선택합니다.
5. **`manifest.json`이 들어 있는 `xtrace-ui-mvp` 폴더**를 선택합니다. 상위 ZIP 폴더를 선택하지 마세요.
6. 열려 있던 ChatGPT·Claude 탭을 **새로고침**합니다.
7. 답변의 기존 복사 버튼 옆에 `x`가 표시되는지 확인합니다.

`npm`, `pnpm`, 빌드, 서버, 인증 키는 필요하지 않습니다.

## 설치 전 미리보기

압축을 푼 폴더 안의 `preview.html`을 더블클릭하세요.
실제 서비스가 아닌 예시 화면에서 **같은 content.js**로 버튼을 표시합니다.
미리보기는 명시적인 예시 문서 표시가 있는 로컬 파일 및 빈 페이지 테스트에서만 허용하며, 확장 프로그램의 사이트 접근 범위를 넓히지 않습니다.

## 이번 버전에서 하지 않는 일

로그인·키 등록·xTrace API 호출·본문 추출·마크다운 변환·클립보드 읽기/쓰기·
로컬 저장·외부 전송·로그 수집·분석 이벤트·기존 복사 버튼 자동 클릭은 없습니다.
화면의 버튼 위치를 찾기 위해 DOM의 구조와 버튼 라벨/속성은 확인합니다.
현재 사용자 답변·대화 본문을 수집하거나 서버로 보내는 코드는 없습니다.

## 권한

Manifest V3의 정적 content script만 사용합니다.
실행 대상은 `https://chatgpt.com/*`, `https://chat.openai.com/*`, `https://claude.ai/*`입니다.
사이트 화면에 버튼을 넣어야 하므로 해당 사이트 접근 안내가 표시될 수 있습니다.
`permissions`, `host_permissions`, service worker, 원격 스크립트, 저장소 권한은 선언하지 않았습니다.
이것이 ‘사이트 접근이 전혀 없다’는 의미는 아닙니다. 실행 범위는 content_scripts.matches로 지정합니다.

## 표시되지 않을 때

우선 확장 프로그램을 켰는지, 사이트 접근이 허용되었는지 확인하고 대화 탭을 새로고침하세요.
서비스의 기존 복사 버튼이 나타나도록 답변 아래에 마우스를 올려 보세요.
업데이트할 때는 확장 프로그램 관리 화면의 새로고침과 대화 탭 새로고침을 둘 다 해야 합니다.

이 버전은 공식 통합 API가 아니라 버튼의 DOM 구조를 찾아 아이콘을 붙입니다.
실제 계정/언어/화면 업데이트에 따라 선택자 보정이 필요할 수 있습니다.
안전하게 위치를 특정하지 못하면 다른 위치에 임의로 삽입하지 않고 표시를 생략합니다.
본문 내부 코드 복사, 사용자 질문, 사이드바, 아티팩트 전용 화면은 대상이 아닙니다.
페이지의 도구 줄이 1개 버튼만 있거나 구조가 전혀 다르면 이번 탐색 규칙에서 제외될 수 있습니다.

## 파일

```text
xtrace-ui-mvp/
  manifest.json        # 설치 설정, 대상 사이트
  content.js           # 버튼 위치 탐색 + x + 표시 토글
  icons/               # 확장 프로그램 아이콘
  preview.html         # 로컬에서 바로 열 수 있는 예시
  README.md
  TEST-RESULTS.md      # 수행한 테스트와 검증 범위
  tests/smoke.py       # 개발자용 회귀 테스트, 설치에는 불필요
```

React/Tailwind 등의 앱 의존성을 넣지 않고 브라우저 표준 기능만 사용했습니다.
향후 API 연동은 별도 단계입니다. 이 버전에는 미래 API 주소나 가짜 인증 키가 없습니다.

## 검증 범위

자세한 결과는 `TEST-RESULTS.md`를 확인하세요.
실제 로그인된 ChatGPT·Claude 화면의 검증은 수행하지 않았습니다.
예시 DOM 테스트 통과는 모든 실서비스 화면에 대한 동작 보장을 의미하지 않습니다.

## 참고한 공식 문서

- Chrome 확장 프로그램 로컬 설치: https://developer.chrome.com/docs/extensions/get-started/tutorial/hello-world
- Content scripts: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts
- MutationObserver: https://developer.mozilla.org/en-US/docs/Web/API/MutationObserver
- Popover API: https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/showPopover
