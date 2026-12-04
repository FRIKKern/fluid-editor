// The names the top bar's Undo and Redo and their history menus show for a step, in plain words (ours, not read on the
// oracle). The stored label stays as it is (checks and undo-keep.js read it); only what is shown is put into words:
// 'Moved t to 2/3/5/9' reads 'Moved the Text "Welcome to Fluid Engine"', 'Section s customHeight set to 40' reads
// 'Changed the section's height'. A block goes by its Layers name when it has one, else its kind and, for a Text, its
// first words cut at WORDS_CUT characters; a section by its own name, else its first words. A label no pattern knows is shown as stored.
import { words } from './section-layouts.js';

export const WORDS_CUT = 24;
const KINDS = { text: 'Text', button: 'Button', shape: 'Shape', image: 'Image', video: 'Video', form: 'Form', accordion: 'Accordion', scrolling: 'Scrolling', line: 'Line', map: 'Map', code: 'Code', markdown: 'Markdown', embed: 'Embed', social: 'Social Links', stack: 'Stack', audio: 'Audio', quote: 'Quote' };
// A section setting by its plain name; one not listed reads by its own camelCase split into words.
const SECTION_SETTINGS = { customHeight: 'height', height: 'height', rows: 'rows', gap: 'gap', rowGap: 'row gap', valign: 'alignment', theme: 'theme', bgFilter: 'background filter', bgFilterStrength: 'background filter strength', bgOverlayOpacity: 'overlay', bgSpeed: 'background speed', art: 'background art', artShuffle: 'background art', artSeg: 'background art', artPreset: 'background art', artFilter: 'background art', artInvert: 'background art colors' };

export function cut(text, n = WORDS_CUT) {
  const t = String(text || '').replace(/\s+/g, ' ').trim();
  if (t.length <= n) return t;
  // A cut between an emoji's two halves drops the lone first half, so no broken character shows.
  const head = t.slice(0, n).replace(/[\uD800-\uDBFF]$/, ''), sp = head.lastIndexOf(' ');
  return `${(sp > 0 ? head.slice(0, sp) : head).replace(/[\s,.;:!?-]+$/, '')}…`;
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
export function sectionWords(model, id) {
  const s = (model?.sections || []).find((x) => x.id === id);
  if (s?.name) return `the section "${cut(s.name)}"`; // its own name (section-name.js)
  const said = s ? cut(plain(s.blocks.flatMap((b) => [b, ...(b.children || [])]).filter((b) => b.type === 'text').map(words).join(' '))) : '';
  return said ? `the section "${said}"` : 'the section';
}
const setting = (act) => SECTION_SETTINGS[act] || act.replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase();

const GRID = String.raw`\d+/\d+/\d+/\d+`;
const PATTERNS = [
  [new RegExp(`^(?:Keyboard )?(moved|resized|Moved|Resized) (\\S+) to ${GRID}$`), (m, at) => `${m[1][0].toUpperCase()}${m[1].slice(1)} ${at.block(m[2])}`],
  [new RegExp(`^Keyboard (moved|resized) (\\d+) blocks to ${GRID}$`), (m) => `${m[1] === 'moved' ? 'Moved' : 'Resized'} ${m[2]} blocks`],
  [/^Moved (\S+) to another section$/, (m, at) => `Moved ${at.block(m[1])} to another section`],
  [/^Moved (\S+) (forward|backward)$/, (m, at) => `Moved ${at.block(m[1])} ${m[2]}`],
  [/^Moved (\S+) front$/, (m, at) => `Brought ${at.block(m[1])} to the front`],
  [/^Moved (\S+) back$/, (m, at) => `Sent ${at.block(m[1])} to the back`],
  [/^Edited text in (\S+)$/, (m, at) => `Edited ${at.block(m[1])}`],
  [/^Pinned (\S+)$/, (m, at) => `Pinned ${at.block(m[1])}`],
  [/^Moved section (\S+)$/, (m, at) => `Moved ${at.section(m[1])}`],
  [/^Move Section (Up|Down) (\S+)$/, (m, at) => `Moved ${at.section(m[2])} ${m[1].toLowerCase()}`],
  [/^Renamed section (\S+)$/, (m, at) => `Named ${at.section(m[1])}`],
  [/^Showed every block of (\S+) on mobile$/, (m, at) => `Showed every block of ${at.section(m[1])} on mobile`],
  [/^Section (\S+) (?:customHeight|height) set to .*$/, () => 'Changed the section\'s height'],
  [/^Section (\S+) hidden set to (true|false)$/, (m, at) => `${m[2] === 'true' ? 'Hid' : 'Showed'} ${at.section(m[1])}`],
  [/^Section (\S+) color (changed|reset)$/, (m) => `${m[2] === 'reset' ? 'Reset' : 'Changed'} the section's color`],
  [/^Section (\S+) background .+$/, () => 'Changed the section\'s background'],
  [/^Section (\S+) (\w+) set to .*$/, (m) => `Changed the section's ${setting(m[2])}`],
  // A setting on one block, 'Gap set on t' or 'Align Left on t': only when t is a block on the page.
  [/^(.+?) set on (\S+)$/, (m, at) => at.has(m[2]) && `Changed the ${m[1].toLowerCase()} of ${at.block(m[2])}`],
  [/^(.+?) on (\S+)$/, (m, at) => at.has(m[2]) && `${m[1]} on ${at.block(m[2])}`],
];

// label: a step's stored name; model: the page now, to find its blocks and sections by id.
export function stepWords(label, model) {
  if (!label) return label;
  const at = { has: (id) => !!findBlock(model, id), block: (id) => blockName(findBlock(model, id)), section: (id) => sectionWords(model, id) };
  for (const [re, say] of PATTERNS) {
    const m = label.match(re);
    if (!m) continue;
    const out = say(m, at);
    if (out) return out;
  }
  return label;
}
