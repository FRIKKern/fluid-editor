// note steps: Alt+] and Alt+[ step from one block note to the next on the canvas (notes-walk.js).
import { isNoteStepKey, nextNote, stepWords } from '../../../app/src/notes-walk.js';

export default function ({ is }) {
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  is("note steps: isNoteStepKey({ altKey, code: 'BracketRight' }) is 1", isNoteStepKey({ altKey: true, code: 'BracketRight' }) === 1);
  is("note steps: isNoteStepKey({ altKey, code: 'BracketLeft' }) is -1", isNoteStepKey({ altKey: true, code: 'BracketLeft' }) === -1);
  is("note steps: isNoteStepKey({ altKey, metaKey, code: 'BracketRight' }) is null", isNoteStepKey({ altKey: true, metaKey: true, code: 'BracketRight' }) === null);
  is("note steps: isNoteStepKey({ code: 'BracketRight' }) is null", isNoteStepKey({ code: 'BracketRight' }) === null);
  is("note steps: nextNote(['a', 'b', 'c'], 2, 1) is { index: 0, wrapped: true }", same(nextNote(['a', 'b', 'c'], 2, 1), { index: 0, wrapped: true }));
  is("note steps: nextNote(['a', 'b'], -1, 1) is { index: 0, wrapped: false }", same(nextNote(['a', 'b'], -1, 1), { index: 0, wrapped: false }));
  is("note steps: nextNote(['a', 'b', 'c'], 0, -1) is { index: 2, wrapped: true }", same(nextNote(['a', 'b', 'c'], 0, -1), { index: 2, wrapped: true }));
  is('note steps: nextNote([], 0, 1) is null', nextNote([], 0, 1) === null);
  is("note steps: stepWords(2, 7) is 'Note 3 of 7'", stepWords(2, 7) === 'Note 3 of 7');
}
