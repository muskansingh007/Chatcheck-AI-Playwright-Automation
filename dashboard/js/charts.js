/** Tiny SVG chart helpers (no dependencies). Colors are CSS variables, so charts follow the active theme. */
import { esc } from './ui.js';

export const COLORS = { passed: 'var(--ok)', failed: 'var(--bad)', flaky: 'var(--warn)', skipped: 'var(--muted)', accent: 'var(--accent)', accent2: 'var(--accent-2)' };
const W = 640, L = 44, R = 10, T = 10, B = 26;
const niceMax = (v) => { if (v <= 5) return 5; const p = 10 ** Math.floor(Math.log10(v)), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };

function frame(H, max, fmt, labels, step) {
  const ih = H - T - B;
  const grid = [0, 1, 2, 3, 4].map((i) => { const y = T + ih - (ih * i) / 4;
    return `<line x1="${L}" x2="${W - R}" y1="${y}" y2="${y}" stroke="var(--border)"/><text x="${L - 6}" y="${y + 4}" text-anchor="end">${esc(fmt((max * i) / 4))}</text>`; }).join('');
  const skip = Math.ceil(labels.length / 9);
  const xs = labels.map((l, i) => (i % skip ? '' : `<text x="${L + step * i + step / 2}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`)).join('');
  return grid + xs;
}
export const legend = (items) => `<div class="legend">${items.map((i) => `<span><i style="background:${i.color}"></i>${esc(i.name)}</span>`).join('')}</div>`;
const none = () => '<p class="muted">Not enough data yet.</p>';

/** series: [{ name, color, values[] }]; stacked bars or grouped bars. */
export function barChart({ labels, series, stacked = true, height = 210, fmt = (n) => Math.round(n) }) {
  if (!labels.length) return none();
  const ih = height - T - B, step = (W - L - R) / labels.length;
  const totals = labels.map((_, i) => (stacked ? series.reduce((a, s) => a + (s.values[i] || 0), 0) : Math.max(...series.map((s) => s.values[i] || 0))));
  const max = niceMax(Math.max(...totals, 1)), h = (v) => (v / max) * ih;
  const bw = Math.min(40, (step * 0.65) / (stacked ? 1 : series.length));
  const bars = labels.map((lab, i) => {
    let acc = 0;
    return series.map((s, k) => { const v = s.values[i] || 0; if (!v) return '';
      const x = L + step * i + step / 2 - (stacked ? bw / 2 : (bw * series.length) / 2 - k * bw + 0);
      const y = stacked ? T + ih - h(acc + v) : T + ih - h(v); acc += v;
      return `<rect x="${x}" y="${y}" width="${bw - 1}" height="${h(v)}" rx="2" fill="${s.color}"><title>${esc(lab)} · ${esc(s.name)}: ${esc(fmt(v))}</title></rect>`; }).join('');
  }).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${height}" role="img">${frame(height, max, fmt, labels, step)}${bars}</svg>${legend(series)}</div>`;
}

export function lineChart({ labels, series, height = 210, fmt = (n) => Math.round(n) }) {
  if (labels.length < 2) return none();
  const ih = height - T - B, step = (W - L - R) / labels.length;
  const max = niceMax(Math.max(...series.flatMap((s) => s.values.filter((v) => v != null)), 1));
  const pt = (v, i) => [L + step * i + step / 2, T + ih - (v / max) * ih];
  const lines = series.map((s) => {
    const pts = s.values.map((v, i) => (v == null ? null : pt(v, i)));
    const d = pts.map((p, i) => (p ? `${pts.slice(0, i).some(Boolean) ? 'L' : 'M'}${p[0]},${p[1]}` : '')).join(' ');
    const dots = pts.map((p, i) => (p ? `<circle cx="${p[0]}" cy="${p[1]}" r="3.5" fill="${s.color}"><title>${esc(labels[i])} · ${esc(s.name)}: ${esc(fmt(s.values[i]))}</title></circle>` : '')).join('');
    return `<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round"/>${dots}`;
  }).join('');
  return `<div class="chart"><svg viewBox="0 0 ${W} ${height}" role="img">${frame(height, max, fmt, labels, step)}${lines}</svg>${legend(series)}</div>`;
}

/** items: [{ name, value, color }] */
export function donut(items) {
  const total = items.reduce((a, i) => a + i.value, 0);
  if (!total) return none();
  const r = 15.9155; let off = 25;
  const arcs = items.filter((i) => i.value).map((i) => { const pct = (i.value / total) * 100;
    const c = `<circle cx="21" cy="21" r="${r}" fill="none" stroke="${i.color}" stroke-width="5" stroke-dasharray="${pct} ${100 - pct}" stroke-dashoffset="${off}"><title>${esc(i.name)}: ${i.value}</title></circle>`;
    off -= pct; return c; }).join('');
  return `<div class="chart" style="display:grid;grid-template-columns:140px 1fr;gap:16px;align-items:center"><svg viewBox="0 0 42 42" role="img"><circle cx="21" cy="21" r="${r}" fill="none" stroke="var(--border)" stroke-width="5"/>${arcs}<text x="21" y="22.5" text-anchor="middle" style="font-size:7px;fill:var(--text)">${total}</text></svg>
    <div class="legend" style="flex-direction:column">${items.map((i) => `<span><i style="background:${i.color}"></i>${esc(i.name)}: <b style="color:var(--text)">${i.value}</b></span>`).join('')}</div></div>`;
}
