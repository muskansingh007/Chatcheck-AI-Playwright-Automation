/** Small, dependency-free UI helpers shared by every page. All dynamic text goes through esc(). */
import { icons } from './icons.js';

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const fmtDur = (ms) => (ms == null ? '–' : ms < 1000 ? `${Math.round(ms)} ms` : ms < 60000 ? `${(ms / 1000).toFixed(1)} s` : `${Math.floor(ms / 60000)}m ${Math.round((ms % 60000) / 1000)}s`);
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }) : '–');
export const fmtBytes = (n) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);
export function ago(iso) {
  const s = Math.max(0, (Date.now() - new Date(iso)) / 1000);
  return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} h ago` : `${Math.floor(s / 86400)} d ago`;
}

export const prefs = {
  get: (k, d) => { try { return localStorage.getItem(`cc-${k}`) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem(`cc-${k}`, v); } catch { /* storage unavailable */ } },
};

const STATUS = { passed: ['Passed', 'ok'], failed: ['Failed', 'bad'], flaky: ['Flaky', 'warn'], skipped: ['Skipped', ''] };
export const badge = (status, label) => `<span class="badge ${(STATUS[status] || ['', ''])[1]}">${esc(label ?? (STATUS[status] || [status])[0])}</span>`;
export const stat = (label, value, tone = '', hint = '') =>
  `<div class="panel"><div class="stat-v ${tone}">${value}</div><div class="stat-l">${esc(label)}</div>${hint ? `<div class="stat-h">${hint}</div>` : ''}</div>`;
export const panel = (title, body, { actions = '', cls = '' } = {}) =>
  `<section class="panel ${cls}"><div class="panel-h"><h2>${esc(title)}</h2>${actions}</div>${body}</section>`;
export const cmdBlock = (cmd) => `<div class="cmd"><code>${esc(cmd)}</code><button class="btn sm" type="button" data-copy="${esc(cmd)}">Copy</button></div>`;
export const empty = (title, text, extra = '') => `<div class="empty">${icons.inbox}<h3>${esc(title)}</h3><p>${text}</p>${extra}</div>`;
export const noRuns = () => panel('No test results yet', empty('Nothing to show yet', 'This page is built from real Playwright results. Run the tests once, then refresh.', cmdBlock('npm test')));

/** cols: [{ label, cls?, render(row) -> html }] */
export function table(cols, rows, emptyText = 'No data') {
  if (!rows.length) return `<p class="muted">${esc(emptyText)}</p>`;
  return `<div class="table-wrap"><table><thead><tr>${cols.map((c) => `<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r) => `<tr>${cols.map((c) => `<td class="${c.cls || ''}">${c.render(r)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function toast(msg) {
  const el = Object.assign(document.createElement('div'), { className: 'toast', textContent: msg });
  document.getElementById('toasts').append(el);
  setTimeout(() => el.remove(), 2200);
}
export async function copyText(text) {
  try { await navigator.clipboard.writeText(text); toast('Copied to clipboard'); }
  catch { toast('Copy failed: select the text manually'); }
}
export function openModal(title, html) {
  document.getElementById('modal-title').textContent = title;
  document.getElementById('modal-body').innerHTML = html;
  const dlg = document.getElementById('modal');
  if (!dlg.open) dlg.showModal();
}

export const rerunCmd = (t) => `npx playwright test -g "${t.testId || t.title}" --project=${t.project}`;
export function testDetails(t) {
  const ev = t.evaluation;
  return `<dl class="kv">
    <dt>Status</dt><dd>${badge(t.status)} ${t.expectedFailure ? '<span class="badge warn">expected failure (test.fail)</span>' : ''}</dd>
    <dt>Category</dt><dd>${esc(t.category)}</dd><dt>Suite</dt><dd>${esc(t.suite)}</dd>
    <dt>Browser / project</dt><dd>${esc(t.project)}</dd><dt>Started</dt><dd>${fmtDate(t.startTime)}</dd>
    <dt>Duration</dt><dd>${fmtDur(t.durationMs)}${t.retries ? ` (retry ${t.retries})` : ''}</dd>
    <dt>File</dt><dd><code>${esc(t.file)}</code></dd>
    <dt>Tags</dt><dd>${(t.tags || []).map((x) => `<span class="tag">${esc(x)}</span>`).join('') || '–'}</dd>
    ${ev ? `<dt>Evaluation</dt><dd>score ${esc(ev.score)}, relevance ${esc(ev.relevance)}</dd>` : ''}</dl>
    ${t.errorDetail ? `<h3 style="margin:14px 0 6px">Error</h3><pre class="block">${esc(t.errorDetail)}</pre>` : ''}
    <h3 style="margin:14px 0 6px">Re-run locally</h3>${cmdBlock(rerunCmd(t))}`;
}
