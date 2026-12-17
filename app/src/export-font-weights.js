// Export HTML puts in only the font styles the page uses (ours; export-fonts.js calls it). usedStyles reads the page's own
// CSS (its <style> rules and style="" attributes: Site Styles, the theme, Text blocks' inline styles) for each family's
// weights and italics, as keys like '400', '400i', '500'; a rule naming no family adds its style to every family, and
// <b>/<strong> add 700, <em>/<i> add italic. keepRule says whether a service @font-face rule is one of them; a family the
// page never names keeps every rule, since a family may come in by a way not read here.
const name = (s) => s.trim().replace(/^['"]|['"]$/g, '').trim();
const unq = (s) => name(s).toLowerCase();
const families = (v) => v.split(',').map(name).filter((f) => f && !/^(inherit|initial|unset|revert|var\()/i.test(f));
const weightOf = (v) => {
  const w = v.trim().toLowerCase();
  if (w === 'normal') return '400';
  if (w === 'bold' || w === 'bolder') return '700';
  return /^[1-9]00$/.test(w) ? w : null;
};
const SIZE = /^(?:[\d.]+(?:[a-z]+|%)|xx?-(?:small|large)|small|medium|large|larger|smaller)(?:\/\S+)?$/i;

// One block of declarations: { fams, key } or null when it says nothing of family, weight or style.
function readDecls(text) {
  let fams = null, weight = null, italic = null;
  for (const d of text.split(';')) {
    const i = d.indexOf(':');
    if (i < 0) continue;
    const prop = d.slice(0, i).trim().toLowerCase(), val = d.slice(i + 1).replace(/!important/i, '').trim();
    if (prop === 'font-family') fams = families(val);
    else if (prop === 'font-weight') weight = weightOf(val) || weight;
    else if (prop === 'font-style') italic = /^(italic|oblique)/i.test(val);
    else if (prop === 'font') {
      // font: [style] [variant] [weight] size[/line-height] family
      const parts = val.split(/\s+/), at = parts.findIndex((p) => SIZE.test(p));
      if (at < 0) continue;
      for (const p of parts.slice(0, at)) {
        if (/^(italic|oblique)$/i.test(p)) italic = true;
        else if (weightOf(p)) weight = weightOf(p);
      }
      fams = families(parts.slice(at + 1).join(' '));
    }
  }
  if (!fams?.length && weight === null && italic === null) return null;
  return { fams: fams || [], key: (weight || '400') + (italic ? 'i' : '') };
}

const decode = (s) => s.replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, '&');

// Read in one pass each, as a regex that retries at every character would read on to the end from each: an unclosed <style>,
// /* or { reads to the end once, not once per character after it.
// The text of each <style ...>...</style>, as /<style\b[^>]*>([\s\S]*?)<\/style>/gi matches.
function styleTexts(html) {
  const out = [], open = /<style\b/gi, close = /<\/style>/gi;
  for (let m; (m = open.exec(html));) {
    const gt = html.indexOf('>', m.index + 6);
    if (gt < 0) break;
    close.lastIndex = gt + 1;
    const end = close.exec(html);
    if (!end) break;
    out.push(html.slice(gt + 1, end.index));
    open.lastIndex = close.lastIndex;
  }
  return out;
}
// The CSS without its /* */ comments, as .replace(/\/\*[\s\S]*?\*\//g, '') leaves it; an unclosed /* stays.
function uncommented(css) {
  let out = '', from = 0;
  for (let at; (at = css.indexOf('/*', from)) >= 0;) {
    const end = css.indexOf('*/', at + 2);
    if (end < 0) break;
    out += css.slice(from, at);
    from = end + 2;
  }
  return out + css.slice(from);
}
// Each [prelude, declarations] of a rule with no brace inside, as /([^{}]*)\{([^{}]*)\}/g matches: from where the last one
// ended, the brace-free text up to a {, then the brace-free text up to a }.
function ruleBlocks(css) {
  const out = [];
  let from = 0, at = 0;
  for (;;) {
    while (at < css.length && css[at] !== '{' && css[at] !== '}') at++;
    if (at >= css.length) break;
    if (css[at] === '}') { from = ++at; continue; }
    let end = at + 1;
    while (end < css.length && css[end] !== '{' && css[end] !== '}') end++;
    if (end >= css.length) break;
    if (css[end] === '{') { from = at + 1; at = end; continue; }
    out.push([css.slice(from, at), css.slice(at + 1, end)]);
    from = at = end + 1;
  }
  return out;
}

// { Family: ['400', '400i', '500'] } for every family the page's CSS names, its regular 400 always among them. extraCss:
// a shared stylesheet the page links instead of holding (Export Site's site.css).
export function usedStyles(html, extraCss = '') {
  const blocks = [];
  const css = uncommented(styleTexts(html).concat(extraCss).join('\n'));
  for (const [prelude, decls] of ruleBlocks(css)) if (!/@font-face/i.test(prelude)) blocks.push(decls);
  for (const m of html.matchAll(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/gi)) blocks.push(decode(m[2] ?? m[3]));
  const named = new Map(), all = new Set(); // family (lower case) -> { name, keys }; keys from rules naming no family
  if (/<(b|strong)\b/i.test(html)) all.add('700');
  if (/<(em|i)\b/i.test(html)) all.add('400i');
  for (const b of blocks) {
    const got = readDecls(b);
    if (!got) continue;
    if (!got.fams.length) { all.add(got.key); continue; }
    for (const f of got.fams) { // named as the CSS first writes it
      if (!named.has(f.toLowerCase())) named.set(f.toLowerCase(), { name: f, keys: new Set(['400']) });
      named.get(f.toLowerCase()).keys.add(got.key);
    }
  }
  const out = {};
  for (const { name, keys } of named.values()) out[name] = [...new Set([...keys, ...all])].sort();
  return out;
}

const ruleFamily = (rule) => unq((/font-family\s*:\s*([^;}]+)/i.exec(rule) || [])[1] || '');

// Whether a service @font-face rule's weight (or weight range) and style is one the page uses. A rule for a family the
// page does not name is kept.
export const keepRule = (rule, used) => keeps(rule, ruleFamily(rule), usedByFamily(used), new Map());
// used's keys by family in lower case, the first of a family kept, as Object.entries(used).find would take it.
function usedByFamily(used) {
  const out = new Map();
  for (const [f, keys] of Object.entries(used)) if (!out.has(f.toLowerCase())) out.set(f.toLowerCase(), keys);
  return out;
}
// A family's keys read once, as keys.some below tests each: the weights of its regular keys and of its italic keys
// ('400i'), sorted, so a rule's weight or range is looked up, not compared with every key. null when a key is no string
// (or keys no array): those are tested key by key as before.
function weightsOf(keys) {
  if (!Array.isArray(keys) || !keys.every((k) => typeof k === 'string')) return null;
  const regular = [], italic = [];
  keys.forEach((k) => { const w = Number(k.replace('i', '')); if (!Number.isNaN(w)) (k.endsWith('i') ? italic : regular).push(w); });
  return [regular.sort((a, b) => a - b), italic.sort((a, b) => a - b)];
}
// Whether a sorted list holds a weight from lo to hi: the first at or over lo is at most hi.
function anyIn(ws, lo, hi) {
  let a = 0, b = ws.length;
  while (a < b) { const m = (a + b) >> 1; if (ws[m] < lo) a = m + 1; else b = m; }
  return a < ws.length && ws[a] <= hi;
}
function keeps(rule, fam, byFamily, read) {
  const keys = byFamily.get(fam);
  if (!fam || !keys) return true;
  const italic = /font-style\s*:\s*(italic|oblique)/i.test(rule);
  const ws = ((/font-weight\s*:\s*([^;}]+)/i.exec(rule) || [])[1] || '400').trim().split(/\s+/).map((w) => Number(weightOf(w) || w));
  const lo = ws[0], hi = ws[1] ?? ws[0];
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return true;
  if (!read.has(keys)) read.set(keys, weightsOf(keys));
  const sorted = read.get(keys);
  if (sorted) return anyIn(sorted[italic ? 1 : 0], lo, hi);
  return keys.some((k) => k.endsWith('i') === italic && Number(k.replace('i', '')) >= lo && Number(k.replace('i', '')) <= hi);
}

// The rules to put in: those the page uses, and every rule of a family none of whose rules it would otherwise keep.
export function keptRules(rules, used) {
  if (!rules.length) return []; // used is read only for a rule, as before
  const byFamily = usedByFamily(used), read = new Map(), fams = rules.map(ruleFamily), keep = rules.map((r, i) => keeps(r, fams[i], byFamily, read));
  const keptFams = new Set(fams.filter((f, i) => keep[i]));
  return rules.filter((r, i) => keep[i] || !keptFams.has(fams[i]));
}

// The words for the note: ', fonts: 3 of 8 styles kept (412 KB less)'; nothing when every style went in.
export const stylesNote = (kept, all, saved) => (kept < all
  ? `, fonts: ${kept} of ${all} styles kept${saved >= 500 ? ` (${Math.round(saved / 1000)} KB less)` : ''}` : '');
