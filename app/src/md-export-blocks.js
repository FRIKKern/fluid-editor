// Export Markdown's richer blocks (ours, export-markdown.js): a Chart as its data's table, a Menu as headings and priced
// list lines, Social Links as a list, a Map with a Business Name as its name and address, and the file's front matter.
import { chartOf } from './dialogs.js';
import { menuParse, MENU_TEXT, CURRENCY } from './standin-tiles.js';
import { DEFAULT_SOCIAL, safeHref, pageDescription } from './render.js';
import { socialKind } from './social-networks.js';
import { placeOf } from './map-place.js';
import { pageLang } from './page-seo.js';

const esc = (t) => String(t ?? '').replace(/([\\`*_[\]])/g, '\\$1');
const url = (u) => String(u).replace(/ /g, '%20').replace(/\(/g, '%28').replace(/\)/g, '%29');

// A Chart: its title in bold, its data as typed in a table (the first row the series' names), its caption in italics.
export function chartMarkdown(b) {
  const c = chartOf(b), w = Math.max(1, ...c.data.map((r) => r.length));
  const cell = (v) => esc(String(v ?? '').replace(/\s+/g, ' ').trim()).replace(/\|/g, '\\|');
  const row = (r) => `|${Array.from({ length: w }, (_, i) => cell(r[i])).map((v) => (v ? ` ${v} ` : ' ')).join('|')}|`;
  const table = [row(c.data[0]), `|${' --- |'.repeat(w)}`, ...c.data.slice(1).map(row)].join('\n');
  return [c.title && `**${esc(c.title)}**`, table, c.caption && `*${esc(c.caption)}*`].filter(Boolean).join('\n\n');
}

// A Menu tile: each menu's title a heading, each section's a sub-heading, each item 'Name — $14' with its description under it.
export function menuMarkdown(b) {
  const v = b.sp || {}, sign = CURRENCY[v.mnCurrency] || '$';
  const money = text => esc(text.replace(/\$(?=\s*\d)/g, () => sign));
  return menuParse(v.mnText ?? MENU_TEXT).map((m) => [m.title && `## ${esc(m.title)}`, m.description && esc(m.description), ...m.sections.map((s) => [
    s.title && `### ${esc(s.title)}`, s.description && esc(s.description),
    s.items.map((it) => [
      `- ${esc(it.title)}${it.price != null ? ` — ${sign}${money(it.price)}` : ''}`,
      ...it.desc.map(esc), ...it.options.map(money),
    ].join('\\\n  ')).join('\n'),
  ].filter(Boolean).join('\n\n'))].filter(Boolean).join('\n\n')).join('\n\n');
}

// Social Links: the site's links, each by its network's name.
export const socialMarkdown = (model) => (model?.socialLinks || DEFAULT_SOCIAL).filter((l) => !l.hidden && socialKind(l.url) && safeHref(l.url))
  .map((l) => `- [${esc(socialKind(l.url).aria)}](${url(l.url)})`).join('\n');

// A Map with a Business Name: the name in bold, then its address lines.
export const mapMarkdown = (b) => { const p = placeOf(b); return p.name ? [`**${esc(p.name)}**`, ...p.lines.map(esc)].join('\\\n') : ''; };

// The file's front matter, which site tools read: title, description (left out when the page has none) and language.
// A value YAML 1.1 would read as something else is quoted: a yes/no word (y, n, no, off...), and any single token that
// starts with a digit (2025-12-04 a date; 1e3, 0x1F, 1_000, 1.5 numbers).
const plain = (v) => /^[\p{L}\p{N}](?:[^:#"'\n]*[^\s:#"'])?$/u.test(v) && !/^(?:y|n|yes|no|true|false|on|off|null)$/i.test(v) && !/^\d[\w.+-]*$/.test(v);
const yaml = (v) => (plain(v) ? v : JSON.stringify(v));
export function frontMatter(model) {
  const d = pageDescription(model);
  return ['---', `title: ${yaml(model.title || 'Page')}`, ...(d ? [`description: ${yaml(d)}`] : []), `lang: ${yaml(pageLang(model))}`, '---'].join('\n');
}
