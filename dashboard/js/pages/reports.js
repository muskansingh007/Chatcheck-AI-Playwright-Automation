import { badge, empty, cmdBlock, fmtBytes, fmtDate, fmtDur, panel, stat, table, esc } from '../ui.js';

const WHAT = { 'HTML report': 'Interactive Playwright report with traces, screenshots and videos', 'JSON report': 'Full Playwright JSON output', 'JUnit report': 'XML for CI systems', 'Custom reporter output': 'Latest run, as written by reporters/results-reporter.ts', 'Run history': 'Summaries of recent runs (last 30)' };

export function render(root, { data }) {
  const { summary: s, history, tests, info } = data;
  const files = info?.reports ?? [];
  const failed = tests.filter((t) => t.status === 'failed');

  const latest = s ? `<div class="grid g-6">${stat('Status', badge(s.failed ? 'failed' : 'passed', s.failed ? 'Failed' : 'Passed'))}${stat('Total', s.total)}${stat('Passed', s.passed, 'ok')}${stat('Failed', s.failed, s.failed ? 'bad' : '')}${stat('Duration', fmtDur(s.durationMs))}${stat('Finished', fmtDate(s.generatedAt))}</div>`
    : empty('No report generated yet', 'Run the tests to generate reports.', cmdBlock('npm test'));

  const fileTable = table([
    { label: 'Report', render: (f) => `<b>${esc(f.name)}</b><span class="sub">${esc(WHAT[f.name] || '')}</span>` },
    { label: 'File', render: (f) => `<code>reports/${esc(f.path.replace('/reports/', ''))}</code>` },
    { label: 'Size', cls: 'num', render: (f) => (f.exists ? fmtBytes(f.size) : '–') }, { label: 'Updated', cls: 'num', render: (f) => (f.exists ? fmtDate(f.modified) : '–') },
    { label: 'Access', render: (f) => (f.exists ? `<a class="btn sm" href="${f.path}" target="_blank" rel="noopener">Open</a> ${f.path.endsWith('.html') ? '' : `<a class="btn sm" href="${f.path}" download>Download</a>`}` : '<span class="muted">Not generated</span>') },
  ], files, 'Report information is unavailable.');

  const hist = table([{ label: 'Finished', cls: 'num', render: (r) => fmtDate(r.generatedAt) }, { label: 'Result', render: (r) => badge(r.failed ? 'failed' : 'passed', r.failed ? 'Failed' : 'Passed') },
    { label: 'Total', cls: 'num', render: (r) => r.total }, { label: 'Passed', cls: 'num', render: (r) => r.passed }, { label: 'Failed', cls: 'num', render: (r) => r.failed },
    { label: 'Flaky', cls: 'num', render: (r) => r.flaky }, { label: 'Skipped', cls: 'num', render: (r) => r.skipped }, { label: 'Duration', cls: 'num', render: (r) => fmtDur(r.durationMs) }],
  [...history].reverse().slice(0, 15), 'No runs recorded yet.');

  root.innerHTML = `${panel('Latest execution', latest, { cls: 'mb' })}${panel('Available reports', fileTable, { cls: 'mb' })}
    ${panel('Execution history', hist, { cls: 'mb' })}
    ${panel('Failed test details', failed.length ? table([{ label: 'Test', render: (t) => `${esc(t.title)}<span class="sub">${esc(t.file)}</span>` }, { label: 'Browser', render: (t) => esc(t.project) },
      { label: 'Error', cls: 'err', render: (t) => esc(t.error || '') }, { label: '', render: (t) => `<button class="btn sm" data-detail="${esc(t.id)}">Details</button>` }], failed) : '<p class="muted">No failed tests in the latest run.</p>')}
    <p class="muted">Open the HTML report with <code>npm run report</code> for traces; traces and videos are stored under reports/test-results.</p>`;
}
