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
  const bind = (store, save, locks = lockQueue(), afterRead = () => {}) => {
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
      getItem(k) {
        const value = store.get(k) ?? null;
        afterRead(k, value);
        return value;
      },
      setItem: (k, v) => store.set(k, v), removeItem: (k) => store.delete(k),
    };
    const win = {
      document: doc, localStorage, navigator: { locks },
      setTimeout: (...args) => setTimeout(...args), clearTimeout: (id) => clearTimeout(id),
      addEventListener(name, cb) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(cb);
      },
      removeEventListener: (name, cb) => listeners.get(name)?.delete(cb),
    };
    const conflict = bindSaveConflict({ win, key, save, status() {}, unavailable: () => unavailable++ });
    const send = (name, event) => { for (const cb of listeners.get(name)) cb(event); };
    const escape = () => send('keydown', { key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
    const storage = (key) => send('storage', { key, storageArea: localStorage });
    return { store, conflict, escape, fields, storage, storageListeners: () => listeners.get('storage').size };
  };

  const unlocked = new Map([[key, '{"title":"Before"}'], [rev, '{"n":1}']]);
  const next = '{"title":"Saved without locks"}';
  const noLocks = bind(unlocked, (write) => write(next), null);
  query(await noLocks.conflict.save() === true && unlocked.get(key) === next && JSON.parse(unlocked.get(rev)).n === 2
    && !noLocks.conflict.note() && !noLocks.conflict.pending() && unavailable === 0,
    'Save conflict: browsers without Web Locks can save and advance the revision');

  let calls = 0;
  const pending = Promise.withResolvers();
  const concurrent = bind(new Map(), async (write) => { calls++; await pending.promise; return write('{}'); });
  const first = concurrent.conflict.save(), second = concurrent.conflict.save();
  pending.resolve(true);
  query(await first === true && await second === null && calls === 1, 'Save conflict: only one Save runs while persistence is pending');

  const shared = new Map([[key, '{"title":"Before"}'], [rev, '{"n":1}']]);
  const locks = lockQueue(), writing = Promise.withResolvers();
  const firstTab = bind(shared, async (write) => {
    await writing.promise;
    return write('{"title":"First tab"}');
  }, locks);
  const secondTab = bind(shared, (write) => write('{"title":"Second tab"}'), locks);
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
  const realNow = Date.now;
  let now = realNow();
  let nextTimer = 0, edits = 1, saved = 0;
  const button = () => ({ dataset: {}, classList: { toggle() {} }, after() {}, setAttribute() {}, addEventListener() {} });
  const hold = Promise.withResolvers();
  const tab = bind(new Map([['fe-autosave', '1']]), async (write) => {
    const snapshot = edits;
    await hold.promise;
    if (!write(JSON.stringify({ edits: snapshot }))) return false;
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
    Date.now = () => now;

    const lease = `fluid-editor:save:${key}`;
    const seed = () => new Map([[key, '{"title":"Before"}'], [rev, '{"n":1}']]);
    const page = seed(), preparing = Promise.withResolvers();
    const firstRaw = '{"title":"First fallback tab"}', secondRaw = '{"title":"Second fallback tab"}';
    const owner = bind(page, async (write) => { await preparing.promise; return write(firstRaw); }, null);
    let waitingWrites = 0;
    const waiting = bind(page, (write) => { waitingWrites++; return write(secondRaw); }, null);
    const ownedSave = owner.conflict.save(), waitingSave = waiting.conflict.save();
    await turn();
    query(waitingWrites === 0 && page.get(key) === '{"title":"Before"}' && timers.size === 2 && waiting.storageListeners() === 2,
      'Save lease: a second tab waits while the first prepares its pictures');
    const originalLease = JSON.parse(page.get(lease));
    now++;
    tick(); // The owner's renewal timer was set before the waiter started polling.
    const renewed = JSON.parse(page.get(lease));
    query(renewed?.by === originalLease?.by && renewed?.until > originalLease?.until,
      'Save lease: an active owner renews its lease while preparing pictures');
    preparing.resolve();
    const ownedResult = await ownedSave;
    waiting.storage(lease);
    await turn();
    const waitingNote = waiting.conflict.note();
    waiting.escape();
    query(ownedResult === true && await waitingSave === null && waitingWrites === 0 && waitingNote === 'Saved in another tab'
      && page.get(key) === firstRaw && JSON.parse(page.get(rev)).n === 2 && !page.has(lease)
      && timers.size === 0 && waiting.storageListeners() === 1,
    'Save lease: a release wakes the other tab to a conflict and both tabs clear their lease resources');

    const bypassed = seed(), bypassHold = Promise.withResolvers();
    const stale = bind(bypassed, async (write) => { await bypassHold.promise; return write(firstRaw); }, null);
    const staleSave = stale.conflict.save({ automatic: true });
    bypassed.set(key, secondRaw); // A writer outside the lease, such as a page rename, can change just the model.
    bypassHold.resolve();
    query(await staleSave === null && stale.conflict.note() === 'Saved in another tab' && bypassed.get(key) === secondRaw
      && JSON.parse(bypassed.get(rev)).n === 1 && !bypassed.has(lease) && timers.size === 0,
    'Save lease: the final write check catches a changed page even when its revision is unchanged');

    const expired = seed(), expiredHold = Promise.withResolvers(), successorHold = Promise.withResolvers();
    const old = bind(expired, async (write) => { await expiredHold.promise; return write(firstRaw); }, null);
    const successor = bind(expired, async (write) => { const kept = write(secondRaw); await successorHold.promise; return kept; }, null);
    const oldSave = old.conflict.save({ automatic: true });
    const oldLease = JSON.parse(expired.get(lease));
    const nextSave = successor.conflict.save();
    now = oldLease.until + 1;
    tick(); // A delayed renewal observes that the lease has expired.
    tick(); // The successor polls and acquires the expired lease without a storage event.
    await turn();
    const nextLease = expired.get(lease);
    expiredHold.resolve();
    const oldResult = await oldSave;
    query(oldResult === null && old.conflict.note() === 'Saved in another tab' && JSON.parse(nextLease)?.by !== oldLease.by
      && expired.get(lease) === nextLease && expired.get(key) === secondRaw && JSON.parse(expired.get(rev)).n === 2,
    "Save lease: an expired owner cannot write over or remove its successor's lease");
    successorHold.resolve();
    query(await nextSave === true && !expired.has(lease) && timers.size === 0 && successor.storageListeners() === 1,
      'Save lease: the successor cleans up its lease on completion');

    const duringWrite = seed(), readyToWrite = Promise.withResolvers();
    const replacement = bind(duringWrite, (write) => write(secondRaw), null);
    let replacementSave;
    const lateWriter = bind(duringWrite, async (write) => {
      await readyToWrite.promise;
      return write(firstRaw, () => {
        now = JSON.parse(duringWrite.get(lease)).until + 1;
        replacementSave = replacement.conflict.save();
      });
    }, null);
    const lateSave = lateWriter.conflict.save({ automatic: true });
    readyToWrite.resolve();
    const lateResult = await lateSave, replacementResult = await replacementSave;
    query(lateResult === null && replacementResult === true && lateWriter.conflict.stale()
      && duringWrite.get(key) === secondRaw && JSON.parse(duringWrite.get(rev)).n === 2 && timers.size === 0,
    'Save lease: another tab saving during draft cleanup makes the first tab report a conflict');

    const duringRelease = seed(), allowRelease = Promise.withResolvers(), allowSuccessorWrite = Promise.withResolvers();
    const newOwner = bind(duringRelease, async (write) => { await allowSuccessorWrite.promise; return write(secondRaw); }, null);
    let releasing = false, newOwnerSave;
    const oldOwner = bind(duringRelease, async () => { await allowRelease.promise; releasing = true; return false; }, null, (k, value) => {
      if (!releasing || k !== lease) return;
      releasing = false;
      now = JSON.parse(value).until + 1;
      newOwnerSave = newOwner.conflict.save();
    });
    const releasingSave = oldOwner.conflict.save();
    allowRelease.resolve();
    await releasingSave;
    const claimSurvived = duringRelease.has(lease);
    allowSuccessorWrite.resolve();
    const newOwnerResult = await newOwnerSave;
    query(claimSurvived && newOwnerResult === true && duringRelease.get(key) === secondRaw
      && JSON.parse(duringRelease.get(rev)).n === 2 && !duringRelease.has(lease) && timers.size === 0,
    'Save lease: cleanup reading an expiring claim cannot remove the successor’s active lease');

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
    Date.now = realNow;
    for (const [k, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];
    }
  }
};
