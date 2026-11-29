import { panel, prefs, esc, toast } from '../ui.js';

export function render(root, { data }) {
  const { info, pw, summary } = data;
  const theme = prefs.get('theme', 'system');
  const kv = (rows) => `<dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${v}</dd>`).join('')}</dl>`;
  const projects = pw?.config?.projects?.length ? pw.config.projects.map((p) => ({ name: p.name, retries: p.retries, timeout: p.timeout }))
    : (summary?.projects ?? []).map((n) => ({ name: n }));

  root.innerHTML = `<div class="grid g-2">
    ${panel('Appearance', `<fieldset style="border:0;padding:0;margin:0"><legend class="sr-only">Theme</legend>${['light', 'dark', 'system'].map((t) => `<label style="display:block;margin:6px 0"><input type="radio" name="theme" value="${t}" ${theme === t ? 'checked' : ''}> ${t[0].toUpperCase() + t.slice(1)}</label>`).join('')}</fieldset>`)}
    ${panel('Dashboard preferences', `<div class="toolbar"><label class="field">Auto-refresh<select id="refresh"><option value="0">Off</option><option value="30">Every 30 s</option><option value="60">Every 60 s</option></select></label>
      <label class="field">Table rows per page<select id="rows"><option>25</option><option>50</option><option>100</option></select></label>
      <label class="field">Default analytics range<select id="range"><option value="0">All runs</option><option value="7">Last 7 days</option><option value="30">Last 30 days</option></select></label></div>
      <p class="muted">Saved in this browser only.</p>`)}
    ${panel('Application', kv([['Name', 'ChatCheck, AI Quality Engineering Platform'], ['Version', esc(info?.version ?? 'unknown')], ['Node.js', esc(info?.node ?? 'unknown')], ['Server uptime', info ? `${info.uptime} s` : 'unknown']]))}
    ${panel('Test environment', kv([['Base URL', esc(location.origin)], ['Demo user', 'demo (credentials are documented in the README)'], ['Simulated bot delay', info ? `${info.botDelayMs} ms` : 'unknown'],
      ['Rate limit', info ? `${info.rateLimit} requests / minute` : 'unknown'], ['Max message length', info ? `${info.maxMessageLength} characters` : 'unknown']]))}
    ${panel('Browser configuration', projects.length ? `<div class="table-wrap"><table><thead><tr><th>Project</th><th>Retries</th><th>Timeout</th></tr></thead><tbody>${projects.map((p) => `<tr><td>${esc(p.name)}</td><td>${esc(p.retries ?? '–')}</td><td>${p.timeout ? `${p.timeout} ms` : '–'}</td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">Project details appear after a test run. Configured in playwright.config.ts: api, chromium, firefox, webkit, mobile-chrome.</p>')}
    <p class="muted">Authentication tokens and secrets are never displayed or stored by the dashboard.</p>
  </div>`;

  root.querySelectorAll('input[name=theme]').forEach((r) => r.addEventListener('change', () => {
    prefs.set('theme', r.value);
    const theme = r.value === 'dark' || r.value === 'light' ? r.value
      : matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  }));
  for (const [id, key, def] of [['#refresh', 'refresh', '0'], ['#rows', 'rows', '25'], ['#range', 'range', '0']]) {
    const el = root.querySelector(id); el.value = prefs.get(key, def);
    el.addEventListener('change', () => { prefs.set(key, el.value); window.dispatchEvent(new Event('cc-prefs')); toast('Preference saved'); });
  }
}
