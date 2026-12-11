// Site Styles rows from scout 8 (site-styles-check; ours, not read on the oracle), at 1440 by 900 (side panel) and 390 by 844
// (sheet), by real presses and keys:
// - Slice 13: with a 15 px scrollbar's room taken (a stand-in, below), the panel has no bar along its bottom and can't scroll
//   sideways, and no control is cut at its right edge, in each top view. The bar used to push the panel's own 22 px right
//   padding out of its 305 px box (scrollWidth 320); no row overflowed.
// - Slice 14: a switch that is off reads 3:1 or more against the ground behind it (WCAG 1.4.11), in Forms and in Edit
//   Color Theme's Changed and Low contrast. #bdbdbd read 1.88:1 on white.
// - Slice 15: a Search styles hit reached by Tab has a ring of 3:1 or more against its fill and the panel, inside its own
//   box, where nothing covers it. The #f2f2f2 fill alone read 1.12:1 on white.
// Usage: await ssPanelContrast({ S, evalJs, goto, viewport, pause, browser, add, BASE }) from site-styles-check.mjs.

// A page-side contrast reader: the WCAG ratio of two computed colours, and the first opaque ground behind an element.
const LUM = `const lum = (c) => { const m = c.match(/[\\d.]+/g).map(Number); return m.slice(0, 3).map((v) => v / 255).map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return Math.round(((x + 0.05) / (y + 0.05)) * 100) / 100; };
  const ground = (e) => { for (let p = e.parentElement; p; p = p.parentElement) { const b = getComputedStyle(p).backgroundColor; const a = b.match(/[\\d.]+/g)?.map(Number); if (a && (a.length < 4 || a[3] === 1)) return b; } return 'rgb(255, 255, 255)'; };`;

// The panel's scrollbars and the widest thing in it. gutter: what the stand-in and any bar take off its right; hbar: a bar
// along its bottom. sw over cw with overflow-x left to scroll is the sideways scroll. cut: the
// control or words that pass the panel's inner right edge furthest, not counting what a scroller inside it clips.
const BARS = `(() => { const P = document.getElementById('site-styles'), cs = getComputedStyle(P), R = P.getBoundingClientRect();
  const bl = parseFloat(cs.borderLeftWidth), br = parseFloat(cs.borderRightWidth), bt = parseFloat(cs.borderTopWidth), bb = parseFloat(cs.borderBottomWidth);
  const right = R.left + bl + P.clientWidth;
  const clipped = (e) => { for (let p = e.parentElement; p && p !== P; p = p.parentElement) { const s = getComputedStyle(p); if (s.position === 'fixed' || s.overflowX !== 'visible') return true; } return false; };
  // What is drawn: a control or a picture by its box, words by their own extent (a theme chip's name box is 296 wide in its
  // 276 chip, as read, with the name centred in it: the box passes the edge, the name does not).
  const CONTROL = 'button, input, select, textarea, svg, img, canvas, [role="switch"], [role="slider"]';
  const reach = (e) => { if (e.matches(CONTROL)) return e.getBoundingClientRect().right;
    let m = -Infinity; for (const n of e.childNodes) if (n.nodeType === 3 && n.textContent.trim()) { const g = document.createRange(); g.selectNodeContents(n); m = Math.max(m, g.getBoundingClientRect().right); } return m; };
  let cut = null;
  for (const e of P.querySelectorAll('*')) {
    const s = getComputedStyle(e), r = e.getBoundingClientRect();
    if (!e.getClientRects().length || s.visibility === 'hidden' || s.position === 'fixed' || r.width < 2 || r.height < 2 || clipped(e) || e.closest('svg') !== null && !e.matches('svg')) continue;
    const x = reach(e);
    if (x > right + 0.5 && (!cut || x - right > cut.by)) cut = { el: (e.className && String(e.className.baseVal ?? e.className)) || e.tagName, by: Math.round((x - right) * 10) / 10 };
  }
  return JSON.stringify({ title: P.querySelector('.ss-title')?.textContent || '', gutter: P.offsetWidth - P.clientWidth - bl, hbar: P.offsetHeight - P.clientHeight - bt - bb,
    sw: P.scrollWidth, cw: P.clientWidth, ox: cs.overflowX, tall: P.scrollHeight > P.clientHeight, cut }); })()`;

// A mouse's scrollbar, 15 px, stood in for by a 15 px right border: it narrows the panel's inner box the same way (320 to
// 305 at 1440). The checks' Chrome hides its bars (lib/chrome.mjs passes --hide-scrollbars=false, and Chrome reads a switch
// by its presence), and a headless Chrome on macOS draws overlay bars, so neither shows one to measure.
export const GUTTER = `(() => { if (!document.getElementById('ss-gutter')) { const s = document.createElement('style'); s.id = 'ss-gutter';
  s.textContent = '#site-styles { border-right: 15px solid #8f8f8f; }'; document.head.append(s); } return 'true'; })()`;

const VIEWS = ['Fonts', 'Colors', 'Buttons', 'Forms', 'Miscellaneous', 'Links', 'CustomCss'];

export default async function ssPanelContrast({ S, evalJs, goto, viewport, pause, browser, add, BASE }) {
  for (const [w, h] of [[1440, 900], [390, 844]]) {
    const N = `scout 8 ${w}`;
    const fresh = async () => {
      goto(S, `${BASE}/index.html`); await pause(800);
      evalJs(S, `(() => { localStorage.clear(); return 'true'; })()`);
      goto(S, `${BASE}/index.html`); await pause(1500);
      evalJs(S, GUTTER);
      browser(S, 'click', '#site-styles-toggle'); await pause(400);
    };
    const enter = async (q) => { evalJs(S, `(() => { document.querySelector('#site-styles ${q}').focus(); return 'true'; })()`); browser(S, 'press', 'Enter'); await pause(350); };
    viewport(S, w, h); await fresh();

    // Slice 13: the top view and each view under it, each opened by Enter and left by Back.
    const reads = [{ view: 'top', ...evalJs(S, BARS) }];
    for (const v of VIEWS) {
      await enter(`[data-ss-view="${v}"]`);
      reads.push({ view: v, ...evalJs(S, BARS) });
      await enter('[data-ss-back]');
    }
    const bad = reads.filter((r) => r.gutter < 15 || r.hbar !== 0 || (r.sw > r.cw && r.ox !== 'hidden' && r.ox !== 'clip') || r.cut);
    add(`${N}: with a 15 px scrollbar's room taken, Site Styles has no bar along its bottom, no sideways scroll and no control cut at its right, in every view`,
      reads.length === VIEWS.length + 1 && !bad.length, JSON.stringify({ bad, all: reads }));

    // Slice 14: the off switches in Forms (Field Fill) and in Edit Color Theme (Changed, Low contrast).
    const SWITCHES = `(() => { ${LUM} return JSON.stringify([...document.querySelectorAll('#site-styles .ss-toggle')].filter((t) => t.getAttribute('aria-checked') !== 'true' && t.getClientRects().length)
      .map((t) => { const bg = getComputedStyle(t).backgroundColor, g = ground(t); return { name: t.getAttribute('aria-label'), bg, ground: g, ratio: ratio(bg, g) }; })); })()`;
    await enter('[data-ss-view="Forms"]');
    const forms = evalJs(S, SWITCHES);
    await enter('[data-ss-back]');
    await enter('[data-ss-view="Colors"]');
    await enter('.ss-tr[data-ss-theme="Light 1"]');
    const theme = evalJs(S, SWITCHES);
    const off = [...forms, ...theme];
    add(`${N}: a switch that is off reads 3:1 or more against its ground, in Forms and Edit Color Theme`,
      forms.some((s) => s.name === 'Field Fill') && theme.some((s) => s.name === 'Changed') && theme.some((s) => s.name === 'Low contrast') && off.every((s) => s.ratio >= 3),
      JSON.stringify(off));

    // Slice 15: Search styles, 'size' typed, Tab to the first hit.
    await fresh();
    evalJs(S, `(() => { document.querySelector('#site-styles .ss-find-q').focus(); return 'true'; })()`);
    browser(S, 'fill', '#site-styles .ss-find-q', 'size'); await pause(400);
    evalJs(S, `(() => { document.querySelector('#site-styles .ss-find-q').focus(); return 'true'; })()`);
    browser(S, 'press', 'Tab'); await pause(250);
    const hit = evalJs(S, `(() => { ${LUM} const a = document.activeElement, P = document.getElementById('site-styles');
      if (!a?.matches?.('.ss-find-hit')) return JSON.stringify({ focus: a?.className || a?.tagName || null });
      a.scrollIntoView({ block: 'nearest' }); const s = getComputedStyle(a), r = a.getBoundingClientRect(), wd = parseFloat(s.outlineWidth), off = parseFloat(s.outlineOffset);
      const ringW = s.outlineStyle === 'none' ? 0 : wd, fill = s.backgroundColor, g = ground(a);
      // The middle of the ring's band, -offset - width / 2 in from the box's edge, hit-tested on each side.
      const e = ringW ? -off - ringW / 2 : 0, pts = [[r.left + e, r.top + r.height / 2], [r.right - e, r.top + r.height / 2], [r.left + r.width / 2, r.top + e], [r.left + r.width / 2, r.bottom - e]];
      const onTop = pts.every(([x, y]) => a.contains(document.elementFromPoint(x, y)));
      const L = P.getBoundingClientRect().left + P.clientLeft, inPanel = r.left - Math.max(0, off + ringW) >= L && r.right + Math.max(0, off + ringW) <= L + P.clientWidth;
      return JSON.stringify({ focus: 'hit', text: a.textContent, visible: a.matches(':focus-visible'), style: s.outlineStyle, width: ringW, offset: off, color: s.outlineColor, fill, ground: g,
        onFill: ringW ? ratio(s.outlineColor, fill) : 0, onGround: ringW ? ratio(s.outlineColor, g) : 0, fillOnGround: ratio(fill, g), onTop, inPanel }); })()`);
    add(`${N}: a Search styles hit reached by Tab has a 2 px ring of 3:1 or more on its fill and the panel, inside its box, uncovered`,
      hit.focus === 'hit' && hit.visible && hit.style === 'solid' && hit.width >= 2 && hit.offset <= -hit.width && hit.onFill >= 3 && hit.onGround >= 3 && hit.onTop && hit.inPanel,
      JSON.stringify(hit));
  }
}
