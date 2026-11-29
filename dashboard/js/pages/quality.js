import { avg } from '../data.js';
import { badge, noRuns, panel, stat, esc } from '../ui.js';

const kws = (r) => [...(r?.anyOfKeywords || []), ...(r?.allOfKeywords || [])];

export function render(root, { data }) {
  const rows = data.tests.filter((t) => t.evaluation);
  if (!rows.length) {
    root.innerHTML = noRuns().replace('Nothing to show yet', 'No response evaluations recorded')
      .replace('This page is built from real Playwright results.', 'Evaluations are attached by the API, quality and security tests (npm run test:api).');
    return;
  }
  const scores = rows.map((t) => t.evaluation.score), pass = rows.filter((t) => t.evaluation.passed).length;
  const lens = rows.map((t) => String(t.evaluation.reply ?? '').length);

  root.innerHTML = `<div class="grid g-6">${stat('Evaluated responses', rows.length)}${stat('Passing validation', `${pass}/${rows.length}`, pass === rows.length ? 'ok' : 'warn')}
    ${stat('Average quality score', `${Math.round(avg(scores) * 100)}%`)}${stat('Lowest score', Math.min(...scores).toFixed(2), Math.min(...scores) < 1 ? 'warn' : 'ok')}
    ${stat('Average relevance', `${Math.round(avg(rows.map((t) => t.evaluation.relevance ?? 1)) * 100)}%`)}${stat('Average length', `${Math.round(avg(lens))} chars`)}</div>
    ${panel('Evaluations', `<div class="toolbar"><select id="src" aria-label="Source"><option value="">All sources</option><option value="api">API</option><option value="response-validation">UI quality</option><option value="security">Security</option></select>
      <select id="st" aria-label="Validation status"><option value="">All results</option><option value="pass">Passed</option><option value="fail">Failed</option></select>
      <span class="muted">Scores come from utils/response-validator.ts, recorded by the tests.</span></div><div id="list"></div>`)}`;

  const draw = () => {
    const src = root.querySelector('#src').value, st = root.querySelector('#st').value;
    const shown = rows.filter((t) => (!src || t.category === src) && (!st || (st === 'pass') === !!t.evaluation.passed)).slice(0, 60);
    root.querySelector('#list').innerHTML = shown.map((t) => {
      const e = t.evaluation, reply = String(e.reply ?? ''), hit = (k) => reply.toLowerCase().includes(k.toLowerCase());
      return `<article style="border-top:1px solid var(--border);padding:12px 0">
        <div class="toolbar" style="margin:0">${badge(e.passed ? 'passed' : 'failed', e.passed ? 'Valid' : 'Invalid')}<span class="chip">score ${esc(e.score)}</span>
          <span class="chip">${reply.length} chars</span><span class="chip">${esc(t.project)}</span><span class="muted">${esc(t.testId || '')}</span></div>
        <p style="margin:8px 0 2px"><b>Prompt</b> ${esc(e.prompt)}</p><p style="margin:2px 0"><b>Response</b> <span class="muted">${esc(reply)}</span></p>
        ${kws(e.rules).length ? `<p style="margin:6px 0">${kws(e.rules).map((k) => `<span class="badge ${hit(k) ? 'ok' : 'bad'}">${hit(k) ? '✓' : '✗'} ${esc(k)}</span>`).join(' ')}</p>` : ''}
        <details><summary>${(e.checks || []).length} checks</summary>${(e.checks || []).map((c) => `<div>${c.passed ? '<span class="ok">✓</span>' : '<span class="bad">✗</span>'} <b>${esc(c.name)}</b> <span class="muted">${esc(c.detail)}</span></div>`).join('')}</details></article>`;
    }).join('') || '<p class="muted">No evaluations match.</p>';
  };
  root.querySelectorAll('select').forEach((s) => s.addEventListener('input', draw));
  draw();
}
