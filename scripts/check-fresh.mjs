// A fitted rule counts only on reads it hasn't seen (lane brief). So a finding that scores a fresh round must show it:
// (a) it names its predictions file, and that file was committed before the capture started and hasn't changed since;
// (b) each scored case has two reads that agree, or the finding names the case in `unsteady`.
//     "Agree" is on the whole read, unless the predictions file declares what a case scores (`compare`, below).
// oracle-capture --predictions writes what this reads: { startedAt, predictions: { file, commit, committedAt, sha256 } }.
// The predictions file lists its cases: "cases": { "<case>": ["read label", "second read label"] }.
// A finding claims a fresh round if it has `predictions`, a <name>-PREDICTED.json beside it, or a question that says
// its predictions were pushed first. Squash merges flatten a branch's commits, so the time is the one recorded at capture;
// where the commit is still in the local history, its time must match.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const DIR = new URL('../parity/findings/', import.meta.url);

// Findings from before this check (2026-11-09). They stay as they are; nothing new joins this list.
// One exception, the lead's ruling: CAP-T12YSCALE, its three rounds read on a branch cut before this check, each one's
// predictions pushed before its first shot (UTC): fb887ed 15:41 against 15:44, a9f12f8 15:59 against 16:01, 249574d 16:15 against 16:16.
// The same for CAP-A2SHRINKB: read on a branch cut before this check, its predictions pushed in 714cb9a at 16:02:48 against
// its capture at 16:03:09 (UTC, the capture log); its second read, CAP-A2SHRINKB2, claims no round of its own.
const GRANDFATHERED = new Set(`
CAP-T12YSCALE CAP-A2SHRINKB
CAP-79ONTOP CAP-82UNDO CAP-93HR CAP-98 CAP-98SPLIT CAP-A2DELETE CAP-A2FRESH CAP-A2STOPNEW CAP-A2TYPEDNEW CAP-E4ENTER
CAP-E4FRESH CAP-E4REOPEN2 CAP-E4REOPEN3 CAP-E4SCORE CAP-E5HEAD2 CAP-E5WHERE CAP-E5WHERE2 CAP-E7BOX CAP-E7REOPEN3
CAP-E7REOPEN4 CAP-E7SCORE CAP-ESC2 CAP-P3ALIGN2 CAP-P3ALIGN3 CAP-P3ALIGN4 CAP-P3FRAME CAP-P3PREDICT CAP-P3PREDICT2
CAP-P3TOPS CAP-P3UNDO CAP-P3UNDO2 CAP-R2PTR CAP-R2TWICE CAP-R2WIDEDROP CAP-R2WIDEFALL CAP-RESIZESCROLL2
CAP-RESIZESCROLL3 CAP-RESIZESCROLL4 CAP-RESIZESCROLLPREDICT CAP-SELECTLETGO CAP-SHORTPULL CAP-STOPMOVE CAP-STOPMOVE2
CAP-STOPMOVE3 CAP-STOPMOVEPREDICT CAP-T10EDITS CAP-T10EDITS2 CAP-T10EDITS3 CAP-T10FRESH CAP-T10PHONEA CAP-T10PHONEB
CAP-T10PHONEC CAP-T10PHONED CAP-T10PHONEE CAP-T10ROWS2 CAP-T10SCORE CAP-T10SCORE2 CAP-T11ZOOMKEYS CAP-T12CHARTCELLS
CAP-T12INSTAASPECT-A CAP-T12INSTAASPECT-B CAP-T12INSTAASPECT-C CAP-T12INSTAASPECT-D CAP-T12INSTAASPECT-E
CAP-T12INSTAASPECT-F CAP-T12INSTAASPECT-G CAP-T12INSTAFLOOR-1 CAP-T12INSTAFLOOR-2 CAP-T12NLUNDO CAP-T12QUOTE
CAP-T12QUOTEROWS CAP-T12TILT CAP-T12TILT-SCORE CAP-T15BLEND CAP-T15CHEAP CAP-T15FRESH CAP-T15FRESH2 CAP-T15FRESH3
CAP-T15STAGE4 CAP-T15STAGE5 CAP-T15STAGE6-SCORE CAP-T15STAGE7-SCORE CAP-T15STAGE8-SCORE CAP-T3EMPTY CAP-T3EMPTY2
CAP-T3EMPTY3 CAP-T7ORDER CAP-T7THICK CAP-TEXTPRESS CAP-TEXTPRESS2 CAP-TEXTSECOND CAP-TEXTSHRINK CAP-TEXTWIDTH6
CAP-TEXTWIDTH7 CAP-TEXTWIDTH8 CAP-U10ALIGNPREDICT CAP-U10BAND CAP-U10BAND-PREDICT CAP-U10BAND2 CAP-U10FAMILYPREDICT
CAP-U10FLIPPREDICT CAP-U10LISTGAP-UL2 CAP-U10LISTGAP-UL5 CAP-U10MIXPREDICT CAP-U10MIXPREDICT2 CAP-U10MIXPREDICT3
CAP-U10PADPREDICT CAP-U10PADREFIT1 CAP-U10PANELPREDICT CAP-U10PREDICT2 CAP-U10PREDICT3 CAP-U10ROWSPREDICT
CAP-U10SHAREPREDICT CAP-U10STEPPREDICT CAP-U10TEXTMIXPREDICT CAP-U10WORDSPREDICT CAP-U12ASSIGNPREDICT
CAP-U12LISTPREDICT CAP-U12PREDICT CAP-U12PREDICT2 CAP-U12PREDICT3 CAP-U4PINTO CAP-U4PINTO2 CAP-U9BAND
CAP-U9BAND-PREDICT CAP-U9CLOSE CAP-U9DEMO CAP-U9DEMO-PREDICT CAP-U9FADE4PREDICT CAP-U9PREDICT CAP-U9PREDICT2
CAP-U9REST-PREDICT CAP-U9REST-PREDICT2 CAP-U9REST-PREDICT3 CAP-U9SCROLL3 CAP-X2LEFTPREDICT CAP-X2RESIZED CAP-X2STEPS
CAP-X2STEPS2 CAP-X2STEPS3 CAP-X2UNREAD CAP-X2WIDTHS CAP-X2WIDTHS2 CAP-X2WIDTHS3 CAP-X6DESKROWS CAP-X6FARSETTLE
CAP-X6FLICKRPHONE CAP-X6FLOORSPHONE CAP-X6PHONEROWS CAP-X6SUMMARYFAR CAP-X6SUMMARYWALK CAP-X8LAG CAP-X8LAG2 CAP-X8LAG3
CAP-X8NEXT CAP-X8QUOTE CAP-X8ROWS CAP-X8ROWS2 CAP-X8ROWS3 CAP-X8TYPES CAP-X8TYPES2 CAP-Y2KEYS CAP-Y2KEYS2 CAP-Y2KEYS3
CAP-Y2KEYS4 CAP-Y2KEYS5 CAP-Y2KEYS6 CAP-Y2KEYS7 CAP-Y2KEYS8 CAP-Y2KEYS9 CAP-Y2SCORE CAP-Z3PATH CAP-Z3PATH2 CAP-Z3SCORE
CAP-U10ENDSPREDICT
CAP-X8QUOTEREST CAP-X8QUOTEREST2 CAP-X8QUOTEREST3 CAP-X8QUOTEREST4 CAP-X8QUOTEREST5
`.trim().split(/\s+/));
// CAP-U10ENDSPREDICT joined by the lead's ruling: its predictions were pushed in c9ebc9d before the reads, which predate #515.
// CAP-X8QUOTEREST to REST5 by the lead's ruling (#768): each case's two reads are in two captures (task: two sessions), predictions pushed first.

const CLAIM = /predictions? (were )?pushed|pushed first|-PREDICTED/i;
const claims = (f, hasSibling) => !!f.predictions || hasSibling || CLAIM.test(String(f.question || ''));
// A predictions file is no finding: a file that some finding names as its predictions file is skipped, whatever its own
// keys (CAP-U10OPEN-PREDICT.json lists its "predictions", lead's ruling 2026-11-10). found maps a file name to its JSON.
const toCheck = (found) => {
  const named = new Set(Object.values(found).map((f) => f?.predictions?.file).filter(Boolean));
  return Object.keys(found).filter((n) => !named.has(n));
};

// Key order doesn't make two reads differ, and neither do block ids: a case built twice mints new blocks, so a
// stack read's `id`s never match (CAP-A2SHRINKB1: every case differed by its ids alone), nor a block read's
// `data-test`, the same id on the block's element (CAP-X2TOUCHTYPES: every case differed by it alone).
// Inside read HTML, the text editor's own id and the page's generated ids (":r16:") are new on each build too (CAP-R2UNDOTWO:
// every case with a Text differed by them alone).
const ID_KEYS = new Set(['id', 'data-test']);
const HTML_IDS = (s) => s.replace(/data-rte-id="[^"]*"/g, 'data-rte-id=""').replace(/"(:r[0-9a-z]+:)"/g, '":r:"');
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).filter((k) => !ID_KEYS.has(k)).sort().map((k) => [k, canon(v[k])])) : typeof v === 'string' ? HTML_IDS(v) : v);
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));

// What a case scores (task-a316ea30). Raw reads differ in fields no case scores: a section's row size where the scored area
// is the same (CAP-T12SUMMARYSKEL), a panel top 1 px apart inside the scoring's 1 px (CAP-P3PANELTOP). Naming those cases
// unsteady blurs the word. So a predictions file may declare
//   "compare": { "fields": ["panel.box", "areas.*.0"], "tolerance": 1, "cases": { "<case>": { "fields": [...], "tolerance": 0 } } }
// and A and B are then compared on those fields only, numbers within the tolerance (default 0; everything else exactly, as
// `same` does). A field is a dotted path into a read; "*" takes every item of a list or value of an object. `cases` may give
// one case its own fields or tolerance. The declaration sits in the predictions file, so its sha256 and its commit before
// the capture hold it too: it can't be loosened once the reads are seen. A field that selects nothing in either read, an
// unknown case or a malformed declaration fails; it never falls back to the raw reads. With no `compare`, nothing changes.
// Frame traces (CAP-T15CHASE) have no such mode: their rows never repeat, so they stay named unsteady and are scored per read.
const SEG = /^(?:\*|[^.*]+)$/;
export function compareSpec(compare, cases) {
  if (compare === undefined) return { spec: null };
  const one = (c, where) => {
    if (!c || typeof c !== 'object' || Array.isArray(c)) return `${where} is not an object`;
    if (c.fields !== undefined && (!Array.isArray(c.fields) || !c.fields.length || !c.fields.every((x) => typeof x === 'string' && x.split('.').every((g) => SEG.test(g))))) return `${where}.fields must be a non-empty list of dotted paths`;
    if (c.tolerance !== undefined && !(typeof c.tolerance === 'number' && Number.isFinite(c.tolerance) && c.tolerance >= 0)) return `${where}.tolerance must be a number, 0 or more`;
    return null;
  };
  const bad = one(compare, 'compare');
  if (bad) return { error: bad };
  if (!compare.fields) return { error: 'compare.fields must be a non-empty list of dotted paths' };
  const known = new Set(['fields', 'tolerance', 'cases']);
  const extra = Object.keys(compare).filter((k) => !known.has(k));
  if (extra.length) return { error: `compare has unknown key(s) ${extra.join(', ')}` };
  if (compare.cases !== undefined && (!compare.cases || typeof compare.cases !== 'object' || Array.isArray(compare.cases))) return { error: 'compare.cases is not an object' };
  const per = compare.cases ?? {};
  for (const [k, c] of Object.entries(per)) {
    if (!Object.hasOwn(cases, k)) return { error: `compare.cases names "${k}", which is no case` };
    const b = one(c, `compare.cases["${k}"]`);
    if (b) return { error: b };
    const x = Object.keys(c).filter((y) => y !== 'fields' && y !== 'tolerance');
    if (x.length) return { error: `compare.cases["${k}"] has unknown key(s) ${x.join(', ')}` };
  }
  const tol = compare.tolerance ?? 0;
  const own = (k) => (Object.hasOwn(per, k) ? per[k] : {});
  return { spec: (k) => ({ fields: own(k).fields ?? compare.fields, tolerance: own(k).tolerance ?? tol }) };
}

// Every [path, value] a dotted path selects in a read.
const select = (v, segs, at = '') => {
  if (!segs.length) return [[at, v]];
  if (v === null || typeof v !== 'object') return [];
  const [g, ...rest] = segs;
  const keys = g === '*' ? (Array.isArray(v) ? Object.keys(v) : Object.keys(v).filter((k) => !ID_KEYS.has(k)).sort()) : Object.hasOwn(v, g) ? [g] : [];
  return keys.flatMap((k) => select(v[k], rest, at ? `${at}.${k}` : k));
};
// Two values agree: numbers within tol, the rest as `same` reads them.
const near = (a, b, tol) => {
  if (typeof a === 'number' && typeof b === 'number') return Math.abs(a - b) <= tol;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => near(x, b[i], tol));
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    const ka = Object.keys(a).filter((k) => !ID_KEYS.has(k)).sort(), kb = Object.keys(b).filter((k) => !ID_KEYS.has(k)).sort();
    return ka.length === kb.length && ka.every((k, i) => k === kb[i] && near(a[k], b[k], tol));
  }
  return same(a, b);
};
// Why two reads differ on what the case scores, or null when they agree. Each field must select something in both: a field
// that selects nothing in either is `hard`, a declaration that reads nothing, which naming the case unsteady can't excuse.
export function scoredDiffer(a, b, { fields, tolerance }) {
  for (const f of fields) {
    const sa = select(a, f.split('.')), sb = select(b, f.split('.'));
    if (!sa.length && !sb.length) return { hard: true, why: `compare field "${f}" selects nothing in either read` };
    if (sa.length !== sb.length || sa.some(([p], i) => p !== sb[i][0])) return { why: `field "${f}" selects ${sa.map(([p]) => p).join(', ') || 'nothing'} in one read and ${sb.map(([p]) => p).join(', ') || 'nothing'} in the other` };
    const i = sa.findIndex(([, x], j) => !near(x, sb[j][1], tolerance));
    if (i >= 0) return { why: `${sa[i][0]} differs beyond ${tolerance}: ${JSON.stringify(sa[i][1])} and ${JSON.stringify(sb[i][1])}` };
  }
  return null;
}

// What is wrong with one fresh finding. predText is its predictions file's text (null if missing); gitTime is the
// commit's time from the local history (null if the commit isn't there).
export function freshFails(f, predText, gitTime) {
  const p = f.predictions, out = [];
  if (!p?.file || !p.commit || !p.committedAt || !p.sha256) return ['no predictions record: run oracle-capture with --predictions <file>'];
  const started = Date.parse(f.startedAt), committed = Date.parse(p.committedAt);
  if (Number.isNaN(started)) out.push('no startedAt');
  if (Number.isNaN(committed)) out.push('predictions committedAt is no time');
  if (!(committed < started)) out.push(`predictions committed at ${p.committedAt}, not before the capture started at ${f.startedAt}`);
  if (gitTime && Date.parse(gitTime) !== committed) out.push(`commit ${p.commit.slice(0, 7)} has time ${gitTime}, the finding says ${p.committedAt}`);
  if (predText == null) return [...out, `no ${p.file}`];
  if (createHash('sha256').update(predText).digest('hex') !== p.sha256) out.push(`${p.file} changed after the read`);
  let cases, compare;
  try { ({ cases, compare } = JSON.parse(predText)); } catch { return [...out, `${p.file} does not parse`]; }
  if (!cases || !Object.keys(cases).length) return [...out, `${p.file} lists no cases`];
  const { spec, error } = compareSpec(compare, cases);
  if (error) return [...out, `${p.file}: ${error}`];
  const unsteady = new Set(f.unsteady || []), reads = f.reads || {};
  for (const [k, labels] of Object.entries(cases)) {
    if (!Array.isArray(labels) || labels.length !== 2) { out.push(`case "${k}" needs two read labels`); continue; }
    const missing = labels.filter((l) => !(l in reads));
    if (missing.length) { out.push(`case "${k}": no read "${missing.join('", "')}"`); continue; }
    const [a, b] = [reads[labels[0]], reads[labels[1]]];
    if (!spec) { if (!same(a, b) && !unsteady.has(k)) out.push(`case "${k}": its two reads differ, and it isn't named unsteady`); continue; }
    const d = scoredDiffer(a, b, spec(k));
    if (d?.hard) out.push(`case "${k}": ${d.why}`);
    else if (d && !unsteady.has(k)) out.push(`case "${k}": its two reads differ on what it scores (${d.why}), and it isn't named unsteady`);
  }
  return out;
}

const fails = [];
let proofs = 0;

// Proof the guard can fail, on a planted finding.
{
  const text = JSON.stringify({ cases: { one: ['a', 'a again'] } });
  const sha256 = createHash('sha256').update(text).digest('hex');
  const good = { startedAt: '2026-11-09T12:00:00.000Z', predictions: { file: 'P.json', commit: 'abc1234', committedAt: '2026-11-09T11:00:00Z', sha256 }, reads: { a: { x: 1, y: 2 }, 'a again': { y: 2, x: 1 } } };
  const proof = (why, ok) => { proofs++; if (!ok) fails.push(`the guard itself: ${why}`); };
  const simultaneous = freshFails({ ...good, startedAt: good.predictions.committedAt }, text, null);
  proof('predictions must precede the first read',
    simultaneous.length === 1 && simultaneous[0].includes('not before the capture'));
  proof('a good round passes', freshFails(good, text, '2026-11-09T12:00:00+01:00').length === 0);
  proof('predictions committed after the read started fail', freshFails({ ...good, predictions: { ...good.predictions, committedAt: '2026-11-09T12:30:00Z' } }, text, null).length > 0);
  proof('a commit time other than the recorded one fails', freshFails(good, text, '2026-11-09T12:30:00Z').length > 0);
  proof('changed predictions fail', freshFails(good, text.replace('one', 'two'), null).length > 0);
  const differ = { ...good, reads: { a: { x: 1 }, 'a again': { x: 2 } } };
  proof('two reads that differ fail', freshFails(differ, text, null).length > 0);
  proof('two reads that differ, named unsteady, pass', freshFails({ ...differ, unsteady: ['one'] }, text, null).length === 0);
  proof('two builds that differ by block ids alone pass', freshFails({ ...good, reads: { a: { stack: [{ id: '3_631', z: ['2', '2'] }] }, 'a again': { stack: [{ id: '5_631', z: ['2', '2'] }] } } }, text, null).length === 0);
  proof('two block reads that differ by data-test alone pass', freshFails({ ...good, reads: { a: { block: { desktop: '1/2/3/8', data: { 'data-test': 'yui_1_438', 'data-is-selected': 'true' } } }, 'a again': { block: { desktop: '1/2/3/8', data: { 'data-test': 'yui_2_420', 'data-is-selected': 'true' } } } } }, text, null).length === 0);
  proof('two HTML reads that differ by editor ids alone pass', freshFails({ ...good, reads: { a: { htmlOf: '<div data-rte-id="90b0" aria-owns=":r16:"><p>lorem</p></div>' }, 'a again': { htmlOf: '<div data-rte-id="0218" aria-owns=":r4u:"><p>lorem</p></div>' } } }, text, null).length === 0);
  proof('two HTML reads that differ in their words fail', freshFails({ ...good, reads: { a: { htmlOf: '<div data-rte-id="90b0"><p>lorem</p></div>' }, 'a again': { htmlOf: '<div data-rte-id="0218"><p>ipsum</p></div>' } } }, text, null).length > 0);
  proof('two block reads that differ in selection fail', freshFails({ ...good, reads: { a: { block: { data: { 'data-test': 'yui_1', 'data-is-selected': 'true' } } }, 'a again': { block: { data: { 'data-test': 'yui_2', 'data-is-selected': 'false' } } } } }, text, null).length > 0);
  proof('two builds whose blocks differ fail', freshFails({ ...good, reads: { a: { stack: [{ id: '3_631', z: ['2', '2'] }] }, 'a again': { stack: [{ id: '5_631', z: ['1', '1'] }] } } }, text, null).length > 0);
  proof('no predictions record fails', freshFails({ question: 'Predictions pushed first' }, null, null).length > 0);
  // What a case scores (compare): planted rounds with the declaration in the predictions file, so its sha256 covers it.
  const withCompare = (compare, reads, extra = {}, cases = { one: ['a', 'a again'] }) => {
    const t = JSON.stringify({ cases, compare });
    return [{ ...good, ...extra, predictions: { ...good.predictions, sha256: createHash('sha256').update(t).digest('hex') }, reads }, t];
  };
  // A rejected declaration must fail validation itself, before comparing any readings.
  proof('explicitly empty scored fields fail',
    compareSpec({ fields: [] }, {}).error === 'compare.fields must be a non-empty list of dotted paths');
  proof('negative tolerance fails validation',
    compareSpec({ fields: ['x'], tolerance: -1 }, {}).error === 'compare.tolerance must be a number, 0 or more');
  const moved = scoredDiffer({ boxes: { a: 1 } }, { boxes: { b: 1 } }, { fields: ['boxes.*'], tolerance: 0 });
  proof('a different path with the same value differs',
    moved?.why === 'field "boxes.*" selects boxes.a in one read and boxes.b in the other');
  const top = (y, rows) => ({ panel: { box: [1258, y, 320, 421] }, section: { rows: 11, rowSizes: rows } });
  proof('compare: a 1 px top inside a tolerance of 1 passes', freshFails(...withCompare({ fields: ['panel.box'], tolerance: 1 }, { a: top(177, '30.1x11'), 'a again': top(178, '38.2x11') }), null).length === 0);
  proof('compare: a 2 px top beyond a tolerance of 1 fails', freshFails(...withCompare({ fields: ['panel.box'], tolerance: 1 }, { a: top(177, '30.1x11'), 'a again': top(179, '30.1x11') }), null).length > 0);
  proof('compare: beyond the tolerance, named unsteady, passes', freshFails(...withCompare({ fields: ['panel.box'], tolerance: 1 }, { a: top(177, 'x'), 'a again': top(179, 'x') }, { unsteady: ['one'] }), null).length === 0);
  proof('compare: a field no case scores (row size) differing alone passes', freshFails(...withCompare({ fields: ['section.rows'] }, { a: top(177, '30.1x11'), 'a again': top(177, '38.2x11') }), null).length === 0);
  proof('compare: a scored field differing in text fails', freshFails(...withCompare({ fields: ['section.rowSizes'] }, { a: top(177, '30.1x11'), 'a again': top(177, '38.2x11') }), null).length > 0);
  const starFails = freshFails(...withCompare({ fields: ['areas.*.0'] }, { a: { areas: [['1/2/12/20', 'x'], ['1/2/3/4', 'y']] }, 'a again': { areas: [['1/2/12/20', 'z'], ['1/2/3/5', 'y']] } }), null);
  proof('compare: "*" reaches every item (the second area differs)', starFails.length === 1 && starFails[0].includes('areas.1.0'));
  proof('compare: "*" with .0 leaves the unscored second column out', freshFails(...withCompare({ fields: ['areas.*.0'] }, { a: { areas: [['1/2/12/20', 'x'], ['1/2/3/4', 'y']] }, 'a again': { areas: [['1/2/12/20', 'z'], ['1/2/3/4', 'w']] } }), null).length === 0);
  proof('compare: "*" over an object ignores key order, as same does', freshFails(...withCompare({ fields: ['o.*'] }, { a: { o: { p: 1, q: 2 } }, 'a again': { o: { q: 2, p: 1 } } }), null).length === 0);
  const two = { one: ['a', 'a again'], two: ['b', 'b again'] };
  const twoFails = freshFails(...withCompare({ fields: ['panel.box'], cases: { one: { tolerance: 2 } } }, { a: top(177, 'x'), 'a again': top(179, 'x'), b: top(177, 'x'), 'b again': top(179, 'x') }, {}, two), null);
  proof('compare: a tolerance for one case alone holds only there', twoFails.length === 1 && twoFails[0].startsWith('case "two"'));
  const ownFields = freshFails(...withCompare({ fields: ['panel.box'], cases: { one: { fields: ['section.rows'] } } }, { a: top(177, 'x'), 'a again': top(190, 'x'), b: top(177, 'x'), 'b again': top(190, 'x') }, {}, two), null);
  proof('compare: a case\'s own fields replace the top-level ones', ownFields.length === 1 && ownFields[0].startsWith('case "two"'));
  proof('compare: a field that selects nothing fails, even named unsteady', freshFails(...withCompare({ fields: ['panel.boxx'], tolerance: 1 }, { a: top(177, 'x'), 'a again': top(177, 'x') }, { unsteady: ['one'] }), null).length > 0);
  proof('compare: a field read in one run only fails', freshFails(...withCompare({ fields: ['panel.box'] }, { a: top(177, 'x'), 'a again': { section: {} } }), null).length > 0);
  proof('compare: a case it names that is no case fails', freshFails(...withCompare({ fields: ['panel.box'], cases: { two: { tolerance: 5 } } }, { a: top(177, 'x'), 'a again': top(177, 'x') }), null).length > 0);
  proof('compare: an inherited name (constructor) is no case and fails', freshFails(...withCompare({ fields: ['panel.box'], cases: { constructor: { tolerance: 5 } } }, { a: top(177, 'x'), 'a again': top(177, 'x') }), null).length > 0);
  proof('compare: cases that is null fails', freshFails(...withCompare({ fields: ['panel.box'], cases: null }, { a: top(177, 'x'), 'a again': top(177, 'x') }), null).length > 0);
  proof('compare: a read key named like the hard message stays excusable when unsteady', freshFails(...withCompare({ fields: ['compare field'] }, { a: { 'compare field': 1 }, 'a again': { 'compare field': 2 } }, { unsteady: ['one'] }), null).length === 0);
  proof('compare: a negative tolerance fails', freshFails(...withCompare({ fields: ['panel.box'], tolerance: -1 }, { a: top(177, 'x'), 'a again': top(177, 'x') }), null).length > 0);
  proof('compare: no fields fails', freshFails(...withCompare({ tolerance: 1 }, { a: top(177, 'x'), 'a again': top(177, 'x') }), null).length > 0);
  proof('compare: an unknown key (normalize) fails', freshFails(...withCompare({ fields: ['panel.box'], normalize: 'trace' }, { a: top(177, 'x'), 'a again': top(177, 'x') }), null).length > 0);
  proof('no compare: the same 1 px top still fails, as before', freshFails({ ...good, reads: { a: top(177, 'x'), 'a again': top(178, 'x') } }, text, null).length > 0);
  proof('no compare: a row size differing alone still fails, as before', freshFails({ ...good, reads: { a: top(177, '30.1x11'), 'a again': top(177, '38.2x11') } }, text, null).length > 0);
  proof('compare: block ids still don\'t count inside a scored field', freshFails(...withCompare({ fields: ['stack'] }, { a: { stack: [{ id: '3_631', z: ['2', '2'] }] }, 'a again': { stack: [{ id: '5_631', z: ['2', '2'] }] } }), null).length === 0);
  const planted = { 'F.json': { predictions: { file: 'P.json' } }, 'P.json': { predictions: [{ case: 'one' }] }, 'Q.json': { predictions: [{ case: 'one' }] } };
  proof('a file a finding names as its predictions file is skipped', !toCheck(planted).includes('P.json'));
  proof('a file no finding names, with a "predictions" key, is still checked', toCheck(planted).includes('Q.json') && claims(planted['Q.json'], false));
}

const gitTimeOf = (commit) => {
  try { return execFileSync('git', ['show', '-s', '--format=%cI', commit], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null; } catch { return null; }
};

const files = new Set(readdirSync(DIR).filter((n) => n.endsWith('.json')));
let fresh = 0;
const found = {};
for (const n of files) {
  if (n.endsWith('-PREDICTED.json')) continue;
  try { found[n] = JSON.parse(readFileSync(new URL(n, DIR), 'utf8')); } catch { continue; } // check-findings reports files that don't parse
}
for (const n of toCheck(found)) {
  const name = n.slice(0, -5), f = found[n];
  if (!f || typeof f !== 'object' || !claims(f, files.has(`${name}-PREDICTED.json`)) || GRANDFATHERED.has(name)) continue;
  fresh++;
  const pred = f.predictions?.file && existsSync(new URL(f.predictions.file, DIR)) ? readFileSync(new URL(f.predictions.file, DIR), 'utf8') : null;
  for (const why of freshFails(f, pred, f.predictions?.commit ? gitTimeOf(f.predictions.commit) : null)) fails.push(`${n}: ${why}`);
}
for (const name of GRANDFATHERED) if (!files.has(`${name}.json`)) fails.push(`grandfathered ${name}.json is gone: take it off the list`);

if (fails.length) { console.error(`check-fresh: ${fails.length} problem(s)\n  ${fails.join('\n  ')}`); process.exit(1); }
console.log(`check-fresh: ${fresh} fresh round(s) hold, ${GRANDFATHERED.size} from before are grandfathered, ${proofs} guard proofs hold`);
