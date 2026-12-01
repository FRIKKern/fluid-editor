// Export HTML writes in only the font styles the page uses (ours; export-fonts.js calls it). usedStyles reads the page's
// own CSS: its <style> rules (site.css, Site Styles, the theme) and every style="" attribute (Text blocks' inline
// styles), plus <strong>/<b> (bold) and <em>/<i> (italic) in its markup. A style is a weight with 'i' when italic: '400',
// '400i', '500'. A rule that sets a weight or style without naming a family counts for every family the page names, and
// each named family keeps its regular '400' as the fallback. keepRule says whether one @font-face rule is among them; a
// family the page's CSS never names keeps all its rules, since nothing says which it needs.

const strip = (s) => s.replace(/!important/i, '').trim();
const unquote = (s) => s.trim().replace(/^['"]|['"]$/g, '').trim();
const GENERIC = /^(?:serif|sans-serif|monospace|cursive|fantasy|system-ui|ui-\w+|emoji|math|fangsong|inherit|initial|unset|revert|-apple-system|blinkmacsystemfont)$/i;
const names = (list) => list.split(',').map(unquote).filter((f) => f && !GENERIC.test(f) && !f.includes('var('));
const weightOf = (v) => (/^\d+$/.test(v) ? v : v === 'bold' ? '700' : v === 'normal' ? '400' : null);

// One declaration block's families, weight and italic: { families, weight, italic } (weight null when not set).
function lookOf(body) {
  const out = { families: [], weight: null, italic: false };
  for (const decl of body.split(';')) {
    const at = decl.indexOf(':');
    if (at < 0) continue;
    const prop = decl.slice(0, at).trim().toLowerCase(), value = strip(decl.slice(at + 1));
    if (prop === 'font-family') out.families = names(value);
    else if (prop === 'font-weight') out.weight = weightOf(value.toLowerCase()) ?? out.weight;
    else if (prop === 'font-style') out.italic = /^(?:italic|oblique)/i.test(value);
    else if (prop === 'font' && !/\b(?:inherit|initial|unset)\b|var\(/i.test(value)) {
      // font: [style] [weight] size[/line-height] family, …
      const m = /^(.*?)(?:^|\s)[\d.]+(?:px|r?em|%|pt|vw|vh|ch)(?:\/\S+)?\s+(.+)$/i.exec(value);
      if (!m) continue;
      const words = m[1].toLowerCase().split(/\s+/);
      out.families = names(m[2]);
      out.weight = words.map(weightOf).find(Boolean) ?? null;
      out.italic = words.some((w) => w === 'italic' || w === 'oblique');
    }
  }
  return out;
}

// Each family the page names, with the styles it asks for, sorted: { Poppins: ['400', '400i', '500'] }.
export function usedStyles(html) {
  const sheets = [...html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join('\n')
    .replace(/\/\*[\s\S]*?\*\//g, '').replace(/@font-face\s*\{[^}]*\}/g, '');
  const markup = html.replace(/<(style|script)\b[^>]*>[\s\S]*?<\/\1>/gi, '');
  const bodies = [...sheets.matchAll(/[^{}]*\{([^{}]*)\}/g)].map((m) => m[1]);
  for (const m of markup.matchAll(/\sstyle="([^"]*)"/gi)) bodies.push(m[1].replace(/&quot;|&#39;|&#x27;/g, "'").replace(/&amp;/g, '&'));
  const byFamily = new Map(), any = new Set();
  for (const body of bodies) {
    const { families, weight, italic } = lookOf(body);
    for (const f of families) if (!byFamily.has(f)) byFamily.set(f, new Set(['400']));
    if (!weight && !italic) continue;
    const key = `${weight || '400'}${italic ? 'i' : ''}`;
    if (families.length) for (const f of families) byFamily.get(f).add(key);
    else any.add(key);
  }
  if (/<(?:strong|b)\b/i.test(markup)) any.add('700');
  if (/<(?:em|i)\b/i.test(markup)) any.add('400i');
  const out = {};
  for (const [f, set] of byFamily) out[f] = [...new Set([...set, ...any])].sort((a, b) => parseInt(a, 10) - parseInt(b, 10) || a.localeCompare(b));
  return out;
}

// Whether a @font-face rule gives a style the page uses. A variable font's weight range (font-weight: 100 900) is kept
// when any used weight of its style falls inside it.
export function keepRule(rule, used) {
  const body = (/\{([^}]*)\}/.exec(rule) || [])[1] || '';
  const prop = (name) => strip((new RegExp(`(?:^|;)\\s*${name}\\s*:([^;]*)`, 'i').exec(body) || [])[1] || '');
  const family = unquote(prop('font-family')).toLowerCase();
  const own = Object.keys(used).find((f) => f.toLowerCase() === family);
  if (!own) return true;
  const italic = /^(?:italic|oblique)/i.test(prop('font-style'));
  const [lo, hi = lo] = (prop('font-weight') || '400').split(/\s+/).map((w) => Number(weightOf(w.toLowerCase()) ?? NaN));
  return used[own].some((s) => s.endsWith('i') === italic && parseInt(s, 10) >= lo && parseInt(s, 10) <= hi);
}

// The words the export note adds when some styles were left out: ', fonts: 3 of 8 styles kept (412 KB less)'.
export const stylesNote = (kept, all, saved) => (kept != null && all && kept < all
  ? `, fonts: ${kept} of ${all} style${all === 1 ? '' : 's'} kept${saved > 0 ? ` (${Math.round(saved / 1000)} KB less)` : ''}`
  : '');
