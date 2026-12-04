// ? on the published page, in Export HTML and in Preview (ours, the common ? help pattern; not on the oracle, 0005).
// Shift+/ outside a text field opens a small modal dialog, Keyboard shortcuts, listing the keys this page's blocks take,
// in groups, and only the groups of blocks the page has (each group's sel). Escape, the Close button or a press beside
// the sheet ends it and gives the focus back. The Video and Chart rows are the tables the page scripts sit beside
// (video-keys.js, chart-keys.js); the others name the keys of audio-block.js, lightbox.js and lightbox-zoom.js,
// menu-tabs.js and the accordion keys in render.js. It runs as source (code-copy.js appends it), so it names nothing outside itself.
import { VIDEO_KEY_ROWS } from './video-keys.js';
import { CHART_KEY_ROWS } from './chart-keys.js';

// A row's third entry, when there, is the selector it needs on the page.
export const PAGE_KEY_GROUPS = [
  { name: 'Page', rows: [['?', 'Show these keys'], ['Tab', 'Skip to content, first on the page'], ['/', 'Go to the search field', '.search-block .search-input'], ['Q', 'Show a QR code of this page']] },
  { name: 'Video', sel: '.native-video-player', rows: VIDEO_KEY_ROWS },
  { name: 'Audio', sel: '.audio-player', rows: [['Space', 'Play or pause'], ['Left and Right', 'Back or on 5 seconds'], ['Up and Down', 'Volume up or down'], ['Home and End', 'Go to the start or the end'], ['< and >', 'Slower or faster']] },
  { name: 'Lightbox', sel: '.image-lightbox', rows: [['Enter or Space', 'Open the focused picture'], ['Left and Right', 'Previous or next picture'], ['Home and End', 'First or last picture'], ['+ and -', 'Zoom in or out'], ['0', 'Fit the picture again'], ['F', 'Full screen on or off'], ['Escape', 'Close']] },
  { name: 'Charts', sel: '.fe-chart-plot', rows: CHART_KEY_ROWS },
  { name: 'Menus', sel: '.menu-block [role="tab"]', rows: [['Left and Right', 'Previous or next menu'], ['Home and End', 'First or last menu']] },
  { name: 'Accordions', sel: '.accordion-item__click-target', rows: [['Up and Down', 'Previous or next title'], ['Home and End', 'First or last title'], ['Alt+Shift+Down and Up', 'Open or close every item']] },
];

export function bindPageKeys(doc, groups) {
  const win = doc.defaultView;
  if (win.__pageKeys) return;
  win.__pageKeys = true;
  let box = null, back = null;
  const typing = (t) => t && (t.isContentEditable || t.closest?.('input, textarea, select, [contenteditable=""], [contenteditable="true"]'));
  const close = () => {
    if (!box) return;
    box.remove();
    box = null;
    if (back && back !== doc.body && back.isConnected) back.focus();
    back = null;
  };
  const el = (tag, css, text) => { const e = doc.createElement(tag); if (css) e.style.cssText = css; if (text) e.textContent = text; return e; };
  const open = () => {
    back = doc.activeElement;
    box = el('div', 'position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.5)');
    box.className = 'fe-page-keys';
    const sheet = el('div', 'position:relative;box-sizing:border-box;width:min(440px,calc(100vw - 32px));max-height:80vh;overflow:auto;padding:20px 24px;background:#fff;color:#111;font:14px/1.45 system-ui,sans-serif;border-radius:6px;box-shadow:0 8px 32px rgba(0,0,0,.3)');
    sheet.setAttribute('role', 'dialog');
    sheet.setAttribute('aria-modal', 'true');
    sheet.setAttribute('aria-labelledby', 'fe-page-keys-title');
    const h = el('h2', 'margin:0 0 8px;font-size:18px', 'Keyboard shortcuts');
    h.id = 'fe-page-keys-title';
    const x = el('button', 'position:absolute;top:12px;right:12px;font:inherit;padding:2px 8px;cursor:pointer', 'Close');
    x.type = 'button';
    x.addEventListener('click', close);
    sheet.append(h, x);
    for (const g of groups) {
      if (g.sel && !doc.querySelector(g.sel)) continue;
      const rows = g.rows.filter((r) => !r[2] || doc.querySelector(r[2]));
      if (!rows.length) continue;
      const sec = el('section', 'margin-top:12px');
      sec.dataset.group = g.name;
      const dl = el('dl', 'display:grid;grid-template-columns:max-content 1fr;gap:4px 16px;margin:4px 0 0');
      for (const [k, what] of rows) dl.append(el('dt', 'font-weight:600', k), el('dd', 'margin:0', what));
      sec.append(el('h3', 'margin:0;font-size:14px', g.name), dl);
      sheet.append(sec);
    }
    box.append(sheet);
    box.addEventListener('click', (e) => { if (e.target === box) close(); });
    doc.body.append(box);
    x.focus();
  };
  doc.addEventListener('keydown', (e) => {
    if (box) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); close(); }
      else if (e.key === 'Tab') { e.preventDefault(); box.querySelector('button').focus(); } // the Close button is its one stop
      return;
    }
    if (e.key !== '?' || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || typing(e.target)) return;
    e.preventDefault();
    open();
  }, true);
}
// The groups go in as JSON; < is escaped so no row can end the <script> it sits in.
export const PAGE_KEYS_SCRIPT = `(${bindPageKeys})(document, ${JSON.stringify(PAGE_KEY_GROUPS).replace(/</g, '\\u003c')});`;
