// Rules for parity/items.json from QUALITY.md: it has rows, unique ids, known
// statuses, milestones in docs/ROADMAP.md, a title and an area on every item,
// evidence on every done item, every finding or trace file the evidence cites
// by its whole path exists, and each out-of-scope part cites a decision that
// names the item. A done-known-miss item (docs/decisions/0008) lists each
// accepted miss with what it is, its measured size and the read that shows it,
// and every entry of a JSON known list is cited by some item.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { items, milestones } from './lib/board.mjs';

const all = items();
const ms = new Set(milestones().map((m) => m.id));
const errors = [];
const decisions = readdirSync(new URL('../docs/decisions/', import.meta.url));
export const STATUSES = ['done', 'done-known-miss', 'partial', 'open', 'unknown'];
// 0008: a size is a number with its unit, so the owner can weigh each miss.
export const UNITS = 'px, ms, s, rows, columns, degrees, %, or a count: cases, reads, steps, blocks, "N of M"';
const SIZE = /\d[\d.,]*\s*(?:(?:px|ms|s|rows?|columns?|degrees?|cases?|reads?|steps?|blocks?)\b|%|of \d)/;
// The JSON known lists a check reads: every entry must be one some item accepts.
const KNOWN_LISTS = ['parity/neworder-known.json'];
function missErrors(it) {
  const out = [];
  if (it.status !== 'done-known-miss') {
    if (it.knownMisses?.length) out.push(`${it.id}: knownMisses on a ${it.status} item (only done-known-miss carries them)`);
    return out;
  }
  if (!Array.isArray(it.knownMisses) || !it.knownMisses.length) return [`${it.id}: done-known-miss without a knownMisses list`];
  for (const [i, m] of it.knownMisses.entries()) {
    const at = `${it.id}: knownMisses[${i}]`;
    if (!m?.what) out.push(`${at} has no what`);
    if (!SIZE.test(String(m?.size ?? ''))) out.push(`${at} has no measured size (a number with ${UNITS}): ${m?.size ?? ''}`);
    if (!/^(?:parity\/findings|traces)\/[\w.-]+\.json$/.test(String(m?.read ?? ''))) out.push(`${at} has no read (a parity/findings or traces file)`);
    else if (!existsSync(new URL(`../${m.read}`, import.meta.url))) out.push(`${at} cites ${m.read}, which does not exist`);
    if (!['a', 'b', 'c'].includes(m?.kind)) out.push(`${at} needs kind a (frozen), b (unsteady) or c (needs a Save, a demo write or an account), docs/decisions/0008`);
  }
  return out;
}
// The rules for one item; the duplicate-id rule needs the whole list and stays below.
function itemErrors(it) {
  const out = [];
  if (!STATUSES.includes(it.status)) out.push(`${it.id}: unknown status ${it.status}`);
  if (!ms.has(it.milestone)) out.push(`${it.id}: milestone ${it.milestone} is not in docs/ROADMAP.md`);
  if (String(it.status ?? '').startsWith('done') && !it.evidence) out.push(`${it.id}: done without evidence`);
  out.push(...missErrors(it));
  // docs/decisions/0005: each out-of-scope part names the decision that removed it.
  // The decision must also name the item, so an entry cannot borrow another item's ruling.
  for (const o of it.outOfScope || []) {
    const n = String(o).match(/^(\d{4}):/)?.[1];
    const f = n && decisions.find((d) => d.startsWith(n));
    if (!f) out.push(`${it.id}: out-of-scope part without a decision: ${o}`);
    else if (!new RegExp(`(?<![\\w-])${it.id}(?![\\w-])`).test(readFileSync(new URL(`../docs/decisions/${f}`, import.meta.url), 'utf8'))) out.push(`${it.id}: out-of-scope part cites ${f}, which never names ${it.id}: ${o}`);
  }
  for (const [p] of String(it.evidence || '').matchAll(/(?<![\w/.-])(?:parity\/findings|traces(?:\/retired)?)\/[\w.-]+\.json/g)) {
    if (!existsSync(new URL(`../${p}`, import.meta.url))) out.push(`${it.id}: evidence cites ${p}, which does not exist`);
  }
  if (!it.title || !it.area) out.push(`${it.id}: needs a title and an area`);
  return out;
}
// Each JSON known-list entry ("CAP-NAME case words") is cited by some item: a knownMisses key equal to it, or,
// on an item that is not done-known-miss, evidence naming its read. A done-known-miss item must key each one.
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const keysOf = (it) => (Array.isArray(it.knownMisses) ? it.knownMisses : []).map((m) => m?.key).filter(Boolean);
const cited = (all, entry) => all.some((it) => keysOf(it).includes(entry)
  || (it.status === 'partial' && new RegExp(`(?<![\\w-])${reEsc(entry.split(' ')[0])}(?![\\w-])`).test(String(it.evidence || ''))));
function listErrors(all, lists) {
  const out = [];
  const every = new Set(lists.flatMap(([, entries]) => entries));
  for (const [file, entries] of lists) for (const e of entries) if (!cited(all, e)) out.push(`${file}: names "${e}", which no item cites (a knownMisses key, or a partial item's evidence naming its read)`);
  for (const it of all) for (const k of keysOf(it)) if (!every.has(k)) out.push(`${it.id}: knownMisses key "${k}" is in no known list (${KNOWN_LISTS.join(', ')})`);
  return out;
}
const lists = KNOWN_LISTS.map((f) => [f, JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url), 'utf8'))]);
errors.push(...listErrors(all, lists));
const seen = new Set();
for (const it of all) {
  if (seen.has(it.id)) errors.push(`${it.id}: duplicate id`);
  seen.add(it.id);
  errors.push(...itemErrors(it));
}
// Planted bad items, so a rule that stops firing fails here instead of passing quietly.
const proof = (name, ok) => { if (!ok) errors.push(`the guard itself: ${name}`); };
const base = { title: 't', area: 'a', status: 'done', milestone: [...ms][0] };
proof('evidence citing a missing finding is not rejected',
  itemErrors({ ...base, id: 'T998', evidence: 'see parity/findings/NOPE.json' }).some((e) => e.includes('parity/findings/NOPE.json, which does not exist')));
proof('an out-of-scope part whose decision never names its item is not rejected',
  itemErrors({ ...base, id: 'T999', evidence: 'x', outOfScope: ['0005: x'] }).some((e) => e.includes('cites 0005') && e.includes('never names T999')));
proof('a good planted item is rejected', itemErrors({ ...base, id: 'T997', evidence: 'x' }).length === 0);
const km = { ...base, id: 'T996', status: 'done-known-miss', evidence: 'x' };
const miss = { what: 'w', size: '2 px', read: 'parity/findings/UNREAD.json', kind: 'a' };
proof('a done-known-miss item without its miss list is not rejected', itemErrors(km).some((e) => e.includes('without a knownMisses list')));
proof('a known miss without a size is not rejected', itemErrors({ ...km, knownMisses: [{ ...miss, size: 'small' }] }).some((e) => e.includes('no measured size')));
proof('a known miss whose read does not exist is not rejected', itemErrors({ ...km, knownMisses: [{ ...miss, read: 'parity/findings/NOPE.json' }] }).some((e) => e.includes('NOPE.json, which does not exist')));
proof('a good done-known-miss item is rejected', itemErrors({ ...km, knownMisses: [miss] }).length === 0);
proof('a known-list entry no item cites is not rejected', listErrors([km], [['l.json', ['CAP-NOPE z9']]]).length === 1);
proof('a known-list entry only a done-known-miss item\'s evidence names is not rejected', listErrors([{ ...km, evidence: 'CAP-NOPE.json' }], [['l.json', ['CAP-NOPE z9']]]).length === 1);
proof('a known-list entry only a done item\'s evidence names is not rejected (0008: a partial item\'s evidence only)', listErrors([{ ...base, id: 'T993', status: 'done', evidence: 'CAP-NOPE.json' }], [['l.json', ['CAP-NOPE z9']]]).length === 1);
proof('a known-list entry a partial item\'s evidence names is rejected', listErrors([{ ...base, id: 'T992', status: 'partial', evidence: 'CAP-NOPE.json' }], [['l.json', ['CAP-NOPE z9']]]).length === 0);
proof('a key that is in no known list is not rejected', listErrors([{ ...km, knownMisses: [{ ...miss, key: 'CAP-NOPE z8' }] }], [['l.json', []]]).length === 1);
proof('a known miss with a kind other than a, b or c is not rejected', itemErrors({ ...km, knownMisses: [{ ...miss, kind: 'd' }] }).some((e) => e.includes('needs kind')));
proof('knownMisses on a partial item is not rejected', itemErrors({ ...base, id: 'T995', status: 'partial', knownMisses: [miss] }).some((e) => e.includes('knownMisses on a partial item')));
proof('a known miss without what is not rejected', itemErrors({ ...km, knownMisses: [{ ...miss, what: '' }] }).some((e) => e.includes('has no what')));
proof('a known miss whose read is not a findings or traces file is not rejected', itemErrors({ ...km, knownMisses: [{ ...miss, read: 'README.md' }] }).some((e) => e.includes('has no read')));
proof('a size with a unit only as a word start is not rejected', itemErrors({ ...km, knownMisses: [{ ...miss, size: '2 rowspan' }] }).some((e) => e.includes('no measured size')));
proof('an item with no status is not rejected', itemErrors({ ...base, id: 'T994', status: undefined }).some((e) => e.includes('unknown status')));
proof('a known-list entry an item keys is rejected', listErrors([{ ...km, knownMisses: [{ ...miss, key: 'CAP-NOPE z9' }] }], [['l.json', ['CAP-NOPE z9']]]).length === 0);
if (!all.length) errors.push('parity/items.json is empty');
if (errors.length) {
  console.error(errors.join('\n'));
  process.exit(1);
}
console.log(`items ok: ${all.length} items, ${ms.size} milestones`);
