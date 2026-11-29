import { markdown } from '../markdown.js';
import { panel, esc } from '../ui.js';

const DOCS = [['README', 'README', 'Overview and quick start'], ['ARCHITECTURE', 'Architecture', 'Design decisions'], ['TEST-SCENARIOS', 'Test scenarios', 'Every test case'], ['INTERVIEW-GUIDE', 'Interview guide', 'Talking points']];

export async function render(root, { params }) {
  const id = DOCS.some((d) => d[0] === params[0]) ? params[0] : 'README';
  root.innerHTML = `<div class="split">${panel('Documents', `<div class="list">${DOCS.map(([k, label, d]) => `<a class="btn ghost" href="#/docs/${k}" ${k === id ? 'aria-current="true"' : ''}>${esc(label)}</a>`).join('')}</div>`)}
    <section class="panel md" id="doc"><p class="muted">Loading…</p></section></div>`;
  try {
    const res = await fetch(`/docs/${id}.md`, { cache: 'no-store' });
    if (!res.ok) throw new Error(`Could not load ${id}.md (${res.status})`);
    root.querySelector('#doc').innerHTML = markdown(await res.text());
  } catch (e) { root.querySelector('#doc').innerHTML = `<p class="bad">${esc(e.message)}</p>`; }
}
