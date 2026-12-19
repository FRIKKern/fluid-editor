// A Text block's Count Up Numbers (ours, not read on the oracle). The Design tab's switch, with a Duration from 0.5 to 4 s
// (2 to start). On the published page and in the export, each number in the block's words (1,500+, $2.4M, 98%, 4.9) counts
// from 0 to its value the first time a quarter of the block is in view, keeping its prefix, suffix, separators and
// decimals, and ends on exactly the typed text. Years (2024) and numbers in links, code or dates (12/05) stay as typed.
// The counting copy is aria-hidden and drawn over the real text, which keeps the line's width and is what a screen reader
// reads. Less motion, print and a page without scripts show the typed numbers. Kept in the block's desktop design.
import { LINE_DRAW_SCRIPT } from './line-draw.js';

export const COUNT_SECS = { min: 0.5, max: 4, start: 2 };
export const countSecsOf = (d) => {
  const n = Number(d?.countSecs);
  return Number.isFinite(n) && n > 0 ? Math.min(COUNT_SECS.max, Math.max(COUNT_SECS.min, n)) : COUNT_SECS.start;
};
// A typed Duration as stored: undefined keeps what was (words), null drops it (the start value).
export function countSecsValue(typed) {
  const n = parseFloat(String(typed));
  if (!Number.isFinite(n)) return undefined;
  const c = Math.min(COUNT_SECS.max, Math.max(COUNT_SECS.min, Math.round(n * 10) / 10));
  return c === COUNT_SECS.start ? null : c;
}
// The published block's mark (renderBlock): only a Text block with the switch on, and never on the editor's canvas.
export const countUpAttr = (b, live) => (!live && b.type === 'text' && b.design?.countUp ? ` data-count-up="${countSecsOf(b.design)}"` : '');

// The Design tab's rows: the switch, and with it on, Duration.
export function countUpRows(d) {
  const row = `<div class="sp-row"><span class="sp-label">Count Up Numbers</span><span class="sp-ctl"><label class="sp-switch"><input type="checkbox" data-design="countUp" aria-label="Count Up Numbers" ${d.countUp ? 'checked' : ''}><span aria-hidden="true"></span></label></span></div>`;
  if (!d.countUp) return row;
  const s = countSecsOf(d);
  return row + `<div class="bp-range"><div class="bp-range-head"><span class="sp-label">Duration</span><input type="text" aria-label="Count up duration" data-design="countSecs" value="${s}s"></div><input type="range" aria-label="Count up duration" data-design="countSecs" min="${COUNT_SECS.min}" max="${COUNT_SECS.max}" step="0.1" value="${s}"></div>`;
}

// These four run on the page as source (COUNT_UP_SCRIPT), so they name nothing outside themselves.
// A number's parts: '$1,500+' is { pre: '$', n: 1500, dec: 0, sep: ',', post: '+' }; null for words that are not one.
// The tail (.*)$ takes no line break, so a text holding one is no number: said first, where the regex gave back its
// digits one at a time and read the tail again from each.
export function parseCount(text) {
  const s = String(text);
  if (/[\n\r\u2028\u2029]/.test(s)) return null;
  const m = /^([$€£¥]?)(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d+))?(.*)$/.exec(s);
  if (!m) return null;
  return { pre: m[1], n: Number(m[2].replace(/,/g, '') + (m[3] ? `.${m[3]}` : '')), dec: m[3] ? m[3].length : 0, sep: m[2].includes(',') ? ',' : '', post: m[4] };
}
// The number at t (0 to 1) of the way, written as typed: countText(parseCount('$1,500+'), 0.5) is '$750+'.
export function countText(p, t) {
  let s = (p.n * Math.min(1, Math.max(0, t))).toFixed(p.dec);
  if (p.sep) s = s.replace(/^\d+/, (w) => w.replace(/\B(?=(\d{3})+(?!\d))/g, p.sep));
  return p.pre + s + p.post;
}
// The numbers in a run of words, with where each starts. A number touching a letter, a slash, a colon or a dash (a code,
// a date, a time, a range) is not one, nor a year (1800 to 2099 written plain), nor zero.
export function findCounts(text) {
  const re = /(?<![\w$€£¥/.,:#&+-])[$€£¥]?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?:%|\+|[kKMB]\+?)?(?![\w/:%-]|[.,]\d)/g;
  const s = String(text), out = [];
  for (let m = re.exec(s); m; m = re.exec(s)) {
    if (/^(?:1[89]|20)\d\d$/.test(m[0]) || !/[1-9]/.test(m[0])) continue;
    out.push({ i: m.index, text: m[0] });
  }
  return out;
}
export function bindCountUp(doc, findCounts, parseCount, countText) {
  const win = doc.defaultView;
  if (win.__countUp || !win.IntersectionObserver) return;
  win.__countUp = true;
  if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const style = doc.createElement('style');
  style.textContent = '.fe-count{position:relative;white-space:nowrap}.fe-count-sr{color:transparent}'
    + '.fe-count-run{position:absolute;left:0;top:0;font-variant-numeric:tabular-nums;pointer-events:none}'
    + '@media print{.fe-count-run{display:none}.fe-count-sr{color:inherit}}';
  doc.head.append(style);
  const SKIP = 'a,code,kbd,pre,samp,time,var,script,style,textarea';
  const blocks = new Map();
  for (const block of doc.querySelectorAll('.fe-block[data-count-up]')) {
    const box = block.querySelector('.sqs-html-content');
    if (!box) continue;
    // The box's text in document order, leaving out text in or under a SKIP element. The box's own line up is asked once
    // and a SKIP element is not gone into, where closest(SKIP) from each text walked every element above it.
    const nodes = [];
    if (!box.closest(SKIP)) {
      for (let n = box.firstChild; n;) {
        if (n.nodeType === 3) nodes.push(n);
        if (n.nodeType === 1 && n.firstChild && !n.matches(SKIP)) { n = n.firstChild; continue; }
        while (n !== box && !n.nextSibling) n = n.parentNode;
        n = n === box ? null : n.nextSibling;
      }
    }
    const counts = [];
    for (const t of nodes) {
      // Read each text once. For a standalone number, keep the fragment's empty text siblings without building it.
      const data = t.data, matches = findCounts(data);
      if (!matches.length) continue;
      const whole = matches.length === 1 && matches[0].text.length === data.length;
      const frag = whole ? null : doc.createDocumentFragment();
      let at = 0;
      for (const { i, text } of matches) {
        const p = parseCount(text);
        if (!p) continue;
        if (frag) frag.append(data.slice(at, i));
        const wrap = doc.createElement('span'), real = doc.createElement('span'), run = doc.createElement('span');
        wrap.className = 'fe-count';
        real.className = 'fe-count-sr';
        real.textContent = text;
        run.className = 'fe-count-run';
        run.setAttribute('aria-hidden', 'true');
        run.textContent = countText(p, 0);
        wrap.append(real, run);
        if (frag) frag.append(wrap); else t.replaceWith('', wrap, '');
        counts.push({ wrap, run, p, text });
        at = i + text.length;
      }
      if (frag) {
        frag.append(data.slice(at));
        t.replaceWith(frag);
      }
    }
    if (counts.length) blocks.set(block, { counts, ms: (Number(block.dataset.countUp) || 2) * 1000 });
  }
  if (!blocks.size) return;
  const play = ({ counts, ms }) => {
    let t0 = null;
    const step = (now) => {
      if (t0 === null) t0 = now;
      const t = Math.min(1, (now - t0) / ms), e = 1 - (1 - t) ** 3;
      if (t < 1) { for (const c of counts) c.run.textContent = countText(c.p, e); win.requestAnimationFrame(step); return; }
      for (const c of counts) c.wrap.replaceWith(c.text); // the typed text, exactly, and nothing left over it
    };
    win.requestAnimationFrame(step);
  };
  const seen = new win.IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      seen.unobserve(e.target);
      play(blocks.get(e.target));
    }
  }, { threshold: 0.25 });
  for (const block of blocks.keys()) seen.observe(block);
}
// A Line with Draw in (line-draw.js) grows in from the same page script.
export const COUNT_UP_SCRIPT = `(${bindCountUp})(document, ${findCounts}, ${parseCount}, ${countText});\n${LINE_DRAW_SCRIPT}`;

// A link, code or the like, from its opening tag through the first '>' and on to its own closing tag (any case), becomes a
// space, as /<(a|code|kbd|pre|samp|time|var|script|style|textarea)\b[^>]*>[\s\S]*?<\/\1>/gi reads it; one with no '>' or
// no closing tag after it stays. The next '>' and each name's next closing tag are looked up once and kept while the scan
// is before them, so a long run of '<a' or '<code>' never closed is not read to the end at each one.
const SKIP_OPEN = /<(a|code|kbd|pre|samp|time|var|script|style|textarea)\b/gi;
function skipOff(s) {
  const close = new Map();
  let out = '', at = 0, gt = -2;
  SKIP_OPEN.lastIndex = 0;
  for (let m = SKIP_OPEN.exec(s); m; m = SKIP_OPEN.exec(s)) {
    const from = m.index + m[0].length;
    if (gt === -2 || (gt >= 0 && gt < from)) gt = s.indexOf('>', from);
    if (gt < 0) break; // no '>' after this one, nor after any later one
    const name = m[1].toLowerCase();
    let shut = close.get(name);
    if (!shut) close.set(name, shut = { re: new RegExp(`</${name}>`, 'gi'), at: -2 });
    if (shut.at === -2 || (shut.at >= 0 && shut.at <= gt)) {
      shut.re.lastIndex = gt + 1;
      const c = shut.re.exec(s);
      shut.at = c ? c.index : -1;
    }
    if (shut.at < 0) continue;
    out += `${s.slice(at, m.index)} `;
    at = SKIP_OPEN.lastIndex = shut.at + name.length + 3;
  }
  return out + s.slice(at);
}
// The words between tags, as split(/<[^>]*>/) cuts them: a tag is a '<' to the first '>' after it, and a '<' with no '>'
// after it starts no tag, nor does any '<' after it. One pass, where the regex read to the end from each such '<'.
function between(s) {
  const out = [];
  let at = 0;
  for (let lt = s.indexOf('<'); lt >= 0; lt = s.indexOf('<', at)) {
    const gt = s.indexOf('>', lt + 1);
    if (gt < 0) break;
    out.push(s.slice(at, lt));
    at = gt + 1;
  }
  out.push(s.slice(at));
  return out;
}
// The numbers a block's words would count, in order (the check's view of what the page script wraps).
export function countTargets(html) {
  return between(skipOff(String(html))).flatMap((w) => findCounts(w).map((m) => m.text));
}
