// A published page whose blocks share a row: a later block may start inside an earlier one's rows, as About's
// 'Co-founder, Chief Strategy Officer' starts on row 24 inside 'Chase Nevins-Agaro''s rows 23 to 24 on a phone, and the
// demo's 'The grid has 26 tracks.' starts inside the rows of its heading '24 columns and two gutter tracks' on a
// computer. Rows are minmax(<row height>, auto), so when the earlier block's words wrap its rows grow, but the later block
// still starts on its stored row and its words lie on the earlier block's: About at 320 (18 px), the demo's headings at
// 768 to 1280 (28 to 61 px), About's names at 768 to 900 (1 to 3 px), and both pages at every width with a reader's
// 200 % text (up to 64 px). The oracle's published grid does the same: its CSS is the one render.js writes, its editor
// only gives a block more rows at the phone width it was edited at (parity/findings/NORMALPHONE.json,
// CAP-X6PHONEROWS.json), and Gate B kept our boxes within 1 px of it at 768 and 1280.
// Ours, a deliberate difference from the oracle (docs/decisions/0010-words-never-on-words.md): such a later block gets
// a top margin as tall as the overlap, so its rows grow and the blocks under it move down. Gate B counts the blocks this
// moves at 768 and 1280 as ours (parity/gate-b-ours.json), not as fails.
// Only words count: a block whose words don't reach the next block's words keeps its stored place, so a layout as it
// was edited (text over an image, a block laid over another on purpose) is not changed; the demo, About, Contact and
// Services draw as before at 375, 390, 1440 and 1600. Each pass first takes every margin back off. Preview shows what
// the reader sees, so it runs there too: preview-scripts.js runs WORD_ROOM_SCRIPT in the editor's frame (#site-frame),
// where it moves blocks only while the frame is previewing (is-preview), and takes its margins off again on leaving.
// Only the editor's canvas keeps the stored layout. page-a11y.js appends WORD_ROOM_SCRIPT after the heading links, so a
// pass runs after theirs and sees where each '#' went (at 200 % text one drops under its heading's words, adding a
// line). The function imports nothing.
export function bindWordRoom(doc) {
  const win = doc.defaultView;
  if (win.__wordRoom) return;
  win.__wordRoom = true;
  // In the editor's frame only while previewing; the canvas keeps the stored layout.
  const live = () => win.frameElement?.id !== 'site-frame' || !!doc.body?.classList.contains('is-preview');
  // The boxes of a block's words: each line of each shown text node, and each heading '#'.
  const words = (blk) => {
    const out = [], walk = doc.createTreeWalker(blk, win.NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const p = n.parentElement;
      if (!n.data.trim() || !p || p.closest('.fe-hlink, style, script')) continue;
      const r = doc.createRange();
      r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0.5 && q.height > 0.5) out.push(q);
    }
    // A heading's '#' (heading-links.js) that dropped under its words takes a line of its own.
    for (const b of blk.querySelectorAll('.fe-hlink')) { const q = b.getBoundingClientRect(); if (q.width > 0.5 && q.height > 0.5) out.push(q); }
    return out;
  };
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const run = () => {
    for (const b of doc.querySelectorAll('.fe-room')) { b.classList.remove('fe-room'); b.style.marginTop = ''; }
    if (!live()) return;
    for (const grid of new Set([...doc.querySelectorAll('.fe-block')].map((b) => b.parentElement))) {
      if (!grid) continue;
      const blocks = [...grid.children].filter((b) => b.classList.contains('fe-block') && b.getClientRects().length).map((b) => {
        const cs = win.getComputedStyle(b);
        return { b, rs: parseInt(cs.gridRowStart, 10), re: parseInt(cs.gridRowEnd, 10), cs: parseInt(cs.gridColumnStart, 10), ce: parseInt(cs.gridColumnEnd, 10) };
      }).filter((k) => k.rs > 0 && k.re > k.rs).sort((p, q) => p.rs - q.rs || p.cs - q.cs);
      // Top to bottom: each block is placed after the ones above it have moved, so a chain moves together.
      // A margin grows the rows the block spans, and the earlier block may span one of them: the grid then shares that
      // block's height out again and the row the later block starts on can move up. So it is measured again after each
      // margin, at most four times.
      blocks.forEach((B, i) => {
        const above = blocks.slice(0, i).filter((A) => A.rs < B.rs && B.rs < A.re && A.cs < B.ce && B.cs < A.ce);
        let margin = 0;
        for (let round = 0; above.length && round < 4; round++) {
          const mine = words(B.b);
          if (!mine.length) return;
          const top = Math.min(...mine.map((q) => q.top));
          let need = 0;
          for (const A of above) for (const a of words(A.b)) if (a.top < top && mine.some((q) => hit(a, q))) need = Math.max(need, a.bottom - top);
          if (need <= 0.5) return;
          margin += Math.ceil(need);
          B.b.classList.add('fe-room');
          B.b.style.marginTop = `${margin}px`;
        }
      });
    }
  };
  let queued = false;
  const later = () => { if (queued) return; queued = true; win.requestAnimationFrame(() => { queued = false; run(); }); };
  run();
  win.addEventListener('resize', later);
  win.addEventListener('load', later);
  doc.fonts?.ready.then(later);
  // A redraw (page.html draws a newer Save in place) or a style added later (a reader's text spacing) moves the words.
  new win.MutationObserver(later).observe(doc.body, { childList: true, subtree: true });
  new win.MutationObserver(later).observe(doc.head, { childList: true, subtree: true, characterData: true });
  // A reader's text size set on the root (as the checks set 200 %) changes no window size.
  new win.MutationObserver(later).observe(doc.documentElement, { attributes: true, attributeFilter: ['style', 'class'] });
}

export const WORD_ROOM_SCRIPT = `(${bindWordRoom})(document);`;
