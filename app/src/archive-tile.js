// Archive: the site's posts grouped by month or year, as read (CAP-T12PRESS-B.json, CAP-ROWSARCHIVE.json, the same groups, items
// and boxes). Index: each group's name, then its items with their dates; Item date off takes the dates and closes the items up
// (22.4 apart to 11.2); Group count adds the count after the name (in brackets, inferred from its width). List: the names
// alone, in two columns 60 apart, or one with Columns off. Alignment aligns the text. In Index, Columns off makes the name an
// inline link, as read. Not read: the status box's look.
// Ours (the oracle's were not read): each sample post's author, category and tags, the Author, Category and Tag groups (by name,
// A to Z; a post with two tags is in both), and Drop down: one select-style box reading 'Select a month' (or year, author,
// category, tag), its options the groups, with their counts when Group count is on. The canvas draws the box alone; the
// published page writes each group's posts hidden under it and shows the picked group's (bindArchivePicker below). Columns
// sets the shown posts in two columns, Alignment aligns them.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The sample posts, in the order the Month groups read.
const POSTS = [
  { title: 'Aenean eu leo Quam', date: 'Jan  5, 2026', month: 'January 2026', author: 'Ada Lind', category: 'News', tags: ['Travel'] },
  { title: 'Cursus Amet', date: 'Jan 28, 2026', month: 'January 2026', author: 'Jonas Berg', category: 'Stories', tags: ['Food', 'Travel'] },
  { title: 'Pellentesque Risus Ridiculus', date: 'Feb 12, 2026', month: 'February 2026', author: 'Ada Lind', category: 'Guides', tags: ['Design'] },
  { title: 'Porta', date: 'Apr 17, 2025', month: 'April 2025', author: 'Mira Holt', category: 'News', tags: ['Food'] },
  { title: 'Elit Condimentum', date: 'Apr 22, 2025', month: 'April 2025', author: 'Jonas Berg', category: 'Guides', tags: ['Design', 'Travel'] },
  { title: 'Etiam Ultricies', date: 'Sep 26, 2025', month: 'September 2025', author: 'Mira Holt', category: 'Stories', tags: ['Travel'] },
  { title: 'Vulputate Commodo Ligula', date: 'Mar 11, 2024', month: 'March 2024', author: 'Ada Lind', category: 'News', tags: ['Food'] },
];
// [name, posts] in first-seen order.
const groupBy = (keys) => { const m = new Map(); for (const p of POSTS) for (const k of keys(p)) { if (!m.has(k)) m.set(k, []); m.get(k).push(p); } return [...m]; };
const byName = (groups) => groups.sort((a, b) => a[0].localeCompare(b[0]));
// Month and Year as read: Year's posts newest first.
const GROUPS = {
  Month: () => groupBy((p) => [p.month]),
  Year: () => groupBy((p) => [p.date.slice(-4)]).map(([n, ps]) => [n, [...ps].reverse()]),
  Author: () => byName(groupBy((p) => [p.author])),
  Category: () => byName(groupBy((p) => [p.category])),
  Tag: () => byName(groupBy((p) => p.tags)),
};
export const archiveGroups = (by) => (GROUPS[by] || GROUPS.Month)();

export function archiveHtml(b, published) {
  const v = b.sp || {}, by = Object.hasOwn(GROUPS, v.arGroup) ? v.arGroup : 'Month', groups = archiveGroups(by), date = v.arDate !== false;
  const layout = v.arLayout === 'List' ? 'list' : v.arLayout === 'Drop down' ? 'dropdown' : 'index';
  const cls = `archive-block archive-layout-${layout}${(v.arColumns ?? 'true') === 'true' ? ' archive-columns' : ''}${date ? ' archive-dates' : ''}`;
  const style = `text-align:${['left', 'center', 'right'].includes(v.arAlign) ? v.arAlign : 'left'}`;
  const items = (posts, attrs = '') => `<ul class="archive-group-list"${attrs}>${posts.map((p) => `<li class="archive-item"><a class="archive-item-link">${esc(p.title)}</a>${date ? `<span class="archive-item-date-after">${esc(p.date)}</span>` : ''}</li>`).join('')}</ul>`;
  if (layout === 'dropdown') {
    const prompt = `Select ${by === 'Author' ? 'an' : 'a'} ${by.toLowerCase()}`;
    const opts = groups.map(([name, posts], i) => `<option value="${i}">${esc(name)}${v.arCount ? ` (${posts.length})` : ''}</option>`).join('');
    const select = `<select class="archive-select" aria-label="${prompt}"${published ? '' : ' tabindex="-1" style="pointer-events:none"'}><option value="" selected disabled>${prompt}</option>${opts}</select>`;
    const lists = published ? groups.map(([, posts], i) => items(posts, ` data-archive-group="${i}" hidden`)).join('') : '';
    return `<div class="${cls}" style="${style}">${select}${lists}</div>`;
  }
  const group = ([name, posts]) => `<li class="archive-group"><div class="archive-group-name"><a class="archive-group-name-link">${esc(name)}${v.arCount ? ` <span class="archive-group-count">${posts.length}</span>` : ''}</a></div>${layout === 'list' ? '' : items(posts)}</li>`;
  return `<div class="${cls}" style="${style}"><ul class="archive-groups">${groups.map(group).join('')}</ul></div>`;
}

// A published Drop down Archive: picking a group shows its posts under the box, the others hidden. Only the published page
// (page.html, exportPage) runs this; the canvas writes no posts.
export function bindArchivePicker(doc) {
  const win = doc.defaultView;
  if (win.__archivePicker) return;
  win.__archivePicker = true;
  doc.addEventListener('change', (e) => {
    const sel = e.target.closest?.('.archive-layout-dropdown .archive-select');
    if (!sel) return;
    for (const ul of sel.parentElement.querySelectorAll(':scope > .archive-group-list')) ul.hidden = ul.dataset.archiveGroup !== sel.value;
  });
}
export const ARCHIVE_PICKER_SCRIPT = `(${bindArchivePicker})(document);`;
