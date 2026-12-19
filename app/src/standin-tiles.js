// What the plain stand-in tiles draw inside (T12): the content the oracle's block shows, by its panel's values (b.sp, kept by
// standin-panels.js), as its leaf boxes read before and after each press (CAP-T12PRESS-A.json to -E.json, CAP-ROWSPRODUCT.json).
// Menu, Archive and Summary size to their content. Pictures are ours (O2).
import { audioHtml } from './audio-block.js';
import { imageShapeById } from './image-shapes.js';
import { summaryHtml } from './summary-tile.js';
import { archiveHtml } from './archive-tile.js';
import { pageLinkHtml } from './page-link.js';
import { leaderClass, leaderHead } from './menu-leaders.js';
import { printOn, printButtonHtml, printNameHtml, printCss } from './menu-print.js';
import { checkoutOf, buyRowHtml } from './product-buy.js';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const on = (v, key, def) => (v[key] ?? def) !== false;

// Product: an empty image at the Ratio's aspect, its title, price, description and add-to-cart row, each by its Elements switch.
// Read at 6 columns (341.7 wide, CAP-T12PRESS-A.json and CAP-ROWSPRODUCT.json) and 3 (165.3, CAP-T12PRESS-E.json):
// Original draws the empty image 3:2 and 1:1 square (read in both runs); the other ratios take their names (inferred).
// The description's text past its first 60 letters is not read: ours draws those 60.
// Block Alignment sets the details' text-align; the title, as wide as its words, moves with it (CAP-ROWSPRODUCT.json).
const PRODUCT_RATIO = { '1:1': '1 / 1', '3:2': '3 / 2', '2:3': '2 / 3', '4:3': '4 / 3', '3:4': '3 / 4', '16:9': '16 / 9', Original: '3 / 2' };
const PLUS = '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d="M8 2v12M2 8h12" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
const MINUS = '<svg viewBox="0 0 17 17" width="17" height="17" aria-hidden="true"><path d="M2.3 8.5h13.1" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
const PLUS17 = '<svg viewBox="0 0 17 17" width="17" height="17" aria-hidden="true"><path d="M8.5 2.3v12.4M2.3 8.5h12.4" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>';
// The Design tab's Shape clips the image with the Image block's 1 by 1 paths, stretched to the Ratio's box (the drawing is ours:
// what a pick does is not read). Rectangle takes its Corner: one radius, or each corner's own (TL TR BR BL).
const px = (r) => { const n = parseFloat(r); return n > 0 ? `${+n.toFixed(2)}px` : '0'; };
function productShape(b, v) {
  const id = v.pdShape ?? 'rectangle';
  if (id === 'rectangle') {
    const r = v.pdCorner === 'each' ? ['TL', 'TR', 'BR', 'BL'].map((k) => px(v[`pdRadius${k}`])).join(' ') : px(v.pdRadius);
    return { style: /[1-9]/.test(r) ? `border-radius:${r};` : '', def: '' };
  }
  const shape = imageShapeById(id);
  if (shape.id !== id) return { style: '', def: '' };
  const cid = `fe-product-clip-${esc(b.id)}`;
  return { style: `clip-path:url(#${cid});`, def: `<svg class="fe-product-clip" width="0" height="0" aria-hidden="true"><clipPath id="${cid}" clipPathUnits="objectBoundingBox"><path d="${shape.d}"/></clipPath></svg>` };
}
function productHtml(b, published) {
  const v = b.sp || {}, shape = productShape(b, v);
  const image = on(v, 'pdImage', true) ? `<div class="product-image" style="aspect-ratio:${PRODUCT_RATIO[v.pdRatio] || PRODUCT_RATIO.Original};${shape.style}"><div class="product-add"><span class="product-add-icon">${PLUS}</span><span class="product-add-text">Add a product</span></div></div>${shape.def}` : '';
  const title = on(v, 'pdTitle', true) ? '<div class="product-title">Product Name</div>' : '';
  const price = on(v, 'pdPrice', true) ? '<div class="product-price">NOK&nbsp;25.00</div>' : '';
  const desc = v.pdDesc ? '<div class="product-excerpt"><p>Designed for ease, this solution offers reliable performance</p></div>' : '';
  // A good Checkout Link turns the row into the quantity and a Buy now link (product-buy.js); the canvas keeps it inert.
  const cart = v.pdCart && checkoutOf(v)?.url ? buyRowHtml(b, v, !!published, { minus: MINUS, plus: PLUS17 }) : v.pdCart ? `<div class="product-cart"><div class="product-quantity"><div class="product-quantity-row"><button type="button" class="decrease-button" tabindex="-1" aria-label="Decrease">${MINUS}</button><input value="1" aria-label="Quantity" tabindex="-1" readonly><button type="button" class="increase-button" tabindex="-1" aria-label="Increase">${PLUS17}</button></div></div><button type="button" class="sqs-add-to-cart-button" tabindex="-1"><span class="add-to-cart-text">Add to cart</span></button></div>` : '';
  const align = v.pdAlign === 'center' || v.pdAlign === 'right' ? ` style="text-align:${v.pdAlign}"` : '';
  return `<div class="product-block">${image}<div class="productDetails"${align}>${title}${price}${desc}${cart}</div></div>`;
}

// Menu: its text as menus, sections and items (the Formatting Help's patterns), read on the default text (CAP-T12PANELS-B.json,
// CAP-T12READS-E.json, CAP-T12PRESS-C.json, the same boxes) and on a typed one with a single menu (CAP-T12PRESS-C.json): two or
// more menus put their names above, the first one shown; one menu has none (one read). Multi-Column flows the items down two
// columns; Centered stacks them, the price under the description (CAP-T12PRESS-C.json and CAP-ROWSMENU.json, the same steps of
// 131.7 an item). The Currency Symbol changes the sign alone.
// Formatting Help (CAP-T12READS-E): the line directly under a heading can describe it, and + starts an option.
// Keep compact items (name followed immediately by a price or description) working without a blank after the heading.
// CAP-T12MENUFMT3-PREDICTED supplies examples only. The extra spacing and handling of long prices are inferred.
export const menuHeadingDescription = (lines, i) => /^(=+|-+)$/.test(lines[i - 1]?.trim()) && !lines[i + 1]?.trim();
export const CURRENCY = { '$ Dollar': '$', '€ Euro': '€', '£ Pound': '£', '¥ Yen': '¥' };
export function menuParse(text) {
  const lines = String(text).split('\n').map((l) => l.trim()), menus = [];
  let menu = null, section = null, item = null;
  const need = () => { if (!menu) menus.push(menu = { title: '', sections: [] }); if (!section) menu.sections.push(section = { title: '', items: [] }); };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i], next = lines[i + 1] || '';
    if (!l) { item = null; continue; }
    if (/^=+$/.test(next)) { menus.push(menu = { title: l, sections: [] }); section = item = null; i++; continue; }
    if (/^-+$/.test(next)) { if (!menu) menus.push(menu = { title: '', sections: [] }); menu.sections.push(section = { title: l, items: [] }); item = null; i++; continue; }
    if (!item && (section || menu) && menuHeadingDescription(lines, i)) {
      (section || menu).description = l;
      continue;
    }
    need();
    if (!item) section.items.push(item = { title: l, desc: [], price: null, options: [] });
    else if (/^\+\s*\S/.test(l)) item.options.push(l);
    else if (/^\$/.test(l) && item.price == null) item.price = l.slice(1);
    else item.desc.push(l);
  }
  return menus;
}
function menuHtml(b, published) {
  const v = b.sp || {}, menus = menuParse(v.mnText ?? MENU_TEXT), sign = `<span class="currency-sign">${esc(Object.hasOwn(CURRENCY, v.mnCurrency) ? CURRENCY[v.mnCurrency] : '$')}</span>`;
  // A name seen before takes -2, -3 (Lunch, lunch!, Lunch: block-<block>-lunch, -lunch-2, -lunch-3), so each has its own address.
  // Each name's next number is kept, so many menus of one name do not try every number again: the ids are as before.
  const used = new Set(), next = new Map(), ids = menus.map((m, i) => {
    const base = `block-${b.id}-${String(m.title).toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '') || i + 1}`;
    let id = base;
    if (used.has(id)) {
      let n = next.get(base) ?? 2;
      while (used.has(id = `${base}-${n}`)) n++;
      next.set(base, n + 1);
    }
    used.add(id);
    return id;
  });
  // Each menu's id, menu-<block>-<n>, links it to its name both ways (aria-controls, aria-labelledby: menu-tabs.js).
  const named = menus.length > 1, panelId = (i) => esc(`menu-${b.id}-${i + 1}`);
  const tabs = named ? `<div class="menu-selects">${menus.map((m, i) => `<label class="menu-select-labels${i ? '' : ' is-on'}" id="${esc(ids[i])}">${esc(m.title)}</label>`).join(' ')}</div>` : '';
  // Price Leaders on: a priced item's name, leader and price share a row (menu-leaders.js).
  const money = text => esc(text).replace(/\$(?=\s*\d)/g, () => sign);
  const item = (it) => {
    const title = `<div class="menu-item-title">${esc(it.title)}</div>`;
    const desc = it.desc.length ? `<div class="menu-item-description">${it.desc.map(esc).join('<br>')}</div>` : '';
    const price = it.price != null ? `<div class="menu-item-price-bottom">${sign}${money(it.price)}</div>` : '';
    const head = leaderHead(v, title, price);
    const options = it.options.map(line => `<div class="menu-item-option">${money(line)}</div>`).join('');
    const wide = !head && it.price?.length > 4;
    return `<div class="menu-item${wide ? ' menu-wide-price' : ''}">${head ? head + desc : title + desc + price}${options}</div>`;
  };
  const description = (part, cls) => part.description ? `<div class="${cls}-description">${esc(part.description)}</div>` : '';
  const sections = (m) => description(m, 'menu') + m.sections.map((s) => `<div class="menu-section">${s.title ? `<div class="menu-section-title">${esc(s.title)}</div>` : ''}${description(s, 'menu-section')}<div class="menu-items">${s.items.map(item).join('')}</div></div>`).join('');
  // Each name's id, block-<block>-<name slugged>, is the address that opens the page at that menu (menu-tabs.js).
  // The canvas shows the first menu alone, as read; every menu is written, the others hidden, for its names to switch
  // between on the published page and in Preview (menu-tabs.js, preview-scripts.js).
  const all = menus.length ? menus : [{ sections: [] }];
  // Print Button on: the button under the names and its print rules, each menu's name as its print heading (menu-print.js).
  const pr = printOn(v), button = pr ? `${printButtonHtml(b, menus, !!published)}<style>${printCss(b.id)}</style>` : '';
  return `<div class="menu-block menu-layout-${(v.mnLayout ?? 'Multi-Column') === 'Centered' ? 'centered' : 'columns'}${leaderClass(v)}">${tabs}${button}<div class="menus">${all.map((m, i) => `<div class="menu"${named ? ` id="${panelId(i)}"` : ''}${i ? ' hidden' : ''}>${pr ? printNameHtml(m) : ''}${sections(m)}</div>`).join('')}</div></div>`;
}
// The default text, as the panel's box holds it (CAP-ROWSMENU.json).
export const MENU_TEXT = 'MEALS\n=========\n\nSandwiches\n----------\n\nLE PAYSAN\nSmoked Turkey, Brie & apple chutney\n$14\n\nSOHO MEDITERRANEAN SANDWICH\nHummus, grilled vegetables & halloumi cheese\n$15\n\nSTEAK SANDWICH\nSteak w/ onions, bacon & cheddar\n$18\n\n\nPasta\n------\n\nGRAMIGNA\nmacaroni, pork sausage, swiss chard, black pepper\n$20\n\nGARGANELLI\npasta quills, cream, peas, truffle butter, prosciutto\n$22\n\nSPALLINA\ndouble ravioli, squacquerone cheese, rabbit, porcini\n$24\n\n\nDRINKS\n=========\n\nWine\n----\n\nSauvignon Blanc, Kim Crawford, Imalborough\n$12.00 glass /  $45.00 bottle\n\nMeursault, Mat Rot, Burgundy, France\n$13 glass / $80 bottle';

// Archive: archive-tile.js.

// Search Field: its input, full width and 51 high, placeholder Search at 16px (CAP-T12PRESS-D.json, CAP-ROWSSEARCHFIELD.json).
// Theme Light turns the block's class to color-light and the input's text rgb(247, 247, 247) from rgb(0, 0, 0). Search specific
// page and Quick preview change nothing on the block: not drawn. Quick preview (on unless sfPreview is false) is data-preview
// on the block; published and in Preview, typing lists the matches in a dropdown under the box (search-preview.js).
// Published, the box takes typing and finds words on its page (ours, search-find.js), saying what it found in a polite
// status line under it; the canvas keeps it inert.
function searchHtml(b, published) {
  const light = (b.sp || {}).sfTheme === 'light', preview = ` data-preview="${(b.sp || {}).sfPreview !== false}"`;
  const input = published ? '<input type="search" class="search-input" placeholder="Search" aria-label="Search"><div class="search-status" role="status" aria-live="polite"></div>' : '<input type="search" class="search-input" placeholder="Search" aria-label="Search" tabindex="-1" readonly>';
  return `<div class="search-block ${light ? 'color-light' : 'color-dark'}"${preview}>${input}</div>`;
}

const TILES = { Summary: ['sqs-block-summary-v2 summary-block-tile', summaryHtml], Product: ['sqs-block-product product-block-tile', productHtml], Menu: ['sqs-block-menu menu-block-tile', menuHtml], Archive: ['sqs-block-archive archive-block-tile', archiveHtml], 'Search Field': ['sqs-block-search search-block-tile', searchHtml], Audio: ['sqs-block-audio audio-block-tile', audioHtml], 'Page Link': ['sqs-block-page-link page-link-block-tile', pageLinkHtml] };
// A plain stand-in that draws its content: a Shape with the Add Block menu's name and no content type of its own. A Page Link
// draws once its dialog has given it a page (page-link.js); till then it stays the grey stand-in.
export const tileOf = (b) => (b.type === 'shape' && !b.standin && Object.hasOwn(TILES, b.label) && (b.label !== 'Page Link' || b.linkPage) ? b.label : null);
// phone: the height the oracle's block draws on a phone, where it has one (render.js PHONE_HEIGHTS). published: page.html or
// Export (render.js liveView off), where a Menu writes every menu. model: the page
// the tile is on (a Page Link's words follow its language).
// An Audio with no file publishes its block's box and nothing in it, as an empty Video does (scout 9: a greyed player that
// played nothing still took a Tab stop named 'Audio'). The editor's canvas and Preview keep the player to fill in.
const emptyAudio = (b, published) => published && b.label === 'Audio' && !(b.sp || {}).auSrc;
export const tileHtml = (b, phone, published, model) => { const [cls, draw] = TILES[b.label]; return `<div class="sqs-block fe-drawn-tile ${cls}" data-block-type="1337" id="block-${esc(b.id)}"${phone ? ` style="--phone-h:${Number(phone)}px"` : ''}><div class="sqs-block-content">${emptyAudio(b, published) ? '' : draw(b, published, model)}</div></div>`; };
