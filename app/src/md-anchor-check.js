// Broken in-page links in the Markdown Code Editor view's Preview (ours, not read on the oracle). A link to #name whose
// name is neither a heading of this text nor a section Anchor Link, block id or id on the page is underlined red, with a
// tip. The view's head counts them; a press on the count lists them by line, and a press on a row puts the caret on that
// line, as the Outline does. Links to other pages and web addresses are not checked. Folded text counts: the check reads
// the whole text. Nothing in the text changes and nothing is published.
import { markdownHtml, markdownLineKinds } from './markdown.js';
import { headingSlug } from './heading-links.js';

// The reader's destination and title rules (parseInlineDestination in markdown.js): a \ escapes the next character
// unless the line ends there, and a bare destination holds separate ( ) pairs one level deep.
const SPACE = /\s/, LINE_END = /[\r\n\u2028\u2029]/, ESCAPED = /\\(.)/g, TITLE_OF = { '"': 2, "'": 3, '(': 4 }, CLOSE = [, , '"', "'", ')'];

// A line's in-page links, { words, target }, read as the Markdown reader reads them. Its brackets pair as labelCloses in
// markdown.js pairs them: \[a](#x) is no link; a label keeps its own [ ] pairs, so [a [b] c](#x) is one, and a link in a
// label counts too. A destination is <…> or bare with ( ) pairs one level deep ([a](#a(b)) goes to #a(b)), then a
// "title", 'title' or (title). Each link, in-page or not, is read past as a whole; an image's ![…] is no link. One pass
// pairs the brackets and one reads the links; each scan keeps its result for every place it passed, so no place is
// scanned twice. One pattern tried from every [ scanned on to the line's end from each unclosed one, in time the square
// of the line: a line of 64,000 [ took seconds each time the Preview was drawn.
function inPageLinks(line) {
  const closes = new Map(), open = [], out = [];
  for (let j = 0; j < line.length; j++) {
    if (line[j] === '\\') j++;
    else if (line[j] === '[') open.push(j);
    else if (line[j] === ']' && open.length) closes.set(open.pop(), j);
  }
  if (!closes.size) return out;
  const n = line.length, spaceEnd = new Int32Array(n + 1).fill(n), angleAt = new Int32Array(n + 1).fill(n), kept = [], skip = new Map();
  for (let j = n - 1; j >= 0; j--) {
    spaceEnd[j] = SPACE.test(line[j]) ? spaceEnd[j + 1] : j;
    angleAt[j] = line[j] === '<' || line[j] === '>' ? j : angleAt[j + 1];
  }
  // From at, where a scan of this kind stops: a bare destination's end outside (0) or inside (1) a ( ), or a title's
  // closing " ' ) (2, 3, 4). -1 where the reader finds none.
  const scan = (kind, at) => {
    const passed = [];
    let k = kind, stop;
    for (;;) {
      const known = (kept[k] ??= new Int32Array(n + 1).fill(-2))[at];
      if (known !== -2) { stop = known; break; }
      passed.push(k, at);
      if (at >= n) { stop = k === 0 ? n : -1; break; }
      const c = line[at];
      if (k > 1 ? c === CLOSE[k] : SPACE.test(c)) { stop = k === 1 ? -1 : at; break; }
      if (c === '\\') {
        if (at + 1 >= n || LINE_END.test(line[at + 1])) { stop = k === 0 ? at : -1; break; }
        at += 2;
        continue;
      }
      if (k < 2 && c === '(') { if (k) { stop = -1; break; } k = 1; }
      else if (k < 2 && c === ')') { if (!k) { stop = at; break; } k = 0; }
      at++;
    }
    for (let i = 0; i < passed.length; i += 2) kept[passed[i]][passed[i + 1]] = stop;
    return stop;
  };
  // A title from its opening mark at, then the link's ): the link's end, or -1.
  const title = (at) => {
    const close = TITLE_OF[line[at]] ? scan(TITLE_OF[line[at]], at + 1) : -1, end = close < 0 ? n : spaceEnd[close + 1];
    return end < n && line[end] === ')' ? end + 1 : -1;
  };
  const tail = (at) => {
    const next = spaceEnd[at];
    return next >= n ? -1 : line[next] === ')' ? next + 1 : next > at ? title(next) : -1;
  };
  // The ( at paren: { href, end } as the reader reads it, or null.
  const destination = (paren) => {
    const from = spaceEnd[paren + 1];
    if (line[from] === '<' && line[angleAt[from + 1]] === '>') {
      const end = tail(angleAt[from + 1] + 1);
      if (end >= 0) return { href: line.slice(from + 1, angleAt[from + 1]).replace(ESCAPED, '$1'), end };
    }
    const to = scan(0, from), end = to < 0 ? -1 : tail(to);
    if (end >= 0) return { href: line.slice(from, to).replace(/^<|>$/g, '').replace(ESCAPED, '$1'), end };
    const titled = from > paren + 1 ? title(from) : -1;
    return titled >= 0 ? { href: '', end: titled } : null;
  };
  for (let j = 0, bang = -2; j < n; j++) {
    const c = line[j];
    if (skip.has(j)) { j = skip.get(j) - 1; continue; } // a link's (destination), once its label is read
    if (c === '\\') { j++; continue; }
    if (c === '!') { bang = j; continue; }
    if (c !== '[' || !closes.has(j)) continue;
    const close = closes.get(j), link = line[close + 1] === '(' ? destination(close + 1) : null;
    if (!link) continue;
    if (bang === j - 1) { j = link.end - 1; continue; }
    if (link.href.startsWith('#')) out.push({ words: line.slice(j + 1, close), target: link.href.slice(1) });
    skip.set(close, link.end);
  }
  return out;
}
const unescape = (s) => s.replace(/&quot;/g, '"').replace(/&#0*39;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const decode = (s) => { try { return decodeURIComponent(s); } catch { return s; } };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// A heading's ids as the published page gives them (heading-links.js anchorHeadings, on this text alone): every id="" in
// the text's raw HTML is taken first, as the page takes every id it holds; then each H1 to H4 takes its older id in order,
// then every heading in order takes its id with its own older one set free, and keeps that one too. An id is headingSlug's,
// numbered on (#intro, #intro-2) past the ids taken; next holds where each base's count got to, so many repeated headings
// stay linear. Only a heading's own older id is ever free again, and it is checked first.
function headingIds(found, reserved) {
  const taken = new Set(reserved), next = new Map(), out = new Set();
  const take = (words, legacy, freed = null) => {
    const base = headingSlug(words, new Set(), legacy);
    let id = base;
    if (taken.has(base)) {
      const m = freed?.startsWith(`${base}-`) ? freed.slice(base.length + 1) : '';
      let n = next.get(base) ?? 2;
      if (/^[1-9]\d*$/.test(m) && +m >= 2 && +m < n && `${base}-${+m}` === freed) id = freed;
      else {
        while (taken.has(`${base}-${n}`)) n++;
        id = `${base}-${n}`;
        next.set(base, n + 1);
      }
    }
    taken.add(id);
    return id;
  };
  const legacy = found.map((h) => (h.level <= 4 ? take(h.words, true) : null));
  found.forEach((h, i) => {
    if (legacy[i]) taken.delete(legacy[i]);
    const id = take(h.words, false, legacy[i]);
    out.add(id);
    if (legacy[i] && legacy[i] !== id) { taken.add(legacy[i]); out.add(legacy[i]); }
  });
  return out;
}

// The HTML's headings, { level, inner }, as /<h([1-6])>([\s\S]*?)<\/h\1>/g found them: from each <h1> to <h6> on to the
// first </hN> of its own level after it, and on from there. Where each level's next </hN> is is kept, so no stretch is
// searched twice; the pattern searched on to the end from every <hN> with no </hN> after it, in time the square of the HTML.
function headingsOf(html) {
  const out = [], close = [];
  for (let p = html.indexOf('<h'); p >= 0;) {
    const level = html.charCodeAt(p + 2) - 48;
    if (level >= 1 && level <= 6 && html[p + 3] === '>') {
      if (close[level] !== -1 && !(close[level] >= p + 4)) close[level] = html.indexOf(`</h${level}>`, p + 4);
      if (close[level] >= 0) {
        out.push({ level, inner: html.slice(p + 4, close[level]) });
        p = html.indexOf('<h', close[level] + 5);
        continue;
      }
    }
    p = html.indexOf('<h', p + 1);
  }
  return out;
}
// s with every <…> taken out, as .replace(/<[^>]*>/g, '') took them: each < up to the first > after it. A < with no >
// after it stays, as does everything after it, since no later < has one either; the pattern read on to the end from each.
function untag(s) {
  let out = '', from = 0;
  for (let p = s.indexOf('<'); p >= 0; p = s.indexOf('<', from)) {
    const q = s.indexOf('>', p + 1);
    if (q < 0) break;
    out += s.slice(from, p);
    from = q + 1;
  }
  return out + s.slice(from);
}

// What a '#' in this text can land on: its headings' ids and any id="" in its raw HTML, as the reader draws them, then
// the page's own ids.
function knownOf(text, pageIds) {
  const html = markdownHtml(text), own = [...html.matchAll(/\sid="([^"]*)"/g)].map((m) => unescape(m[1]));
  const heads = headingIds(headingsOf(html).map((h) => ({ level: h.level, words: unescape(untag(h.inner)) })), own);
  const ids = new Set([...pageIds, ...own]);
  return (t) => ids.has(t) || heads.has(t.toLowerCase());
}

// A line with each code span turned to spaces of its length, as /(`+)[\s\S]*?\1/g turned it. From the first ` on, the
// pattern took the longest run of k of the r backticks there that k backticks follow somewhere after: the rest of the
// same run when r - k >= k, else the first later run of k or more. So k is r when a later run is that long, else the
// longer of r / 2 (rounded down) and the longest later run; a ` with none after it is the line's last and stays. Each
// place's run and the longest run from it on are read once, from the end; the pattern tried every k from r down, each
// scanned on to the line's end, so a run of 2,000 backticks before 200,000 letters took half a second.
function blankCodeSpans(l) {
  if (!l.includes('`')) return l;
  const n = l.length, run = new Int32Array(n + 1), most = new Int32Array(n + 1);
  for (let j = n - 1; j >= 0; j--) {
    run[j] = l.charCodeAt(j) === 96 ? run[j + 1] + 1 : 0;
    most[j] = Math.max(run[j], most[j + 1]);
  }
  let out = '', from = 0;
  for (let p = l.indexOf('`'); p >= 0; p = l.indexOf('`', from)) {
    const r = run[p], k = Math.min(r, Math.max(r >> 1, most[p + r]));
    if (!k) break;
    let q = p + k;
    if (r - k < k) for (q = p + r; run[q] < k;) q += run[q] || 1;
    out += l.slice(from, p) + ' '.repeat(q + k - p);
    from = q + k;
  }
  return out + l.slice(from);
}

// The in-page links of a Markdown text whose target is on neither it nor the page, in order: { line (1-based), words,
// target }. Lines on or in a code fence and code spans are skipped; a bare '#' (the page's top) is fine.
export function mdBrokenAnchors(text, pageIds = []) {
  const lines = String(text).replace(/\r\n?/g, '\n').split('\n'), kinds = markdownLineKinds(lines.map((l) => l.replace(/\t/g, '    ')));
  const known = knownOf(text, pageIds), out = [];
  lines.forEach((l, i) => {
    if (kinds[i]) return;
    const plain = blankCodeSpans(l);
    for (const link of inPageLinks(plain)) {
      const target = decode(link.target);
      if (target && !known(target)) out.push({ line: i + 1, words: link.words.trim(), target });
    }
  });
  return out;
}

export const mdAnchorTip = (target) => `No heading or section named #${target}`;
export const mdAnchorCount = (n) => `${n} broken link${n === 1 ? '' : 's'}`;
export const mdAnchorRowsHtml = (bad) => bad.map((b) => `<button type="button" role="menuitem" class="md-anchors-row" data-md-anchor-line="${b.line}"><span class="md-anchors-at">Line ${b.line}</span> ${esc(b.words || '(no words)')} <span class="md-anchors-to">#${esc(b.target)}</span></button>`).join('');
const WRAP = '<div class="md-anchors-wrap"><button type="button" class="md-anchors-btn" aria-haspopup="true" aria-expanded="false" data-md-anchors hidden></button><div class="md-anchors" role="menu" aria-label="Broken links" hidden></div></div>';

// The page's names: section Anchor Links, block ids (and their block-<id>), and any id inside a section.
function pageIds() {
  const d = document.getElementById('site-frame')?.contentDocument, out = [];
  if (!d) return out;
  for (const e of d.querySelectorAll('section[data-section-id][id], section[data-section-id] [id]')) out.push(e.id);
  for (const e of d.querySelectorAll('[data-block-id]')) out.push(e.dataset.blockId);
  return out;
}

// Run each time the Preview is drawn: marks its broken links and sets the head's count and list.
export function markAnchors(box, text) {
  const pane = box.querySelector('.code-modal-preview'), head = box.querySelector('.code-modal-head');
  if (!pane || !head) return;
  const ids = pageIds(), known = knownOf(text, ids), bad = mdBrokenAnchors(text, ids);
  for (const a of pane.querySelectorAll('a[href^="#"]')) {
    const t = decode(a.getAttribute('href').slice(1));
    if (t && !known(t)) { a.classList.add('md-anchor-bad'); a.title = mdAnchorTip(t); }
  }
  if (!head.querySelector('.md-anchors-wrap')) head.insertAdjacentHTML('beforeend', WRAP);
  const btn = head.querySelector('[data-md-anchors]'), list = head.querySelector('.md-anchors');
  btn.hidden = !bad.length;
  btn.textContent = mdAnchorCount(bad.length);
  list.innerHTML = mdAnchorRowsHtml(bad);
  if (!bad.length) show(box, false);
}

function show(box, on) {
  const btn = box.querySelector('[data-md-anchors]'), list = box.querySelector('.md-anchors');
  if (!btn || !list) return;
  list.hidden = !on;
  btn.setAttribute('aria-expanded', String(on));
  if (on) list.querySelector('button')?.focus();
}
// A row's line, 1-based, to the caret: Go to line's own path (md-preview.js), loaded when first pressed.
const jump = (box, line) => import('./md-preview.js').then((m) => m.goTo(box, line - 1));

if (typeof document !== 'undefined') {
  // The view stops presses before they reach the document, so they are heard on the way down.
  document.addEventListener('pointerdown', (e) => {
    const box = document.querySelector('#code-modal .code-modal-box.is-md');
    if (box && !e.target.closest?.('.md-anchors-wrap')) show(box, false);
  }, true);
  document.addEventListener('click', (e) => {
    const box = e.target.closest?.('#code-modal .code-modal-box.is-md');
    if (!box) return;
    if (e.target.closest('[data-md-anchors]')) { show(box, box.querySelector('.md-anchors').hidden); return; }
    const row = e.target.closest('[data-md-anchor-line]');
    if (row) { show(box, false); jump(box, Number(row.dataset.mdAnchorLine)); }
  }, true);
  document.addEventListener('keydown', (e) => {
    const box = document.querySelector('#code-modal .code-modal-box.is-md'), list = box?.querySelector('.md-anchors');
    if (!list || list.hidden || !list.contains(e.target)) return;
    const rows = [...list.querySelectorAll('button')], n = rows.indexOf(e.target);
    const stop = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (e.key === 'Escape') { stop(); show(box, false); box.querySelector('[data-md-anchors]').focus(); }
    else if (e.key === 'Enter' && n >= 0) { stop(); show(box, false); jump(box, Number(rows[n].dataset.mdAnchorLine)); }
    else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { stop(); rows[(n + (e.key === 'ArrowDown' ? 1 : rows.length - 1)) % rows.length]?.focus(); }
    else if (e.key === 'Tab') show(box, false);
  }, true);
}
