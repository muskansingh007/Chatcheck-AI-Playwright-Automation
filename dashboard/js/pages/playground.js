export function render(root) {
  root.innerHTML = `<div class="toolbar"><span class="muted">This is the real chatbot under test, embedded from <code>/</code>.</span>
    <a class="btn sm" href="/" target="_blank" rel="noopener">Open in new tab</a></div>
    <iframe class="frame" src="/?embedded=1" title="Chatbot playground"></iframe>`;
}
