// Lazy sandboxed JS runner and zero-script HTML/CSS preview.
// Iframes are only mounted on explicit user interaction so initial page load stays pure and fast.

const SANDBOX_TIMEOUT_MS = 1500;
const RUNNER_CSP_META =
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'">';
const PREVIEW_CSP_META =
  '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:">';

function escapeJsonForScript(value: string): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function buildPreviewDoc(html: string): string {
  if (/<head\b[^>]*>/i.test(html)) {
    return html.replace(/<head\b[^>]*>/i, (match) => `${match}${PREVIEW_CSP_META}`);
  }
  return `<!doctype html><meta charset="utf-8">${PREVIEW_CSP_META}${html}`;
}

export function buildRunnerDoc(code: string, token: string): string {
  const escapedCode = escapeJsonForScript(code);
  const escapedToken = escapeJsonForScript(token);
  // Execute user code via a dynamically appended inline <script> inside the opaque srcdoc
  // so neither the parent page nor the runner requires 'unsafe-eval' in CSP.
  return `<!doctype html><meta charset="utf-8">${RUNNER_CSP_META}<script>
(function(){
  var token = ${escapedToken};
  var code = ${escapedCode};
  var logs = [];
  var sent = false;
  function fmt(v){
    if (typeof v === 'string') return v;
    if (typeof v === 'undefined') return 'undefined';
    if (v === null) return 'null';
    if (typeof v === 'object') {
      try { return JSON.stringify(v); } catch (e) { return String(v); }
    }
    return String(v);
  }
  function report(err){
    if (sent) return;
    sent = true;
    parent.postMessage({ type: 'ol-js-result', token: token, logs: logs, error: err }, '*');
  }
  var fakeConsole = {
    log: function(){ logs.push(Array.prototype.slice.call(arguments).map(fmt).join(' ')); },
    warn: function(){ logs.push('[warn] ' + Array.prototype.slice.call(arguments).map(fmt).join(' ')); },
    error: function(){ logs.push('[error] ' + Array.prototype.slice.call(arguments).map(fmt).join(' ')); }
  };
  window.__olConsole = fakeConsole;
  window.addEventListener('error', function(ev){
    var e = ev.error;
    var msg = e && e.name ? e.name + ': ' + (e.message || '') : (ev.message || String(e || 'Error'));
    report(msg);
  });
  var script = document.createElement('script');
  script.textContent = '(function(console){\\n' + code + '\\n})(window.__olConsole);';
  document.head.appendChild(script);
  report(null);
})();
</script>`;
}

interface ActiveRunner {
  frame: HTMLIFrameElement;
  onResult: (data: { logs: string[]; error: string | null }) => void;
}

const activeRunners = new Map<string, ActiveRunner>();
let messageListenerInstalled = false;

function ensureMessageListener() {
  if (messageListenerInstalled) return;
  messageListenerInstalled = true;
  window.addEventListener('message', (event) => {
    if (event.origin !== 'null') return;
    const data = event.data as {
      type?: unknown;
      token?: unknown;
      logs?: unknown;
      error?: unknown;
    } | null;
    if (!data || data.type !== 'ol-js-result' || typeof data.token !== 'string') return;
    const runner = activeRunners.get(data.token);
    if (!runner || event.source !== runner.frame.contentWindow) return;
    activeRunners.delete(data.token);
    const logs = Array.isArray(data.logs) ? data.logs.map((item) => String(item)) : [];
    const error = typeof data.error === 'string' ? data.error : null;
    runner.onResult({ logs, error });
  });
}

export function setupPlaygrounds() {
  // 1. HTML/CSS live preview (sandbox="" disables all scripts completely)
  for (const btn of document.querySelectorAll<HTMLButtonElement>('[data-lp-preview-toggle]')) {
    btn.hidden = false;
    const box = btn.closest('figure')?.querySelector<HTMLElement>('[data-lp-preview-box]');
    if (!box) continue;
    btn.addEventListener('click', () => {
      const opening = box.hidden;
      box.hidden = !opening;
      btn.textContent = opening ? '收起预览' : '实时预览界面';
      btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
      if (opening && !box.querySelector('iframe')) {
        const frame = document.createElement('iframe');
        frame.sandbox.value = '';
        frame.title = box.dataset.lpPreviewTitle ?? 'HTML/CSS 预览';
        frame.srcdoc = buildPreviewDoc(box.dataset.lpPreviewHtml ?? '');
        box.append(frame);
      }
    });
  }

  // 2. Editable pure-JS sandbox runner (opaque origin via allow-scripts without allow-same-origin)
  const runToggles = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-lp-run-toggle]'));
  if (runToggles.length === 0) return;
  ensureMessageListener();

  let seq = 0;
  for (const btn of runToggles) {
    btn.hidden = false;
    const panel = btn.closest('figure')?.querySelector<HTMLElement>('[data-lp-runner]');
    if (!panel) continue;
    const editor = panel.querySelector<HTMLTextAreaElement>('[data-lp-runner-code]');
    const runBtn = panel.querySelector<HTMLButtonElement>('[data-lp-runner-exec]');
    const resetBtn = panel.querySelector<HTMLButtonElement>('[data-lp-runner-reset]');
    const out = panel.querySelector<HTMLElement>('[data-lp-runner-output]');
    const host = panel.querySelector<HTMLElement>('[data-lp-runner-host]');
    if (!editor || !runBtn || !resetBtn || !out || !host) continue;
    const initialCode = editor.value;
    let timer: number | undefined;
    let activeToken = '';
    let activeFrame: HTMLIFrameElement | null = null;

    function cleanupFrame() {
      window.clearTimeout(timer);
      if (activeToken) {
        activeRunners.delete(activeToken);
        activeToken = '';
      }
      activeFrame?.remove();
      activeFrame = null;
    }

    function execute() {
      cleanupFrame();
      const myToken = `run-${++seq}-${Date.now()}`;
      activeToken = myToken;
      out!.textContent = '运行中…';
      out!.dataset.state = 'pending';
      const frame = document.createElement('iframe');
      frame.sandbox.value = 'allow-scripts';
      frame.title = 'JS 隔离运行沙盒';
      frame.hidden = true;
      activeFrame = frame;
      activeRunners.set(myToken, {
        frame,
        onResult: ({ logs, error }) => {
          if (activeToken !== myToken) return;
          cleanupFrame();
          if (error) {
            out!.dataset.state = 'error';
            out!.textContent = (logs.length ? logs.join('\n') + '\n' : '') + '报错：' + error;
          } else {
            out!.dataset.state = 'ok';
            out!.textContent = logs.length ? logs.join('\n') : '（无控制台输出）';
          }
        },
      });
      timer = window.setTimeout(() => {
        if (activeToken !== myToken) return;
        cleanupFrame();
        out!.dataset.state = 'error';
        out!.textContent = '运行超时（超过 1.5 秒已自动中止，请检查是否存在死循环）。';
      }, SANDBOX_TIMEOUT_MS);
      frame.srcdoc = buildRunnerDoc(editor!.value, myToken);
      host!.append(frame);
    }

    btn.addEventListener('click', () => {
      const opening = panel.hidden;
      panel.hidden = !opening;
      btn.textContent = opening ? '收起试跑台' : '改一改并试跑';
      btn.setAttribute('aria-expanded', opening ? 'true' : 'false');
      if (opening) {
        editor.focus();
      } else {
        cleanupFrame();
      }
    });
    runBtn.addEventListener('click', execute);
    resetBtn.addEventListener('click', () => {
      cleanupFrame();
      editor.value = initialCode;
      out.dataset.state = '';
      out.textContent = '已恢复默认代码，点击「运行」查看输出。';
    });
  }
}
