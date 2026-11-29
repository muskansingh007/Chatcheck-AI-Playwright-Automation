import { esc, fmtBytes, panel, toast } from '../ui.js';

/** The real API contract of the demo chatbot (see chatbot-app/server.js). Nothing is invented here. */
const ENDPOINTS = [
  { name: 'Health check', method: 'GET', path: '/api/health', auth: false },
  { name: 'Platform info', method: 'GET', path: '/api/platform/info', auth: false },
  { name: 'Login', method: 'POST', path: '/api/login', auth: false, body: { username: 'demo', password: 'demo123' } },
  { name: 'Send chat message', method: 'POST', path: '/api/chat', auth: true, body: { message: 'What are your support hours?', sessionId: '{sessionId}' } },
  { name: 'Get session history', method: 'GET', path: '/api/sessions/{sessionId}/history', auth: true },
  { name: 'Rename session', method: 'PUT', path: '/api/sessions/{sessionId}', auth: true, body: { title: 'Renamed from API tester' } },
  { name: 'Clear session history', method: 'DELETE', path: '/api/sessions/{sessionId}/history', auth: true },
];
let token = null; // kept in memory only; never written to storage
const mask = (text) => text.replace(/tok_[\w-]{8,}/g, (t) => `${t.slice(0, 8)}••••`);
const statusTone = (s) => (s >= 500 ? 'bad' : s >= 400 ? 'warn' : s >= 200 ? 'ok' : '');

export function render(root) {
  let sel = ENDPOINTS[0];
  const sessionId = `playground-${Date.now()}`;
  root.innerHTML = `<div class="split">
    ${panel('Endpoints', `<div class="list">${ENDPOINTS.map((e, i) => `<button type="button" data-i="${i}"><span class="method m-${e.method}">${e.method}</span> ${esc(e.name)}</button>`).join('')}</div>`)}
    <div>${panel('Request', `
      <div class="toolbar"><span class="method" id="method"></span><input type="text" id="path" aria-label="Request path" style="flex:1" spellcheck="false">
        <button class="btn primary" id="send" type="button">Send request</button></div>
      <div class="toolbar"><label class="field">Session ID (replaces {sessionId})<input type="text" id="sid" value="${sessionId}"></label>
        <label><input type="checkbox" id="useAuth"> Send Authorization header</label>
        <button class="btn sm" id="login" type="button">Get demo token</button><span class="muted" id="tokenInfo">No token yet</span></div>
      <label class="field">Request body (JSON)<textarea id="body" rows="6" spellcheck="false"></textarea></label>
      <label class="field" style="margin-top:8px">Extra headers (JSON, e.g. {"x-test-delay":"500"})<textarea id="hdrs" rows="2" spellcheck="false"></textarea></label>`, { cls: 'mb' })}
      ${panel('Response', '<div id="resp"><p class="muted">Send a request to see the response.</p></div>')}</div></div>`;

  const $ = (id) => root.querySelector(id);
  const showToken = () => { $('#tokenInfo').textContent = token ? `Bearer ${token.slice(0, 8)}••••${token.slice(-4)}` : 'No token yet'; };

  function choose(i) {
    sel = ENDPOINTS[i];
    root.querySelectorAll('.list button').forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
    $('#method').textContent = sel.method; $('#method').className = `method m-${sel.method}`;
    $('#path').value = sel.path; $('#useAuth').checked = sel.auth;
    $('#body').value = sel.body ? JSON.stringify(sel.body, null, 2) : ''; $('#body').disabled = sel.method === 'GET' || sel.method === 'DELETE';
    $('#hdrs').value = '';
  }

  async function login() {
    const res = await fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'demo', password: 'demo123' }) });
    if (!res.ok) throw new Error(`Login failed (${res.status})`);
    token = (await res.json()).token; showToken();
  }

  async function send() {
    const sid = $('#sid').value.trim();
    const fill = (s) => s.replaceAll('{sessionId}', sid);
    const headers = { 'Content-Type': 'application/json' };
    try {
      if ($('#hdrs').value.trim()) Object.assign(headers, JSON.parse($('#hdrs').value));
    } catch { return toast('Extra headers must be valid JSON'); }
    $('#send').disabled = true;
    try {
      if ($('#useAuth').checked) { if (!token) await login(); headers.Authorization = `Bearer ${token}`; }
      const init = { method: sel.method, headers };
      if (!$('#body').disabled && $('#body').value.trim()) init.body = fill($('#body').value); // invalid JSON is sent as-is on purpose (negative testing)
      const t0 = performance.now();
      const res = await fetch(fill($('#path').value), init);
      const ms = Math.round(performance.now() - t0);
      const text = await res.text();
      let pretty = text; try { pretty = JSON.stringify(JSON.parse(text), null, 2); } catch { /* not JSON */ }
      const hdrRows = [...res.headers].map(([k, v]) => `${k}: ${v}`).join('\n');
      $('#resp').innerHTML = `<div class="toolbar"><span class="badge ${statusTone(res.status)}">${res.status} ${esc(res.statusText)}</span>
        <span class="chip">${ms} ms</span><span class="chip">${fmtBytes(text.length)}</span><span class="muted">Tokens are masked in this viewer.</span></div>
        <details open><summary>Body</summary><pre class="block">${esc(mask(pretty) || '(empty body)')}</pre></details>
        <details><summary>Headers</summary><pre class="block">${esc(hdrRows)}</pre></details>`;
    } catch (err) {
      $('#resp').innerHTML = `<p class="bad">Request failed: ${esc(err.message)}</p>`;
    } finally { $('#send').disabled = false; }
  }

  root.querySelector('.list').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(Number(b.dataset.i)); });
  $('#send').addEventListener('click', send);
  $('#login').addEventListener('click', () => login().then(() => toast('Token acquired')).catch((e) => toast(e.message)));
  choose(0);
}
