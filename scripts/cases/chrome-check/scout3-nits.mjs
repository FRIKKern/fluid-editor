import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const click = (selector) => browser(S, 'click', selector);
  const press = (key) => browser(S, 'press', key);
  const ready = () => waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
  const panel = '#block-panel';
  const section = '#add-section-panel';
  const opener = '#section-chrome [data-sc="add-section-below"]';
  const category = section + ' [data-as-cat="Services"]';
  const photo = panel + ' [data-pic-size]';
  const open = () => {
    goto(S, BASE + '/index.html?replay');
    ready();
    if (read('!!document.querySelector(".draft-bar")')) click('.draft-bar button:last-of-type');
  };
  const block = (type) => {
    read(`(() => {
      const layout = { area: [1, 2, 5, 8], z: 1, align: 'center', justify: 'center' };
      const m = structuredClone(fe.model), s = m.sections[0];
      s.blocks = [{ id: 'scout3', type: '${type}', label: 'Visit Contact', href: '/contact',
        empty: '${type}' === 'image', layout: { desktop: layout, mobile: layout } }];
      fe.load(m);
    })()`);
    waitFor(S, `() => !!document.querySelector('#site-frame').contentDocument.querySelector('[data-block-id="scout3"]')`);
    browser(S, 'frame', '#site-frame');
    try { browser(S, 'dblclick', '[data-block-id="scout3"]'); }
    finally { browser(S, 'frame', 'main'); }
    waitFor(S, `() => !document.querySelector('${panel}').hidden`);
  };
  const focus = () => read(`(() => {
    const el = document.activeElement, style = getComputedStyle(el);
    return { tab: el.dataset.btab, selected: el.getAttribute('aria-selected'), outline: style.outlineStyle, width: parseFloat(style.outlineWidth) };
  })()`);
  const ring = (f) => f.outline !== 'none' && f.width > 0;

  for (const width of [1440, 390]) {
    viewport(S, width, width === 390 ? 844 : 900);
    cleanStart(S, BASE);
    open();
    const row = (name, ok, detail) => add(`scout 3 ${width}: ${name}`, ok, JSON.stringify(detail));
    const shot = (name) => capture(`${name}-${width}`);
    block('button');
    const pointer = focus();
    row('double-click focuses Content without an outline', pointer.tab === 'Content' && pointer.selected === 'true' && !ring(pointer), pointer);
    const icon = read(`(() => {
      const svg = document.querySelector('${panel} .bp-link-url svg');
      return { glyph: svg?.querySelector('path')?.getAttribute('d'), hidden: svg?.getAttribute('aria-hidden'), width: svg?.getBoundingClientRect().width };
    })()`);
    row('the linked page card uses the link picker page icon', icon.glyph === 'M2 5.5 6.5 1H14v16H2z' && icon.hidden === 'true' && icon.width === 16, icon);
    shot('button-mouse-link');
    press('ArrowRight');
    const keyboard = focus();
    row('Right Arrow selects Design with visible keyboard focus', keyboard.tab === 'Design' && keyboard.selected === 'true' && ring(keyboard), keyboard);
    shot('button-keyboard');
    press('Escape');

    open();
    block('image');
    const upload = await read(`(async () => {
      const canvas = document.createElement('canvas');
      canvas.width = 640; canvas.height = 360;
      const ctx = canvas.getContext('2d'), fill = ctx.createLinearGradient(0, 0, 640, 360);
      fill.addColorStop(0, '#1d4791'); fill.addColorStop(0.5, '#c85475'); fill.addColorStop(1, '#f8b742');
      ctx.fillStyle = fill; ctx.fillRect(0, 0, 640, 360);
      const blob = await new Promise((r) => canvas.toBlob(r, 'image/png')), dt = new DataTransfer();
      dt.items.add(new File([blob], 'synthetic-gradient.png', { type: blob.type }));
      const input = document.querySelector('${panel} [data-image-file]');
      input.files = dt.files; input.dispatchEvent(new Event('change', { bubbles: true }));
      return blob.size;
    })()`);
    waitFor(S, `() => !!document.querySelector('${photo}')?.textContent`);
    const size = read(`document.querySelector('${photo}').textContent`);
    row('the uploaded picture labels the stored WebP size', upload > 0 && /640 x 360 · \d+ KB as WebP/.test(size), { size, upload });
    shot('image-webp');
    press('Escape');

    open();
    click('#site-styles-toggle');
    const anton = '[data-ss-pick="font"][data-v="anton"]';
    if (width === 390) {
      click('#site-styles [data-ss-view="Fonts"]');
      click('#site-styles [data-ss-view="FontPacks"]');
      browser(S, 'fill', '.ss-pf-q', 'Anton');
      click('#site-styles ' + anton);
      click('#site-styles [data-ss-back]');
      click('#site-styles [data-ss-back]');
    } else {
      click('#site-styles [data-ss-pop="Fonts"]');
      click('#ss-popover ' + anton);
    }
    const spacing = read(`(() => {
      const box = (q) => document.querySelector(q)?.getBoundingClientRect();
      const compare = box('[data-ss-compare]'), changes = box('[data-ss-changes]'), search = box('.ss-find');
      return { count: document.querySelector('[data-ss-changes]')?.textContent,
        afterCompare: changes?.top - compare?.bottom, beforeSearch: search?.top - changes?.bottom };
    })()`);
    row('the Changes link has an 8px gap below Compare and clears Search', spacing.count === 'Changes (1)' && spacing.afterCompare >= 8 && spacing.beforeSearch >= 0, spacing);
    shot('site-styles-changes');

    open();
    // The section controls can be shown by keyboard even if their section edge is offscreen.
    read(`(() => {
      const f = document.querySelector('#site-frame'), d = f.contentDocument;
      f.focus(); d.querySelector('.fe-block').focus();
    })()`);
    press('Alt+Shift+e');
    waitFor(S, `() => !!document.querySelector('${opener}')?.offsetWidth`);
    read(`document.querySelector('${opener}').focus()`);
    press('Enter');
    waitFor(S, `() => !document.querySelector('${section}').hidden`);
    const preview = () => read(`(() => {
      const dialog = document.querySelector('.as-dialog'), tile = dialog.querySelector('[data-as-template]');
      const box = tile?.getBoundingClientRect(), pane = tile?.closest('.as-templates').getBoundingClientRect(), bounds = dialog.getBoundingClientRect();
      const hit = box && tile.contains(document.elementFromPoint(box.left + box.width / 2, box.top + Math.min(24, box.height / 2)));
      return { visible: !!hit && box.left >= Math.max(bounds.left, pane.left) && box.right <= Math.min(bounds.right, pane.right),
        category: dialog.querySelector('[aria-current="true"]')?.dataset.asCat, focused: document.activeElement === tile,
        focusVisible: !!tile?.matches(':focus-visible') };
    })()`);
    click(category);
    const picked = preview();
    row('choosing Services shows its first template in view', picked.category === 'Services' && picked.visible, picked);
    shot('section-category');
    read(`document.querySelector('${category}').focus()`);
    press('Enter');
    const keys = preview();
    if (width === 390) {
      row('Enter on a narrow category focuses its first visible preview', keys.category === 'Services' && keys.visible && keys.focused && keys.focusVisible, keys);
      shot('section-keyboard');
    }
    press('Escape');
    const closed = read(`({ closed: document.querySelector('${section}').hidden, returned: document.activeElement.matches('${opener}') })`);
    row('Escape from the section picker returns focus to Add Section', closed.closed && closed.returned, closed);
  }
  viewport(S, 1600, 1000);
};
