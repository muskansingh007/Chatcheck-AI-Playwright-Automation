/** Minimal, safe Markdown renderer for the project docs (headings, tables, lists, code, links). Input is escaped first. */
import { esc } from './ui.js';

const inline = (s) => esc(s)
  .replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
  .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const doc = u.match(/^(?:docs\/)?([\w-]+)\.md$/);
    return `<a href="${doc ? `#/docs/${doc[1]}` : u}" ${doc || u.startsWith('#') ? '' : 'target="_blank" rel="noopener"'}>${t}</a>`;
  });

export function markdown(src) {
  const out = [], lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (l.startsWith('```')) { const buf = []; for (i++; i < lines.length && !lines[i].startsWith('```'); i++) buf.push(lines[i]); out.push(`<pre class="block"><code>${esc(buf.join('\n'))}</code></pre>`); continue; }
    const h = l.match(/^(#{1,4})\s+(.*)/);
    if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); continue; }
    if (l.startsWith('|') && /^\|[\s:|-]+\|?$/.test(lines[i + 1] || '')) {
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const head = cells(l); const body = []; for (i += 2; i < lines.length && lines[i].startsWith('|'); i++) body.push(cells(lines[i])); i--;
      out.push(`<div class="table-wrap"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const li = l.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (li) { const items = []; const ordered = /^\s*\d+\./.test(l); for (; i < lines.length && /^\s*(?:[-*]|\d+\.)\s+/.test(lines[i]); i++) items.push(lines[i].replace(/^\s*(?:[-*]|\d+\.)\s+/, '')); i--;
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.map((t) => `<li>${inline(t)}</li>`).join('')}</${ordered ? 'ol' : 'ul'}>`); continue; }
    if (l.trim()) { const buf = [l]; while (lines[i + 1]?.trim() && !/^(#|```|\||\s*[-*]\s|\s*\d+\.\s)/.test(lines[i + 1])) buf.push(lines[++i]); out.push(`<p>${inline(buf.join(' '))}</p>`); }
  }
  return out.join('\n');
}
