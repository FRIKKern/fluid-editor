// Show Names on a Social Links block (ours, not on the oracle): each icon is followed by its network's name, in a row
// or a column. The name is part of the link, so a press on the words opens the profile too; the link's aria-label stays.
// A phone with its own Social Links settings keeps its own switch, layout, size and alignment (T11.json, phone).
import { socialKind } from './social-networks.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// The paragraph font at the icon size's step, XS to XL.
export const SOCIAL_NAME_PX = { XS: 12, S: 14, M: 16, L: 18, XL: 20 };
const ITEMS = { left: 'flex-start', center: 'center', right: 'flex-end' };

// A known network by its name (LinkedIn, X), mail and phone as Email and Phone, any other site by its host.
export function socialName(url) {
  const k = socialKind(url);
  return !k ? 'URL' : k.net === 'email' ? 'Email' : k.net === 'phone' ? 'Phone' : k.aria;
}
export const socialNameHtml = (link) => `<span class="si-name">${esc(socialName(link.url))}</span>`;

// The outer box's classes, variables and phone attribute; m is the phone's look (socialLook). Off adds nothing.
export function socialNamesLook(b, m) {
  const desk = !!b.showNames, phone = b.socialMobile ? !!m.showNames : desk;
  if (!desk && !phone) return { on: false, cls: '', vars: '', attrs: '' };
  const layout = (l) => (l.socialLayout === 'column' ? 'column' : 'row');
  const vars = `;--si-name:${SOCIAL_NAME_PX[b.iconSize || 'S']}px;--si-col:${ITEMS[b.align || 'left']}`
    + (b.socialMobile ? `;--si-name-m:${SOCIAL_NAME_PX[m.iconSize || 'S']}px;--si-col-m:${ITEMS[m.align || 'left']}` : '');
  return {
    on: true,
    cls: desk ? ` social-names social-names-${layout(b)}` : '',
    vars,
    attrs: b.socialMobile ? ` data-m-names="${phone ? layout(m) : 'off'}"` : '',
  };
}

// The Design tab's rows: the switch and, with it on, Layout. seg and group are the tab's own segment helpers.
export function socialNamesRows(c, seg, group) {
  const sw = `<div class="sp-row"><span class="sp-label">Show Names</span><label class="sp-switch"><input type="checkbox" aria-label="Show Names" data-soc-names${c.showNames ? ' checked' : ''}><span aria-hidden="true"></span></label></div>`;
  if (!c.showNames) return sw;
  const cur = c.socialLayout === 'column' ? 'column' : 'row';
  return `${sw}<div class="bp-soccap">Layout</div>${group(2, 'Layout', [['Row', 'row'], ['Column', 'column']].map(([l, v]) => seg('socialLayout', v, cur === v, l)).join(''))}`;
}
