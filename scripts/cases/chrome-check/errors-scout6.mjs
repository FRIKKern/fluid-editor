// Scout 6 slice 7 (ours, none read on the oracle), at 1440 and 390 wide: a failure the author caused or must act on shows
// on screen, not only in the hidden inspector's Activity log (fail-line.js).
// - Save with the browser's storage full (Storage.setItem stubbed to throw QuotaExceededError): a [role=alert] line at the
//   canvas's foot says "Couldn't save: this browser's storage is full. …" and what to do; it reads at 4.5:1 or more (and the
//   same under prefers-color-scheme: dark, the shell being light only), fits the window, and the focus stays on Save.
//   Its Dismiss is a Tab stop (Shift+Tab out, Tab back), and Enter on it hides the line and gives the focus back.
// - A non-picture file picked for an Image (Add an Image in the Block Editor): the line says "Couldn't use that file: it
//   is not a picture. …", the focus where it was; after a press, a picture taken hides it (the next action went through).
import { BASE } from '../../lib/base.mjs';
import { cdp } from '../../lib/cmux.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const press = (key) => browser(S, 'press', key);
  const panel = '#block-panel';
  const open = () => {
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (read('!!document.querySelector(".draft-bar")')) browser(S, 'click', '.draft-bar button:last-of-type');
  };
  // The line as the author sees it: shown, its role, its words, its ratio on its own background, inside the window, and
  // where the focus is.
  const LOOK = `(() => {
    const lum = (c) => { const [r, g, b] = c.match(/[\\d.]+/g).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
    const el = document.querySelector('.fail-line'), a = document.activeElement;
    const focus = a?.id || a?.dataset?.btab || a?.className || a?.tagName || null;
    if (!el || el.hidden || !el.getClientRects().length) return { shown: false, focus, inLine: !!el?.contains(a) };
    const t = el.querySelector('.fail-line-text'), btn = el.querySelector('button'), r = el.getBoundingClientRect(), cs = getComputedStyle(t);
    return { shown: true, role: el.getAttribute('role'), words: t.textContent, ratio: ratio(cs.color, getComputedStyle(el).backgroundColor), btnRatio: ratio(getComputedStyle(btn).color, getComputedStyle(btn).backgroundColor),
      fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight && t.scrollWidth <= t.clientWidth + 1, box: [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)],
      btnH: Math.round(btn.getBoundingClientRect().height), focus, inLine: el.contains(a) };
  })()`;
  const look = () => read(LOOK);
  const good = (l, words) => l.shown && l.role === 'alert' && words.test(l.words) && l.ratio >= 4.5 && l.btnRatio >= 4.5 && l.fits && l.btnH >= 24;

  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `errors scout 6 ${w}`, shot = (name) => capture(`${name}-${w}`);
    viewport(S, w, h);
    cleanStart(S, BASE);
    open();

    // Save with the storage full: an edit (the first section's first block goes), every Storage write throws, Save pressed.
    read(`(() => { const m = structuredClone(fe.model); m.sections[0].blocks = m.sections[0].blocks.slice(1); fe.load(m); fe.select(null); return 1; })()`);
    await pause(300);
    read(`(() => { const q = () => { throw new DOMException('The quota has been exceeded.', 'QuotaExceededError'); }; Storage.prototype.setItem = q;
      try { document.getElementById('site-frame').contentWindow.Storage.prototype.setItem = q; } catch {} return 1; })()`);
    browser(S, 'click', '#save');
    try { waitFor(S, `() => !!document.querySelector('.fail-line:not([hidden])') || /storage is full/.test(document.querySelector('#panel .log')?.textContent || '')`, 15); } catch {}
    await pause(300);
    const full = look();
    add(`${N}: Save with the storage full says so on screen, role=alert, 4.5:1, inside the window`,
      good(full, /^Couldn't save: this browser's storage is full\. Download the page file in Export to keep your work\.$/), JSON.stringify(full));
    add(`${N}: the storage-full line leaves the focus on Save`, full.shown && full.focus === 'save' && !full.inLine, JSON.stringify(full));
    // The shell is light only: under prefers-color-scheme: dark the line keeps its colours and its ratio.
    const dark = JSON.parse(cdp(S, { op: 'media', features: [{ name: 'prefers-color-scheme', value: 'dark' }], js: LOOK }));
    add(`${N}: the storage-full line reads at 4.5:1 under prefers-color-scheme: dark too`, good(dark, /^Couldn't save/) && dark.ratio === full.ratio, JSON.stringify({ dark: dark.ratio, light: full.ratio }));
    shot('save-full');

    // By keys: Dismiss is a Tab stop (Shift+Tab leaves it, Tab comes back), Enter hides the line and the focus goes back.
    // With no line (main before this), the row fails and the walk goes on.
    const keys = { line: full.shown };
    if (full.shown) {
      read(`document.querySelector('.fail-line button').focus()`);
      press('Shift+Tab');
      await pause(100);
      keys.before = read(`document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName`);
      press('Tab');
      await pause(100);
      keys.reached = read(`!!document.activeElement?.matches?.('.fail-line button') && document.activeElement.matches(':focus-visible') && getComputedStyle(document.activeElement).outlineStyle !== 'none'`);
      press('Enter');
      await pause(150);
      keys.after = look().shown;
      keys.back = read(`document.activeElement?.id || document.activeElement?.className || document.activeElement?.tagName`);
    }
    add(`${N}: Dismiss is reached by Tab with a ring, Enter hides the line and gives the focus back`,
      keys.line && keys.reached && keys.after === false && keys.back === keys.before && keys.back !== 'BODY', JSON.stringify(keys));

    // A non-picture file for an Image: the Block Editor's Add an Image takes a .txt.
    open();
    read(`(() => { const layout = { area: [1, 2, 5, 8], z: 1, align: 'center', justify: 'center' }, m = structuredClone(fe.model);
      m.sections[0].blocks = [{ id: 'errpic', type: 'image', empty: true, alt: '', layout: { desktop: layout, mobile: layout } }]; fe.load(m); return 1; })()`);
    waitFor(S, `() => !!document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="errpic"]')`);
    browser(S, 'frame', '#site-frame');
    try { browser(S, 'dblclick', '[data-block-id="errpic"]'); } finally { browser(S, 'frame', 'main'); }
    waitFor(S, `() => !document.querySelector('${panel}').hidden && !!document.querySelector('${panel} [data-image-file]')`);
    const was = read(`document.activeElement?.id || document.activeElement?.dataset?.btab || document.activeElement?.className || document.activeElement?.tagName`);
    read(`(() => { const dt = new DataTransfer(); dt.items.add(new File(['synthetic text, not a picture'], 'notes.txt', { type: 'text/plain' }));
      const input = document.querySelector('${panel} [data-image-file]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
    try { waitFor(S, `() => !!document.querySelector('.fail-line:not([hidden])') || /not a picture/.test(document.querySelector('#panel .log')?.textContent || '')`, 15); } catch {}
    await pause(300);
    const pic = look();
    add(`${N}: a non-picture file for an Image says so on screen, role=alert, 4.5:1, inside the window`,
      good(pic, /^Couldn't use that file: it is not a picture\. Pick a picture file, such as a JPEG or PNG\.$/), JSON.stringify(pic));
    add(`${N}: the not-a-picture line leaves the focus where it was`, pic.shown && pic.focus === was && !pic.inLine, JSON.stringify({ was, now: pic.focus }));
    shot('not-a-picture');

    // The next action that goes through hides it: a press in the Block Editor, then a picture taken.
    browser(S, 'click', `${panel} [data-btab="Content"]`);
    read(`(async () => { const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.fillStyle = '#1d4791'; g.fillRect(0, 0, 64, 36);
      const blob = await new Promise((r) => c.toBlob(r, 'image/png')), dt = new DataTransfer(); dt.items.add(new File([blob], 'synthetic.png', { type: 'image/png' }));
      const input = document.querySelector('${panel} [data-image-file]'); input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true })); return 1; })()`);
    try { waitFor(S, `() => !fe.model.sections[0].blocks[0].empty`, 15); } catch {}
    await pause(300);
    const took = look();
    add(`${N}: a picture taken after it hides the line`, pic.shown && !took.shown && read(`!fe.model.sections[0].blocks[0].empty`), JSON.stringify({ before: pic.shown, after: took.shown }));
    press('Escape');
  }
};
