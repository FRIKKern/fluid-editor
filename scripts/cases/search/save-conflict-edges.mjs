import { bindSaveConflict, revKey } from '../../../app/src/save-conflict.js';
import { bindAutoSave } from '../../../app/src/auto-save.js';

const turn = () => new Promise(setImmediate);
const lockQueue = () => {
  const queue = new Map();
  return { request(name, task) {
    const next = (queue.get(name) ?? Promise.resolve()).then(task);
    queue.set(name, next.catch(() => {}));
    return next;
  } };
};

export default async ({ query }) => {
  const key = 'page', rev = revKey(key);
  let unavailable = 0;
  const bind = (store, save, locks = lockQueue()) => {
    const listeners = new Map();
    const fields = new Map(['#conflict-title', '#conflict-body', '[data-pick="theirs"]'].map((s) => [s, {}]));
    const doc = {
      body: { append() {} },
      createElement: () => ({
        setAttribute() {},
        addEventListener() {},
        querySelector: (s) => fields.get(s),
        querySelectorAll: () => [{ focus() {} }],
      }),
    };
    const localStorage = {
      getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k),
    };
    const win = { document: doc, localStorage, navigator: locks ? { locks } : {}, addEventListener: (name, cb) => listeners.set(name, cb) };
    const conflict = bindSaveConflict({ win, key, save, status() {}, unavailable: () => unavailable++ });
    const escape = () => listeners.get('keydown')?.({ key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
    const storage = (key) => listeners.get('storage')({ key, storageArea: localStorage });
    return { store, conflict, escape, fields, storage };
  };

  const unlocked = new Map([[key, '{"title":"Before"}'], [rev, '{"n":1}']]);
  const next = '{"title":"Saved without locks"}';
  const noLocks = bind(unlocked, () => { unlocked.set(key, next); return true; }, null);
  query(await noLocks.conflict.save() === true && unlocked.get(key) === next && JSON.parse(unlocked.get(rev)).n === 2
    && !noLocks.conflict.note() && !noLocks.conflict.pending() && unavailable === 0,
    'Save conflict: browsers without Web Locks can save and advance the revision');

  let calls = 0;
  const pending = Promise.withResolvers();
  const concurrent = bind(new Map(), () => { calls++; return pending.promise; });
  const first = concurrent.conflict.save(), second = concurrent.conflict.save();
  pending.resolve(true);
  query(await first === true && await second === null && calls === 1, 'Save conflict: only one Save runs while persistence is pending');

  const shared = new Map([[key, '{"title":"Before"}'], [rev, '{"n":1}']]);
  const locks = lockQueue(), writing = Promise.withResolvers();
  const firstTab = bind(shared, async () => {
    await writing.promise;
    shared.set(key, '{"title":"First tab"}');
    return true;
  }, locks);
  const secondTab = bind(shared, () => {
    shared.set(key, '{"title":"Second tab"}');
    return true;
  }, locks);
  const a = firstTab.conflict.save(), b = secondTab.conflict.save();
  await turn();
  writing.resolve();
  await a;
  await turn();
  const caught = secondTab.conflict.note() === 'Saved in another tab';
  secondTab.escape();
  query(await b === null && caught && JSON.parse(shared.get(key)).title === 'First tab' && JSON.parse(shared.get(rev)).n === 2,
    'Save conflict: two tabs saving the same revision keep the first write and ask before the second');

  const removed = bind(new Map([[key, '{}'], [rev, '{"n":1}']]), () => true);
  removed.store.delete(key);
  const tried = removed.conflict.save();
  await turn();
  const note = removed.conflict.note();
  removed.escape();
  query(await tried === null && note === 'Removed in another tab' && removed.fields.get('[data-pick="theirs"]').hidden,
    'Save conflict: a Save before the removal event offers Save mine and Cancel');

  const createdThenRemoved = bind(new Map(), () => true);
  createdThenRemoved.store.set(key, '{}');
  createdThenRemoved.store.set(rev, '{"n":1}');
  createdThenRemoved.storage(rev);
  createdThenRemoved.store.delete(key);
  createdThenRemoved.storage(key);
  query(createdThenRemoved.conflict.note() === 'Removed in another tab',
    'Save conflict: a saved copy first seen in another tab can then be recognized as removed');

  const globals = ['document', 'window', 'setTimeout', 'clearTimeout'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const timers = new Map();
  let nextTimer = 0, edits = 1, saved = 0;
  const button = () => ({ dataset: {}, classList: { toggle() {} }, after() {}, setAttribute() {}, addEventListener() {} });
  const hold = Promise.withResolvers();
  const tab = bind(new Map([['fe-autosave', '1']]), async () => {
    const snapshot = edits;
    await hold.promise;
    tab.store.set(key, JSON.stringify({ edits: snapshot }));
    saved = snapshot;
    return true;
  });
  const tick = () => {
    const [next] = timers;
    if (next) { timers.delete(next[0]); next[1](); }
  };
  try {
    Object.assign(globalThis, {
      document: { createElement: button, body: { append() {} }, addEventListener() {} },
      window: { addEventListener() {} },
      setTimeout: (fn) => { timers.set(++nextTimer, fn); return nextTimer; },
      clearTimeout: (id) => timers.delete(id),
    });
    const auto = bindAutoSave({
      toggle: button(), saveButton: button(), store: { getItem: (k) => tab.store.get(k) },
      save: () => tab.conflict.save({ automatic: true }), dirty: () => edits !== saved, busy: () => false,
      saving: () => tab.conflict.pending?.(),
    });
    auto.watch(edits);
    const manual = tab.conflict.save();
    await turn();
    auto.watch(++edits);
    tick();
    hold.resolve();
    await manual;
    tick();
    await turn();
    query(saved === edits && timers.size === 0, 'Autosave: a timer firing during a manual save retries the unsaved edits');
  } finally {
    for (const [k, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];
    }
  }
};
