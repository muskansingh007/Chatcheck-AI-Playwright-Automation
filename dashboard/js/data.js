/** Loads real data: reporter output, run history and platform info. Nothing here is mocked. */
const getJSON = async (url) => { try { const r = await fetch(url, { cache: 'no-store' }); return r.ok ? await r.json() : null; } catch { return null; } };

export async function loadData() {
  const [results, history, info, pw] = await Promise.all([
    getJSON('/reports/results.json'), getJSON('/reports/history.json'), getJSON('/api/platform/info'), getJSON('/reports/playwright.json'),
  ]);
  return { results, history: Array.isArray(history) ? history : [], info, pw,
    summary: results?.summary ?? null, tests: results?.tests ?? [], timings: results?.apiTimings ?? [] };
}

export const CATEGORIES = {
  ui: { label: 'UI', color: 'var(--accent)' }, api: { label: 'API', color: 'var(--accent-2)' },
  security: { label: 'Security', color: 'var(--bad)' }, negative: { label: 'Negative', color: 'var(--warn)' },
  'response-validation': { label: 'Response Quality', color: 'var(--ok)' }, integration: { label: 'Integration', color: '#3bb3c8' },
};
export const catLabel = (c) => CATEGORIES[c]?.label ?? c;
export const catColor = (c) => CATEGORIES[c]?.color ?? 'var(--muted)';
export const cleanTitle = (t) => t.replace(/^[A-Z]+-\d+\s+/, '').replace(/\s*@\w+/g, '').trim();
export const passRate = (s) => (s?.total ? Math.round((s.passed / s.total) * 100) : 0);
export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const avg = (a) => (a.length ? sum(a) / a.length : 0);
export const group = (rows, key) => rows.reduce((m, r) => ((m[key(r)] ??= []).push(r), m), {});
export const shortDate = (iso) => new Date(iso).toLocaleDateString([], { month: 'short', day: 'numeric' });
