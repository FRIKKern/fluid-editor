// A2. A saved section never follows by itself. When a block is moved or added on desktop and the phone keeps its own order, the
// author is asked once per section and visit, and one press lets the phone follow (editor.js letPhoneFollow).
// Named phone-*, so it runs after md-html-paste-linear: phoneOverlaps' first call (phone-order.js sweepReady) puts a
// constructor on an array, and from then on Array map takes more stack in this process than that case has.
import { readdirSync, readFileSync } from 'node:fs';
import { editor, said } from './undo-move.mjs';
import { pick } from './block-insertion.mjs';
import { copySectionIds } from '../../../app/src/block-ids.js';
import { mergeNext, splitAt } from '../../../app/src/section-split.js';
import * as phone from '../../../app/src/phone-order.js';
import { undoToast } from '../../../app/src/undo-toast.js';

const text = JSON.stringify;
const T = (id, desktop, mobile, more = {}) => ({ id, type: 'text', layout: { desktop: { area: desktop, z: 1 }, mobile: { area: mobile, z: 1 } }, ...more });
const saved = (flags = {}) => ({ id: 's', rows: { desktop: 40, mobile: 9 }, ...flags, blocks: [T('a', [5, 2, 8, 14], [1, 2, 4, 10]), T('b', [12, 2, 15, 14], [4, 2, 7, 10]), T('c', [19, 2, 22, 14], [7, 2, 10, 10])] });
const reads = (s) => [...s.blocks].sort((p, q) => p.layout.mobile.area[0] - q.layout.mobile.area[0]).map((b) => b.id).join(' ');
const phoneOf = (s, but = []) => text([s.rows.mobile, ...s.blocks.filter((b) => !but.includes(b.id)).map((b) => [b.id, b.layout.mobile]).sort((p, q) => (p[0] < q[0] ? -1 : 1))]);
const block = (s, id) => s.blocks.find((b) => b.id === id);
function open(s, view = 'desktop', model = { sections: [s] }) {
  const e = editor(model, view), at = () => e.model().sections[0], json = () => text(e.model());
  said.length = 0;
  const step = (act) => { const before = json(); act(at()); e.commit(before, 'Edit'); };
  return { e, at, json, step,
    move: (id, area) => { e.select({ sid: 's', bid: id }); step((x) => { block(x, id).layout[view].area = area; }); },
    insert: (id, after) => step((x) => { e.addBlock('s', 'Text', view === 'desktop' ? (after ? [after] : []) : null); x.blocks.at(-1).id = id; e.select({ sid: 's', bid: id }); }) };
}
const LAST = [30, 2, 33, 14], OFFER = 'The phone keeps its own order';

export default ({ errors }) => {
  const check = (ok, what) => { if (!ok) errors.push('Let the phone follow: ' + what); };
  offer(check);
  again(check);
  note(check);
  views(check);
  button(check);
  marks(check);
  remaining(check);
  untouched(check);
};

function offer(check) {
  const o = open(saved()), start = o.json(), was = phoneOf(o.at());
  o.move('b', [13, 3, 16, 15]);
  check(!said.length, 'a nudge that keeps the order asks nothing');
  o.move('a', LAST);
  check(said.length === 1 && said[0].text === OFFER && said[0].label === 'Let the phone follow' && phoneOf(o.at()) === was, 'a move asks, and leaves the phone alone');
  const before = o.json(), steps = o.e.undoStack.length;
  said[0].run();
  check(reads(o.at()) === 'b c a' && o.at().phoneFollows === true && o.at().phoneAsked === true && o.e.undoStack.length === steps + 1 && said[1].text === 'The phone follows the desktop now' && !said[1].label, 'the press restacks the phone and says so, in one step');
  const after = o.json();
  o.e.undo();
  check(o.json() === before, 'one undo takes the whole press back');
  o.e.redo();
  check(o.json() === after, 'redo brings the whole press back');
  o.move('c', [1, 2, 4, 14]);
  check(reads(o.at()) === 'c b a' && said.at(-1).text === 'Also moved on the phone', 'from then on the phone follows, and the note says when it moves');
  while (o.e.undoStack.length) o.e.undo();
  check(o.json() === start, 'all undone, the page is as it was opened');
  o.move('a', LAST);
  check(said.length === 3, 'asked once per section and visit');

  const add = open(saved());
  add.insert('new', 'a');
  check(reads(add.at()) === 'a b c new' && phoneOf(add.at(), ['new']) === phoneOf({ ...saved(), rows: add.at().rows }) && said[0]?.text === OFFER, 'a new block goes below all others on the phone, moving none, and the author is asked');
  const end = open(saved());
  end.insert('new');
  check(reads(end.at()) === 'a b c new' && !said.length, 'a new block at the end is in its place: nothing to ask');

  // No offer, in the note or in Edit Section, when anything in the section is locked or hidden, or in the footer.
  const hidden = { desktop: { area: [1, 2, 3, 6], z: 1, hidden: true }, mobile: { area: [1, 2, 3, 10], z: 1 } };
  const HELD = { 'a locked block': (s) => { block(s, 'b').locked = true; }, 'a lock in a stack': (s) => { block(s, 'b').children = [{ id: 'k', locked: true }]; }, 'a block hidden on the phone': (s) => { block(s, 'b').layout.mobile.hidden = true; },
    'a block hidden on desktop': (s) => { block(s, 'b').layout.desktop.hidden = true; }, 'a hidden block in a stack': (s) => { block(s, 'b').children = [{ id: 'k', layout: hidden }]; }, 'a locked section': (s) => { s.locked = true; } };
  for (const [name, hold] of Object.entries(HELD)) {
    const s = saved();
    hold(s);
    const h = open(s), before2 = phoneOf(s);
    h.move('a', LAST);
    check(!said.length && !phone.canRestack(h.at()) && !h.e.letPhoneFollow('s') && phoneOf(h.at()) === before2, `${name}: no offer`);
  }
  check(!phone.canRestack({ ...saved({ phoneFollows: false }), locked: true }) && phone.canRestack(saved({ phoneFollows: false })) && phone.canRestack(saved()), 'Edit Section offers Restack on a stopped and on a saved section, never in a locked one');
  const foot = open(saved(), 'desktop', { sections: [], footer: [saved()] });
  check(phone.canRestack(foot.e.model().footer[0]) && !foot.e.letPhoneFollow('s') && !foot.e.model().footer[0].phoneFollows, 'no offer in the footer');
  const shown = open(saved(), 'mobile');
  shown.move('a', [20, 2, 23, 10]);
  check(!said.length, 'an edit in the phone view asks nothing');
}

// Asked again: on a page put in the place of this one, and when another note wrote over the offer before anyone saw it.
function again(check) {
  const o = open(saved()), ask = () => { said.length = 0; o.move('a', LAST); return said[0]?.text === OFFER; };
  check(ask(), 'asked the first time');
  o.e.replacePage({ sections: [saved()] }, 'Opened a page file');
  check(ask(), 'asked on a page opened or reset in the place of the first');
  o.e.replacePage({ sections: [saved()] }, 'Reset');
  ask();
  said[0]?.missed?.();
  o.move('a', [5, 2, 8, 14]);
  check(ask(), 'asked again when the offer was never seen');
}

// The note itself (undo-toast.js), on a page made of just what it uses.
function note(check) {
  const kept = globalThis.document, listeners = {};
  const button = { textContent: '', addEventListener: (_, fn) => { listeners.click = fn; } }, words = { textContent: '' }, canvas = { isConnected: true, focus() { page.activeElement = canvas; } };
  const box = { hidden: true, setAttribute() {}, append() {}, addEventListener: (type, fn) => { listeners[type] = fn; }, contains: (x) => x === button || x === box, querySelector: (q) => (q === 'span' ? words : button) };
  const page = { activeElement: canvas, body: {}, createElement: () => box };
  button.focus = () => { const from = page.activeElement; page.activeElement = button; listeners.focusin?.({ target: button, relatedTarget: from }); };
  button.blur = () => { page.activeElement = page.body; };
  globalThis.document = page;
  try {
    let step = 1, undone = 0, ran = 0, missed = 0;
    const toast = undoToast({ host: { append() {} }, top: () => [step, step], undo: () => { undone++; }, ms: 1e6 }), offer = { label: 'Yes', run: () => { ran++; }, missed: () => { missed++; } };
    toast.show('Offer', offer);
    toast.show('Set 1 block to Heading 1');
    check(missed === 1 && button.textContent === 'Undo', 'a note written over the offer in the same step: it was not seen');
    toast.show('Offer', offer);
    step++;
    toast.check();
    toast.show('Removed 1 block');
    check(missed === 1, 'an offer that went at the next step was seen');
    toast.drop?.();
    check(!box.hidden, 'a view that opens leaves a note with Undo alone');
    toast.show('Offer', offer);
    toast.drop?.();
    check(box.hidden, 'a view that opens takes the offer away');
    toast.show('Offer', offer);
    button.focus();
    listeners.click();
    check(ran === 1 && !undone && page.activeElement === canvas, 'a press runs the offer, and the focus goes back to where it was');
    toast.hide();
  } finally { globalThis.document = kept; }
}

// Preview, Mobile View and Edit Footer, each by the editor's own function: the offer goes, also one that closing an open text
// brings up on the way. Every name the function uses and this case does not is a stand-in that does nothing.
function views(check) {
  const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
  const fn = (name) => source.match(new RegExp('^function ' + name + '\\([\\s\\S]*?^}', 'm'))[0];
  const nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.iterator ? [][Symbol.iterator] : k === Symbol.toPrimitive ? () => '' : nothing), apply: () => nothing, set: () => true, construct: () => nothing });
  const run = (code, names) => {
    const scope = new Proxy(names, { has: (_, k) => typeof k === 'string' && k !== 'undefined', get: (t, k) => (k in t ? t[k] : k === Symbol.unscopables ? undefined : nothing), set: (t, k, v) => { t[k] = v; return true; } });
    return new Function('scope', `with (scope) { ${code} }`)(scope);
  };
  const footer = source.match(/bindFooterEdit\(doc, (\(\) => \{.*\})\);/)[1];
  for (const [name, code] of [['Mobile View', fn('setBp') + ' setBp("mobile");'], ['Preview', fn('setPreview') + ' setPreview(true);'], ['Edit Footer', `(${footer})();`]]) {
    let up = true;
    run(code, { String, Set, Map, model: { sections: [], footer: [] }, bp: 'desktop', editing: { sid: 's' }, finishTextEdit: () => { up = true; }, removedNote: { drop: () => { up = false; }, show() {}, hide() {} } });
    check(!up, `${name} takes the offer away`);
  }
  const asked = new Set(['s']);
  run('(' + source.match(/^    load\(next\) \{[\s\S]*?^    \}/m)[0].replace('    load(next)', 'function load(next)') + ')({ sections: [] });', { JSON, askedAbout: asked, undoStack: [], redoStack: [] });
  check(!asked.size, 'a loaded page is asked about afresh');
}

// Edit Section's Restack from Desktop, by the line in editor.js that decides it.
function button(check) {
  const source = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
  const line = source.match(/^const mayRestack = .*$/m)[0], when = source.match(/, restack: (.*?), themes: THEMES/)[1];
  const shows = (s, bp = 'mobile', model = { sections: [s] }) => new Function('s', 'bp', 'model', 'phone', `const { canRestack, showsRestack } = phone; ${line} return ${when};`)(s, bp, model, phone);
  const same = saved(), other = saved();
  block(other, 'a').layout.desktop.area = LAST;
  const before = text(other);
  check(!shows(same), 'a saved section with the same order on the phone and the desktop shows no Restack');
  check(shows(other) && text(other) === before, 'a saved section whose phone has another order shows Restack, and showing it changes nothing');
  check(!shows(other, 'desktop'), 'no Restack in the desktop view');
  check(shows(saved({ phoneFollows: false })), 'a phone that stopped following shows Restack, as before');
  check(!shows({ ...other, locked: true }) && !shows(other, 'mobile', { sections: [], footer: [other] }), 'no Restack in a locked section or on a saved footer');
  // Restack from Desktop in Mobile View, on a phone with three empty rows at its foot: 12 rows, then 9, then 12 again.
  const o = open({ ...other, rows: { desktop: 40, mobile: 12 } }, 'mobile'), start = o.json();
  o.e.letPhoneFollow('s');
  check(reads(o.at()) === 'b c a' && o.at().rows.mobile === 9 && o.e.undoStack.length === 1, 'Restack gives the desktop order and takes the empty rows away, 12 to 9, in one step');
  o.e.undo();
  check(reads(o.at()) === 'a b c' && o.at().rows.mobile === 12 && o.json() === start, 'one undo brings back both the order and the row count, 9 to 12');
}

// phoneAsked goes wherever phoneFollows goes, and is set by the press alone.
function marks(check) {
  const both = (s) => [s.phoneFollows, s.phoneAsked].join(), pressed = () => { const o = open(saved()); o.e.letPhoneFollow('s'); return o; };
  let n = 0;
  const id = () => 'n' + ++n;
  const s = pressed().at();
  check(both(s) === 'true,true', 'the press sets both');
  check(both(copySectionIds(structuredClone(s), [s], id)) === 'true,true', 'a copied section, here or on another page, has both');
  check(splitAt(s, 12, id).every((x) => both(x) === 'true,true'), 'both parts of a split section have both');
  const far = () => { const x = saved(); x.id = 'far'; for (const b of x.blocks) b.id = 'f' + b.id; return x; };
  check(both(mergeNext(s, { ...far(), phoneFollows: true, phoneAsked: true })) === 'true,true' && both(mergeNext(saved({ phoneFollows: true }), { ...far(), phoneFollows: true, phoneAsked: true })) === 'true,true', 'merged sections that follow have both when either has');
  check(both(mergeNext(saved(), { ...far(), phoneFollows: true, phoneAsked: true })) === ',', 'merged into one nobody asked about: neither');
  check(both(saved({ phoneFollows: true })) === 'true,' && phone.bornHere(saved({ phoneFollows: true })) && !phone.bornHere(s) && !phone.bornHere(saved()), 'a section made here has the first alone');
  // A hand move on the phone stops the following. The layers stay a saved page's, and Restack starts it again.
  const hand = open(pressed().at(), 'mobile');
  hand.move('a', [20, 2, 23, 10]);
  check(both(hand.at()) === 'false,true', 'a hand move on the phone stops the first and keeps the second');
  hand.e.letPhoneFollow('s');
  check(both(hand.at()) === 'true,true', 'Restack starts it again');
  const made = saved({ phoneFollows: false, phoneStop: 'move' });
  const again = open(made);
  again.e.letPhoneFollow('s');
  check(both(again.at()) === 'true,', 'Restack in a section made here sets the first alone, as on main');
  // Reset, Undo and a saved page read back.
  const reset = pressed();
  reset.e.replacePage({ sections: [saved()] }, 'Reset');
  check(text(reset.at()) === text(saved()), 'Reset takes both away');
  reset.e.undo();
  check(both(reset.at()) === 'true,true', 'undo of Reset brings both back');
  check(both(JSON.parse(text(s))) === 'true,true', 'saved and read back');
  const none = open(saved());
  for (const act of [() => none.move('b', [13, 3, 16, 15]), () => none.insert('new', 'a'), () => none.step(() => none.e.duplicateBlock('s', 'b')), () => none.step(() => none.e.removeOne('s', 'b'))]) act();
  check(!('phoneAsked' in none.at()) && !('phoneFollows' in none.at()), 'no edit sets either');

  // Every line of the app that writes the first mark, or asks whether it is set at all, is known here. A new one must say what
  // it does with the second.
  const KNOWN = { 'add-section.js': ['phoneFollows: true, blocks: []'], 'drag-across.js': ['if (from.phoneFollows == null) closeUp'],
    'section-split.js': ['if (out.phoneFollows != null && b.phoneAsked) out.phoneAsked = true;', 'out.phoneFollows = false;'],
    'phone-order.js': ['if (s.phoneFollows == null) s.phoneAsked = true;', '  s.phoneFollows = true;', 's.phoneFollows != null && !s.phoneAsked;', 's.phoneFollows == null || (!!s.phoneAsked', "(s.phoneFollows == null && s.blocks.length > 0", 'if (s.phoneFollows != null || !canRestack(s)'],
    'editor.js': ['if (s.phoneFollows == null) return false;', 's.phoneFollows = false; s.phoneStop = moved', "s.phoneFollows = false; s.phoneStop = 'move'; } // drawn"] };
  const dir = new URL('../../../app/src/', import.meta.url), left = new Set(Object.entries(KNOWN).flatMap(([f, list]) => list.map((l) => f + l)));
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.js'))) {
    for (const line of readFileSync(new URL(file, dir), 'utf8').split('\n')) {
      if (/^\s*\/\//.test(line)) continue;
      if (/phoneAsked = /.test(line) && !/out\.phoneAsked = true|if \(s\.phoneFollows == null\) s\.phoneAsked = true/.test(line)) check(false, `${file} sets phoneAsked outside the press: ${line.trim().slice(0, 120)}`);
      if (!/phoneFollows(: | = | (=|!)= null)/.test(line)) continue;
      const known = (KNOWN[file] || []).filter((l) => line.includes(l));
      check(known.length, `${file} writes or reads phoneFollows on a line this case does not know. What does it do with phoneAsked? ${line.trim().slice(0, 160)}`);
      for (const l of known) left.delete(file + l);
    }
  }
  check(!left.size, 'lines gone from the app: ' + [...left].join(' | '));
}

// What the reviews of #2415 left: a phone arranged by hand that meets a section which follows, and a block drawn on the phone.
function remaining(check) {
  const own = saved();
  own.id = 'own';
  for (const b of own.blocks) b.id = 'o' + b.id;
  [own.blocks[0].layout.mobile.area, own.blocks[1].layout.mobile.area] = [own.blocks[1].layout.mobile.area, own.blocks[0].layout.mobile.area];
  const joined = open({ ...mergeNext(saved({ phoneFollows: true, phoneAsked: true }), own), id: 's' }), was = phoneOf(joined.at());
  joined.move('oc', [50, 2, 53, 14]);
  joined.move('oa', [60, 2, 63, 14]);
  check(joined.at().phoneFollows === false && phoneOf(joined.at()) === was, 'a phone with its own order merged into one that follows stays as it is');
  // Drawn on the phone: placed by hand, so the phone stops following, and later desktop edits leave it. In a section made here
  // it goes on following, as on main.
  const asked = saved({ phoneFollows: true, phoneAsked: true }), here = saved({ phoneFollows: true });
  pick(asked, 'Image', null, { bp: 'phone', box: [20, 3, 24, 9] });
  pick(here, 'Image', null, { bp: 'phone', box: [20, 3, 24, 9] });
  const drew = phoneOf(asked), later = open(asked);
  later.move('a', LAST);
  check(asked.phoneFollows === false && asked.phoneAsked && phoneOf(later.at()) === drew && here.phoneFollows === true, 'a block drawn on the phone stays where it was drawn');
  const drawn = open(saved({ phoneFollows: false, phoneAsked: true, phoneStop: 'move' }));
  drawn.move('a', LAST);
  drawn.insert('new', 'b');
  check(phoneOf(drawn.at(), ['new']) === phoneOf({ ...JSON.parse(text(saved())), rows: drawn.at().rows }) && reads(drawn.at()) === 'a b c new', 'a phone stopped by hand stays, and a new block goes below it');
}

// Thousands of made-up saved pages, whatever their phone looks like: with no press, no desktop edit changes a phone place.
function untouched(check) {
  let seed = 11, edits = 0, asked = 0;
  const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const int = (k) => Math.floor(random() * k), wrong = [];
  for (let k = 0; k < 4000 && wrong.length < 5; k++) {
    let row = 1;
    const blocks = Array.from({ length: 2 + int(4) }, (_, i) => {
      const top = 1 + int(30), left = 2 + int(12), h = 2 + int(5), at = int(3) ? row : 1 + int(20), side = int(4) ? [2, 10] : [2 + int(4), 7 + int(3)];
      row = at + h;
      const b = T('b' + i, [top, left, top + h, left + 6 + int(6)], [at, side[0], at + h, side[1]]);
      Object.assign(b.layout.mobile, { z: 1 + int(3) }, int(6) ? {} : { hidden: true }, int(6) ? {} : { align: 'center' }, int(8) ? {} : { sticky: { anchor: 'top', offset: 0 } });
      if (!int(6)) b.locked = true;
      if (!int(5)) b.children = [{ id: `b${i}k`, type: 'text', sizeM: { w: '120px' }, layout: structuredClone(b.layout) }];
      if (!int(6)) b.designMobile = { opacity: 50 };
      return b;
    });
    const o = open({ id: 's', rows: { desktop: 60, mobile: 40 }, ...(int(5) ? {} : { phoneByHand: true }), ...(int(5) ? {} : { phoneAuto: 'x' }), blocks }), start = o.json();
    for (let m = 1 + int(4); m > 0; m--) {
      const b = o.at().blocks[int(o.at().blocks.length)], a = b?.layout.desktop.area, was = new Map(o.at().blocks.map((x) => [x.id, text(x.layout.mobile)])), how = b ? ['move', 'move', 'size', 'insert', 'append', 'delete', 'layer', 'content'][int(8)] : 'append', top = 1 + int(50);
      const low = Math.max(1, ...o.at().blocks.map((x) => x.layout.mobile.area[2]));
      edits++;
      if (how === 'move') o.move(b.id, [top, a[1], top + a[2] - a[0], a[3]]);
      else if (how === 'size') o.move(b.id, [a[0], a[1], a[2] + 1 + int(5), a[3]]);
      else if (how === 'insert' || how === 'append') o.insert('new' + edits, how === 'insert' ? b.id : undefined);
      else if (how === 'delete') o.step(() => o.e.removeOne('s', b.id));
      else if (how === 'layer') o.step(() => { b.layout.desktop.z = 9; });
      else o.step(() => { b.html = '<p>' + edits + '</p>'; });
      for (const x of o.at().blocks) {
        if (was.has(x.id) ? was.get(x.id) !== text(x.layout.mobile) : x.layout.mobile.area[0] < low) wrong.push(`page ${k}, ${how}: ${x.id} ${was.get(x.id) ?? 'new, above row ' + low} became ${text(x.layout.mobile)}`);
      }
      if ('phoneFollows' in o.at() || 'phoneAsked' in o.at()) wrong.push(`page ${k}, ${how}: marked with no press`);
    }
    if (said.length) asked++;
    if (said.length > 1) wrong.push(`page ${k}: asked ${said.length} times`);
    while (o.e.undoStack.length) o.e.undo();
    if (o.json() !== start) wrong.push(`page ${k}: undo differs`);
  }
  check(!wrong.length, 'a phone nobody asked about changed:\n  ' + wrong.join('\n  '));
  console.log(`let the phone follow: 4000 made-up saved pages, ${edits} desktop edits with no press, no phone place changed; the author was asked on ${asked}`);
}
