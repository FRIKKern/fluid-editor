// The unchanged undo-move case reads editor.js once at import. In a child Node, serve only that
// read from memory, with a fresh module identity per fault. No files are written or copied.
// Require the first failing history and assertion, never a loader error or a timeout. This tests
// synthetic command histories, not browser gestures, rendering or persisted drafts.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
import { fileURLToPath } from 'node:url';

const plants = [
  ['duplicate after move', 'renderSectionDom(to.id);', 'to.blocks.push(to.blocks.at(-1)); renderSectionDom(to.id);',
    'across', 'Expected values to be strictly deep-equal'],
  ['strip bold on edit', 'b.html = ed.ce.innerHTML;\n  const left = win.getSelection();',
    "b.html = ed.ce.innerHTML.replace(/<\\/?strong>/g, '');\n  const left = win.getSelection();",
    'edit', 'Expected values to be strictly deep-equal'],
  ['undo oldest first', 'JSON.parse(undoStack.pop())', 'JSON.parse(undoStack.shift())',
    'within → within', 'undo to step 1'],
  ['redo oldest first', 'const json = redoStack.pop();', 'const json = redoStack.shift();',
    'within → within', 'redo to step 1'],
  ['undo no-op', 'function undo(button = false, pick = false) {',
    'function undo(button = false, pick = false) { return;', 'within', 'undo to step 0'],
  ['redo no-op', 'function redo(pick = false) {', 'function redo(pick = false) { return;', 'within', 'redo to step 1'],
];

async function verify() {
  const editor = new URL('../../../app/src/editor.js', import.meta.url);
  const read = fs.readFileSync, clean = read(editor, 'utf8');
  let source, reads;
  fs.readFileSync = (file, ...args) => {
    if (file?.href !== editor.href) return read(file, ...args);
    reads++;
    return source;
  };
  syncBuiltinESMExports();

  async function run(name, text) {
    source = text;
    reads = 0;
    const url = new URL('./undo-move.mjs', import.meta.url), failures = [];
    url.searchParams.set('plant', name);
    await (await import(url.href)).default({ errors: failures });
    assert.equal(reads, 1, name + ': expected one editor read');
    return failures;
  }

  assert.deepEqual(await run('clean', clean), []);
  assert.equal(plants.length, 6, 'incomplete undo fault set');
  for (const [name, target, replacement, history, message] of plants) {
    assert.equal(clean.split(target).length, 2, name + ': expected exactly one target');
    const changed = clean.replace(target, () => replacement);
    assert.notEqual(changed, clean, name);
    const failures = await run(name, changed);
    assert.equal(failures.length, 1, name + ': expected one failed history');
    const expected = `undo-move: ${history}: AssertionError [ERR_ASSERTION]: ${message}`;
    assert.ok(failures[0].startsWith(expected), name + ': ' + failures[0]);
  }
  process.stdout.write(String(plants.length));
}

const file = fileURLToPath(import.meta.url);
if (process.argv[1] === file) await verify();

export default ({ errors }) => {
  try {
    const count = execFileSync(process.execPath, [file], { timeout: 15000, encoding: 'utf8', stdio: 'pipe' });
    assert.equal(count, '6', 'child did not finish all controls');
    console.log('undo-move control ok: 399 clean histories, 6 editor faults rejected');
  } catch (err) {
    errors.push(`undo-move control: ${err.stack}`);
  }
};
