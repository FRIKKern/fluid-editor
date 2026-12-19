// The names the top bar's Undo and Redo and their history menus show for a step, in plain words (ours, not read on the
// oracle). The stored label stays as it is (checks and undo-keep.js read it); only what is shown is put into words:
// 'Moved t to 2/3/5/9' reads 'Moved the Text "Welcome to Fluid Engine"', 'Section s customHeight set to 40' reads
// 'Changed the section's height', 'Site Styles: darkMode.follow Follow visitor' reads 'Turned on Follow visitor for Dark
// Mode'. A block goes by its Layers name when it has one, else its kind and, for a Text, its first words cut at WORDS_CUT
// characters; a section by its own name, else its first words, else its place ('the second section'). No id or settings
// key is shown: a label no pattern knows is shown as stored, and every label the editor makes with one has a pattern.
import { words } from './section-layouts.js';
import { styleRowIndex } from './ss-search.js';
import { FONT_ROWS } from './ss-search-values.js';
import { THEME_NAMES } from './ss-dark-mode.js';

export const WORDS_CUT = 24;
const KINDS = { text: 'Text', button: 'Button', shape: 'Shape', image: 'Image', video: 'Video', form: 'Form', accordion: 'Accordion', scrolling: 'Scrolling', line: 'Line', map: 'Map', code: 'Code', markdown: 'Markdown', embed: 'Embed', social: 'Social Links', stack: 'Stack', audio: 'Audio', quote: 'Quote' };
// A section setting by its plain name; one not listed reads by its own camelCase split into words.
const SECTION_SETTINGS = { customHeight: 'height', height: 'height', rows: 'rows', gap: 'gap', rowGap: 'row gap', valign: 'alignment', theme: 'theme', bgFilter: 'background filter', bgFilterStrength: 'background filter strength', bgOverlayOpacity: 'overlay', bgSpeed: 'background speed', art: 'background art', artShuffle: 'background art', artSeg: 'background art', artPreset: 'background art', artFilter: 'background art', artInvert: 'background art colors' };

// A space or , . ; : ! ? - that ends the cut words; read back from the end, one character at a time, so a long run of them
// costs one pass (/[\s,.;:!?-]+$/ tried every start in the run and read on to its end: the square of its length).
const TRAIL = /[\s,.;:!?-]/;
const trimTrail = (s) => { let e = s.length; while (e > 0 && TRAIL.test(s[e - 1])) e--; return s.slice(0, e); };
export function cut(text, n = WORDS_CUT) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  // A cut between an emoji's two halves drops the lone first half, so no broken character shows.
  const head = t.slice(0, n).replace(/[\uD800-\uDBFF]$/, ''), sp = head.lastIndexOf(' ');
  return `${trimTrail(sp > 0 ? head.slice(0, sp) : head)}\u2026`;
}
const plain = (html) => String(html || '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");

function findBlock(model, id) {
  for (const s of model?.sections || []) for (const b of s.blocks || []) {
    if (b.id === id) return b;
    const child = (b.children || []).find((c) => c.id === id);
    if (child) return child;
  }
  return null;
}
// 'the Text "Welcome to Fluid…"', 'the Image', '"Hero"' for a block named in Layers; 'a block' when it is gone.
export function blockName(b) {
  if (!b) return 'a block';
  if (b.layerName) return `"${cut(b.layerName)}"`;
  const kind = b.type === 'shape' && b.label ? b.label : b.label === 'form' ? 'Form' : KINDS[b.type] || 'block';
  const said = b.type === 'text' ? cut(plain(words(b))) : '';
  return said ? `the ${kind} "${said}"` : `the ${kind}`;
}
const ORDINALS = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth'];
// 'the second section', 'section 12' past the tenth: a section with no name and no words, by its place on the page.
export const sectionPlace = (i) => (i < ORDINALS.length ? `the ${ORDINALS[i]} section` : `section ${i + 1}`);
// 'the section "Pricing"' by its own name (section-name.js), else its first words, else its place; 'a section' when gone.
export function sectionWords(model, id) {
  const list = model?.sections || [], i = list.findIndex((x) => x.id === id), s = list[i];
  if (!s) return 'a section';
  if (s.name) return `the section "${cut(s.name)}"`;
  const said = cut(plain((s.blocks || []).flatMap((b) => [b, ...(b.children || [])]).filter((b) => b.type === 'text').map(words).join(' ')));
  return said ? `the section "${said}"` : sectionPlace(i);
}
const setting = (act) => SECTION_SETTINGS[act] || act.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

// A Site Styles key by the row that sets it: 'type.h.lh' is 'Headings Line Height', 'darkMode.follow' 'Dark Mode'; a key no
// row draws reads by its last part split into words, never with its dots.
const human = (k) => k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, (c) => c.toUpperCase());
export function styleName(key) {
  const row = styleRowIndex().find((r) => r.key === key);
  if (!row) return human(key.split('.').pop());
  const [group, name] = row.path.split(' > ').slice(-2);
  return !name || name === group || name.startsWith(group) ? name || group : `${group} ${name}`;
}
const BOOL = { true: 'on', false: 'off', On: 'on', Off: 'off' };
// 'darkMode.follow Follow visitor', 'type.h.lh 1.4', 'darkMode.map.Light 1 Dark 2', 'h font Inter' (setSsValue and the font
// list in editor.js); anything else after 'Site Styles: ' is already words.
function styleWords(rest) {
  const map = rest.match(/^darkMode\.map\.(.+)$/);
  if (map) { const from = THEME_NAMES.find((n) => map[1].startsWith(`${n} `)); return from && `Set the dark theme for ${from} to ${map[1].slice(from.length + 1)}`; }
  if (/^darkMode\.follow /.test(rest)) return rest.endsWith(' Off') ? 'Turned off Dark Mode' : `Turned on ${rest.slice(16)} for Dark Mode`;
  const font = rest.match(/^(\w+) font (.+)$/), row = font && FONT_ROWS.find((r) => r.key === font[1]);
  if (row) return `Set the ${row.label} to ${font[2]}`;
  const set = rest.match(/^([a-zA-Z]\w*(?:\.\w+)+) (.*)$/);
  if (!set) return null;
  const name = styleName(set[1]);
  return set[2] in BOOL ? `Turned ${BOOL[set[2]]} ${name}` : `Set ${name} to ${set[2]}`;
}
const cap = (t) => `${t[0].toUpperCase()}${t.slice(1)}`;

const GRID = String.raw`\d+/\d+/\d+/\d+`;
// Each: [stored label, its words, where]. where: the words already say the section or place, so step-where.js adds no 'in …'.
const PATTERNS = [
  [new RegExp(`^(?:Keyboard )?(moved|resized|Moved|Resized) (\\S+) to ${GRID}$`), (m, at) => `${cap(m[1])} ${at.block(m[2])}`],
  [new RegExp(`^Keyboard (moved|resized) (\\d+) blocks to ${GRID}$`), (m) => `${m[1] === 'moved' ? 'Moved' : 'Resized'} ${m[2]} blocks`],
  [new RegExp(`^Placed (\\d+) blocks at ${GRID}$`), (m) => `Placed ${m[1]} blocks`],
  [new RegExp(`^Placed (\\S+) at ${GRID}$`), (m, at) => `Placed ${at.block(m[1])}`],
  [/^Moved (\d+) blocks by keyboard$/, (m) => `Moved ${m[1]} blocks`],
  [/^Moved (\S+) by keyboard$/, (m, at) => `Moved ${at.block(m[1])}`],
  [/^Moved (\S+) to another section$/, (m, at) => `Moved ${at.block(m[1])} to another section`, true],
  [/^Moved (\S+) to another page$/, (m, at) => `Moved ${at.section(m[1])} to another page`, true],
  [/^Moved (\S+) into a stack$/, (m, at) => `Moved ${at.block(m[1])} into a stack`],
  [/^Resized (\S+) in its stack$/, (m, at) => `Resized ${at.block(m[1])} in its stack`, true],
  [/^Moved (\S+) (forward|backward)$/, (m, at) => `Moved ${at.block(m[1])} ${m[2]}`],
  [/^Moved (\S+) front$/, (m, at) => `Brought ${at.block(m[1])} to the front`],
  [/^Moved (\S+) back$/, (m, at) => `Sent ${at.block(m[1])} to the back`],
  [/^Edited text in (\S+)$/, (m, at) => `Edited ${at.block(m[1])}`],
  [/^Pinned (\S+)$/, (m, at) => `Pinned ${at.block(m[1])}`],
  [/^Split (\S+) into \S+$/, (m, at) => `Split ${at.block(m[1])} into two texts`],
  [/^Joined (\d+) texts into (\S+)$/, (m, at) => `Joined ${m[1]} texts into ${at.block(m[2])}`],
  [/^(Hid|Showed) (\S+) on (desktop|mobile)$/, (m, at) => `${m[1]} ${at.block(m[2])} on ${m[3]}`],
  [/^Added (.+) to (\S+)$/, (m, at) => `Added ${m[1]} to ${at.section(m[2])}`, true],
  [/^Moved section (\S+)$/, (m, at) => `Moved ${at.section(m[1])}`, true],
  [/^Move Section (Up|Down) (\S+)$/, (m, at) => `Moved ${at.section(m[2])} ${m[1].toLowerCase()}`, true],
  [/^Renamed section (\S+)$/, (m, at) => `Named ${at.section(m[1])}`, true],
  [/^Cut section (\S+)$/, (m, at) => `Cut ${at.section(m[1])}`, true],
  [/^Pasted section (\S+)$/, (m, at) => `Pasted ${at.section(m[1])}`, true],
  [/^Duplicate Section (\S+)$/, (m, at) => `Duplicated ${at.section(m[1])}`, true],
  [/^Remove Section (\S+)$/, (m, at) => `Removed ${at.section(m[1])}`, true],
  [/^Reverted (\S+) to the last Save$/, (m, at) => `Reverted ${at.section(m[1])} to the last Save`, true],
  [/^Rows of (\S+):(?: (\d+))?$/, (m, at) => (m[2] ? `Set the rows of ${at.section(m[1])} to ${m[2]}` : `Changed the rows of ${at.section(m[1])}`), true],
  [/^Showed every block of (\S+) on mobile$/, (m, at) => `Showed every block of ${at.section(m[1])} on mobile`, true],
  [/^Section (\S+) (?:customHeight|height) set to .*$/, () => 'Changed the section\'s height'],
  [/^Section (\S+) hidden set to (true|false)$/, (m, at) => `${m[2] === 'true' ? 'Hid' : 'Showed'} ${at.section(m[1])}`, true],
  [/^Section (\S+) color (changed|reset)$/, (m) => `${m[2] === 'reset' ? 'Reset' : 'Changed'} the section's color`],
  [/^Section (\S+) background .+$/, () => 'Changed the section\'s background'],
  [/^Section (\S+) (\w+) set to .*$/, (m) => `Changed the section's ${setting(m[2])}`],
  [/^Site Styles: (.+)$/, (m) => styleWords(m[1])],
  // A setting on one block, 'Gap set on t' or 'Align Left on t': only when t is a block on the page.
  [/^(.+?) set on (\S+)$/, (m, at) => at.has(m[2]) && `Changed the ${m[1].toLowerCase()} of ${at.block(m[2])}`],
  [/^(.+?) on (\S+)$/, (m, at) => at.has(m[2]) && `${cap(m[1])} on ${at.block(m[2])}`],
];

// label: a step's stored name; model: the page now, to find its blocks and sections by id. { words, where } of the first
// pattern that gives words, null when none does.
function said(label, model) {
  const at = { has: (id) => !!findBlock(model, id), block: (id) => blockName(findBlock(model, id)), section: (id) => sectionWords(model, id) };
  for (const [re, say, where = false] of PATTERNS) {
    const m = label.match(re);
    if (!m) continue;
    const out = say(m, at);
    if (out) return { words: out, where };
  }
  return null;
}
export function stepWords(label, model) {
  return (label && said(label, model)?.words) || label;
}
// True when the step's words already name its section or place ('Added Text to the section "Our story"', 'Resized the
// Text in its stack'), so Undo shows no second 'in …' (step-where.js stepSections).
export const saysWhere = (label, model) => !!label && !!said(label, model)?.where;
