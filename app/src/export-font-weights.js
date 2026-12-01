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

// { Family: ['400', '400i', '500'] } for every family the page's CSS names, its regular 400 always among them. extraCss:
// a shared stylesheet the page links instead of holding (Export Site's site.css).
export function usedStyles(html, extraCss = '') {
  const blocks = [];
  const css = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).concat(extraCss).join('\n').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) if (!/@font-face/i.test(m[1])) blocks.push(m[2]);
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
export function keepRule(rule, used) {
  const fam = ruleFamily(rule);
  const keys = Object.entries(used).find(([f]) => f.toLowerCase() === fam)?.[1];
  if (!fam || !keys) return true;
  const italic = /font-style\s*:\s*(italic|oblique)/i.test(rule);
  const ws = ((/font-weight\s*:\s*([^;}]+)/i.exec(rule) || [])[1] || '400').trim().split(/\s+/).map((w) => Number(weightOf(w) || w));
  const lo = ws[0], hi = ws[1] ?? ws[0];
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) return true;
  return keys.some((k) => k.endsWith('i') === italic && Number(k.replace('i', '')) >= lo && Number(k.replace('i', '')) <= hi);
}

// The rules to put in: those the page uses, and every rule of a family none of whose rules it would otherwise keep.
export function keptRules(rules, used) {
  const keep = rules.map((r) => keepRule(r, used));
  return rules.filter((r, i) => keep[i] || !rules.some((o, j) => keep[j] && ruleFamily(o) === ruleFamily(r)));
}

// The words for the note: ', fonts: 3 of 8 styles kept (412 KB less)'; nothing when every style went in.
export const stylesNote = (kept, all, saved) => (kept < all
  ? `, fonts: ${kept} of ${all} styles kept${saved >= 500 ? ` (${Math.round(saved / 1000)} KB less)` : ''}` : '');
