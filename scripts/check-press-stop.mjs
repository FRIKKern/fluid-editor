// oracle-capture's step loop ends the run at the first step that fails, so a key meant for a field
// never reaches the page after a press that didn't land (2026-11-09). Stand-in steps, no Chrome.
// Usage: node scripts/check-press-stop.mjs
import { readFileSync } from 'node:fs';
import { runSteps, waitUntil } from './oracle/run-steps.mjs';
import { takesText, readActiveField, checkFocusedField } from './oracle/takes-text.mjs';

let fails = 0, total = 0;
const is = (what, ok) => { total++; if (!ok) { fails++; console.log(`press stop DIFF ${what}`); } };

// Each stand-in step logs that it ran. pressNamed and pressText fail as the real ones do: by a throw, or by an error written.
const run = async (steps, extra = {}) => {
  const ran = [], errors = [], failed = [];
  const STEPS = {
    toPage: async () => ran.push('toPage'),
    read: async () => ran.push('read'),
    pressNamed: async (label) => { ran.push('pressNamed'); if (label === 'gone') throw new Error('nothing labelled gone'); },
    add: async (ok) => { ran.push('add'); if (!ok) errors.push('add: not pressed, covered'); },
    press: async (key) => ran.push(`press ${key}`),
    keys: async (text) => ran.push(`keys ${text}`),
  };
  const out = await runSteps(steps, { STEPS, errors, onFail: async (op) => failed.push(op), ...extra });
  return { ...out, ran, errors, failed };
};

let r = await run([['toPage', 'P'], ['pressNamed', 'gone'], ['press', 'Meta+a'], ['press', 'Backspace'], ['read', 'a']]);
is('a press that throws stops the key steps after it', JSON.stringify(r.ran) === JSON.stringify(['toPage', 'pressNamed']));
is('the run says it stopped', r.stopped && /stopped after pressNamed: it failed, so the 3 later steps did not run/.test(r.errors.at(-1)));
is('the press error is kept', /pressNamed \["gone"\]: nothing labelled gone/.test(r.errors[0]));
is('onFail runs once, for the failed step (it lets go of a held mouse)', JSON.stringify(r.failed) === JSON.stringify(['pressNamed']));

r = await run([['toPage', 'P'], ['add', false], ['keys', 'x'], ['read', 'a']]);
is('a press that writes an error without a throw stops too', JSON.stringify(r.ran) === JSON.stringify(['toPage', 'add']) && r.stopped);

r = await run([['toPage', 'P'], ['pressNamed', 'Write'], ['add', true], ['keys', 'x'], ['read', 'a']]);
is('a run with no failure runs every step', r.ran.length === 5 && !r.stopped && r.errors.length === 0);

r = await run([['toPage', 'P'], ['pressNamed', 'gone']]);
is('a failed last step says nothing about later steps', r.stopped && r.errors.length === 1);

r = await run([['toPage', 'P'], ['nope'], ['keys', 'x']]);
is('an unknown step stops the run instead of throwing', r.stopped && /stopped before nope/.test(r.errors[0]) && r.ran.length === 1);

r = await run([['toPage', 'P'], ['keys', 'x']], { guard: (op) => (op === 'keys' ? 'the frame is on /other' : null) });
is('a guard stops before its step', JSON.stringify(r.ran) === JSON.stringify(['toPage']) && /stopped before keys: the frame is on \/other/.test(r.errors[0]));

// The read-back waits for the frame (waitUntil), with a stand-in clock: a page that loads late is still read, one that never
// loads gives null once the limit has passed, and oracle-capture then fails the run loudly.
{
  let calls = 0, slept = 0; const sleep = async (ms) => { slept += ms; };
  const late = await waitUntil(() => (++calls >= 4 ? { path: '/p' } : null), 30000, 500, sleep);
  is('a frame that loads late is waited for', late?.path === '/p' && calls === 4 && slept === 1500);
  slept = 0;
  const never = await waitUntil(() => null, 30000, 500, sleep);
  is('a frame that never loads gives null at the limit, no sooner', never === null && slept === 30000);
}
const cap = readFileSync(new URL('./oracle-capture.mjs', import.meta.url), 'utf8');
is('no fixed pause before the read-back', !/reload\(S\); await pause\(/.test(cap));
is('a read-back that times out fails the run', /await waitUntil\(loaded, 30000\)[\s\S]{0,400}process\.exitCode = 1/.test(cap));

// oracle-capture uses this loop, and writes the finding in the same finally that leaves without saving.
const src = readFileSync(new URL('./oracle-capture.mjs', import.meta.url), 'utf8');
is('oracle-capture runs its steps through runSteps', /await runSteps\(recipe\.steps,/.test(src));
const fin = src.slice(src.lastIndexOf('} finally {'));
is('the finally exits, reads back and writes', /exitWithoutSaving\(\)[\s\S]*readBack[\s\S]*writeFileSync\(file, text\)/.test(fin));

// Focus guards before typing (takesText, readActiveField, checkFocusedField, needFocus): fail closed on
// wrong, unlabeled, zero-height, hidden, disabled, read-only or in-frame focus before Meta+a / Backspace.
{
  const makeEl = ({
    tagName = 'TEXTAREA', type = '', ariaLabel = '', labelledBy = '', isContentEditable = false,
    disabled = false, readOnly = false, width = 254, height = 1188,
    display = 'block', visibility = 'visible', opacity = '1', parent = null, inFrame = false, id = '',
  } = {}) => {
    const el = {
      nodeType: 1, tagName, type, isContentEditable, disabled, readOnly, id, parentElement: parent,
      getBoundingClientRect: () => ({ width, height }),
      getAttribute: (k) => (k === 'aria-label' ? ariaLabel : k === 'aria-labelledby' ? labelledBy : null),
      closest: (sel) => (inFrame && sel === '#sqs-site-frame' ? {} : null),
    };
    const style = { display, visibility, opacity };
    el._style = style;
    el.ownerDocument = { defaultView: { getComputedStyle: (n) => n._style || { display: 'block', visibility: 'visible', opacity: '1' } } };
    return el;
  };
  const evalTakes = (active, frameActive = null) => {
    const doc = {
      activeElement: active,
      getElementById: (id) => (id === 'sqs-site-frame' ? { contentDocument: { activeElement: frameActive } } : null),
    };
    return new Function('document', `return ${takesText('sqs-site-frame')}`)(doc);
  };
  const evalField = (active, byId = {}) => {
    const body = { nodeType: 1, tagName: 'BODY' };
    const doc = {
      body, documentElement: { nodeType: 1, tagName: 'HTML' },
      activeElement: active === 'body' ? body : active,
      getElementById: (id) => byId[id] || null,
    };
    const getComputedStyle = (n) => n._style || { display: 'block', visibility: 'visible', opacity: '1' };
    return JSON.parse(new Function('document', 'getComputedStyle', `return ${readActiveField('sqs-site-frame')}`)(doc, getComputedStyle));
  };
  const zeroOpacityParent = makeEl({ tagName: 'DIV', opacity: '0' });

  is('takesText accepts a visible writable textarea', evalTakes(makeEl({ ariaLabel: 'Menu text' })) === true);
  is('takesText accepts a visible contenteditable in the frame', evalTakes(null, makeEl({ tagName: 'DIV', isContentEditable: true, width: 300, height: 40 })) === true);
  is('takesText rejects the unlabeled zero-height textarea', evalTakes(makeEl({ height: 0 })) === false);
  is('takesText rejects a zero-width textarea', evalTakes(makeEl({ width: 0 })) === false);
  is('takesText rejects a visibility:hidden or ancestor-opacity-0 textarea', evalTakes(makeEl({ visibility: 'hidden' })) === false && evalTakes(makeEl({ parent: zeroOpacityParent })) === false);
  is('takesText rejects a disabled, read-only or checkbox field', evalTakes(makeEl({ disabled: true })) === false && evalTakes(makeEl({ readOnly: true })) === false && evalTakes(makeEl({ tagName: 'INPUT', type: 'checkbox' })) === false);

  is('checkFocusedField accepts the visible Menu text textarea', checkFocusedField(evalField(makeEl({ ariaLabel: 'Menu text' })), 'Menu text', 'textarea') === null);
  is('checkFocusedField accepts aria-labelledby matching Menu text', checkFocusedField(evalField(makeEl({ labelledBy: 'm-lbl' }), { 'm-lbl': { textContent: 'Menu text' } }), 'Menu text', 'textarea') === null);
  is('checkFocusedField rejects the unlabeled zero-height sibling textarea', /zero size/.test(checkFocusedField(evalField(makeEl({ height: 0 })), 'Menu text', 'textarea') || ''));
  is('checkFocusedField rejects an unlabeled visible textarea', /unlabeled/.test(checkFocusedField(evalField(makeEl({ ariaLabel: '' })), 'Menu text', 'textarea') || ''));
  is('checkFocusedField rejects a zero-height textarea even when labelled Menu text', /zero size/.test(checkFocusedField(evalField(makeEl({ ariaLabel: 'Menu text', height: 0 })), 'Menu text', 'textarea') || ''));
  is('checkFocusedField rejects a wrong label or wrong tag', /labelled "Other"/.test(checkFocusedField(evalField(makeEl({ ariaLabel: 'Other' })), 'Menu text', 'textarea') || '') && /not <textarea>/.test(checkFocusedField(evalField(makeEl({ tagName: 'INPUT', ariaLabel: 'Menu text' })), 'Menu text', 'textarea') || ''));
  is('checkFocusedField rejects hidden, disabled or read-only Menu text', /hidden/.test(checkFocusedField(evalField(makeEl({ ariaLabel: 'Menu text', parent: zeroOpacityParent })), 'Menu text', 'textarea') || '') && /disabled/.test(checkFocusedField(evalField(makeEl({ ariaLabel: 'Menu text', disabled: true })), 'Menu text', 'textarea') || '') && /read-only/.test(checkFocusedField(evalField(makeEl({ ariaLabel: 'Menu text', readOnly: true })), 'Menu text', 'textarea') || ''));
  is('checkFocusedField rejects unfocused body or in-frame focus', /no element has focus/.test(checkFocusedField(evalField('body'), 'Menu text', 'textarea') || '') && /page frame/.test(checkFocusedField(evalField(makeEl({ id: 'sqs-site-frame' })), 'Menu text', 'textarea') || ''));

  // A failing needFocus stops the step loop before keysList sends Meta+a / Backspace.
  const ran = [], errors = [];
  const fSteps = {
    press: async (k) => ran.push(`press ${k}`),
    needFocus: (label, tag) => {
      ran.push(`needFocus ${label}`);
      const why = checkFocusedField(evalField(makeEl({ height: 0 })), label, tag);
      if (why) throw new Error(`focus check failed (${label}): ${why}`);
    },
    keysList: async () => ran.push('keysList'),
  };
  const stopped = await runSteps([['press', 'Tab'], ['needFocus', 'Menu text', 'textarea'], ['keysList', ['Meta+a', 'Backspace']]], { STEPS: fSteps, errors });
  is('failing needFocus stops runSteps before keysList runs', stopped.stopped && JSON.stringify(ran) === JSON.stringify(['press Tab', 'needFocus Menu text']) && /zero size/.test(errors[0] || ''));

  is('oracle-capture defines needFocus with readActiveField and checkFocusedField', /needFocus:[\s\S]{0,200}checkFocusedField\(evalJs\(S, readActiveField\(/.test(src));
  const plan = JSON.parse(readFileSync(new URL('../parity/findings/CAP-T12MENUFMT3-PREDICTED.json', import.meta.url), 'utf8'));
  const klIdx = plan.steps.map((s, i) => (s[0] === 'keysList' ? i : -1)).filter((i) => i >= 0);
  is('CAP-T12MENUFMT3-PREDICTED verifies Menu text textarea focus before every keysList', klIdx.length === 10 && klIdx.every((i) => JSON.stringify(plan.steps[i - 1]) === JSON.stringify(['needFocus', 'Menu text', 'textarea'])));
}

console.log(`press stop ${fails || total !== 32 ? 'FAILS' : 'ok'}: ${total - fails} of ${total} (holds 32)`);
process.exit(fails === 0 && total === 32 ? 0 : 1);
