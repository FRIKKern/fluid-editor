// Edit Section's Animations group (ours, not read on the oracle): the end of the Design tab lists the section's blocks that
// have an animation, in Layers order, each row naming the block, its triggers' icons and how many rows it has; a switched-off
// row's icon shows faded. A press (or Enter, it is a button) selects that block and opens its Edit panel on the Animation
// tab (editor.js), as a Layers row picks its block.
import { ICONS } from './anim-panel.js';
import { TRIGGERS } from './animations.js';
import { escapeHtml as esc } from './render.js';
import { timelineBars, timelineHtml } from './anim-timeline.js';
import { rowName } from './anim-name.js';

// The blocks of section s with any animation row, front first as Layers lists them (z from the caller, the higher in
// front), a stack's children after it. Pure.
export function animatedBlocks(s, z = () => 0) {
  return [...(s?.blocks || [])].sort((a, b) => z(b) - z(a))
    .flatMap((b) => [b, ...(b.children || [])])
    .filter((b) => b.animations?.length);
}

const svg = (d) => `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;

// rows: [{ id, label, animations }] from animatedBlocks with the block's Layers name as label.
export function sectionAnimsHtml(rows) {
  const head = '<div class="sp-head">Animations</div>';
  if (!rows.length) return `${head}<p class="sp-help sa-none">No animations in this section</p>`;
  return head + `<div class="sa-list">${rows.map(({ id, label, animations: l }) => {
    const n = l.length, off = l.filter((a) => a.off).length;
    const say = `${n} animation${n === 1 ? '' : 's'}${off ? `, ${off} off` : ''}`;
    const icons = l.map((a) => `<span class="sa-ico${a.off ? ' is-off' : ''}" title="${TRIGGERS.some((t) => t[0] === a.trigger) ? esc(rowName(a)) : ''}${a.off ? ' (off)' : ''}">${svg(ICONS[a.trigger] || '')}</span>`).join('');
    return `<button type="button" class="sp-row sa-row" data-sanim="${esc(id)}" aria-label="${esc(label)}, ${say}"><span class="sa-name">${esc(label)}</span><span class="sa-icos">${icons}</span><span class="sa-count">${n} animation${n === 1 ? '' : 's'}</span></button>`;
  }).join('')}</div>${timelineHtml(timelineBars(rows))}`;
}
