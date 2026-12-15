// Archive: the site's posts grouped by month or year, as read (CAP-T12PRESS-B.json, CAP-ROWSARCHIVE.json, the same groups, items
// and boxes). Index: each group's name, then its items with their dates; Item date off takes the dates and closes the items up
// (22.4 apart to 11.2); Group count adds the count after the name (in brackets, inferred from its width). List: the names
// alone, in two columns 60 apart, or one with Columns off. Alignment aligns the text. In Index, Columns off makes the name an
// inline link, as read.
// CAP-T12ARCHIVEFMT2, both runs: the seven sample posts each have one tag. The named groups are
// in reverse order of first appearance for this sample. Their posts stay in Month order.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// The sample posts, in the order the Month groups read.
const POSTS = [
  { title: 'Aenean eu leo Quam', date: 'Jan  5, 2026', month: 'January 2026', author: 'Hope K.', category: 'Spotlight', tag: 'Playlist' },
  { title: 'Cursus Amet', date: 'Jan 28, 2026', month: 'January 2026', author: 'Pablo', category: 'Adventures', tag: 'Playlist' },
  { title: 'Pellentesque Risus Ridiculus', date: 'Feb 12, 2026', month: 'February 2026', author: 'Jonathan L.', category: 'Spotlight', tag: 'Things to Do' },
  { title: 'Porta', date: 'Apr 17, 2025', month: 'April 2025', author: 'Hope K.', category: 'Adventures', tag: 'Things to Do' },
  { title: 'Elit Condimentum', date: 'Apr 22, 2025', month: 'April 2025', author: 'Hope K.', category: 'Adventures', tag: 'Playlist' },
  { title: 'Etiam Ultricies', date: 'Sep 26, 2025', month: 'September 2025', author: 'Pablo', category: 'Adventures', tag: 'Playlist' },
  { title: 'Vulputate Commodo Ligula', date: 'Mar 11, 2024', month: 'March 2024', author: 'Jonathan L.', category: 'Spotlight', tag: 'Things to Do' },
];
const GROUPS = { Month: 'month', Year: 'year', Author: 'author', Category: 'category', Tag: 'tag' };
export function archiveGroups(by) {
  const key = Object.hasOwn(GROUPS, by) ? GROUPS[by] : 'month';
  const entries = [...Map.groupBy(POSTS, p => key === 'year' ? p.date.slice(-4) : p[key])];
  if (key === 'year') return entries.map(([name, posts]) => [name, posts.reverse()]);
  return key === 'month' ? entries : entries.reverse();
}

export function archiveHtml(b, published) {
  const v = b.sp || {}, groups = archiveGroups(v.arGroup), date = v.arDate !== false;
  const layout = v.arLayout === 'List' ? 'list' : v.arLayout === 'Drop down' ? 'dropdown' : 'index';
  const cls = `archive-block archive-layout-${layout}${(v.arColumns ?? 'true') === 'true' ? ' archive-columns' : ''}${date ? ' archive-dates' : ''}`;
  const style = `text-align:${['left', 'center', 'right'].includes(v.arAlign) ? v.arAlign : 'left'}`;
  const items = posts => `<ul class="archive-group-list">${posts.map((p) => `<li class="archive-item"><a class="archive-item-link">${esc(p.title)}</a>${date ? `<span class="archive-item-date-after">${esc(p.date)}</span>` : ''}</li>`).join('')}</ul>`;
  const count = posts => v.arCount ? ` <span class="archive-group-count">${posts.length}</span>` : '';
  if (layout === 'dropdown') {
    // The closed disclosure contains group names only. Keep the local post picker for Preview and published pages.
    const options = groups.map(([name, posts]) => `<li class="archive-group"><button type="button" class="archive-group-name-link"${published ? '' : ' disabled'}>${esc(name)}${count(posts)}</button><template>${items(posts)}</template></li>`).join('');
    return `<div class="${cls}" style="${style}"><details><summary${published ? '' : ' tabindex="-1"'}><span>Archive</span><span class="archive-icon" aria-hidden="true"></span></summary><ul class="archive-groups">${options}</ul></details><div class="archive-selection" aria-live="polite"></div></div>`;
  }
  const group = ([name, posts]) => `<li class="archive-group"><div class="archive-group-name"><a class="archive-group-name-link">${esc(name)}${count(posts)}</a></div>${layout === 'list' ? '' : items(posts)}</li>`;
  return `<div class="${cls}" style="${style}"><ul class="archive-groups">${groups.map(group).join('')}</ul></div>`;
}

// As before, picking a sample group shows just its posts. The capture stops at the closed disclosure.
export function bindArchivePicker(doc) {
  const win = doc.defaultView;
  if (win.__archivePicker) return;
  win.__archivePicker = true;
  doc.addEventListener('click', (e) => {
    const button = e.target.closest?.('.archive-layout-dropdown button.archive-group-name-link');
    if (!button || button.disabled) return;
    const details = button.closest('details');
    details.nextElementSibling.replaceChildren(button.nextElementSibling.content.cloneNode(true));
    details.open = false;
    details.querySelector('summary').focus();
  });
}
export const ARCHIVE_PICKER_SCRIPT = `(${bindArchivePicker})(document);`;
