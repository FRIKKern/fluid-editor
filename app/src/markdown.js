// A Markdown reader of our own (parity/findings/CAP-T10MD.json): what the oracle's page holds for each
// kind of syntax. Raw HTML in it is untrusted, so no tag goes through as typed: each is read and written
// again from a short list of tags and attributes (KEPT_ATTR, each with the shape its value must have). Script and
// style go with what's in them.
import { alertHtml } from './md-alerts.js';
import { alertHead, foldedAlertHtml } from './md-alert-fold.js';

const KEPT_TAGS = new Set('a abbr address article aside b bdi bdo big blockquote br caption center cite code col colgroup dd del details dfn div dl dt em figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img ins kbd li main mark nav ol p pre q s samp section small span strike strong sub summary sup table tbody td tfoot th thead time tr tt u ul var wbr'.split(' '));
// The attributes raw HTML keeps, each with the value it may have (null: drop it). Whoever writes Markdown is not whoever
// owns the page, so nothing may restyle the page or hook into it: no style (a position: fixed layer could cover the
// published page and take its clicks), no on* handler, srcdoc, formaction, name, tabindex or data-* (the page's scripts
// read data-*), and a class or id only when it is a plain name the page's own CSS, scripts and window globals do not use
// (scripts/cases/search/md-raw-attrs.mjs reads every class and id the app writes and checks each is refused).
// site.css also keeps any element of raw HTML in the flow (position: static), whatever a class or Custom CSS says.
const PAGE_CLASSES = new Set('arrow bar btn caption com content css description e end email field fields fluidImageOverlay group hint html imageEffectContainer intrinsic item js json lightbox loaded log marks marquee menu menus name option org panel plus preview productDetails question req required source sections squarespace stage t te title underline w3 work'.toLowerCase().split(' '));
const PAGE_ID = /^(?:ab|accordion|add|af|alt|anchor|anim|arrange|audio|autosave|bar|block|bp|button|cb|changes|chart|ci|code|collection|conflict|content|context|dev|dl|dropdown|ec|exit|export|fe|find|footer|form|header|hf|hidden|history|ib|ie|image|inspector|item|ks|layers|layouts|link|main|marquee|msg|notes|page|pages|panel|phone|picture|pin|pos|pp|preview|print|ps|reading|redo|reload|reset|save|saved|search|section|sections|shape|shortcuts|si|site|smart|sp|sqs|ss|stack|stage|styles|table|te|text|theme|top|undo|view|xs|yui)(?:$|[-_])/;
// An element's id is a window property too, so none of the names the page's scripts read off window (win.feVisits).
const PAGE_GLOBALS = new Set('after append at before confirm dataset day document e email includes invalid join layout length location max min navigator open opener parent performance remove replace req required screen slice soundcloud split step style thanks then trim value weekday word'.split(' '));
const classes = (v) => v.split(/\s+/).filter((c) => /^[A-Za-z][A-Za-z\d]{0,63}$/.test(c) && !PAGE_CLASSES.has(c.toLowerCase())).join(' ') || null;
const shaped = (re) => (v) => (re.test(v.trim()) ? v.trim() : null);
const plain = (v) => v;
// A width or height no larger than its block could hold: a percent up to 100, pixels up to 2000 (a wide desktop canvas).
const sized = (v) => (/^\d{1,4}%?$/.test(v = v.trim()) && +v.replace('%', '') <= (v.endsWith('%') ? 100 : 2000) ? v : null);
const KEPT_ATTR = {
  class: classes,
  // Lower-case words and hyphens only (an anchor like getting-started): the page's own window globals are camelCase (feVisits).
  id: (v) => (/^[a-z][a-z\d-]{0,79}$/.test(v) && !PAGE_ID.test(v) && !PAGE_GLOBALS.has(v) ? v : null),
  title: plain, alt: plain, datetime: plain,
  href: (v) => (safeUrl(v) ? v : null),
  src: (v) => (safeUrl(v) ? v : null),
  width: sized, height: sized,
  colspan: shaped(/^\d{1,3}$/), rowspan: shaped(/^\d{1,3}$/), start: shaped(/^-?\d{1,9}$/),
  align: shaped(/^(?:left|right|center|justify|top|middle|bottom|baseline)$/i),
  lang: shaped(/^[A-Za-z]{1,8}(?:-[A-Za-z\d]{1,8})*$/), dir: shaped(/^(?:ltr|rtl|auto)$/i),
  // A new tab never gets a handle on the page that opened it: rel is ours, not the writer's (tag() below).
  target: shaped(/^(?:_blank|_self)$/i),
  // No dialog: the editor reads [aria-modal] and role=dialog as an open dialog and stops its region keys. No live
  // region either: a screen reader would read the writer's words out as if the page announced them.
  role: (v) => (/^[a-z]+$/i.test(v.trim()) && !/dialog|^(?:alert|status|log|marquee|timer)$/i.test(v.trim()) ? v.trim() : null),
  reversed: () => '', open: () => '',
};
// The box's own rich text (richSafe: a form message, a Newsletter's Description and Disclaimer, a stand-in's rich fields)
// keeps the two attributes its bar writes that raw HTML never may, each only with the exact value the bar writes
// (form-message.js cleanMessage, paste.js): Paragraph 1 or 3 as a p's class, and the highlight as a mark's style. Any
// other value, or the same attribute on another tag, goes as raw HTML's does.
export const MARK_STYLE = 'background: #7676764D; padding: 3px 0px; margin: -3px 0px; color: inherit;';
const BOX_OWN = { p: { class: (v) => (v === 'sqsrte-large' || v === 'sqsrte-small' ? v : null) }, mark: { style: (v) => (v === MARK_STYLE ? v : null) } };
const keptValue = (k, v) => (Object.hasOwn(KEPT_ATTR, k) ? KEPT_ATTR[k](v) : /^aria-[a-z]+$/.test(k) && !/^aria-(?:modal|live|atomic|relevant|busy)$/.test(k) ? v : null);
const VOID = new Set(['br', 'col', 'hr', 'img', 'wbr']);
const DROPPED_WITH_CONTENT = /^(?:script|style)$/i;
const BLOCK_TAG = /^(?:address|article|aside|base|blockquote|body|caption|center|col|colgroup|dd|details|dialog|dir|div|dl|dt|fieldset|figcaption|figure|footer|form|frame|frameset|h[1-6]|head|header|hr|html|iframe|legend|li|link|main|menu|menuitem|meta|nav|noframes|ol|optgroup|option|p|param|pre|script|section|source|style|summary|table|tbody|td|textarea|tfoot|th|thead|title|tr|track|ul)$/i;

const ENTITY = /^&(?:#\d{1,7}|#x[\da-f]{1,6}|[a-z][a-z\d]{1,31});/i;
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const code = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function text(s) {
  let out = '';
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c === '&' && ENTITY.test(s.slice(i, i + 40))) out += '&';
    else out += c === '&' ? '&amp;' : c === '<' ? '&lt;' : c === '>' ? '&gt;' : c;
  }
  return out;
}
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", colon: ':', tab: '\t', newline: '\n', lpar: '(', rpar: ')' };
const decode = (s) => String(s).replace(/&(#\d{1,7}|#x[\da-f]{1,6}|[a-z][a-z\d]{1,31});?/gi, (m, e) => {
  if (e[0] !== '#') return Object.hasOwn(NAMED, e.toLowerCase()) ? NAMED[e.toLowerCase()] : m;
  const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
  return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
// A link goes where it says only on a plain web scheme or a relative path; copy: only copies its text (link-copy.js), event: saves a calendar file (calendar-link.js). A browser skips controls and
// spaces in a scheme, and entities come undone first, so both go before the look.
export function safeUrl(u) {
  const bare = decode(u).replace(/[\x00-\x20\x7f-\xa0\xad\u{200b}-\u{200f}\u{2028}\u{2029}\u{feff}]/gu, '');
  const scheme = bare.match(/^([^/?#:]*):/);
  return !scheme || /^(?:https?|mailto|tel|sms|copy|event)$/i.test(scheme[1]);
}
// Raster data addresses can be rendered by Markdown images. Links and raw HTML keep their scheme checks.
export const INLINE_IMAGE_DATA = /^data:image\/(?:apng|avif|bmp|gif|jpe?g|png|webp|x-icon|vnd\.microsoft\.icon);base64,[a-z0-9+/=]+$/i;

const localImage = (src) => /^(?:cid:[a-z0-9._+@-]+|blob:\S+)$/i.test(src);

const ATTRS = /([^\s=/"'<>`]+)(?:\s*=\s*("[^"]*"|'[^']*'|[^\s"'=<>`]+))?/g;
// Stored rich text as the page writes it: an <a> whose href safeUrl refuses (javascript:, data: and the like)
// gives way to its words. Text saved before the link guards can still hold one.
// An opening <a (then a space, / or >) runs to the first > outside quotes, and is no tag when a quote is left open or the
// text ends first; a closing </a> is </a, spaces and >. A < inside a tag is the tag's, so where each <a ends is read for
// the whole text at once, from the right: a long run of unclosed <a is read once, not once for every <a.
const LINK_CLOSE = /<\/a\s*>/iy;
function tagEnds(s) {
  const end = new Int32Array(s.length + 1).fill(-1);
  for (let i = s.length - 1, dq = -1, sq = -1; i >= 0; i--) {
    const c = s[i];
    if (c === '>') end[i] = i;
    else if (c === '"') { end[i] = dq < 0 ? -1 : end[dq + 1]; dq = i; }
    else if (c === "'") { end[i] = sq < 0 ? -1 : end[sq + 1]; sq = i; }
    else end[i] = end[i + 1];
  }
  return end;
}
export function unwrapUnsafeLinks(html) {
  const s = String(html ?? ''), open = [];
  let out = '', from = 0, ends = null;
  for (let p = s.indexOf('<'); p >= 0; p = s.indexOf('<', p)) {
    let m = null, attrs;
    if ((s[p + 1] === 'a' || s[p + 1] === 'A') && p + 2 < s.length && /[\s/>]/.test(s[p + 2])) {
      ends ??= tagEnds(s);
      const e = ends[p + 2];
      if (e >= 0) { m = s.slice(p, e + 1); attrs = s.slice(p + 2, e); }
    } else {
      LINK_CLOSE.lastIndex = p;
      m = LINK_CLOSE.exec(s)?.[0] ?? null;
    }
    if (m === null) { p++; continue; }
    let bad;
    if (attrs === undefined) bad = open.pop();
    else {
      bad = [...attrs.matchAll(ATTRS)].some(([, k, raw]) => k.toLowerCase() === 'href' && raw !== undefined && !safeUrl(raw.replace(/^["']|["']$/g, '')));
      open.push(bad);
    }
    out += s.slice(from, p) + (bad ? '' : m);
    from = p += m.length;
  }
  return out + s.slice(from);
}
const TAG = /^<(\/?)([a-z][a-z\d-]*)((?:\s+[^\s=/"'<>`]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)>/i;
const TAG_AT = new RegExp(TAG.source.slice(1), 'iy');
const LIKE_TAG = /<([a-z][^\s<>]*)>/iy;
function tag(m, taken, box = false, inlineImages = false) {
  const name = m[2].toLowerCase();
  if (!KEPT_TAGS.has(name)) return '';
  if (m[1]) return VOID.has(name) ? '' : `</${name}>`;
  let out = `<${name} data-preserve-html-node="true"`;
  const seen = new Set();
  for (const [, key, raw] of m[3].matchAll(ATTRS)) {
    const k = key.toLowerCase();
    // A browser keeps the first of two same-named attributes, so a refused first one must not let a second through.
    if (seen.has(k)) continue;
    seen.add(k);
    const value = raw === undefined ? '' : decode(raw.replace(/^["']|["']$/g, ''));
    const picture = inlineImages && name === 'img' && k === 'src'
      && (INLINE_IMAGE_DATA.test(value) || localImage(value));
    const v = picture ? value : (box && Object.hasOwn(BOX_OWN, name) && Object.hasOwn(BOX_OWN[name], k) && BOX_OWN[name][k](value)) || keptValue(k, value);
    // An id the page already gives a section (its anchor) stays that section's: a #link must not land on raw HTML.
    if (v == null || (k === 'id' && taken?.has(v))) continue;
    out += ` ${k}="${attr(v)}"`;
  }
  if (name === 'a' && seen.has('target') && /\starget="/.test(out)) out += ' rel="noopener noreferrer"';
  return `${out}>`;
}
// Past a script or style's closing tag, or the end when it has none.
function pastDropped(s, name) {
  const end = new RegExp(`</${name}\\s*>`, 'i').exec(s);
  return end ? end.index + end[0].length : s.length;
}
// Rich text a box wrote (a Newsletter's Description and Disclaimer, a stand-in's rich fields, a form's message), read again
// as raw HTML is: the same tags and attributes kept, so one that came in a file carries no handler, frame or style. A link
// with an unsafe address is unwrapped first, its words kept, as unwrapUnsafeLinks does.
// The bar's own paragraph classes and highlight style stay (BOX_OWN), so a stored message reads on the page as written.
// A reading preview can also resolve local image references before it writes the image.
export const richSafe = (html, { inlineImages = false } = {}) => rawHtml(unwrapUnsafeLinks(html), { box: true, inlineImages }).replaceAll(' data-preserve-html-node="true"', '');
// Raw HTML as a whole, for a block of it. Comments are dropped too (ours: not read on the oracle).
function rawHtml(s, ctx) {
  let out = '';
  for (let i = 0; i < s.length;) {
    const rest = s.slice(i);
    if (rest.startsWith('<!--')) { const e = rest.indexOf('-->'); i += e < 0 ? rest.length : e + 3; continue; }
    if (/^<[!?]/.test(rest)) { const e = rest.indexOf('>'); i += e < 0 ? rest.length : e + 1; continue; }
    const m = rest.match(TAG);
    if (m) {
      if (!m[1] && DROPPED_WITH_CONTENT.test(m[2])) { if (/script/i.test(m[2])) ctx.onScript?.(); i += m[0].length + pastDropped(rest.slice(m[0].length), m[2]); out += ctx.scriptNote && /script/i.test(m[2]) ? ctx.scriptNote : ''; continue; }
      out += tag(m, ctx.takenIds, ctx.box, ctx.inlineImages); i += m[0].length; continue;
    }
    const lt = rest.indexOf('<', 1), run = lt < 0 ? rest : rest.slice(0, lt);
    out += text(run); i += run.length;
  }
  return out;
}

const PUNCT = /[!-/:-@[-`{-~]/;
const WORD_IN_ADDRESS = /[\w.+-]/;
const URL_ESCAPE = /\\([!-/:-@[-`{-~])/g;
function autolinkLength(source, at, limit) {
  const url = /^(?:https?:\/\/|www\.)(?:\\[^\s<]|[^\s<\\]|\\(?!<))+/i.exec(source.slice(at, limit))?.[0];
  if (!url) return 0;
  let end = url.length;
  const escaped = () => {
    let start = end - 1;
    while (url[start - 1] === '\\') start--;
    return (end - 1 - start) % 2 !== 0;
  };
  // Surrounding punctuation stays in the prose. Escaped punctuation stays in the URL.
  while (/[.,:;!?"'*_~]/.test(url[end - 1]) && !escaped()) end--;
  if (!url.includes('(')) while (url[end - 1] === ')' && !escaped()) end--;
  return end;
}

// A link's or emphasis's text is read by a nested inline call, one level per [ or * inside another. Past this many
// levels, deeper links and emphasis stay plain text: 3,000 [ nested in one another overflowed the stack, and each
// level reads its whole text again, so time grew with the square of the depth.
const INLINE_NESTING = 100;
function inline(s, ctx) {
  if (ctx.scanInline) return '';
  ctx = { ...ctx, failedTitle: newFailedTitle(), nesting: (ctx.nesting ?? 0) + 1 };
  const nests = ctx.nesting <= INLINE_NESTING;
  // done: the lines read so far, each with its break; out: the line being read. doneBr: done ends in <br>.
  let done = '', doneBr = false, out = '';
  let scope, delimiters, closes;
  // Each [ is matched once for the whole text: scanning on from every unclosed [ took time in the square of its length.
  const labelAt = (at) => {
    closes ??= labelCloses(s);
    return closes[at] === -2 ? labelEnd(s, at) : closes[at];
  };
  // Where the first --> at or after a comment's body stands (-1: none; -2: not looked yet). A <!-- is a comment up to the
  // first --> from 4 on, as /^<!--[\s\S]*?-->/ read it, but that regex ran to the text's end from every unclosed <!--,
  // so time grew with the square of a run of them. i only grows, so one --> answers every <!-- before it.
  let shut = -2;
  for (let i = 0; i < s.length;) {
    const c = s[i], rest = s.slice(i);
    if (c === '\\' && s[i + 1] === '\n') { out += '<br>'; i += 2; continue; }
    if (c === '\\' && PUNCT.test(s[i + 1] || '')) { out += text(s[i + 1] === '&' ? '&amp;' : s[i + 1]); i += 2; continue; }
    if (c === '`') {
      const run = rest.match(/^`+/)[0], end = rest.slice(run.length).search(new RegExp(`(?<!\`)${run}(?!\`)`));
      if (end >= 0) { const body = rest.slice(run.length, run.length + end).replace(/\n/g, ' '); out += `<code>${code(/^ .* $/.test(body) && body.trim() ? body.slice(1, -1) : body)}</code>`; i += run.length * 2 + end; continue; }
      out += run; i += run.length; continue;
    }
    if (c === '<') {
      const t = rest.match(TAG);
      if (t) {
        if (!t[1] && DROPPED_WITH_CONTENT.test(t[2])) { if (/script/i.test(t[2])) ctx.onScript?.(); i += t[0].length + pastDropped(rest.slice(t[0].length), t[2]); out += ctx.scriptNote && /script/i.test(t[2]) ? ctx.scriptNote : ''; continue; }
        out += tag(t, ctx.takenIds, false, ctx.inlineImages); i += t[0].length; continue;
      }
      // Anything else that looks like a tag: the oracle's reader marks it as one and then shows it as text.
      LIKE_TAG.lastIndex = i;
      const like = LIKE_TAG.exec(s);
      if (like) { out += `&lt;${inline(like[1], ctx)} data-preserve-html-node="true"&gt;`; i += like[0].length; continue; }
      if (s.startsWith('<!--', i)) {
        if (shut === -2 || (shut >= 0 && shut < i + 4)) shut = s.indexOf('-->', i + 4);
        if (shut >= 0) { i = shut + 3; continue; }
      }
      out += '&lt;'; i++; continue;
    }
    if (c === '!' && s[i + 1] === '[') {
      const l = link(s, i + 1, ctx, labelAt(i + 1));
      if (l) {
        const label = s.slice(i + 2, l.close);
        if (safeUrl(l.href) || INLINE_IMAGE_DATA.test(l.href) || (ctx.inlineImages && localImage(l.href))) {
          out += `<img src="${attr(decode(l.href))}" alt="${attr(decode(label))}"${l.title == null ? '' : ` title="${attr(decode(l.title))}"`}>`;
        } else out += text(label);
        i = l.end;
        continue;
      }
    }
    if (c === '[' && nests) {
      const l = link(s, i, ctx, labelAt(i));
      if (l) { const inner = inline(s.slice(i + 1, l.close), ctx); out += safeUrl(l.href) ? `<a href="${attr(decode(l.href))}"${l.title == null ? '' : ` title="${attr(decode(l.title))}"`}>${inner}</a>` : inner; i = l.end; continue; }
    }
    if ((c === '*' || c === '_' || c === '~') && nests) {
      scope ??= { start: 0, close: s.length };
      delimiters ??= { exact: {}, candidates: {}, skip: {} };
      const run = runEnd(s, i, s.length), e = emphasis(s, i, run, scope, delimiters);
      if (e) {
        const { start, close, end } = e, n = end - close, body = inline(s.slice(start, close), ctx);
        const html = c === '~' ? `<del>${body}</del>`
          : n === 3 ? `<em><strong>${body}</strong></em>` : n === 2 ? `<strong>${body}</strong>` : `<em>${body}</em>`;
        out += s.slice(start, run) + html; i = end; continue;
      }
      out += s.slice(i, run); i = run; continue;
    }
    if (c === '\n') {
      // Two or more spaces before the line break make a <br>, one is dropped, and a line ending in <br> takes no \n.
      // Only this line's end is read; the lines before it are kept apart in done and never read again: / {2,}$/ on
      // all the text so far read it whole at every line, in time the square of a paragraph's lines.
      let k = out.length;
      while (k && out[k - 1] === ' ') k--;
      if (k < out.length) out = out.slice(0, k) + (out.length - k > 1 ? '<br>' : '');
      if (out) doneBr = out.endsWith('<br>');
      done += doneBr ? out : `${out}\n`;
      out = ''; i++; while (s[i] === ' ') i++; continue;
    }
    if (ctx.autolink !== false && !WORD_IN_ADDRESS.test(s[i - 1] || ' ')) {
      const length = autolinkLength(s, i, s.length);
      if (length) {
        const raw = s.slice(i, i + length), u = raw.replace(URL_ESCAPE, '$1');
        out += `<a href="${attr(/^www/i.test(u) ? `http://${u}` : u)}">${raw === u ? text(u) : code(u)}</a>`;
        i += length;
        continue;
      }
      const mail = rest.match(/^[\w.+-]+@[\w-]+(?:\.[\w-]+)+/);
      if (mail) { out += `<a href="mailto:${attr(mail[0])}">${text(mail[0])}</a>`; i += mail[0].length; continue; }
    }
    // Only test for email once per word, even if a failed destination leaves a long word behind.
    const next = rest.slice(1).search(/[\\`<![*_~\n]|(?<![\w.+-])[\w.+-]*@|https?:|www\./i);
    const run = next < 0 ? rest : rest.slice(0, next + 1);
    out += text(run); i += run.length;
  }
  return done + out;
}
function runEnd(source, at, limit) {
  const mark = source[at++];
  while (at < limit && source[at] === mark) at++;
  return at;
}

// Look ahead for a run of just n before a blank line, even in escapes and code.
function exactRuns(source, mark, n) {
  const next = new Int32Array(source.length);
  const tokens = new RegExp(`\\n(?=\\n)|${mark === '*' ? '\\*' : mark}+`, 'g');
  let from = 0;
  for (const { 0: run, index } of source.matchAll(tokens)) {
    if (run !== '\n' && run.length !== n) continue;
    next.fill(run === '\n' ? -index - 1 : index + 1, from, index + 1);
    from = index + 1;
  }
  return next;
}

function closerExactEnd(source, from, limit, mark, n, delimiters) {
  const next = delimiters.exact[mark + n] ??= exactRuns(source, mark, n);
  const event = next[from] ?? 0;
  if (event > 0 && event - 1 + n <= limit) return event - 1 + n;
  if (event < 0 && -event < limit) return 0;
  // An inner string can end partway through a longer run. That exact match depends on the limit.
  return limit - n >= from && source[limit] === mark && source[limit - n - 1] !== mark
    && source.startsWith(mark.repeat(n), limit - n) ? -limit : 0;
}

// Skip ordinary text and runs that cannot close. Nested labels can query the same stretch.
function closerCandidates(source, mark) {
  const next = new Int32Array(source.length + 1);
  let candidate = next[source.length] = source.length;
  for (let at = source.length - 1; at >= 0; at--) {
    const c = source[at], prev = source[at - 1];
    if (c === '\\' || c === '`' || (c === mark && prev !== mark && !/\s/.test(prev))) candidate = at;
    next[at] = candidate;
  }
  return next;
}

// Record only positions we visited. A later opener can start inside skipped code.
function rememberCloserSkips(skip, path, to) {
  let minLimit = 0;
  for (let i = path.length - 2; i >= 0; i -= 2) {
    const at = path[i], old = skip.get(at);
    minLimit = Math.max(minLimit, path[i + 1]);
    if (!old || to > old.to || (to === old.to && minLimit < old.minLimit)) skip.set(at, { to, minLimit });
  }
  path.length = 0;
}

function closer(source, from, scope, mark, n, delimiters) {
  const limit = scope.close;
  const candidates = delimiters.candidates[mark] ??= closerCandidates(source, mark);
  const skip = delimiters.skip[mark + n] ??= new Map(), path = [];
  let pos = from;
  while (pos < limit) {
    // An opening run or an escape can leave us partway through a run of the mark.
    const at = source[pos] === mark ? pos : candidates[pos];
    if (at >= limit) { pos = at; break; }
    const cached = skip.get(at);
    if (cached && limit >= cached.minLimit) {
      if (cached.to >= limit && !path.length) return -1;
      path.push(at, cached.minLimit);
      pos = cached.to;
      continue;
    }
    const c = source[at];
    if (c === '\\') { path.push(at, 0); pos = at + 2; continue; }
    const end = runEnd(source, at, limit), length = end - at, clipped = end === limit && source[end] === c;
    pos = end;
    if (c === '`') {
      // Emphasis skips to the first matching backticks, including the prefix of a longer run.
      const closes = delimiters.code ??= codeClosers(source, true);
      const close = closes[at];
      if (close && close + length <= limit) {
        pos = close + length;
        path.push(at, pos);
      } else if (clipped || close) rememberCloserSkips(skip, path, at);
      else path.push(at, 0);
      continue;
    }
    let minLimit = 0, exactEnd = 0;
    if (length >= n && !/\s/.test(source[at - 1])) {
      // An underscore followed by a word character can still close exactly at a scope boundary.
      if (mark === '_' && end < limit && /\w/.test(source[end])) minLimit = end + 1;
      else {
        if (length > n) exactEnd = closerExactEnd(source, end, limit, mark, n, delimiters);
        if (!exactEnd) {
          rememberCloserSkips(skip, path, at);
          return end - n;
        }
        minLimit = exactEnd;
      }
    }
    // A larger scope can change a clipped run or remove an exact match at the old boundary.
    if (clipped || exactEnd < 0) rememberCloserSkips(skip, path, at);
    else path.push(at, minLimit);
  }
  rememberCloserSkips(skip, path, pos);
  return -1;
}

function emphasis(source, at, run, scope, delimiters) {
  const mark = source[at], length = run - at;
  if (run === scope.close || /\s/.test(source[run]) || (mark === '_' && at !== scope.start && /\w/.test(source[at - 1]))) return null;
  if (mark === '~' && length > 2) return null;
  const max = Math.min(length, 3), min = mark === '~' ? max : 1;
  for (let n = max; n >= min; n--) {
    const close = closer(source, at + n, scope, mark, n, delimiters);
    if (close >= 0) return { start: at + n, close, end: close + n };
  }
  return null;
}
const REFERENCE_SUFFIX = /\[([^\]]*)\]/y;
const INLINE_SPACE = /\s/;
const INLINE_LINE_END = /[\r\n\u2028\u2029]/;

function skipInlineSpace(source, at, limit) {
  while (at < limit && INLINE_SPACE.test(source[at])) at++;
  return at;
}

function escapedInlineChar(source, at, limit) {
  return at + 1 < limit && !INLINE_LINE_END.test(source[at + 1]);
}

const newFailedTitle = () => ({ '"': null, "'": null, ')': null });

function inlineTitle(source, start, limit, failedTitle) {
  const open = source[start];
  if (open !== '"' && open !== "'" && open !== '(') return null;
  const close = open === '(' ? ')' : open;
  const cached = failedTitle[close];
  if (cached && start >= cached.from && start < cached.until && (cached.exact || limit <= cached.limit)) return null;
  let at = start + 1;
  while (at < limit && source[at] !== close) {
    if (source[at] === '\\') {
      if (!escapedInlineChar(source, at, limit)) break;
      at += 2;
    } else at++;
  }
  const end = skipInlineSpace(source, at + 1, limit);
  if (source[at] === close && end < limit && source[end] === ')') {
    return { title: source.slice(start + 1, at).replace(/\\(.)/g, '$1'), end: end + 1 };
  }
  // A later title opener after whitespace follows the same escape path. A nested label can also
  // ask about a title before the one we just tried after its outer label.
  const exact = source[at] === close ? end < limit : at + 1 < limit;
  if (!cached || at > cached.until || (at === cached.until && (exact || limit >= cached.limit))) {
    failedTitle[close] = { from: start, until: at, limit, exact };
  }
  return null;
}

function inlineDestinationTail(source, at, limit, failedTitle) {
  const next = skipInlineSpace(source, at, limit);
  if (next === limit) return null;
  if (source[next] === ')') return { title: null, end: next + 1 };
  return next > at ? inlineTitle(source, next, limit, failedTitle) : null;
}

function parseInlineDestination(source, start, limit, failedTitle) {
  if (start >= limit || source[start] !== '(') return null;
  const from = skipInlineSpace(source, start + 1, limit);
  if (source[from] === '<') {
    let at = from + 1;
    while (at < limit && source[at] !== '<' && source[at] !== '>' && source[at] !== '\n') at++;
    if (at < limit && source[at] === '>') {
      const tail = inlineDestinationTail(source, at + 1, limit, failedTitle);
      if (tail) return { ...tail, href: source.slice(from + 1, at).replace(/\\(.)/g, '$1'), address: [from + 1, at] };
    }
  }

  // A bare destination may contain separate pairs of parentheses, each one level deep.
  let at = from, open = -1;
  while (at < limit) {
    const c = source[at];
    if (INLINE_SPACE.test(c)) break;
    if (c === '\\') {
      if (!escapedInlineChar(source, at, limit)) break;
      at += 2;
      continue;
    }
    if (c === '(') {
      if (open !== -1) break;
      open = at;
    } else if (c === ')') {
      if (open === -1) break;
      open = -1;
    }
    at++;
  }
  const to = open === -1 ? at : open;
  const tail = inlineDestinationTail(source, to, limit, failedTitle);
  if (tail) {
    const raw = source.slice(from, to), wrapped = raw.startsWith('<') && raw.endsWith('>') ? 1 : 0;
    return { ...tail, href: raw.replace(/^<|>$/g, '').replace(/\\(.)/g, '$1'), address: [from + wrapped, to - wrapped] };
  }
  // With leading whitespace, the first token can also be a title for an empty destination.
  const titleOnly = from > start + 1 && inlineTitle(source, from, limit, failedTitle);
  return titleOnly ? { ...titleOnly, href: '', address: [from - 1, from - 1] } : null;
}

function labelEnd(s, i) {
  let depth = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') { j++; continue; }
    if (s[j] === '[') depth++;
    if (s[j] === ']' && --depth === 0) return j;
  }
  return -1;
}

// Every ['s labelEnd from one pass: its ], -1 for an unclosed [, or -2 where an escape covers the [ when read from the start.
function labelCloses(s) {
  const open = [], closes = new Int32Array(s.length).fill(-2);
  for (let j = 0; j < s.length; j++) {
    if (s[j] === '\\') j++;
    else if (s[j] === '[') { open.push(j); closes[j] = -1; }
    else if (s[j] === ']' && open.length) closes[open.pop()] = j;
  }
  return closes;
}

// [text](dest "title"), [text][ref], [text][] or [text], from the [ at i.
function link(s, i, ctx, j = labelEnd(s, i), limit = s.length, canMatchLabel = true) {
  if (j < 0 || j >= limit) return null;
  const destination = parseInlineDestination(s, j + 1, limit, ctx.failedTitle);
  if (destination) {
    destination.close = j;
    return destination;
  }
  if (!ctx.refs.size) return null;
  REFERENCE_SUFFIX.lastIndex = j + 1;
  const suffix = s[j + 1] === '[' ? REFERENCE_SUFFIX.exec(s) : null;
  const ref = REFERENCE_SUFFIX.lastIndex <= limit ? suffix : null;
  if (!ref?.[1] && !canMatchLabel) return null;
  const def = ctx.refs.get(refKey(ref?.[1] || s.slice(i + 1, j)));
  return def ? { close: j, href: def.href, title: def.title, end: j + 1 + (ref?.[0].length ?? 0) } : null;
}

const HR = /^ {0,3}([-*_])(?: *\1){2,} *$/;
const FENCE = /^ {0,3}(`{3,}|~{3,})[ ]*([^\s`]*)([^`]*)$/;
const HEADING = /^ {0,3}(#{1,6})(?:[ ]+(.*?))??(?:[ ]+#+)?[ ]*$/d;
// HEADING read in one pass: the pattern backtracks over a long run of spaces (quadratic, and cubic before a \r or
// U+2028 its . can't cross). A string gets the same match: [line, marks, text] with indices[2]; anything else runs the pattern.
const LINE_BREAK = /[\n\r\u2028\u2029]/;
function headingMatch(line) {
  if (typeof line !== 'string') return line.match(HEADING);
  let p = 0;
  while (p < 4 && line[p] === ' ') p++;
  if (p > 3) return null;
  let r = p;
  while (r < line.length && r - p < 7 && line[r] === '#') r++;
  if (r === p || r - p > 6) return null;
  const n = line.length, spacesFrom = (i) => { while (i < n && line[i] === ' ') i++; return i; };
  const hashesFrom = (i) => { while (i < n && line[i] === '#') i++; return i; };
  const found = (from, to) => {
    const m = [line, line.slice(p, r), from < 0 ? undefined : line.slice(from, to)];
    m.index = 0; m.input = line; m.groups = undefined;
    m.indices = [[0, n], [p, r], from < 0 ? undefined : [from, to]];
    m.indices.groups = undefined;
    return m;
  };
  // No text: spaces, or spaces then closing #s then spaces.
  const k = spacesFrom(r);
  if (k === n || (k > r && spacesFrom(hashesFrom(k)) === n && hashesFrom(k) > k)) return found(-1);
  if (k === r || LINE_BREAK.test(line.slice(k))) return null;
  // Text from k: drop trailing spaces, then a closing run of #s that has a space before it.
  let e = n;
  while (line[e - 1] === ' ') e--;
  let h = e;
  while (h > k && line[h - 1] === '#') h--;
  if (h < e && h > k && line[h - 1] === ' ') { let s = h; while (line[s - 1] === ' ') s--; return found(k, s); }
  return found(k, e);
}
const isHeading = (line) => (typeof line === 'string' ? headingMatch(line) !== null : HEADING.test(line));
const QUOTE = /^ {0,3}>/;
const ITEM = /^( {0,3})([-+*]|\d{1,9}[.)])( +|$)/;
const ITEM_AT = new RegExp(ITEM.source.slice(1), 'y');
const SETEXT = /^ {0,3}(=+|-+) *$/;
// A table's delimiter row. Each run of spaces has one owner: as ' *\|? *' with no | between them, two runs met and a long
// run of spaces before a character that isn't allowed was tried at every split (quadratic, 100,000 spaces: about 4 s).
const DELIM = /^ *(?:\| *)?:?-+:? *(?:\| *:?-+:? *)*(?:\| *)?$/;
const REF = /^ {0,3}\[([^\]]+)\]:[ ]*(<[^<>]*>|\S+)(?:[ ]+("[^"]*"|'[^']*'|\([^)]*\)))?[ ]*$/;
const HTML_START = /^ {0,3}<(?:!--|\/?([a-z][a-z\d-]*)(?=[\s/>]|$))/i;
const RAW_HTML_BLOCK = /^ {0,3}<(script|style|pre|textarea)(?=[\s/>]|$)/i;
const HTML_COMMENT = /^ {0,3}<!--/;
const fenceEnd = (mark) => new RegExp(`^ {0,3}${mark[0]}{${mark.length},} *$`);
function rawBlockEnd(line) {
  const html = line.match(RAW_HTML_BLOCK);
  return html ? new RegExp(`</${html[1]}\\s*>`, 'i') : HTML_COMMENT.test(line) ? /-->/ : null;
}
const listIndent = (item) => {
  const pad = item[3].length;
  return item[1].length + item[2].length + (pad > 4 || !pad ? 1 : pad);
};
const htmlBlock = (line) => {
  const m = line.match(HTML_START);
  if (!m) return false;
  if (!m[1] || BLOCK_TAG.test(m[1])) return true;
  return TAG.test(line.trim()) && line.trim().match(TAG)[0].length === line.trim().length; // a tag alone on its line
};
const splitRow = (line, scanCell) => {
  const s = line.trim().replace(/^\|/, '').replace(/(?<!\\)\|$/, '');
  let column = line.length - line.trimStart().length;
  if (line[column] === '|') column++;
  return s.split(/(?<!\\)\|/).map((cell) => {
    scanCell?.(column, column + cell.length);
    column += cell.length + 1;
    return cell.replaceAll('\\|', '|').trim();
  });
};
export const isTable = (lines, i) => lines[i].includes('|') && i + 1 < lines.length && DELIM.test(lines[i + 1]) && lines[i + 1].includes('-') && splitRow(lines[i]).length === splitRow(lines[i + 1]).length;
export const startsBlock = (line) => isHeading(line) || FENCE.test(line) || HR.test(line) || QUOTE.test(line) || htmlBlock(line);

function lazyListLine(line, hasPreviousText) {
  if (!hasPreviousText) return null;
  if (QUOTE.test(line)) return line; // a quote straight under an item is the item's (CAP-T10MD9.json)
  return ITEM.test(line) || startsBlock(line) ? null : line.trim();
}

// A quote's or list item's body is read by a nested blocks call, one level per > or item inside another. Past this many
// levels, a deeper quote or list stays plain text as written: 3,000 > nested in one another overflowed the stack, and
// each level read every line below it again. Depth goes down by value, so quotes and lists side by side don't add up.
const BLOCK_NESTING = 100;
const asText = (lines, tight) => (tight ? code(lines.join('\n')) : `<p>${code(lines.join('\n'))}</p>\n`);

// Every block ends in a new line, as the oracle's Code block keeps them. Tight is a list item's: no <p>.
function blocks(lines, ctx, tight = false, offset = 0, depth = 0) {
  const out = [];
  const nests = depth < BLOCK_NESTING;
  const markInline = (from, to) => ctx.scanInline?.(offset + from, lines.slice(from, to));
  const cells = (at, limit = Infinity) => {
    let n = 0;
    return splitRow(lines[at], ctx.scanInline && ((from, to) => {
      if (n++ < limit) ctx.scanInline(offset + at, [lines[at]], from, to);
    }));
  };
  for (let i = 0; i < lines.length;) {
    const start = i;
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    if (/^ {4}/.test(line)) {
      const body = [];
      while (i < lines.length && (/^ {4}/.test(lines[i]) || !lines[i].trim())) body.push(lines[i++].slice(4));
      while (body.length && !body.at(-1).trim()) body.pop();
      out.push(`<pre><code>${code(body.join('\n'))}\n</code></pre>\n`);
      continue;
    }
    const fence = line.match(FENCE);
    if (fence) {
      const close = fenceEnd(fence[1]), body = [];
      for (i++; i < lines.length && !close.test(lines[i]); i++) body.push(lines[i]);
      if (i < lines.length) i++;
      // A file name after the language (```js app.js) names the published Download's file (code-download.js).
      const file = /^[\w-][\w.-]*\.[A-Za-z0-9]+$/.exec(fence[3].trim().split(/\s+/)[0])?.[0];
      out.push(`<pre><code${fence[2] ? ` class="language-${attr(fence[2])}"` : ''}${file ? ` data-file="${attr(file)}"` : ''}>${body.length ? `${code(body.join('\n'))}\n` : ''}</code></pre>\n`);
      continue;
    }
    const h = HR.test(line) ? null : headingMatch(line);
    if (h) {
      if (h.indices[2]) ctx.scanInline?.(offset + i, [line], ...h.indices[2]);
      out.push(`<h${h[1].length}>${inline(h[2] || '', ctx)}</h${h[1].length}>\n`); i++; continue;
    }
    if (HR.test(line)) { out.push('<hr>\n'); i++; continue; }
    if (QUOTE.test(line)) {
      const body = [];
      while (i < lines.length && lines[i].trim() && (QUOTE.test(lines[i]) || (!startsBlock(lines[i]) && !ITEM.test(lines[i])))) body.push(lines[i++].replace(/^ {0,3}> ?/, ''));
      if (!nests) { if (!ctx.scanInline) out.push(asText(lines.slice(start, i), tight)); continue; }
      const alert = alertHead(body[0]); // > [!NOTE] and its kin draw as a callout (md-alerts.js), > [!TIP]- Title folded (md-alert-fold.js)
      if (alert && body.slice(1).some((l) => l.trim())) { const inner = blocks(body.slice(1), ctx, false, offset + start + 1, depth + 1).join(''); out.push(alert.fold ? foldedAlertHtml(alert.kind, alert.title, alert.fold === 'open', inner) : alertHtml(alert.kind, inner, alert.title)); }
      else out.push(`<blockquote>\n${blocks(body, ctx, false, offset + start, depth + 1).join('')}</blockquote>\n`);
      continue;
    }
    const item = line.match(ITEM);
    // A bullet mark and a space with nothing after it, alone between blank lines, is text: "* " is <p>* </p>
    // (CAP-93MDEMBED.json). Other empty items are not read.
    const bare = item && /^[-+*]$/.test(item[2]) && item[3] && !line.slice(item[0].length).trim() && !(lines[i + 1] ?? '').trim() && !(lines[i - 1] ?? '').trim();
    if (bare) { markInline(i, i + 1); out.push(tight ? inline(line.replace(/^ {0,3}/, ''), ctx) : `<p>${inline(line.replace(/^ {0,3}/, ''), ctx)}</p>\n`); i++; continue; }
    if (item) { const l = list(lines, i, ctx, offset, depth, tight); out.push(l.html); i = l.next; continue; }
    if (htmlBlock(line)) {
      const end = rawBlockEnd(line), body = [];
      // A comment alone on a line comes out as text, with the mark raw HTML gets after its name (CAP-T10MD9.json).
      if (/^ {0,3}<!--.*-->\s*$/.test(line)) { out.push(`<p>${code(line.trim().replace(/^<!/, '<! data-preserve-html-node="true"'))}</p>\n`); i++; continue; }
      if (end) {
        for (; i < lines.length; i++) { body.push(lines[i]); if (end.test(lines[i])) { i++; break; } }
      } else while (i < lines.length && lines[i].trim()) body.push(lines[i++]);
      const html = ctx.scanInline ? '' : rawHtml(body.join('\n'), ctx);
      if (html) out.push(`${html}\n`);
      continue;
    }
    if (isTable(lines, i)) {
      const heads = cells(i), aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /^-+:$/.test(c) ? 'right' : /^:-+$/.test(c) ? 'left' : null));
      const cell = (t, v, k) => `<${t}${aligns[k] ? ` align="${aligns[k]}"` : ''}>${inline(v, ctx)}</${t}>\n`;
      let body = '';
      for (i += 2; i < lines.length && lines[i].trim() && !startsBlock(lines[i]); i++) {
        const row = cells(i, heads.length);
        body += `<tr>\n${heads.map((_, k) => cell('td', row[k] ?? '', k)).join('')}</tr>\n`;
      }
      out.push(`<table>\n<thead>\n<tr>\n${heads.map((v, k) => cell('th', v, k)).join('')}</tr>\n</thead>\n${body ? `<tbody>${body}</tbody>` : ''}</table>\n`);
      continue;
    }
    const para = [line];
    for (i++; i < lines.length; i++) {
      const l = lines[i];
      if (!l.trim() || startsBlock(l) && !SETEXT.test(l) || isTable(lines, i)) break;
      if (SETEXT.test(l)) break;
      const it = l.match(ITEM);
      if (it && it[3] && (!/\d/.test(it[2]) || parseInt(it[2], 10) === 1)) break;
      para.push(l);
    }
    const setext = i < lines.length ? lines[i].match(SETEXT) : null;
    const body = para.map((p, k) => (k ? p.replace(/^ +/, '') : p.replace(/^ {0,3}/, ''))).join('\n').trimEnd();
    markInline(start, i);
    if (setext) { const n = setext[1][0] === '=' ? 1 : 2; out.push(`<h${n}>${inline(body, ctx)}</h${n}>\n`); i++; continue; }
    // [[contents]] alone on its line: the page's On this page list goes here (md-contents.js), [[contents 2-3]] for Heading 2 to 3.
    const toc = !tight && para.length === 1 && body.trim().match(/^\[\[contents(?: +([1-6](?:-[1-6])?))?\]\]$/);
    if (toc) { out.push(`<nav class="fe-toc"${toc[1] ? ` data-levels="${toc[1]}"` : ''}></nav>\n`); continue; }
    out.push(tight ? `${inline(body, ctx)}` : `<p>${inline(body, ctx)}</p>\n`);
  }
  return out;
}
function list(lines, start, ctx, offset, depth, tight) {
  const first = lines[start].match(ITEM), ordered = /\d/.test(first[2]), mark = ordered ? first[2].at(-1) : first[2];
  const same = (m) => m && (ordered ? /\d/.test(m[2]) && m[2].at(-1) === mark : m[2] === mark);
  const items = [];
  let i = start, loose = false;
  while (i < lines.length) {
    const m = lines[i].match(ITEM);
    if (!same(m) || HR.test(lines[i])) break;
    const at = i, indent = listIndent(m), body = [lines[i].slice(indent)];
    for (i++; i < lines.length; i++) {
      const l = lines[i];
      if (!l.trim()) {
        let n = i + 1;
        while (n < lines.length && !lines[n].trim()) n++;
        if (n < lines.length && lines[n].match(/^ */)[0].length >= indent) { body.push(''); continue; }
        break;
      }
      if (l.match(/^ */)[0].length >= indent) { body.push(l.slice(indent)); continue; }
      const lazy = lazyListLine(l, body.at(-1).trim());
      if (lazy === null) break;
      body.push(lazy);
    }
    const next = i;
    let k = next;
    while (k < lines.length && !lines[k].trim()) k++;
    if (k > next && k < lines.length && same(lines[k].match(ITEM))) { loose = true; i = k; }
    items.push({ body, at });
    if (body.some((l, n) => !l.trim() && n < body.length - 1)) loose = true;
  }
  if (depth >= BLOCK_NESTING) return { html: ctx.scanInline ? '' : asText(lines.slice(start, i), tight), next: i };
  let html = '';
  for (const { body, at } of items) {
    const t = body.slice();
    const task = t[0].match(/^\[([ xX])\] +(.*)$/);
    const box = task ? `<input${/x/i.test(task[1]) ? ' checked=""' : ''} disabled="" type="checkbox"> ` : '';
    if (task) t[0] = task[2];
    const inner = blocks(t, ctx, !loose, offset + at, depth + 1);
    if (box && inner.length) inner[0] = loose ? inner[0].replace(/^<p>/, `<p>${box}`) : box + inner[0];
    else if (box) inner.push(box);
    html += `<li>${inner.join('')}</li>\n`;
  }
  const n = ordered ? parseInt(first[2], 10) : 1;
  const tagName = ordered ? 'ol' : 'ul';
  return { html: `<${tagName}${ordered && n !== 1 ? ` start="${n}"` : ''}>\n${html}</${tagName}>\n`, next: i };
}

// A thematic break can only start in the final run of its marker and spaces. Find that run once
// so nested markers followed by other text do not repeatedly test the rest of the line.
function ruleSuffix(line) {
  let i = line.length - 1;
  while (line[i] === ' ') i--;
  const mark = line[i];
  if (mark !== '-' && mark !== '*' && mark !== '_') return Infinity;
  while (line[i] === mark || line[i] === ' ') i--;
  return i + 1;
}

// A fence or multiline raw HTML block is 'code', a definition is { label, href, title }, and other lines are null.
// A list marker that opens a literal still belongs to the numbered list.
export function markdownLineKinds(lines, literalItems) {
  const kinds = [], indents = [];
  let close = null, literalDepth = 0, afterBlanks = 0, above;
  for (const [i, raw] of lines.entries()) {
    const blank = !raw.trim(), leading = /^ */.exec(raw)[0].length;
    let depth = 0;
    if (blank && i < afterBlanks) depth = indents.length;
    else {
      let available = leading;
      if (blank && indents.length) {
        afterBlanks = i + 1;
        while (afterBlanks < lines.length && !lines[afterBlanks].trim()) afterBlanks++;
        available = /^ */.exec(lines[afterBlanks] ?? '')[0].length;
      }
      while (depth < indents.length && indents[depth] <= available) depth++;
    }
    let at = indents[depth - 1] ?? 0;
    if (!blank && depth < indents.length) {
      const lazy = lazyListLine(raw.slice(at), above?.trim());
      if (lazy !== null) {
        if (QUOTE.test(lazy)) depth = indents.length;
        else {
          at = leading;
          depth = lazyListLine(lazy, true) === null ? depth + 1 : indents.length;
        }
      }
    }
    indents.length = depth;
    if (depth < literalDepth) close = null;
    if (close) {
      if (close.test(raw.slice(at))) close = null;
      kinds.push('code');
      above = raw;
      continue;
    }
    // A definition can't interrupt a paragraph (CAP-T10MD9.json).
    const ref = raw.match(REF);
    if (ref && (!above?.trim() || isHeading(above) || HR.test(above))) {
      kinds.push({ label: ref[1], href: ref[2].replace(/^<|>$/g, ''), title: ref[3] ? ref[3].slice(1, -1) : null });
      continue;
    }
    let ruleFrom;
    ITEM_AT.lastIndex = at;
    for (let item; (item = ITEM_AT.exec(raw)); ITEM_AT.lastIndex = at) {
      ruleFrom ??= ruleSuffix(raw);
      if (at >= ruleFrom && HR.test(raw.slice(at))) break;
      at += listIndent(item);
      indents.push(at);
    }
    const inner = raw.slice(at), fence = inner.match(FENCE);
    const htmlEnd = fence ? null : rawBlockEnd(inner);
    close = fence ? fenceEnd(fence[1]) : htmlEnd && !htmlEnd.test(inner) ? htmlEnd : null;
    if (close) {
      literalDepth = indents.length;
      if (literalDepth > depth) literalItems?.add(i);
    }
    kinds.push(close ? 'code' : null);
    above = raw;
  }
  return kinds;
}
export const refKey = (label) => label.toLowerCase().replace(/\s+/g, ' ').trim();

const ADDRESS_TOKEN = /\\[!-/:-@[-`{-~]|`+|\*+|_+|~+|!\[|[<\[\]]|(?:https?:\/\/|www\.)/gi;

function labelEnds(source) {
  const open = [], ends = new Int32Array(source.length);
  for (let at = 0; at < source.length; at++) {
    const c = source[at];
    if (c === '\\') at++;
    else if (c === '[') open.push(at);
    else if (c === ']' && open.length) ends[open.pop()] = at;
  }
  return ends;
}

// Index the next matching run by length. Emphasis also accepts a prefix of a longer run.
// An opener can start just after an escaped backtick.
function codeClosers(source, prefix = false) {
  const closes = new Int32Array(source.length), next = new Map();
  for (let i = source.length - 1; i >= 0; i--) {
    if (source[i] !== '`') continue;
    const end = i + 1;
    for (; source[i] === '`'; i--) closes[i] = next.get(end - i) ?? 0;
    const length = end - i - 1;
    for (let n = prefix ? 1 : length; n <= length; n++) next.set(n, i + 1);
  }
  return closes;
}

function scanInlineDestinations(source, refs, visit) {
  if (!source.includes('[')) return;
  const tokens = new RegExp(ADDRESS_TOKEN), ends = labelEnds(source);
  const root = { start: 0, close: source.length }, scopes = [root], ctx = { refs, failedTitle: newFailedTitle() };
  const delimiters = { exact: {}, candidates: {}, skip: {} };
  let closes, commentEnd = 0, firstBracketEnd = -1;
  while (true) {
    const scope = scopes.at(-1), limit = scope.close;
    const token = tokens.exec(source);
    if (!token || token.index >= limit) {
      if (scope === root) break;
      if (scope.target?.address) visit(...scope.target.address);
      tokens.lastIndex = scope.end;
      scopes.pop();
      continue;
    }
    const at = token.index, raw = token[0], mark = raw[0];
    if (mark === ']') continue;
    tokens.lastIndex = Math.min(tokens.lastIndex, limit);
    if (mark === '*' || mark === '_' || mark === '~') {
      const inner = emphasis(source, at, tokens.lastIndex, scope, delimiters);
      if (inner) {
        scopes.push(inner);
        tokens.lastIndex = inner.start;
      }
    } else if (mark === '`') {
      closes ??= codeClosers(source);
      const end = closes[at];
      if (end && end + raw.length <= limit) tokens.lastIndex = end + raw.length;
    } else if (token[0] === '<') {
      if (source.startsWith('<!--', at)) {
        if (commentEnd < at + 4) {
          const end = source.indexOf('-->', at + 4);
          commentEnd = end < 0 ? Infinity : end;
        }
        if (commentEnd + 3 <= limit) tokens.lastIndex = commentEnd + 3;
        continue;
      }
      TAG_AT.lastIndex = at;
      const tag = TAG_AT.exec(source);
      if (tag && TAG_AT.lastIndex <= limit) {
        tokens.lastIndex = TAG_AT.lastIndex;
        if (!tag[1] && DROPPED_WITH_CONTENT.test(tag[2])) tokens.lastIndex += pastDropped(source.slice(tokens.lastIndex, limit), tag[2]);
        continue;
      }
      LIKE_TAG.lastIndex = at;
      const like = LIKE_TAG.exec(source);
      if (like && LIKE_TAG.lastIndex <= limit) {
        const start = at + 1;
        scopes.push({ start, close: start + like[1].length, end: LIKE_TAG.lastIndex });
        tokens.lastIndex = start;
      }
    } else if (token[0] === '![' || token[0] === '[') {
      const image = token[0] === '![', open = tokens.lastIndex - 1, close = ends[open];
      if (!close) continue;
      // Definitions cannot contain a literal ]. Only normalize a shortcut label that can match one.
      if (refs.size && firstBracketEnd < open) firstBracketEnd = source.indexOf(']', open + 1);
      const target = link(source, open, ctx, close, limit, firstBracketEnd === close);
      if (!target) continue;
      if (image) {
        if (target.address) visit(...target.address);
        tokens.lastIndex = target.end;
      } else scopes.push({ start: open + 1, close, end: target.end, target });
    } else if (/^[hw]/i.test(raw) && (at === scope.start || !WORD_IN_ADDRESS.test(source[at - 1] || ' '))) {
      const length = autolinkLength(source, at, limit);
      if (length) tokens.lastIndex = at + length;
    }
  }
}

// The block parser expands each tab to four spaces. Translate its columns back into the source.
function rawColumn(line, column) {
  if (!line.includes('\t')) return column;
  let width = 0, at = 0;
  while (width < column) width += line[at++] === '\t' ? 4 : 1;
  return at;
}

// Change the addresses in Markdown source without changing its formatting, titles or code examples.
export function mapMarkdownDestinations(text, swap) {
  if (!text.includes('[')) return text;
  const parts = text.split(/(\r\n?|\n)/);
  let start = 0;
  const rows = parts.filter((_, i) => i % 2 === 0).map((raw, i) => {
    const row = { raw, normalized: raw.replaceAll('\t', '    '), start };
    start += raw.length + (parts[2 * i + 1]?.length ?? 0);
    return row;
  });
  const kinds = markdownLineKinds(rows.map((row) => row.normalized));
  const refs = new Map();
  const edits = [];
  const visit = (at, end) => {
    const address = text.slice(at, end), next = swap(address);
    if (next !== address) edits.push({ at, end, next });
  };
  const body = rows.filter(({ raw, start }, i) => {
    const def = kinds[i], href = def?.href;
    if (href === undefined) return true;
    const key = refKey(def.label);
    if (!refs.has(key)) refs.set(key, def);
    const at = /^ {0,3}\[[^\]]+\]:[ \t]*<?/.exec(raw)?.[0].length;
    if (at !== undefined && raw.startsWith(href, at)) visit(start + at, start + at + href.length);
    return false;
  });
  const scanInline = (first, lines, from = 0, to) => {
    let length = 0;
    const spans = lines.map((line, i) => {
      const { raw, normalized, start } = body[first + i];
      // Lists and quotes remove prefixes. Lazy continuations and task labels can trim trailing spaces.
      const column = normalized.trimEnd().length - line.trimEnd().length;
      const left = rawColumn(raw, column + from);
      const part = raw.slice(left, to === undefined ? raw.length : rawColumn(raw, column + to));
      const span = { part, at: length, offset: start + left - length };
      length += part.length + 1;
      return span;
    });
    let n = 0;
    scanInlineDestinations(spans.map(({ part }) => part).join('\n'), refs, (at, end) => {
      while (spans[n + 1]?.at <= at) n++;
      visit(at + spans[n].offset, end + spans[n].offset);
    });
  };
  blocks(body.map((row) => row.normalized), { scanInline });
  let out = '', from = 0;
  for (const { at, end, next } of edits.sort((a, b) => a.at - b.at)) {
    out += text.slice(from, at) + next;
    from = end;
  }
  return out + text.slice(from);
}

// The blocks, each ending in a new line. Options: scriptNote is written where a script was, onScript is told of one,
// takenIds (a Set) holds ids the page already uses (its sections' anchors), which raw HTML may not take.
export function markdownParts(source, opts = {}) {
  const refs = new Map(), lines = [];
  const raws = String(source).replace(/\r\n?/g, '\n').replace(/\t/g, '    ').split('\n'), kinds = markdownLineKinds(raws);
  raws.forEach((raw, i) => {
    const k = kinds[i];
    if (k && k !== 'code') { if (!refs.has(refKey(k.label))) refs.set(refKey(k.label), { href: k.href, title: k.title }); } else lines.push(raw);
  });
  return blocks(lines, { refs, ...opts });
}
// The Markdown block's page: no new lines between blocks. A script is dropped. opts.takenIds as in markdownParts.
export const markdownHtml = (source, opts = {}) => markdownParts(source, { takenIds: opts.takenIds, inlineImages: opts.inlineImages, autolink: opts.autolink }).map((p) => p.replace(/\n$/, '')).join('');
