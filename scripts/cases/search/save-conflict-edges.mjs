import { bindSaveConflict, revKey } from '../../../app/src/save-conflict.js';

export default async ({ query }) => {
  const key = 'page', rev = revKey(key);
  const bind = (entries, save) => {
    const store = new Map(entries);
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
    const localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    const win = { document: doc, localStorage, addEventListener: (name, cb) => listeners.set(name, cb) };
    const conflict = bindSaveConflict({ win, key, save, status() {} });
    const escape = () => listeners.get('keydown')?.({ key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
    const storage = (key) => listeners.get('storage')({ key, storageArea: localStorage });
    return { store, conflict, escape, fields, storage };
  };

  let calls = 0;
  const pending = Promise.withResolvers();
  const concurrent = bind([], () => { calls++; return pending.promise; });
  const first = concurrent.conflict.save(), second = concurrent.conflict.save();
  pending.resolve(true);
  query(await first === true && await second === null && calls === 1, 'Save conflict: only one Save runs while persistence is pending');

  const removed = bind([[key, '{}'], [rev, '{"n":1}']], () => true);
  removed.store.delete(key);
  const tried = removed.conflict.save();
  const note = removed.conflict.note();
  removed.escape();
  query(await tried === null && note === 'Removed in another tab' && removed.fields.get('[data-pick="theirs"]').hidden,
    'Save conflict: a Save before the removal event offers Save mine and Cancel');

  const createdThenRemoved = bind([], () => true);
  createdThenRemoved.store.set(key, '{}');
  createdThenRemoved.store.set(rev, '{"n":1}');
  createdThenRemoved.storage(rev);
  createdThenRemoved.store.delete(key);
  createdThenRemoved.storage(key);
  query(createdThenRemoved.conflict.note() === 'Removed in another tab',
    'Save conflict: a saved copy first seen in another tab can then be recognized as removed');
};
