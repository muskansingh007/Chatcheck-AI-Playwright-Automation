import { avg, catColor, catLabel, group, passRate, shortDate } from '../data.js';
import { badge, cmdBlock, fmtDate, fmtDur, noRuns, panel, stat, table, esc } from '../ui.js';
import { barChart, COLORS, donut, lineChart } from '../charts.js';

const QUICK = [
  ['Run all tests', 'npm test'], ['Run smoke tests', 'npm run test:smoke'],
  ['Run API tests', 'npm run test:api'], ['Run security tests', 'npm run test:security'],
];

export function render(root, { data }) {
  const { summary: s, tests, history } = data;
  if (!s) { root.innerHTML = noRuns(); return; }
  const rate = passRate(s);
  const runs = history.slice(-20);

  const cards = [
    stat('Total test cases', s.total), stat('Passed', s.passed, 'ok'),
    stat('Failed', s.failed, s.failed ? 'bad' : ''), stat('Skipped', s.skipped),
    stat('Flaky', s.flaky, s.flaky ? 'warn' : ''), stat('Pass rate', `${rate}%`, rate === 100 ? 'ok' : 'warn', `Run took ${fmtDur(s.durationMs)}`),
  ].join('');

  const trend = barChart({ labels: runs.map((r) => shortDate(r.generatedAt)), series: [
    { name: 'Passed', color: COLORS.passed, values: runs.map((r) => r.passed) },
    { name: 'Failed', color: COLORS.failed, values: runs.map((r) => r.failed) },
    { name: 'Flaky', color: COLORS.flaky, values: runs.map((r) => r.flaky) }] });

  const perDay = Object.entries(group(history, (r) => r.generatedAt.slice(0, 10))).slice(-10).map(([d, rs]) => [d, rs.at(-1)]);
  const daily = barChart({ labels: perDay.map(([d]) => shortDate(d)), series: [
    { name: 'Passed', color: COLORS.passed, values: perDay.map(([, r]) => r.passed) },
    { name: 'Failed', color: COLORS.failed, values: perDay.map(([, r]) => r.failed + r.flaky) }] });

  const duration = lineChart({ labels: runs.map((r) => shortDate(r.generatedAt)), fmt: (n) => `${Math.round(n)}s`,
    series: [{ name: 'Run duration (s)', color: COLORS.accent, values: runs.map((r) => Math.round(r.durationMs / 1000)) }] });

  const byProject = group(tests, (t) => t.project);
  const names = Object.keys(byProject);
  const browsers = barChart({ labels: names, series: ['passed', 'failed', 'flaky', 'skipped'].map((k) => ({
    name: k[0].toUpperCase() + k.slice(1), color: COLORS[k], values: names.map((n) => byProject[n].filter((t) => t.status === k).length) })) });

  const byCat = group(tests, (t) => t.category);
  const dist = donut(Object.entries(byCat).map(([c, rows]) => ({ name: catLabel(c), value: rows.length, color: catColor(c) })));

  const recent = [...tests].sort((a, b) => b.startTime.localeCompare(a.startTime)).slice(0, 10);
  const recentTable = table([
    { label: 'Test', render: (t) => `${esc(t.title)}<span class="sub">${esc(t.suite)}</span>` },
    { label: 'Category', render: (t) => esc(catLabel(t.category)) }, { label: 'Browser', render: (t) => esc(t.project) },
    { label: 'Executed', cls: 'num', render: (t) => fmtDate(t.startTime) }, { label: 'Duration', cls: 'num', render: (t) => fmtDur(t.durationMs) },
    { label: 'Result', render: (t) => badge(t.status) }, { label: 'Error', cls: 'err', render: (t) => esc(t.error || '') },
    { label: '', render: (t) => `<button class="btn sm" data-detail="${esc(t.id)}">Details</button>` },
  ], recent);

  const failures = tests.filter((t) => t.status === 'failed' || t.status === 'flaky').slice(0, 6);
  const failTable = failures.length ? table([
    { label: 'Test', render: (t) => esc(t.title) }, { label: 'Reason', cls: 'err', render: (t) => esc(t.error || 'Passed only after a retry') },
    { label: 'When', cls: 'num', render: (t) => fmtDate(t.startTime) },
    { label: '', render: (t) => `<button class="btn sm" data-detail="${esc(t.id)}">View details</button>` },
  ], failures) : '<p class="ok">No failures in the latest run.</p>';

  const info = data.info?.reports?.find((r) => r.name === 'HTML report');
  const quick = QUICK.map(([l, c]) => `<button class="btn" type="button" data-copy="${esc(c)}" title="Copies: ${esc(c)}">${esc(l)}</button>`).join('')
    + '<a class="btn" href="#/playground">Open chatbot playground</a>'
    + (info?.exists ? `<a class="btn" href="${info.path}" target="_blank" rel="noopener">View latest report</a>` : '<a class="btn" href="#/reports">View latest report</a>');

  root.innerHTML = `
    <div class="grid g-6">${cards}</div>
    <div class="grid g-2">${panel('Execution trend (recent runs)', trend)}${panel('Daily pass / fail (last run of each day)', daily)}</div>
    <div class="grid g-3">${panel('Execution duration', duration)}${panel('Browser comparison (latest run)', browsers)}${panel('Test suite distribution', dist)}</div>
    ${panel('Recent test executions', recentTable, { cls: 'mb' })}
    ${panel('Recent failures', failTable, { cls: 'mb' })}
    ${panel('Quick actions', `<div class="quick">${quick}</div><p class="muted" style="margin-top:10px">Run buttons copy the command; paste it in a terminal at the project root. The dashboard never launches processes.</p>`)}`;
}
