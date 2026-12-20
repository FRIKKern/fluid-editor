// Prove undo-move notices each fault in the editor. Run its unchanged case against a clean copy first,
// then plant one fault at a time. A load error, a stale patch or a timeout never counts as a detection.
import assert from 'node:assert/strict';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const plants = [
  ['duplicate after move', 'renderSectionDom(to.id);', 'to.blocks.push(to.blocks.at(-1)); renderSectionDom(to.id);', 'across'],
  ['strip bold on edit', 'b.html = ed.ce.innerHTML;\n  const left = win.getSelection();',
    "b.html = ed.ce.innerHTML.replace(/<\\/?strong>/g, '');\n  const left = win.getSelection();", 'edit'],
  ['undo oldest first', 'JSON.parse(undoStack.pop())', 'JSON.parse(undoStack.shift())', 'within → within', 'undo to step 1'],
];

export default async ({ errors }) => {
  const root = mkdtempSync(join(tmpdir(), 'fluid-undo-move-'));
  try {
    const dir = join(root, 'scripts/cases/chrome'), file = join(dir, 'undo-move.mjs');
    mkdirSync(dir, { recursive: true });
    copyFileSync(new URL('./undo-move.mjs', import.meta.url), file);
    cpSync(new URL('../../../app/src/', import.meta.url), join(root, 'app/src'), { recursive: true });
    writeFileSync(join(root, 'package.json'), '{"type":"module"}');
    const editor = join(root, 'app/src/editor.js'), clean = readFileSync(editor, 'utf8');
    const run = async (name) => {
      // The case reads editor.js at module load. Give each run a fresh module identity.
      const url = pathToFileURL(file), failures = [];
      url.searchParams.set('plant', name);
      await (await import(url.href)).default({ errors: failures });
      return failures;
    };
    assert.deepEqual(await run('clean'), []);
    for (const [name, target, replacement, history, message = ''] of plants) {
      assert.equal(clean.split(target).length, 2, `${name}: expected exactly one target`);
      writeFileSync(editor, clean.replace(target, replacement));
      const failures = await run(name);
      assert.equal(failures.length, 1, `${name}: expected one failure, got ${failures.length}`);
      assert.ok(failures[0].startsWith(`undo-move: ${history}: AssertionError [ERR_ASSERTION]: ${message}`), `${name}: ${failures[0]}`);
    }
  } catch (err) {
    errors.push(`undo-move control: ${err.stack}`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
};
