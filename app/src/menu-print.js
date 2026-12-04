// A Menu block's Print Button (ours, a restaurant site's common ask; not read on the oracle): on, the published menu shows a
// small Print menu button under its names, or above the items when it has one menu. A press marks the page for that block
// (body data-print-menu) and prints; the block's own <style> then limits the print to it: every menu one after another under
// its name, the site title on top, black on white, no break inside an item. Ctrl+P alone prints the whole page as before.
// The switch sits in the Menu's Design tab (standin-panels.js); menuHtml (standin-tiles.js) writes the button and its rules,
// so Preview, page.html and Export carry them with no page script. The canvas draws the button greyed and inert.
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The block id as it may sit in a selector and a quoted script string.
const key = (id) => String(id).replace(/[^\w-]/g, '');
export const printOn = (v) => v?.mnPrint === true;
// The panel's row, from its own toggle kind.
export const printRows = ({ toggle }) => [toggle('mnPrint', 'Print Button')];
// The press: the site title onto the block for its heading, the mark on the body, print, the mark off after.
// On the canvas (is-off) it waits for Preview.
const script = (k) => `var d=document.body;if(this.classList.contains('is-off')&&!d.classList.contains('is-preview'))return;var t=document.querySelector('.header-title'),m=this.closest('.menu-block');`
  + `if(m)m.setAttribute('data-print-title',t?t.textContent.trim():document.title);d.setAttribute('data-print-menu','${k}');`
  + `var f=function(){d.removeAttribute('data-print-menu');removeEventListener('afterprint',f)};addEventListener('afterprint',f);print()`;
// The button, named after the block's first menu; published: pressable, else greyed and out of the tab order till Preview.
export function printButtonHtml(b, menus, published = true) {
  const name = menus?.[0]?.title ? `Print the ${menus[0].title} menu` : 'Print the menu';
  const act = `${published ? '' : ' tabindex="-1"'} onclick="${esc(script(key(b.id)))}"`;
  return `<div class="menu-print"><button type="button" class="menu-print-button${published ? '' : ' is-off'}" aria-label="${esc(name)}"${act}>Print menu</button></div>`;
}
// A menu's name as its print heading, hidden on screen.
export const printNameHtml = (m) => (m.title ? `<h2 class="menu-print-name">${esc(m.title)}</h2>` : '');
// Screen: the small button, the names hidden. Print, marked for this block: everything off but the block and what holds it,
// those set plain so the block starts the page and runs on; in it every menu, its name, no button or tabs, black on white.
export function printCss(id) {
  const k = key(id), on = `body[data-print-menu="${k}"]`, blk = `[id="block-${k}"]`;
  return '.menu-print{margin:0 0 16px;text-align:center}.menu-print-button{padding:6px 14px;border:1px solid currentColor;border-radius:300px;background:none;color:inherit;font:inherit;font-size:13px;cursor:pointer}'
    + '.menu-print-button.is-off{opacity:.4;cursor:default}.is-preview .menu-print-button.is-off{opacity:1;cursor:pointer}.menu-print-name{display:none}'
    + `@media print{${on} *:not(:has(${blk})):not(${blk}):not(${blk} *){display:none !important}`
    + `${on} :has(${blk}),${on} ${blk},${on} ${blk} .sqs-block-content{display:block !important;position:static !important;inset:auto !important;transform:none !important;width:auto !important;height:auto !important;min-height:0 !important;max-height:none !important;margin:0 !important;padding:0 !important;overflow:visible !important;border:0 !important;background:#fff !important;box-shadow:none !important}`
    + `${on} ${blk} *{color:#000 !important;background-color:transparent !important;box-shadow:none !important}`
    + `${on} ${blk} .menu-print,${on} ${blk} .menu-selects{display:none !important}`
    + `${on} ${blk} .menus>.menu,${on} ${blk} .menus>.menu[hidden]{display:block !important}${on} ${blk} .menus>.menu+.menu{margin-top:32px;break-before:auto}`
    + `${on} ${blk} .menu-block::before{content:attr(data-print-title);display:block;margin:0 0 24px;font-size:24pt;text-align:center}`
    + `${on} ${blk} .menu-print-name{display:block;margin:0 0 16px;font-size:20pt;break-after:avoid}`
    + `${on} ${blk} .menu-section-title{break-after:avoid}${on} ${blk} .menu-item{break-inside: avoid;page-break-inside: avoid}}`;
}
