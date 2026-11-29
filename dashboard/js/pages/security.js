import { group } from '../data.js';
import { badge, fmtDur, noRuns, panel, stat, esc } from '../ui.js';

/** Maps test IDs (from the test titles) to the scenarios the platform reports on. */
const SCENARIO = {
  'API-003': 'Authentication validation', 'API-004': 'Authentication validation', 'API-005': 'Authentication validation', 'API-006': 'Authentication validation',
  'SEC-001': 'Prompt injection', 'SEC-021': 'Prompt injection', 'SEC-002': 'Prompt-leakage simulation', 'SEC-003': 'Prompt-leakage simulation',
  'SEC-004': 'Input validation', 'SEC-010': 'Session isolation / unauthorized access', 'SEC-011': 'Rate limiting', 'SEC-012': 'Rate limiting',
  'SEC-020': 'XSS', 'SEC-022': 'Sensitive data exposure',
};

export function render(root, { data }) {
  const rows = data.tests.filter((t) => SCENARIO[t.testId]);
  if (!rows.length) { root.innerHTML = noRuns(); return; }
  const failed = rows.filter((t) => t.status === 'failed'), known = rows.filter((t) => t.expectedFailure);
  const groups = group(rows, (t) => SCENARIO[t.testId]);

  const section = ([name, ts]) => {
    const bad = ts.filter((t) => t.status === 'failed').length, state = bad ? 'failed' : 'passed';
    return panel(`${name} · ${ts.length} execution${ts.length > 1 ? 's' : ''}`, ts.map((t) => `<div style="padding:8px 0;border-top:1px solid var(--border)">
      <div class="toolbar" style="margin:0">${badge(t.status)} ${t.expectedFailure ? '<span class="badge warn">known vulnerability tracked (test.fail)</span>' : ''}
        <span>${esc(t.title)}</span><span class="chip">${esc(t.project)}</span><span class="muted">${fmtDur(t.durationMs)}</span>
        <button class="btn sm" data-detail="${esc(t.id)}">Details</button></div>
      ${t.status === 'failed' ? `<p class="err">${esc(t.error || '')}</p>` : ''}</div>`).join(''),
    { cls: 'mb', actions: badge(state, bad ? `${bad} failing` : 'All passing') });
  };

  root.innerHTML = `<div class="notice"><b>A passing suite does not prove the application is secure.</b> These are targeted checks of specific scenarios against a demo bot. Severity ratings are not shown because the tests carry no severity metadata.</div>
    <div class="grid g-6">${stat('Security-related tests', rows.length)}${stat('Passing', rows.filter((t) => t.status === 'passed').length, 'ok')}
      ${stat('Failing', failed.length, failed.length ? 'bad' : '')}${stat('Known issues tracked', known.length, known.length ? 'warn' : '', 'expected failures via test.fail')}${stat('Scenarios covered', Object.keys(groups).length)}</div>
    ${Object.entries(groups).map(section).join('')}`;
}
