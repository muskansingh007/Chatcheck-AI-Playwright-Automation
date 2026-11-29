import { CATEGORIES, catLabel, cleanTitle } from '../data.js';
import { badge, fmtDur, noRuns, panel, prefs, rerunCmd, table, esc } from '../ui.js';

export function render(root, { data }) {
  const { tests } = data;
  if (!tests.length) { root.innerHTML = noRuns(); return; }
  const uniq = (f) => [...new Set(tests.flatMap(f))].sort();
  const opts = (vals, all, label = (v) => v) => `<option value="">${all}</option>${vals.map((v) => `<option value="${esc(v)}">${esc(label(v))}</option>`).join('')}`;
  let limit = Number(prefs.get('rows', '25'));

  root.innerHTML = panel('Test catalogue', `
    <div class="toolbar">
      <input type="search" id="q" placeholder="Search by name, ID or suite…" aria-label="Search tests" size="30">
      <select id="f-cat" aria-label="Category">${opts(Object.keys(CATEGORIES), 'All categories', catLabel)}</select>
      <select id="f-status" aria-label="Status">${opts(['passed', 'failed', 'flaky', 'skipped'], 'All statuses')}</select>
      <select id="f-proj" aria-label="Browser">${opts(uniq((t) => [t.project]), 'All browsers')}</select>
      <select id="f-tag" aria-label="Tag">${opts(uniq((t) => t.tags || []), 'All tags')}</select>
      <span class="muted" id="count"></span>
    </div><div id="rows"></div><p><button class="btn" id="more" hidden>Show more</button></p>`);

  const $ = (id) => root.querySelector(id);
  function draw() {
    const q = $('#q').value.toLowerCase(), cat = $('#f-cat').value, st = $('#f-status').value, pr = $('#f-proj').value, tg = $('#f-tag').value;
    const rows = tests.filter((t) => (!cat || t.category === cat) && (!st || t.status === st) && (!pr || t.project === pr) && (!tg || (t.tags || []).includes(tg))
      && (!q || `${t.title} ${t.suite} ${t.testId}`.toLowerCase().includes(q)));
    $('#count').textContent = `${rows.length} of ${tests.length} executions`;
    $('#rows').innerHTML = table([
      { label: 'Test', render: (t) => `<b>${esc(t.testId || '')}</b> ${esc(cleanTitle(t.title))}` },
      { label: 'Description', render: (t) => `<span class="muted">${esc(t.suite)}</span>` },
      { label: 'Category', render: (t) => esc(catLabel(t.category)) },
      { label: 'Tags', render: (t) => (t.tags || []).map((x) => `<span class="tag">${esc(x)}</span>`).join('') },
      { label: 'Browser', render: (t) => esc(t.project) },
      { label: 'Last status', render: (t) => badge(t.status) }, { label: 'Duration', cls: 'num', render: (t) => fmtDur(t.durationMs) },
      { label: '', render: (t) => `<button class="btn sm" data-detail="${esc(t.id)}">Details</button> <button class="btn sm" data-copy="${esc(rerunCmd(t))}" title="Copies the Playwright command">Run test</button>` },
    ], rows.slice(0, limit), 'No tests match these filters.');
    $('#more').hidden = rows.length <= limit;
  }
  root.querySelectorAll('input, select').forEach((el) => el.addEventListener('input', () => { limit = Number(prefs.get('rows', '25')); draw(); }));
  $('#more').addEventListener('click', () => { limit += Number(prefs.get('rows', '25')); draw(); });
  draw();
}
