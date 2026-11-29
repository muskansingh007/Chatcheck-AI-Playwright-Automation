import { CATEGORIES, avg, catColor, catLabel, group, shortDate } from '../data.js';
import { fmtDur, noRuns, panel, prefs, esc, table } from '../ui.js';
import { barChart, COLORS, donut, lineChart } from '../charts.js';

export function render(root, { data }) {
  const { history, tests, timings } = data;
  if (!history.length && !tests.length) { root.innerHTML = noRuns(); return; }
  root.innerHTML = `<div class="toolbar"><select id="range" aria-label="Date range"><option value="0">All recorded runs</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select>
    <select id="cat" aria-label="Category"><option value="">All categories</option>${Object.keys(CATEGORIES).map((c) => `<option value="${c}">${esc(catLabel(c))}</option>`).join('')}</select>
    <span class="muted">${history.length} run(s) recorded in reports/history.json</span></div><div id="charts"></div>`;
  const $ = (s) => root.querySelector(s);
  $('#range').value = prefs.get('range', '0');

  function draw() {
    prefs.set('range', $('#range').value);
    const days = Number($('#range').value), cat = $('#cat').value;
    const runs = history.filter((r) => !days || Date.now() - new Date(r.generatedAt) < days * 864e5);
    const labels = runs.map((r) => shortDate(r.generatedAt));
    const num = (r, k) => (cat ? r.byCategory?.[cat]?.[k] ?? 0 : r[k] ?? 0);
    const trend = barChart({ labels, series: ['passed', 'failed', 'flaky'].map((k) => ({ name: k, color: COLORS[k], values: runs.map((r) => num(r, k)) })) });
    const duration = lineChart({ labels, fmt: (n) => `${Math.round(n)}s`, series: [{ name: 'Duration (s)', color: COLORS.accent, values: runs.map((r) => Math.round(r.durationMs / 1000)) }] });
    const api = lineChart({ labels, fmt: (n) => `${Math.round(n)}ms`, series: [{ name: 'Avg API response (ms)', color: COLORS.accent2, values: runs.map((r) => r.avgApiMs ?? null) }] });
    const flaky = lineChart({ labels, series: [{ name: 'Flaky tests', color: COLORS.flaky, values: runs.map((r) => r.flaky ?? 0) }] });

    const projects = [...new Set(runs.flatMap((r) => Object.keys(r.byProject || {})))];
    const sumP = (p, k) => runs.reduce((a, r) => a + (r.byProject?.[p]?.[k] ?? 0), 0);
    const browsers = barChart({ labels: projects, series: ['passed', 'failed', 'flaky'].map((k) => ({ name: k, color: COLORS[k], values: projects.map((p) => sumP(p, k)) })) });

    const cats = Object.keys(CATEGORIES).filter((c) => tests.some((t) => t.category === c));
    const suites = barChart({ labels: cats.map(catLabel), series: ['passed', 'failed', 'flaky', 'skipped'].map((k) => ({ name: k, color: COLORS[k], values: cats.map((c) => tests.filter((t) => t.category === c && t.status === k).length) })) });
    const catDuration = barChart({ labels: cats.map(catLabel), stacked: false, fmt: (n) => fmtDur(n), series: [{ name: 'Avg test duration', color: COLORS.accent, values: cats.map((c) => avg(tests.filter((t) => t.category === c).map((t) => t.durationMs))) }] });

    const bad = tests.filter((t) => t.status === 'failed' || t.status === 'flaky');
    const dist = donut(Object.entries(group(bad, (t) => t.category)).map(([c, r]) => ({ name: catLabel(c), value: r.length, color: catColor(c) })));
    const freq = (key) => Object.entries(runs.flatMap((r) => r[key] || []).reduce((m, t) => ((m[t] = (m[t] || 0) + 1), m), {})).sort((a, b) => b[1] - a[1]).slice(0, 8);
    const freqTable = (key, empty) => table([{ label: 'Test', render: (r) => esc(r[0]) }, { label: 'Runs', cls: 'num', render: (r) => r[1] }], freq(key), empty);
    const ep = Object.entries(group(timings, (t) => t.endpoint)).map(([e, v]) => [e, avg(v.map((x) => x.ms)), Math.max(...v.map((x) => x.ms)), v.length]).sort((a, b) => b[1] - a[1]).slice(0, 8);

    $('#charts').innerHTML = `
      <div class="grid g-2">${panel('Pass / fail trend', trend)}${panel('Execution duration', duration)}</div>
      <div class="grid g-2">${panel('Response time trend (API)', api)}${panel('Flaky test tracking', flaky)}</div>
      <div class="grid g-3">${panel('Browser-wise results (all runs in range)', browsers)}${panel('Suite comparison (latest run)', suites)}${panel('Failure distribution (latest run)', bad.length ? dist : '<p class="ok">No failures in the latest run.</p>')}</div>
      <div class="grid g-3">${panel('Average duration per suite (latest run)', catDuration)}${panel('Most frequently failing tests', freqTable('failedTests', 'No failures recorded.'))}${panel('Most frequently flaky tests', freqTable('flakyTests', 'No flaky tests recorded.'))}</div>
      ${panel('API response time by endpoint (latest run)', table([{ label: 'Endpoint', render: (r) => `<code>${esc(r[0])}</code>` }, { label: 'Average', cls: 'num', render: (r) => `${Math.round(r[1])} ms` }, { label: 'Max', cls: 'num', render: (r) => `${r[2]} ms` }, { label: 'Calls', cls: 'num', render: (r) => r[3] }], ep, 'No API timings recorded.'))}
      <p class="muted">Charts use only data the reporter records. Category filtering applies to the trend chart; older history entries may lack per-category or per-browser detail.</p>`;
  }
  root.querySelectorAll('select').forEach((s) => s.addEventListener('input', draw));
  draw();
}
