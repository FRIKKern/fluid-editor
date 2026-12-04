// scripts/cases/chrome/undo-keep.mjs: undo kept across a reload (undo-keep.js), in plain Node with a stub session storage
// and navigation type. Undo and redo share the KEEP_STEPS cap of 50, redo up to half when undo fills it; the steps come
// back, oldest first, only on a reload or a restored tab whose page opens as the model they lead to; else the key drops.
import { KEEP_STEPS, keepUndo, keptUndo } from '../../../app/src/undo-keep.js';
import { setMark } from '../../../app/src/history-marks.js';

export default async ({ errors }) => {
  const is = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`undo-keep: ${what}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`); };
  const store = new Map();
  let nav = 'reload', throws = false;
  const storage = {
    getItem: (k) => { if (throws) throw new Error('blocked'); return store.has(k) ? store.get(k) : null; },
    setItem: (k, v) => { if (throws) throw new Error('full'); store.set(k, String(v)); },
    removeItem: (k) => { if (throws) throw new Error('blocked'); store.delete(k); },
  };
  const perf = { getEntriesByType: (t) => (t === 'navigation' && nav ? [{ type: nav }] : []) };
  const saved = ['sessionStorage', 'performance'].map((n) => [n, Object.getOwnPropertyDescriptor(globalThis, n)]);
  Object.defineProperty(globalThis, 'sessionStorage', { value: storage, configurable: true, writable: true });
  Object.defineProperty(globalThis, 'performance', { value: perf, configurable: true, writable: true });
  try {
    is('KEEP_STEPS', KEEP_STEPS, 50);
    const KEY = 'case:undo-keep', SK = `${KEY}:undo`;
    const list = (p, n) => Array.from({ length: n }, (_, i) => `${p}${i}`);
    const keep = async (modelJson, stack, redo) => { keepUndo(KEY, () => ({ modelJson, stack, redo })); await new Promise((r) => setTimeout(r, 0)); };
    const entries = (side) => side.map((s) => s[0]);

    // The cap split: 60 + 40 keeps 25/25, 60 + 0 keeps 50/0, 10 + 60 keeps 10/40; each side its newest, oldest first.
    for (const [nu, nr, wu, wr] of [[60, 40, 25, 25], [60, 0, 50, 0], [10, 60, 10, 40]]) {
      const stack = list('u', nu), redo = list('r', nr);
      nav = 'reload'; await keep('{"page":1}', stack, redo);
      const got = keptUndo(KEY, '{"page":1}');
      is(`${nu} undo + ${nr} redo: undo kept`, entries(got.undo), stack.slice(nu - wu));
      is(`${nu} undo + ${nr} redo: redo kept`, entries(got.redo), redo.slice(nr - wr));
    }

    // The gate: only a reload or a restored tab gets them back; any other load gets none and drops the key.
    for (const [type, back] of [['reload', true], ['back_forward', true], ['navigate', false], ['prerender', false], ['', false]]) {
      await keep('{"page":2}', ['a', 'b', 'c'], ['z']);
      nav = type;
      const got = keptUndo(KEY, '{"page":2}');
      is(`navigation "${type}": undo`, entries(got.undo), back ? ['a', 'b', 'c'] : []);
      is(`navigation "${type}": redo`, entries(got.redo), back ? ['z'] : []);
      is(`navigation "${type}": key kept`, store.has(SK), back);
    }
    nav = 'reload';

    // Another model: none, and the key is gone.
    await keep('{"page":3}', ['a', 'b'], []);
    is('another model: undo', keptUndo(KEY, '{"page":4}').undo, []);
    is('another model: key removed', store.has(SK), false);

    // A mark comes back beside its step, and on the page shown as here.
    setMark('m1', 'Draft'); setMark('{"page":5}', 'Shown');
    await keep('{"page":5}', ['m0', 'm1'], []);
    const marked = keptUndo(KEY, '{"page":5}');
    is('a mark comes back', marked.undo.map((s) => [s[0], s[2]]), [['m0', ''], ['m1', 'Draft']]);
    is('the page shown keeps its mark', marked.here, 'Shown');

    // Nothing on either side writes nothing and drops the key.
    await keep('{"page":6}', ['x'], []); await keep('{"page":6}', [], []);
    is('no steps: key removed', store.has(SK), false);

    // Storage that throws: no throw, nothing kept.
    throws = true;
    let threw = '';
    try { await keep('{"page":7}', ['a'], ['b']); } catch (e) { threw = String(e); }
    try { is('storage that throws: none', keptUndo(KEY, '{"page":7}'), { undo: [], redo: [], here: '' }); } catch (e) { threw = String(e); }
    is('storage that throws: no throw', threw, '');
    throws = false;
    is('storage that throws: nothing kept', store.has(SK), false);
  } finally {
    for (const [n, d] of saved) { if (d) Object.defineProperty(globalThis, n, d); else delete globalThis[n]; }
  }
};
