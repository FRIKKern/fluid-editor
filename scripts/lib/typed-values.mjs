// Scout 9's typed values and keys (ours, not read on the oracle), by real key presses at 1440 and 390:
//   sectionRows  (section-check): Enter and Tab in Embed URL and Map Address keep the focus in the panel (slice 2); Row Count
//                refuses -5, an empty box and "1,5" with words, shows the section's count again and keeps the focus (slices 8, 9).
//   siteStylesRows (site-styles-check): Page Width 99999 and "abc" say what became of them (slice 12); Site Margin "2,5" is 2.5
//                (slice 9); Custom CSS names an unknown property and a value the browser drops, with the line (slice 7).
// Each row also asks that the words under a box cover no control and sit inside the window. shot(name), when given, takes a
// screenshot after each key step (evidence runs; the checks pass none).
const SIZES = [[1440, 900], [390, 844]];
const at = (area) => ({ desktop: { area, z: 1, justify: 'center', align: 'center' }, mobile: { area, z: 1, justify: 'center', align: 'center' } });
const page = { version: 1, title: 'Typed', sections: [{ id: 's0', theme: '', height: 'small', valign: 'top', gap: 11, rowGap: 11, rows: { desktop: 14, mobile: 14 }, blocks: [
  { id: 'em', type: 'embed', layout: at([1, 2, 7, 8]) },
  { id: 'mp', type: 'map', layout: at([7, 2, 15, 8]) }, // rows 7 to 14: Row Count's least is 14
  { id: 'sh', type: 'shape', label: 'sh', fill: '#ccc', layout: at([1, 9, 14, 13]) },
] }] };
// Where the focus is, and the words under a box: their text, whether they are inside the window, and the controls they cover.
const READ = (panel) => `(() => { const a = document.activeElement, P = document.querySelector('${panel}'), say = P?.querySelector('.typed-say');
  const r = say?.getBoundingClientRect(), hit = (q) => r && q.width && q.height && q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top;
  const covers = say ? [...P.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')].filter((c) => hit(c.getBoundingClientRect())).map((c) => c.getAttribute('aria-label') || c.textContent.trim() || c.tagName) : [];
  return JSON.stringify({ focus: a === document.body ? 'BODY' : (a?.dataset?.content || a?.dataset?.act || a?.dataset?.ssSet || a?.getAttribute('aria-label') || a?.tagName), inPanel: !!P?.contains(a),
    value: a?.value ?? null, say: say?.textContent ?? null, inside: !r || (r.left >= 0 && r.right <= innerWidth && r.width > 0), covers, described: !!say && a?.getAttribute('aria-describedby') === say.id }); })()`;

export async function sectionRows({ S, evalJs, goto, viewport, pause, browser, cleanStart, BASE, shot = () => {} }) {
  const rows = [], add = (name, ok, detail) => rows.push({ name, ok: !!ok, detail });
  for (const [w, h] of SIZES) {
    const N = `${w}`;
    viewport(S, w, h); cleanStart(S, BASE); goto(S, `${BASE}/index.html?replay`); await pause(2500);
    evalJs(S, `(() => { fe.load(${JSON.stringify(page)}); return '1'; })()`); await pause(300);
    const openBlock = async (bid) => {
      evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); fe.select('s0', '${bid}'); return '1'; })()`); await pause(200);
      evalJs(S, `(() => { document.querySelector('#block-toolbar button[data-tb="edit"]').click(); return '1'; })()`); await pause(400);
    };
    const read = () => evalJs(S, READ('#block-panel'));
    // Embed URL: Enter keeps the focus in the field; Tab goes on to a control in the panel, never <body>.
    await openBlock('em');
    browser(S, 'fill', '#block-panel input[data-content="embedUrl"]', 'https://example.com/one'); browser(S, 'press', 'Enter'); await pause(300);
    await shot(`${N}-s2-embed-enter`); const e1 = read(), stored1 = evalJs(S, `(() => fe.model.sections[0].blocks.find((b) => b.id === 'em')?.embedUrl || '')()`);
    add(`${N}: Embed URL + Enter keeps the focus in Embed URL`, stored1 === 'https://example.com/one' && e1.focus === 'embedUrl' && e1.inPanel, JSON.stringify({ stored1, e1 }));
    browser(S, 'fill', '#block-panel input[data-content="embedUrl"]', 'https://example.com/two'); browser(S, 'press', 'Tab'); await pause(300);
    await shot(`${N}-s2-embed-tab`); const e2 = read(), stored2 = evalJs(S, `(() => fe.model.sections[0].blocks.find((b) => b.id === 'em')?.embedUrl || '')()`);
    add(`${N}: Embed URL + Tab moves the focus on in the panel`, stored2 === 'https://example.com/two' && e2.focus !== 'BODY' && e2.focus !== 'embedUrl' && e2.inPanel, JSON.stringify({ stored2, e2 }));
    // Map Address: the same, and Tab lands on the field after it.
    await openBlock('mp');
    browser(S, 'fill', '#block-panel input[data-content="mapAddress"]', '1 Synthetic Road'); browser(S, 'press', 'Enter'); await pause(300);
    await shot(`${N}-s2-map-enter`); const m1 = read(), mp1 = evalJs(S, `(() => JSON.stringify(fe.model.sections[0].blocks.find((b) => b.id === 'mp') || null))()`);
    add(`${N}: Map Address + Enter keeps the focus in Map Address`, mp1?.mapAddress === '1 Synthetic Road' && m1.focus === 'mapAddress' && m1.inPanel, JSON.stringify({ mp1, m1 }));
    const next = evalJs(S, `(() => { const P = document.getElementById('block-panel'), all = [...P.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter((x) => x.tabIndex >= 0 && !x.disabled && x.getClientRects().length), i = all.indexOf(P.querySelector('input[data-content="mapAddress"]')); const x = all[i + 1]; return x?.dataset.content || x?.getAttribute('aria-label') || x?.tagName || ''; })()`);
    browser(S, 'fill', '#block-panel input[data-content="mapAddress"]', '2 Synthetic Road'); browser(S, 'press', 'Tab'); await pause(300);
    await shot(`${N}-s2-map-tab`); const m2 = read(), mp2 = evalJs(S, `(() => JSON.stringify(fe.model.sections[0].blocks.find((b) => b.id === 'mp') || null))()`);
    add(`${N}: Map Address + Tab moves the focus to the next control (${next})`, mp2?.mapAddress === '2 Synthetic Road' && m2.focus === next && m2.inPanel, JSON.stringify({ mp2, next, m2 }));
    // Row Count: -5, an empty box and "1,5" are refused in words, the box shows 14 again, the focus stays; 20 is taken and keeps it.
    evalJs(S, `(() => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return '1'; })()`); await pause(150);
    evalJs(S, `(() => { fe.select('s0', 'sh'); document.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'E', altKey: true, shiftKey: true, bubbles: true })); return '1'; })()`); await pause(150);
    evalJs(S, `(() => { document.querySelector('#section-chrome [data-sc="edit"]').click(); return '1'; })()`); await pause(350);
    const least = evalJs(S, `(() => document.querySelector('#section-panel input[data-act="rows"]')?.min || '')()`);
    const box = '#section-panel input[data-act="rows"]', rowsOf = () => evalJs(S, `(() => fe.model.sections[0].rows.${w < 768 ? 'mobile' : 'desktop'})()`);
    const typed = async (text, name) => { browser(S, 'fill', box, text); browser(S, 'press', 'Enter'); await pause(350); await shot(`${N}-${name}`); return { ...evalJs(S, READ('#section-panel')), rows: rowsOf() }; };
    const r1 = await typed('-5', 's8-rows-minus5');
    add(`${N}: Row Count -5 + Enter: the box shows 14 again, words say why, the focus stays`, r1.rows === 14 && r1.value === '14' && r1.focus === 'rows' && r1.say === `Row Count is at least ${least}; it stays 14.` && r1.inside && !r1.covers.length && r1.described, JSON.stringify({ least, r1 }));
    const r2 = await typed('', 's8-rows-empty');
    add(`${N}: Row Count empty + Enter: the box shows 14 again, words say what it takes, the focus stays`, r2.rows === 14 && r2.value === '14' && r2.focus === 'rows' && r2.say === `Row Count takes a whole number from ${least} to 10000; it stays 14.` && r2.inside && !r2.covers.length, JSON.stringify(r2));
    const r3 = await typed('1,5', 's9-rows-comma');
    add(`${N}: Row Count "1,5" + Enter is refused in words, the box shows 14`, r3.rows === 14 && r3.value === '14' && r3.focus === 'rows' && r3.say === 'Row Count takes a whole number, with no comma; it stays 14.' && r3.inside && !r3.covers.length, JSON.stringify(r3));
    const r4 = await typed('20', 's8-rows-20');
    add(`${N}: Row Count 20 + Enter is taken, the focus stays on Row Count, no words`, r4.rows === 20 && r4.value === '20' && r4.focus === 'rows' && r4.say === null, JSON.stringify(r4));
    evalJs(S, `(() => { fe.select(null); localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  }
  return rows;
}

export async function siteStylesRows({ S, evalJs, goto, viewport, pause, browser, cleanStart, BASE, shot = () => {} }) {
  const rows = [], add = (name, ok, detail) => rows.push({ name, ok: !!ok, detail });
  for (const [w, h] of SIZES) {
    const N = `${w}`;
    const open = async (...views) => {
      viewport(S, w, h); cleanStart(S, BASE); goto(S, `${BASE}/index.html`); await pause(1500);
      browser(S, 'click', '#site-styles-toggle'); await pause(350);
      for (const v of views) { browser(S, 'click', `#site-styles [data-ss-view="${v}"]`); await pause(350); }
    };
    // Page Width and Site Margin, typed and Enter.
    await open('Miscellaneous', 'Spacing');
    const space = () => evalJs(S, `(() => JSON.stringify(fe.model.siteStyles?.space || {}))()`);
    const typed = async (path, text, name) => { browser(S, 'fill', `#site-styles .ss-slide > input[type="text"][data-ss-set="${path}"]`, text); browser(S, 'press', 'Enter'); await pause(400); await shot(`${N}-${name}`); return { ...evalJs(S, READ('#site-styles')), space: space() }; };
    const p1 = await typed('space.width', '99999', 's12-width-99999');
    add(`${N}: Page Width 99999 + Enter is set to 3000 and says so, the focus stays`, p1.space.width === 3000 && p1.say === 'Page Width is at most 3000 px; set to 3000.' && p1.focus === 'space.width' && p1.inside && !p1.covers.length && p1.described, JSON.stringify(p1));
    const p2 = await typed('space.width', 'abc', 's12-width-abc');
    add(`${N}: Page Width "abc" + Enter keeps 3000 and says what it takes`, p2.space.width === 3000 && p2.say === 'Page Width takes a number from 800 to 3000 px; it stays 3000.' && p2.value === '3000px' && p2.inside && !p2.covers.length, JSON.stringify(p2));
    const p3 = await typed('space.margin', '2,5', 's9-margin-comma');
    add(`${N}: Site Margin "2,5" + Enter is 2.5, no words`, p3.space.margin === 2.5 && p3.say === null && p3.focus === 'space.margin', JSON.stringify(p3));
    // Custom CSS: each case alone in a cleared box, read after the list's pause.
    await open('CustomCss');
    const lint = async (css, name) => { browser(S, 'fill', '#site-styles textarea[data-ss-css]', css); await pause(800); await shot(`${N}-${name}`); return evalJs(S, `(() => document.querySelector('#site-styles .ss-css-lint')?.textContent ?? null)()`); };
    const c1 = await lint('h1 { colr: #c00; }', 's7-css-property'), c2 = await lint('h1 {\n  color: notacolor;\n}', 's7-css-value'), c3 = await lint('h1 { color: #c00; }', 's7-css-fine');
    add(`${N}: Custom CSS names an unknown property with its line`, c1 === 'Line 1: colr is not a CSS property', c1);
    add(`${N}: Custom CSS names a value the property doesn't take with its line`, c2 === 'Line 2: notacolor is not a value color takes', c2);
    add(`${N}: Custom CSS still says a good rule looks fine`, c3 === 'CSS looks fine.', c3);
    evalJs(S, `(() => { localStorage.clear(); sessionStorage.clear(); return '1'; })()`);
  }
  return rows;
}
