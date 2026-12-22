// A2. phone-order.js leaves a phone alone when a page holds something only a phone edit writes, and tells that by the
// field's name (phoneKeyed). This reads app/src for every field written for the phone view alone, so one that is added under
// a name phoneKeyed does not know fails here. Fields on a block's phone layout (layout.mobile) need no name.
import { readdirSync, readFileSync } from 'node:fs';
import { phoneKeyed } from '../../../app/src/phone-order.js';

const WAYS = [
  /=== 'mobile' \? '(\w+)' : '(?!desktop)\w+'/g, // the name picked by the view: designBag, kidSizeKey
  /(?:=== 'mobile'|[pP]hone\(\))[^;{}]*?\)\s*\(?\w+(?:\.\w+)*\.(\w+) *(?:\|\|=|\?\?=|=(?![=>]))/g, // if (bp === 'mobile') b.x = 1
  /(?:=== 'mobile'|[pP]hone\(\))\)? *\{[^{}]*?\b\w+(?:\.\w+)*\.(\w+) *(?:\|\|=|\?\?=|=(?![=>]))/g, // ... { b.x = 1; }
  /=== 'mobile' \? \(\w+\.(\w+) *(?:\|\|=|\?\?=)/g, // bp === 'mobile' ? (b.x ||= {}) : b
  /=== 'mobile'[^;{}]*= *\{ *\.\.\.[^{}]*?(\w+):/g, // if (bp === 'mobile') l[at] = { ...l[at], x: 1 }
  /\.(\w*Mobile) *(?:\|\|=|\?\?=|=(?![=>]))/g,
];
const written = (source) => WAYS.flatMap((way) => [...source.matchAll(way)].map((m) => m[1]));
const covered = (name) => phoneKeyed(name, {});
// Not a field of a block: the view's own name, a section's rows (rows.mobile, whose spare ones phone-order.js reads) and a
// section's own mark, which it reads by the names that start with phone.
const OTHER = new Set(['desktop', 'mobile', 'phoneEdited']);

export default ({ errors }) => {
  const dir = new URL('../../../app/src/', import.meta.url), found = new Map();
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    for (const name of written(readFileSync(new URL(file, dir), 'utf8'))) if (!OTHER.has(name)) found.set(name, file);
  }
  for (const [name, file] of found) if (!covered(name)) errors.push(`phone-only field ${name} (app/src/${file}) is no sign of a phone arranged by hand: give phoneKeyed in phone-order.js its name`);
  // The scan sees the ones there are, and a new one written in each of those ways.
  for (const name of ['designMobile', 'btnMobile', 'formMobile', 'socialMobile', 'waveMobile', 'bgFocalMobile', 'sizeM', 'phone', 'animPhoneGone']) if (!found.has(name)) errors.push(`phone-only fields: the scan no longer finds ${name}`);
  const plants = ["const k = bp === 'mobile' ? 'handheld' : 'size';", "if (bp === 'mobile' && on) b.handheld = 1;", "if (phone()) { const v = 1; b.handheld = v; }",
    "const o = bp === 'mobile' ? (b.handheld ||= {}) : b;", "if (bp === 'mobile') l[i] = { ...l[i], handheld: v };"];
  for (const line of plants) if (!written(line).includes('handheld')) errors.push('phone-only fields: the scan misses ' + line);
  if (covered('handheld')) errors.push('phone-only fields: an unknown name counts as covered');
};
