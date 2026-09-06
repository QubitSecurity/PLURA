/* xTrace UI MVP v0.1.0
 * Display-only: no API, auth, message extraction, clipboard access or storage.
 * Locates native action controls; never calls or replaces their handlers.
 * Selectors are heuristics, NOT an official ChatGPT / Claude integration API.
 */
(() => {
  "use strict";

  const HOST = "xtrace-ui-mvp";
  const LABEL = "xtrace 저장";
  const GUARD = "__xtraceUiMvp_v010";
  const domains = new Set(["chatgpt.com", "chat.openai.com", "claude.ai"]);
  // Offline preview / blank-page test fixtures only; no extra manifest access.
  const isPreview = (location.protocol === "file:" || location.href === "about:blank") &&
    document.documentElement.dataset.xtracePreview === "true";
  if (!domains.has(location.hostname) && !isPreview) return;
  if (window[GUARD]) return;
  window[GUARD] = true;

  const CONTROL = 'button, [role="button"]';
  const ASSISTANT = [
    '[data-message-author-role="assistant"]', '[data-turn="assistant"]',
    '[data-role="assistant"]', '[data-testid="assistant-message"]',
    '[data-testid="assistant-response"]', '.font-claude-response'
  ].join(",");
  const USER = [
    '[data-message-author-role="user"]', '[data-turn="user"]',
    '[data-role="user"]', '[data-testid="user-message"]'
  ].join(",");
  const EXCLUDED = [
    HOST, "pre", "code", "form", "nav", "aside", "header",
    '[role="dialog"]', '[role="menu"]', '[contenteditable="true"]',
    '[data-testid*="code-block"]', '[data-testid*="codeblock"]',
    '[data-testid*="artifact"]', '[class*="code-block"]',
    '[class*="codeBlock"]'
  ].join(",");
  const COPY_IDS = new Set([
    "copy-turn-action-button", "action-bar-copy", "copy-message-button",
    "copy-response-button", "copy-message", "copy-response", "message-copy"
  ]);
  const COPY_LABELS = new Set([
    "copy", "copy response", "copy message", "copy answer", "copy text",
    "copy to clipboard", "copy response to clipboard", "복사", "답변 복사",
    "메시지 복사", "응답 복사", "텍스트 복사", "클립보드에 복사",
    "コピー", "回答をコピー", "メッセージをコピー", "テキストをコピー",
    "クリップボードにコピー"
  ]);

  const styleText = `
    :host {
      all: initial; display: inline-flex; position: relative; flex: 0 0 auto;
      align-items: center; justify-content: center; vertical-align: middle;
      width: 28px; height: 28px; margin: 0 2px; color: inherit;
      font-family: system-ui, -apple-system, "Segoe UI", sans-serif;
    }
    *, *::before, *::after { box-sizing: border-box; }
    button {
      all: unset; box-sizing: border-box; display: inline-flex;
      width: 28px; height: 28px; align-items: center; justify-content: center;
      border-radius: 6px; color: inherit; cursor: pointer;
      background: transparent; opacity: .78;
      font: 700 19px/1 system-ui, -apple-system, "Segoe UI", sans-serif;
      -webkit-tap-highlight-color: transparent; user-select: none;
      transition: background-color 100ms ease, opacity 100ms ease;
    }
    button:hover, button[aria-pressed="true"] {
      background: rgba(128,128,128,.14); opacity: 1;
    }
    button:focus-visible { outline: 2px solid currentColor; outline-offset: 2px; }
    .glyph { display: block; transform: translateY(-1px); pointer-events: none; }
    .bubble {
      all: initial; display: none; position: fixed; inset: auto;
      width: max-content; max-width: calc(100vw - 16px); margin: 0;
      padding: 7px 10px; border: 1px solid rgba(255,255,255,.10);
      border-radius: 7px; background: #252525; color: #fff;
      font: 500 12px/1.5 system-ui, -apple-system, "Segoe UI", sans-serif;
      letter-spacing: 0; white-space: nowrap; pointer-events: none;
      box-shadow: 0 3px 12px rgba(0,0,0,.14); z-index: 2147483647;
    }
    .bubble[data-visible="true"] { display: block; }
    @media (prefers-reduced-motion: reduce) { button { transition: none; } }
    @media (forced-colors: active) {
      button { opacity: 1; }
      button[aria-pressed="true"] { outline: 1px solid ButtonText; }
      .bubble { background: Canvas; color: CanvasText; border: 1px solid CanvasText; }
    }
  `;

  const widgets = new Set();
  const byCopy = new WeakMap();
  let pending = false;

  // Read only the controls' labels, not the answer's text/HTML.
  function isCopyControl(button) {
    if (button.closest(EXCLUDED)) return false;
    const labels = ["aria-label", "title", "data-tooltip-content"]
      .map((key) => button.getAttribute(key) || "");
    const srLabel = button.querySelector(".sr-only, .srOnly");
    if (srLabel) labels.push(srLabel.textContent || "");
    if (!labels.some(Boolean) && button.childElementCount === 0) {
      labels.push(button.textContent || "");
    }
    const id = button.getAttribute("data-testid") || "";
    if (/code|코드|コード|artifact|아티팩트|link|링크|リンク/i.test([id, ...labels].join(" "))) {
      return false;
    }
    if (COPY_IDS.has(id)) return true;
    return labels.some((label) => COPY_LABELS.has(
      label.trim().toLowerCase().replace(/\s*\([^)]*\)\s*$/, "").replace(/\s+/g, " ")
    ));
  }

  // Keep injection within a small control row, outside the Markdown body.
  function findActionRow(button) {
    let node = button.parentElement;
    for (let depth = 0; node && depth < 5; depth++, node = node.parentElement) {
      if (node.matches('main, body, article, [role="main"]')) break;
      if (node.querySelector(`p, pre, form, ${ASSISTANT}, ${USER}`)) break;
      const count = node.querySelectorAll(CONTROL).length;
      if (count > 12) break;
      const display = getComputedStyle(node).display;
      if (count >= 2 && (display.includes("flex") ||
          node.getAttribute("role") === "toolbar" || display.includes("grid"))) {
        return node;
      }
    }
    return null;
  }

  function messageRole(row) {
    let node = row;
    for (let depth = 0; node && depth < 9; depth++, node = node.parentElement) {
      if (node.matches('main, body, [role="main"]')) break;
      const user = node.matches(USER) || !!node.querySelector(USER);
      const assistant = node.matches(ASSISTANT) || !!node.querySelector(ASSISTANT);
      if (user && assistant) return "unknown";
      if (user) return "user";
      if (assistant) return "assistant";
    }
    return "unknown";
  }

  // When no message marker is available, require another response action.
  function isResponseRow(row, copy) {
    const role = messageRole(row);
    if (role === "user") return false;
    if (role === "assistant" || COPY_IDS.has(copy.getAttribute("data-testid"))) return true;
    return Array.from(row.querySelectorAll(CONTROL)).some((control) => {
      if (control === copy) return false;
      const label = ["aria-label", "title", "data-testid"]
        .map((key) => control.getAttribute(key) || "").join(" ");
      return /thumb|positive.feedback|negative.feedback|good.response|bad.response|read.aloud|retry|regenerate|긍정|부정|좋은.응답|별로인.응답|읽어.?주|다시.시도|재생성|読み上げ|再生成/i.test(label);
    });
  }

  function directChild(row, descendant) {
    let node = descendant;
    while (node.parentElement && node.parentElement !== row) node = node.parentElement;
    return node;
  }

  function createWidget(copy, row) {
    const host = document.createElement(HOST);
    host.setAttribute("data-xtrace-ui", "0.1.0");
    host.setAttribute("translate", "no");
    const shadow = host.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = styleText;
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", LABEL);
    button.setAttribute("aria-description", "화면 미리보기입니다. 실제 저장은 하지 않습니다.");
    button.setAttribute("aria-pressed", "false");
    button.setAttribute("aria-describedby", "xtrace-label");
    const glyph = document.createElement("span");
    glyph.className = "glyph";
    glyph.textContent = "x";
    glyph.setAttribute("aria-hidden", "true");
    button.append(glyph);
    const bubble = document.createElement("div");
    bubble.id = "xtrace-label";
    bubble.className = "bubble";
    bubble.textContent = LABEL;
    bubble.setAttribute("role", "tooltip");
    bubble.setAttribute("aria-hidden", "true");
    bubble.setAttribute("popover", "manual");
    shadow.append(style, button, bubble);
    row.insertBefore(host, directChild(row, copy).nextSibling);

    let pinned = false;
    let hovering = false;
    let suppressed = false;
    let visible = false;

    function position() {
      if (!visible || !host.isConnected) return;
      const rect = button.getBoundingClientRect();
      if (!rect.width || !rect.height) return dismiss();
      const box = bubble.getBoundingClientRect();
      const left = Math.max(8, Math.min(innerWidth - box.width - 8,
        rect.left + rect.width / 2 - box.width / 2));
      const top = rect.top > box.height + 12 ? rect.top - box.height - 8 : rect.bottom + 8;
      bubble.style.left = `${Math.round(left)}px`;
      bubble.style.top = `${Math.round(Math.max(8, Math.min(innerHeight - box.height - 8, top)))}px`;
    }

    function render() {
      visible = !suppressed && (pinned || hovering || shadow.activeElement === button);
      button.setAttribute("aria-pressed", String(pinned));
      bubble.setAttribute("aria-hidden", String(!visible));
      if (visible) {
        bubble.dataset.visible = "true";
        // The top layer avoids clipping by the site's overflow containers.
        if (typeof bubble.showPopover === "function" && !bubble.matches(":popover-open")) {
          try { bubble.showPopover(); } catch (_) { /* fixed-position fallback */ }
        }
        position();
      } else {
        delete bubble.dataset.visible;
        if (typeof bubble.hidePopover === "function" && bubble.matches(":popover-open")) {
          try { bubble.hidePopover(); } catch (_) { /* detached by host page */ }
        }
      }
    }

    function dismiss() {
      pinned = false;
      suppressed = true;
      render();
    }

    button.addEventListener("pointerenter", () => {
      hovering = true;
      suppressed = false;
      render();
    });
    button.addEventListener("pointerleave", () => { hovering = false; render(); });
    button.addEventListener("focus", () => { suppressed = false; render(); });
    button.addEventListener("blur", () => { pinned = false; render(); });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      for (const widget of widgets) if (widget.host !== host) widget.dismiss();
      pinned = !pinned;
      suppressed = !pinned;
      render();
    });
    // Do not activate any delegated native action around the injected button.
    button.addEventListener("pointerdown", (event) => event.stopPropagation());
    button.addEventListener("mousedown", (event) => event.stopPropagation());

    const widget = { copy, host, row, dismiss, position };
    widgets.add(widget);
    byCopy.set(copy, widget);
  }

  function scan() {
    pending = false;
    for (const widget of widgets) {
      if (!widget.copy.isConnected || !widget.host.isConnected ||
          !widget.row.contains(widget.copy)) {
        widget.dismiss();
        widget.host.remove();
        byCopy.delete(widget.copy);
        widgets.delete(widget);
      }
    }
    const roots = document.querySelectorAll('main, [role="main"]');
    for (const root of roots) {
      for (const copy of root.querySelectorAll(CONTROL)) {
        if (byCopy.has(copy) || !isCopyControl(copy)) continue;
        const row = findActionRow(copy);
        if (!row || row.querySelector(HOST) || !isResponseRow(row, copy)) continue;
        createWidget(copy, row);
      }
    }
  }

  function scheduleScan() {
    if (!pending) {
      pending = true;
      setTimeout(scan, 120);
    }
  }

  const observer = new MutationObserver((records) => {
    const relevant = records.some((record) => {
      if (record.target instanceof Element && record.target.closest(HOST)) return false;
      if (record.type === "attributes") return true;
      // Ignore streamed text changes and our own insertion; inspect structure only.
      return [...record.addedNodes, ...record.removedNodes].some((node) => {
        if (!(node instanceof Element)) return false;
        if (node.matches(HOST)) return !node.isConnected;
        return node.matches(CONTROL) || !!node.querySelector(`${CONTROL}, ${HOST}`);
      });
    });
    if (relevant) scheduleScan();
  });
  observer.observe(document.documentElement, {
    childList: true, subtree: true, attributes: true,
    attributeFilter: ["aria-label", "title", "data-testid", "data-message-author-role", "data-turn", "data-role"]
  });
  document.addEventListener("pointerdown", (event) => {
    for (const widget of widgets) {
      if (!event.composedPath().includes(widget.host)) widget.dismiss();
    }
  }, true);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") for (const widget of widgets) widget.dismiss();
  }, true);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) for (const widget of widgets) widget.dismiss();
    else scheduleScan();
  });
  addEventListener("scroll", () => { for (const widget of widgets) widget.position(); },
    { passive: true, capture: true });
  addEventListener("resize", () => { for (const widget of widgets) widget.position(); },
    { passive: true });
  addEventListener("pageshow", scheduleScan);
  scan();
})();
