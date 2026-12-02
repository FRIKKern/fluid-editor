// Line numbers on code shown as source on the published page (page.html, exportPage): a Code block's pre.source-code
// (Display Source Code on, or CSS, JavaScript, Plain Text). Ours, as code hosts link to lines. Each line becomes a
// <span class="fe-line" data-line="n">; its number is drawn by ::before in a quiet gutter, so it is no text of the page:
// the Copy and Download buttons and a selection give the code alone. A press on a number marks that line, Shift+press
// the lines from the last one pressed, and the address ends #<block>-L3-L5 with no new history entry. Opened at such an
// address, the page scrolls the code into view with those lines marked in the theme's Text Highlight colour. Wrapped
// lines keep the number beside their first row. The editor canvas shows none. Runs as page source: it imports nothing,
// and rides on QUOTE_LINK_SCRIPT (quote-link.js), so render.js, page.html and Export HTML need no change.

// The lines [from, to] an address's hash marks in the block blockId, or null: '#b7-L3-L5' and '#b7-L5-L3' give [3, 5],
// '#b7-L4' gives [4, 4]; another block, or anything but whole line numbers from 1, gives null.
export function lineRange(hash, blockId) {
  let h = String(hash || '').replace(/^#/, '');
  try { h = decodeURIComponent(h); } catch { return null; }
  const id = String(blockId || '');
  if (!id || h.slice(0, id.length + 1) !== `${id}-`) return null;
  const m = /^L([1-9]\d*)(?:-L([1-9]\d*))?$/.exec(h.slice(id.length + 1));
  if (!m) return null;
  const a = Number(m[1]), b = Number(m[2] || m[1]);
  return [Math.min(a, b), Math.max(a, b)];
}

export function bindCodeLines(doc, lineRange) {
  const win = doc.defaultView;
  if (win.__codeLines) return;
  win.__codeLines = true;
  const SEL = '.sqs-code-container pre.source-code';
  const style = doc.createElement('style');
  // Inline lines, so a selection copies the text's own newlines and no more; the number sits in the pre's left padding.
  style.textContent = 'pre.fe-lined{padding-left:3.5em}'
    + 'pre.fe-lined .fe-line::before{content:attr(data-line);display:inline-block;box-sizing:border-box;width:2.75em;'
    + 'margin-left:-3.5em;margin-right:.75em;padding-right:.25em;text-align:right;opacity:.45;cursor:pointer;'
    + '-webkit-user-select:none;user-select:none}'
    + 'pre.fe-lined .fe-line.is-on,pre.fe-lined .fe-line.is-on::before{background:var(--fe-line-mark,rgba(255,230,120,.6))}'
    + 'pre.fe-lined .fe-line.is-on::before{opacity:.8}';
  doc.head.append(style);
  const idOf = (pre) => pre.closest('[id^="block-"]')?.id.slice(6) || '';
  // The theme's Text Highlight colour where the code sits (text-highlight.js draws it as a band in a gradient).
  const markColour = (pre) => {
    const probe = doc.createElement('span');
    probe.className = 'sqsrte-text-highlight';
    probe.style.cssText = 'position:absolute;visibility:hidden';
    pre.parentElement.append(probe);
    const all = win.getComputedStyle(probe).backgroundImage.match(/rgba?\([^)]*\)/g);
    probe.remove();
    return all ? all[all.length - 1] : '';
  };
  const mark = (pre, range) => {
    for (const line of pre.querySelectorAll('.fe-line')) {
      const n = Number(line.dataset.line);
      line.classList.toggle('is-on', !!range && n >= range[0] && n <= range[1]);
    }
    if (range) { const c = markColour(pre); if (c) pre.style.setProperty('--fe-line-mark', c); }
  };
  // Opened at an address (or the hash changed), the marked code scrolls into view once, even when it is drawn later.
  let toScroll = true;
  const fromHash = () => {
    for (const pre of doc.querySelectorAll('pre.fe-lined')) {
      const range = lineRange(win.location.hash, idOf(pre));
      mark(pre, range);
      if (range && toScroll) { toScroll = false; pre.querySelector(`.fe-line[data-line="${range[0]}"]`)?.scrollIntoView({ block: 'center' }); }
    }
  };
  const upgrade = () => {
    let fresh = false;
    for (const pre of doc.querySelectorAll(SEL)) {
      if (pre.classList.contains('fe-lined')) continue;
      pre.classList.add('fe-lined');
      // A last newline starts no line; it stays on the last one, so Copy and Download see the text as it was.
      const text = pre.textContent, ends = /\n$/.test(text), lines = text.split('\n');
      if (ends) lines.pop();
      pre.textContent = '';
      lines.forEach((words, i) => {
        const line = doc.createElement('span');
        line.className = 'fe-line';
        line.dataset.line = String(i + 1);
        line.textContent = i < lines.length - 1 || ends ? `${words}\n` : words;
        pre.append(line);
      });
      fresh = true;
    }
    if (fresh) fromHash();
  };
  let anchor = null;
  // The line whose number a press is on, or null for a press on the code itself.
  const numberAt = (e) => {
    const pre = e.target.closest?.('pre.fe-lined');
    if (!pre || e.button !== 0 || !idOf(pre)) return null;
    const r = pre.getBoundingClientRect(), pad = parseFloat(win.getComputedStyle(pre).paddingLeft) || 0;
    if (e.clientX >= r.left + pre.clientLeft + pad - pre.scrollLeft) return null;
    return e.target.closest('.fe-line') || [...pre.querySelectorAll('.fe-line')]
      .find((l) => { const b = l.getClientRects()[0]; return b && e.clientY >= b.top && e.clientY < b.bottom; }) || null;
  };
  // A Shift+press on a number marks lines; it does not stretch a text selection.
  doc.addEventListener('mousedown', (e) => { if (numberAt(e)) e.preventDefault(); });
  doc.addEventListener('click', (e) => {
    const line = numberAt(e);
    if (!line) return;
    const pre = line.closest('pre'), id = idOf(pre);
    e.preventDefault();
    const n = Number(line.dataset.line);
    const from = e.shiftKey && anchor?.pre === pre ? anchor.n : n;
    if (!e.shiftKey || anchor?.pre !== pre) anchor = { pre, n };
    const a = Math.min(from, n), b = Math.max(from, n);
    win.history.replaceState(win.history.state, '', `${win.location.href.replace(/#.*$/, '')}#${id}-L${a}${b !== a ? `-L${b}` : ''}`);
    toScroll = false;
    fromHash();
  });
  win.addEventListener('hashchange', () => { toScroll = true; fromHash(); });
  upgrade();
  // A redraw of the page (page.html draws a newer Save in place) brings new blocks.
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}

export const CODE_LINES_SCRIPT = `(${bindCodeLines})(document, ${lineRange});`;
