// Edit Color Theme's overlay rows (theme-rows.js calls overlayRow for each changed row it does not draw itself):
// Galleries' Lightbox Background and Lightbox Icon, Image Block's Overlay Color, Image Block: Poster's colours and the Menu Overlay rows.
// The lightbox and image overlay take a variable on the theme's sections: the lightbox sits outside them, so
// lightbox.js copies the picture's values onto it. The Menu Overlay rows colour the header's open phone menu.
import { ROW_GROUPS } from './theme-rows-data.js';

// A row's index by its group, as names like 'Background' come back in later groups.
const inGroup = (group, name) => {
  let i = 0;
  for (const [g, rows] of ROW_GROUPS) { if (g === group) return rows.includes(name) ? i + rows.indexOf(name) : -1; i += rows.length; }
  return -1;
};
const VARS = { [inGroup('Galleries', 'Lightbox Background')]: '--lightbox-bg', [inGroup('Galleries', 'Lightbox Icon')]: '--lightbox-icon', [inGroup('Image Block', 'Overlay Color')]: '--image-overlay',
  // Image Block: Poster (image-layout-poster.js, site.css).
  [inGroup('Image Block: Poster', 'Title')]: '--poster-title', [inGroup('Image Block: Poster', 'Subtitle')]: '--poster-subtitle', [inGroup('Image Block: Poster', 'Image Overlay')]: '--poster-overlay', [inGroup('Image Block: Poster', 'Button Background')]: '--poster-button-bg', [inGroup('Image Block: Poster', 'Button Text')]: '--poster-button-ink' };
// [part of the open header, property]
const OPEN = '.is-collapsed.is-menu-open';
const MENU = { [inGroup('Menu Overlay', 'Background')]: ['', 'background'], [inGroup('Menu Overlay', 'Link Color')]: [' .header-nav-item', 'color'], [inGroup('Menu Overlay', 'Button Background')]: [' .header-action', 'background'], [inGroup('Menu Overlay', 'Button Text')]: [' .header-action', 'color'] };

// Row i at colour c: [declarations for the theme's sections, rules of its own]. head(part) names the theme's header.
export function overlayRow(i, c, head) {
  if (VARS[i]) return [` ${VARS[i]}: ${c};`, ''];
  if (MENU[i]) { const [part, prop] = MENU[i]; return ['', `${head(OPEN + part)} { ${prop}: ${c}; }\n`]; }
  return ['', ''];
}
