import { badge, cmdBlock, fmtDur, panel, stat, table, esc, fmtDate } from '../ui.js';

const SCOPES = {
  all: ['All tests', ''], smoke: ['Smoke tests (@smoke)', '--grep @smoke'], ui: ['UI tests', 'tests/ui'], api: ['API tests', 'tests/api'],
  quality: ['Response quality', 'tests/response-validation'], negative: ['Negative tests', 'tests/negative'],
  security: ['Security tests (@security)', '--grep @security'], integration: ['Integration tests', 'tests/integration'],
};
const PROJECTS = ['api', 'chromium', 'firefox', 'webkit', 'mobile-chrome'];
const PRESETS = [
  ['Everything', 'npm test'], ['Smoke tests', 'npm run test:smoke'], ['API + unit (no browser)', 'npm run test:api'], ['Security tests', 'npm run test:security'],
  ['Chromium only', 'npm run test:chromium'], ['Headed Chromium', 'npm run test:headed'], ['Playwright UI mode', 'npm run test:ui-mode'],
  ['Debug with inspector', 'npm run test:debug'], ['Repeat quality ×5 (flakiness)', 'npm run test:repeat'], ['Open HTML report', 'npm run report'],
];

export function render(root, { data }) {
  const s = data.summary;
  const last = s ? `<div class="grid g-6">${stat('Last run', badge(s.failed ? 'failed' : 'passed', s.failed ? 'Failed' : 'Passed'))}${stat('Passed', s.passed, 'ok')}${stat('Failed', s.failed, s.failed ? 'bad' : '')}
      ${stat('Skipped', s.skipped)}${stat('Duration', fmtDur(s.durationMs))}${stat('Finished', fmtDate(s.generatedAt))}</div>` : '<p class="muted">No run recorded yet.</p>';
  const failed = (data.tests || []).filter((t) => t.status === 'failed');

  root.innerHTML = `
    <div class="notice">Tests run in your terminal, not from this page. Choose options below and copy the generated command.</div>
    ${panel('Command builder', `
      <div class="toolbar">
        <label class="field">Scope<select id="scope">${Object.entries(SCOPES).map(([k, [l]]) => `<option value="${k}">${l}</option>`).join('')}</select></label>
        <label class="field">Browser project<select id="proj"><option value="">All projects</option>${PROJECTS.map((p) => `<option>${p}</option>`).join('')}</select></label>
        <label class="field">Repeat each<input type="number" id="repeat" min="1" max="50" value="1"></label>
        <label class="field">Retries<input type="number" id="retries" min="0" max="5" placeholder="config"></label>
        <label class="field"><span>Options</span><span><label><input type="checkbox" id="headed"> headed</label> <label><input type="checkbox" id="ui"> UI mode</label> <label><input type="checkbox" id="serial"> 1 worker</label></span></label>
      </div><div id="cmd"></div><p id="hint" class="muted" style="margin:10px 0 0"></p>`, { cls: 'mb' })}
    ${panel('Latest execution', last, { cls: 'mb' })}
    ${panel('Presets (package.json scripts)', table([{ label: 'Purpose', render: (p) => esc(p[0]) }, { label: 'Command', render: (p) => cmdBlock(p[1]) }], PRESETS), { cls: 'mb' })}
    ${panel('Latest failures', failed.length ? table([{ label: 'Test', render: (t) => esc(t.title) }, { label: 'Browser', render: (t) => esc(t.project) }, { label: 'Error', cls: 'err', render: (t) => esc(t.error || '') },
      { label: '', render: (t) => `<button class="btn sm" data-detail="${esc(t.id)}">Details</button>` }], failed) : '<p class="muted">No failed tests in the latest run.</p>')}`;

  const $ = (id) => root.querySelector(id);
  function build() {
    const scope = $('#scope').value, proj = $('#proj').value;
    const parts = ['npx playwright test', SCOPES[scope][1], proj && `--project=${proj}`, $('#headed').checked && '--headed', $('#ui').checked && '--ui',
      $('#serial').checked && '--workers=1', Number($('#repeat').value) > 1 && `--repeat-each=${$('#repeat').value}`, $('#retries').value !== '' && `--retries=${$('#retries').value}`];
    $('#cmd').innerHTML = cmdBlock(parts.filter(Boolean).join(' '));
    const needsBrowser = ['ui', 'negative', 'integration'].includes(scope);
    $('#hint').textContent = proj === 'api' && needsBrowser ? 'The api project only runs API, security-API and unit tests; this scope would select nothing.'
      : proj && proj !== 'api' && scope === 'api' ? 'API tests only run in the api project; browser projects will skip them.'
      : proj === 'mobile-chrome' ? 'mobile-chrome only runs tests/ui.' : '';
  }
  root.querySelectorAll('select, input').forEach((el) => el.addEventListener('input', build));
  build();
}
