import { loadData } from './data.js';
import { icons } from './icons.js';
import { ago, copyText, esc, openModal, prefs, testDetails, toast } from './ui.js';

/** Single source of truth for navigation and routing. Each page is a lazily loaded module. */
export const ROUTES = [
  { id: 'overview', label: 'Overview', group: 'Workspace', sub: 'Live summary of the latest test run', page: () => import('./pages/overview.js') },
  { id: 'playground', label: 'Chatbot Playground', group: 'Workspace', sub: 'Talk to the demo chatbot under test', page: () => import('./pages/playground.js') },
  { id: 'suites', label: 'Test Suites', group: 'Workspace', sub: 'Every test, grouped by category', page: () => import('./pages/suites.js') },
  { id: 'execution', label: 'Test Execution', group: 'Workspace', sub: 'Build Playwright commands to run locally', page: () => import('./pages/execution.js') },
  { id: 'api', label: 'API Testing', group: 'Workspace', sub: 'Call the real chatbot API', page: () => import('./pages/api-testing.js') },
  { id: 'quality', label: 'Response Quality', group: 'Workspace', sub: 'Validator results for real chatbot replies', page: () => import('./pages/quality.js') },
  { id: 'security', label: 'Security Center', group: 'Workspace', sub: 'Results of the security test scenarios', page: () => import('./pages/security.js') },
  { id: 'analytics', label: 'Test Analytics', group: 'Workspace', sub: 'Trends across recorded runs', page: () => import('./pages/analytics.js') },
  { id: 'reports', label: 'Reports', group: 'Workspace', sub: 'Playwright and custom reporter output', page: () => import('./pages/reports.js') },
  { id: 'settings', label: 'Settings', group: 'Configuration', sub: 'Preferences and environment', page: () => import('./pages/settings.js') },
];
const LIVE = new Set(['overview', 'suites', 'quality', 'security', 'analytics', 'reports']); // pages that re-render on refresh

const $ = (id) => document.getElementById(id);
const view = $('view');
let data = null, current = null, timer = null;

/* ---- theme ---- */
export function applyTheme(pref) {
  prefs.set('theme', pref);
  const t = pref === 'dark' || pref === 'light' ? pref : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = t;
  $('theme-btn').setAttribute('aria-pressed', String(t === 'dark'));
}
$('theme-btn').addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
$('theme-btn').setAttribute('aria-pressed', String(document.documentElement.dataset.theme === 'dark'));

/* ---- navigation shell ---- */
let lastGroup = '';
$('nav-links').innerHTML = ROUTES.map((r) => {
  const head = r.group !== lastGroup ? `<p class="group">${esc(r.group)}</p>` : '';
  lastGroup = r.group;
  return `${head}<a href="#/${r.id}" data-route="${r.id}" title="${esc(r.label)}">${icons[r.id]}<span>${esc(r.label)}</span></a>`;
}).join('');

const app = $('app'), nav = $('nav');
const setCollapsed = (on) => { app.classList.toggle('collapsed', on); $('collapse-btn').setAttribute('aria-pressed', String(on)); prefs.set('collapsed', on ? '1' : '0'); };
setCollapsed(prefs.get('collapsed', '0') === '1');
$('collapse-btn').addEventListener('click', () => setCollapsed(!app.classList.contains('collapsed')));
const closeNav = () => { nav.classList.remove('open'); $('scrim').hidden = true; };
$('menu-btn').addEventListener('click', () => { nav.classList.add('open'); $('scrim').hidden = false; });
$('scrim').addEventListener('click', closeNav);

/* ---- global delegated actions ---- */
document.addEventListener('click', (e) => {
  const copy = e.target.closest('[data-copy]');
  if (copy) return void copyText(copy.dataset.copy);
  const detail = e.target.closest('[data-detail]');
  if (detail) {
    const t = data?.tests.find((x) => x.id === detail.dataset.detail);
    if (t) openModal(t.title, testDetails(t));
  }
});
$('modal-close').addEventListener('click', () => $('modal').close());
$('modal').addEventListener('click', (e) => { if (e.target === $('modal')) $('modal').close(); });
$('refresh-btn').addEventListener('click', async () => { await refresh(); toast('Data refreshed'); });

/* ---- data + routing ---- */
function updateChip() {
  const s = data?.summary;
  $('run-chip').textContent = s ? `Last run ${ago(s.generatedAt)} · ${s.passed}/${s.total} passed${s.failed ? ` · ${s.failed} failed` : ''}` : 'No test run yet';
}

async function refresh() { data = await loadData(); updateChip(); await draw(); }

function parseHash() {
  const [id, ...params] = (location.hash.replace(/^#\/?/, '') || 'overview').split('/');
  return { route: ROUTES.find((r) => r.id === id) ?? ROUTES[0], params };
}

async function draw() {
  const { route, params } = parseHash();
  current = route.id;
  $('page-title').textContent = route.label;
  $('page-sub').textContent = route.sub;
  document.title = `${route.label} | ChatCheck`;
  document.querySelectorAll('#nav-links a').forEach((a) => (a.dataset.route === route.id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  view.onclick = null;
  try {
    const mod = await route.page();
    await mod.render(view, { data, params, refresh });
  } catch (err) {
    console.error(err);
    view.innerHTML = `<section class="panel"><h2>Something went wrong</h2><p class="muted">${esc(err.message)}</p></section>`;
  }
}

window.addEventListener('hashchange', () => { closeNav(); draw(); view.focus({ preventScroll: true }); });

function schedule() {
  clearInterval(timer);
  const secs = Number(prefs.get('refresh', '0'));
  if (secs) timer = setInterval(() => { if (LIVE.has(current)) refresh(); }, secs * 1000);
}
window.addEventListener('cc-prefs', schedule);

data = await loadData();
updateChip();
schedule();
await draw();
