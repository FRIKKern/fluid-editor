import { readFileSync } from 'node:fs';
import { bindSaveConflict, revKey } from '../../../app/src/save-conflict.js';
import { bindAutoSave } from '../../../app/src/auto-save.js';
import { clearDraft, draftBaseline, draftForSave, keepDraft, offerDraft } from '../../../app/src/draft-keep.js';
import { failOf, fillPictures, hashOf, stashPictures } from '../../../app/src/picture-store.js';
import { FOOTER_KEY, keepSiteFooter, withSiteFooter } from '../../../app/src/site-footer.js';
import { dropOldestVersion, keepVersion } from '../../../app/src/save-versions.js';

const editor = readFileSync(new URL('../../../app/src/editor.js', import.meta.url), 'utf8');
// Run the editor's Save with real persistence helpers and no canvas or browser.
const editorSave = new Function('context', `
  const { window, key, draftBaseline, draftForSave, stashPictures, failOf, dropOldestVersion,
    keepSiteFooter, keepVersion, note, updateUi } = context;
  const fail = note; // the editor's fail() is its note() and the on-screen line (fail-line.js); here, the note alone
  const keepSiteAnnouncement = context.keepSiteSetting('announcement');
  const keepSiteHeaderFixed = context.keepSiteSetting('header');
  const keepSitePromo = context.keepSiteSetting('promo');
  const keepSiteInfo = context.keepSiteSetting('info');
  const keepSiteCode = context.keepSiteSetting('code');
  const page = null, keyFor = () => key;
  let editing = null, model = context.model, savedJson = context.savedJson;
  let savedBaseline = draftBaseline(window, key);
  ${editor.match(/^async function persist\([^]*?^}/m)[0]}
  ${editor.match(/^async function savePage\([^]*?^}/m)[0]}
  return savePage;
`);

const editorOpenTheirs = new Function('context', `
  const { window, key, draftBaseline, clearDraft, fillPictures } = context;
  const page = null, keyFor = () => key, load = JSON.parse, undoStack = [], redoStack = [];
  const passthrough = (model) => model, noop = () => {};
  const withSiteCode = passthrough, withSiteHeaderFixed = passthrough, withSiteInfo = passthrough,
    withSitePromo = passthrough, withSiteAnnouncement = passthrough, withSiteFooter = passthrough;
  const closeFloating = noop, closeSectionPanel = noop, select = noop, ruleForget = noop, renderAll = noop,
    pushStep = noop, keepUndo = noop, note = noop, updateUi = noop;
  let editing = null, model = context.model, savedJson = context.savedJson;
  let savedBaseline = draftBaseline(window, key);
  ${editor.match(/^async function openTheirs\([^]*?^}/m)[0]}
  return openTheirs;
`);

const turn = () => new Promise(setImmediate);
const lockQueue = () => {
  const queue = new Map();
  return { request(name, task) {
    const next = (queue.get(name) ?? Promise.resolve()).then(task);
    queue.set(name, next.catch(() => {}));
    return next;
  } };
};

function leaseDb() {
  const queue = lockQueue();
  const drafts = new Map();
  let active = false;
  const databaseMock = {
    drafts,
    get active() { return active; },
    open(database) {
      const request = { result: {
        close() {},
        transaction(name, mode) {
          if (database === 'fe-draft-recovery') {
            const operations = [];
            const operation = (run) => {
              const result = {};
              operations.push(() => {
                result.result = run();
                result.onsuccess?.();
              });
              return result;
            };
            const tx = { objectStore: () => ({
              get: (key) => operation(() => drafts.get(key)),
              put: (draft, key) => operation(() => drafts.set(key, draft)),
              delete: (key) => operation(() => drafts.delete(key)),
            }) };
            queue.request(database, async () => {
              const error = await databaseMock.beforeDraftTransaction?.(mode);
              if (error) { tx.error = error; tx.onabort(); return; }
              for (const run of operations) run();
              await databaseMock.afterDraftOperations?.(mode);
              tx.oncomplete();
            });
            return tx;
          }
          const tx = { objectStore: () => ({ get() {
            const read = {};
            queue.request(name, () => {
              const abort = databaseMock.abortLeaseRead;
              databaseMock.abortLeaseRead = null;
              active = mode === 'readwrite';
              try {
                if (abort !== 'before') read.onsuccess();
              } finally { active = false; }
              if (abort) {
                tx.error = new DOMException('Test lease transaction abort', 'AbortError');
                tx.onabort();
              } else tx.oncomplete?.();
            });
            return read;
          } }) };
          return tx;
        },
      } };
      queueMicrotask(() => {
        const finish = () => request.onsuccess();
        if (database === 'fe-draft-recovery' && databaseMock.finishDraftOpen) databaseMock.finishDraftOpen(request, finish);
        else if (database === 'fe-save-leases' && databaseMock.finishLeaseOpen) databaseMock.finishLeaseOpen(finish);
        else finish();
      });
      return request;
    },
  };
  return databaseMock;
}

export default async ({ query }) => {
  const key = 'page', rev = revKey(key);
  const databases = new WeakMap();
  let unavailable = 0;
  const bind = (store, save, locks = lockQueue(), beforeMutation = () => {}, draftForLease, open) => {
    if (!databases.has(store)) databases.set(store, leaseDb());
    const indexedDB = databases.get(store);
    const listeners = new Map();
    const fields = new Map(['#conflict-title', '#conflict-body', '[data-pick="theirs"]'].map((s) => [s, {}]));
    let clickConflict;
    const doc = {
      body: { append() {} },
      createElement: () => ({
        setAttribute() {},
        addEventListener(name, cb) { if (name === 'click' && this.id === 'conflict-dialog') clickConflict = cb; },
        querySelector: (s) => fields.get(s),
        querySelectorAll: () => [{ focus() {} }],
      }),
    };
    const localStorage = {
      getItem: (k) => store.get(k) ?? null,
      setItem(k, v) { beforeMutation(k, v, indexedDB.active); store.set(k, v); },
      removeItem(k) { beforeMutation(k, null, indexedDB.active); store.delete(k); },
    };
    const win = {
      document: doc, localStorage, indexedDB, navigator: { locks },
      setTimeout: (...args) => setTimeout(...args), clearTimeout: (id) => clearTimeout(id),
      addEventListener(name, cb) {
        if (!listeners.has(name)) listeners.set(name, new Set());
        listeners.get(name).add(cb);
      },
      removeEventListener: (name, cb) => listeners.get(name)?.delete(cb),
    };
    const conflict = bindSaveConflict({ win, key, save, open, draftForLease, status() {}, unavailable: () => unavailable++ });
    const send = (name, event) => { for (const cb of listeners.get(name)) cb(event); };
    const escape = () => send('keydown', { key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
    const pickConflict = (pick) => clickConflict({ target: { closest: () => ({ dataset: { pick } }) } });
    const saveMine = () => pickConflict('mine');
    const storage = (key) => send('storage', { key, storageArea: localStorage });
    return { store, win, conflict, escape, saveMine, pickConflict, fields, storage, localStorage,
      storageListeners: () => listeners.get('storage').size };
  };

  const unlocked = new Map([[key, '{"title":"Before"}'], [rev, '{"n":1}']]);
  const next = '{"title":"Saved without locks"}';
  const noLocks = bind(unlocked, (write) => write(next), null);
  query(await noLocks.conflict.save() === true && unlocked.get(key) === next && JSON.parse(unlocked.get(rev)).n === 2
    && !noLocks.conflict.note() && !noLocks.conflict.pending() && unavailable === 0,
    'Save conflict: browsers without Web Locks can save and advance the revision');

  const blocked = new Map([[key, '{}'], [rev, '{"n":1}']]);
  const noGuard = bind(blocked, (write) => write(next), null);
  databases.get(blocked).open = () => { throw new Error('IndexedDB blocked'); };
  query(await noGuard.conflict.save() === false && blocked.get(key) === '{}' && blocked.get(rev) === '{"n":1}'
    && !noGuard.conflict.pending() && unavailable === 1,
    'Save conflict: blocked fallback storage reports failure and preserves the saved page');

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

  const globals = ['document', 'window', 'localStorage', 'indexedDB', 'setTimeout', 'clearTimeout'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const timers = new Map();
  const realNow = Date.now;
  let now = realNow();
  let nextTimer = 0, edits = 1, saved = 0;
  const button = () => ({ dataset: {}, classList: { toggle() {} }, after() {}, setAttribute() {}, addEventListener() {} });
  const hold = Promise.withResolvers();
  const tab = bind(new Map([['fe-autosave', '1']]), async (write) => {
    const snapshot = edits;
    await hold.promise;
    if (!await write(JSON.stringify({ edits: snapshot }))) return false;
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
    const opening = seed(), requests = [];
    const openFallback = bind(opening, (write) => write(next), null);
    const beforeOpen = unavailable;
    databases.get(opening).open = () => {
      const request = {};
      requests.push(request);
      return request;
    };
    const blockedOpen = openFallback.conflict.save();
    requests[0].onblocked?.();
    const afterTurn = (save) => Promise.race([save, turn().then(() => 'pending')]);
    query(await afterTurn(blockedOpen) === false && !openFallback.conflict.pending()
      && unavailable === beforeOpen + 1 && timers.size === 0,
    'Save lease: an open request that emits blocked fails immediately and releases the Save button');

    const timedOpen = openFallback.conflict.save();
    tick(); // A connection or queued delete can stall open without emitting blocked.
    query(await afterTurn(timedOpen) === false && !openFallback.conflict.pending()
      && unavailable === beforeOpen + 2 && opening.get(key) === '{"title":"Before"}' && opening.get(rev) === '{"n":1}',
    'Save lease: a silent open times out, reports unavailable and keeps the saved page');
    let closed = 0;
    for (const req of requests) {
      req.result = { close() { closed++; } };
      req.onsuccess();
    }
    query(closed === 2 && timers.size === 0,
      'Save lease: connections arriving after blocked or timed-out opens are closed');

    const versionPage = seed(), versionHold = Promise.withResolvers();
    const pendingVersion = bind(versionPage, async (write) => { await versionHold.promise; return write(next); }, null);
    const versionDb = databases.get(versionPage), open = versionDb.open.bind(versionDb);
    let connection;
    versionDb.open = () => {
      const req = open();
      connection = req.result;
      connection.close = () => { closed++; };
      return req;
    };
    const versionSave = pendingVersion.conflict.save();
    await turn();
    const beforeVersion = unavailable;
    connection.onversionchange?.();
    query(await afterTurn(versionSave) === false && closed === 3 && !pendingVersion.conflict.pending()
      && unavailable === beforeVersion + 1 && timers.size === 0 && !versionPage.has(lease),
    'Save lease: a version change fails Save and releases its lease while picture preparation is still pending');
    versionHold.resolve();
    await versionSave;
    await turn();
    query(versionPage.get(key) === '{"title":"Before"}' && versionPage.get(rev) === '{"n":1}'
      && unavailable === beforeVersion + 1,
    'Save lease: preparation resumed after a version change cannot write the page or report a second failure');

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
    await turn();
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
    await turn();
    bypassed.set(key, secondRaw); // A writer outside the lease, such as a page rename, can change just the model.
    bypassHold.resolve();
    query(await staleSave === null && stale.conflict.note() === 'Saved in another tab' && bypassed.get(key) === secondRaw
      && JSON.parse(bypassed.get(rev)).n === 1 && !bypassed.has(lease) && timers.size === 0,
    'Save lease: the final write check catches a changed page even when its revision is unchanged');

    const expired = seed(), expiredHold = Promise.withResolvers(), successorHold = Promise.withResolvers();
    const old = bind(expired, async (write) => { await expiredHold.promise; return write(firstRaw); }, null);
    const successor = bind(expired, async (write) => { const kept = await write(secondRaw); await successorHold.promise; return kept; }, null);
    const oldSave = old.conflict.save({ automatic: true });
    await turn();
    const oldLease = JSON.parse(expired.get(lease));
    const nextSave = successor.conflict.save();
    await turn();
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

    const draftKey = `${key}:draft`, recovery = '{"model":{"title":"Unsaved draft"}}';
    const draftPage = () => seed().set(draftKey, recovery);
    const duringCleanup = draftPage();
    let cleanupAfterCommit;
    const draftWriter = bind(duringCleanup, (write) => write(firstRaw, () => clearDraft(key, firstRaw)), null, (k, value, guarded) => {
      if (k !== draftKey || value !== null) return;
      cleanupAfterCommit = guarded && duringCleanup.get(key) === firstRaw && JSON.parse(duringCleanup.get(rev)).n === 2;
      now += 16_000;
    });
    globalThis.localStorage = draftWriter.localStorage;
    query(await draftWriter.conflict.save() === true && cleanupAfterCommit && !duringCleanup.has(draftKey),
      'Save lease: draft removal starts after the page and revision commit, even if the lease expires during cleanup');

    const beforeCommit = draftPage();
    const expiredWriter = bind(beforeCommit, (write) => {
      now += 16_000;
      return write(firstRaw, () => clearDraft(key, firstRaw));
    }, null);
    globalThis.localStorage = expiredWriter.localStorage;
    query(await expiredWriter.conflict.save() === false && beforeCommit.get(draftKey) === recovery
      && beforeCommit.get(key) === '{"title":"Before"}' && beforeCommit.get(rev) === '{"n":1}',
    'Save lease: an expired owner keeps the recovery draft and the previous saved revision');

    const fullPage = draftPage();
    const fullWriter = bind(fullPage, async (write) => {
      try { return await write(firstRaw, () => clearDraft(key, firstRaw)); } catch { return false; }
    }, null, (k) => { if (k === key) throw new Error('Quota exceeded'); });
    globalThis.localStorage = fullWriter.localStorage;
    query(await fullWriter.conflict.save() === false && fullPage.get(draftKey) === recovery
      && fullPage.get(key) === '{"title":"Before"}' && fullPage.get(rev) === '{"n":1}',
    'Save lease: a failed storage write keeps the recovery draft and the previous saved revision');

    const quotaPage = () => seed().set(draftKey, JSON.stringify({ model: 'x'.repeat(58) }));
    const withinQuota = JSON.stringify({ title: 'x'.repeat(65) });
    const quota = (data, k, value, limit = 100, shared = false) => {
      if (value === null || (!shared && k === lease)) return;
      const otherBytes = [...data].reduce((bytes, [name, raw]) => (name === k || (!shared && name === lease)) ? bytes : bytes + raw.length, 0);
      if (otherBytes + value.length > limit) throw new DOMException(`${limit} bytes`, 'QuotaExceededError');
    };
    for (const outcome of ['commit', 'quota', 'ownership']) {
      const data = quotaPage(), oldRaw = data.get(key), draft = data.get(draftKey);
      const committed = outcome === 'commit', lostOwner = outcome === 'ownership';
      const candidate = outcome === 'quota' ? withinQuota.padEnd(101) : withinQuota;
      const attempts = [];
      let reclaimed = false;
      const writer = bind(data, async (write) => {
        try { return await write(candidate, () => clearDraft(key, candidate, writer.win)); }
        catch (error) { return error.name; }
      }, committed ? lockQueue() : null, (k, value, guarded) => {
        if (k === key) attempts.push(data.has(draftKey));
        if (k === draftKey && value === null && data.has(draftKey)) {
          reclaimed = (committed || guarded) && writer.win.indexedDB.drafts.get(draftKey)?.draft === draft;
          if (outcome === 'ownership') now += 16_000;
        }
        quota(data, k, value);
      });
      globalThis.localStorage = writer.localStorage;
      const result = await writer.conflict.save();
      query(draft.length === 70 && withinQuota.length === 77 && reclaimed
        && attempts.join() === (lostOwner ? 'true' : 'true,false')
        && result === (committed ? true : lostOwner ? false : 'QuotaExceededError')
        && data.get(key) === (committed ? candidate : oldRaw)
        && (committed ? !data.has(draftKey) : data.get(draftKey) === draft)
        && (!committed || !writer.win.indexedDB.drafts.has(draftKey))
        && !data.has(`${key}:saves`),
      `Save quota: reclaiming a 70-byte draft under a 100-byte limit handles ${outcome}`);
    }

    const oldRaw = JSON.stringify({ sections: [] }).padEnd(20);
    const draft = JSON.stringify({ model: { title: 'Unsaved draft', sections: [] } }).padEnd(70);
    const replacement = JSON.stringify({ title: 'Replacement', sections: [] }).padEnd(90);
    const crowded = new Map([[key, oldRaw], [draftKey, draft]]);
    const otherPage = 'other-page', otherRaw = 'x'.repeat(60);
    let blockedRestore = false;
    const racingWriter = bind(crowded, async (write) => {
      try { return await write(replacement); } catch (error) { return error.name; }
    }, lockQueue(), (k, value) => {
      if (k === key && !crowded.has(draftKey)) racingWriter.localStorage.setItem(otherPage, otherRaw);
      try { quota(crowded, k, value); }
      catch (error) { if (k === draftKey) blockedRestore = true; throw error; }
    });
    query(await racingWriter.conflict.save() === 'QuotaExceededError' && blockedRestore
      && crowded.get(key) === oldRaw && crowded.get(otherPage) === otherRaw && !crowded.has(draftKey),
    'Save quota: a 60-byte concurrent write blocks both the 90-byte save and local draft restoration');
    const reopened = bind(crowded, () => {});
    const createElement = () => ({ append(...children) { this.children = children; }, remove() {}, setAttribute() {},
      addEventListener(_name, click) { this.click = click; } });
    reopened.win.document = { createElement, getElementById: () => ({ after() {} }) };
    let recovered;
    const bar = await offerDraft(key, oldRaw, (model) => { recovered = model; }, reopened.win);
    bar?.children[1].click();
    query(recovered?.title === 'Unsaved draft', 'Save quota: a reopened editor offers Restore from the durable recovery copy');
    await clearDraft(key, oldRaw, reopened.win);
    query(await offerDraft(key, oldRaw, () => {}, reopened.win) === null, 'Save quota: clearing the draft also clears its recovery copy');

    const before = oldRaw.trimEnd();
    const edit = (title) => JSON.stringify({ title, sections: [] });
    const reopen = async (data, saved = before, locks = lockQueue()) => {
      const reader = bind(data, () => {}, locks);
      reader.win.document = { createElement, getElementById: () => ({ after() {} }) };
      let restored;
      (await offerDraft(key, saved, (model) => { restored = JSON.stringify(model); }, reader.win))?.children[1].click();
      return restored;
    };
    for (const withLease of [false, true]) {
      const data = new Map([[key, oldRaw], [rev, '{"n":1}']]);
      const first = edit('First edit'), newest = edit('Latest edit'.repeat(13));
      const scenario = withLease ? 'fallback lease' : 'Web Locks';
      const attempts = [];
      const writer = bind(data, async (write) => {
        const drafts = draftForSave(key, before, newest, () => newest, writer.win);
        try { return await write(newest, drafts.finish, drafts); }
        catch (error) { return error.name; }
      }, withLease ? null : lockQueue(), (k, value, guarded) => {
        if (k === key) attempts.push([data.has(draftKey), guarded]);
        quota(data, k, value, 145);
      });
      globalThis.localStorage = writer.localStorage;
      keepDraft(key, first, before);
      const local = data.get(draftKey);
      keepDraft(key, newest, before);
      query(local?.includes(first) && data.get(draftKey) === local,
        `Save quota: an oversized edit leaves a smaller local draft before Save (${scenario})`);
      query(await writer.conflict.save() === 'QuotaExceededError' && data.get(key) === oldRaw
        && data.get(rev) === '{"n":1}' && !data.has(lease)
        && JSON.stringify(attempts) === JSON.stringify([[true, withLease], [false, withLease]]),
      `Save quota: an oversized snapshot fails even after reclaiming the older draft (${scenario})`);
      query(!data.has(draftKey) && await reopen(data) === newest,
        `Save quota: reopening after a failed Save offers the oversized snapshot (${scenario})`);
    }

    for (const outcome of ['commit', 'conflict', 'quota', 'blocked', 'live draft']) {
      const fitting = edit('s'.repeat(52));
      const snapshot = outcome === 'quota' ? edit('n'.repeat(145)) : fitting;
      const local = JSON.stringify({ model: JSON.parse(outcome === 'blocked' ? snapshot : edit('Earlier edit')) }).padEnd(112);
      const data = new Map([[key, oldRaw], [rev, '{"n":1}'], [draftKey, local]]);
      const used = [...data.values()].reduce((bytes, raw) => bytes + raw.length, 0);
      const attempts = [];
      let backedUp, leaseFailures = 0;
      const writer = bind(data, async (write) => {
        const drafts = draftForSave(key, before, snapshot, () => snapshot, writer.win);
        try { return await write(snapshot, drafts.finish, drafts); }
        catch (error) { return error.name; }
      }, null, (k, value, guarded) => {
        if (k === draftKey && value === null && data.has(draftKey)) {
          const record = writer.win.indexedDB.drafts.get(draftKey);
          const raw = record?.draft ?? record;
          backedUp = guarded && (outcome === 'live draft' ? JSON.stringify(JSON.parse(raw ?? 'null')?.model) === snapshot : raw === local);
        }
        if (k === key) {
          attempts.push(guarded && data.has(lease) && !data.has(draftKey));
          if (outcome === 'blocked' || outcome === 'live draft') throw new DOMException('Blocked', 'SecurityError');
        }
        if (value === null) return;
        const bytes = [...data].reduce((sum, [name, raw]) => sum + (name === k ? 0 : raw.length), value.length);
        if (bytes <= 145) return;
        if (k === lease) leaseFailures++;
        throw new DOMException('145 bytes', 'QuotaExceededError');
      }, outcome === 'live draft' ? () => draftForSave(key, before, snapshot, () => snapshot, writer.win) : undefined);
      if (outcome === 'conflict') data.set(rev, '{"n":2}');
      const saving = writer.conflict.save();
      if (outcome === 'conflict') {
        await turn();
        const asked = writer.conflict.note() === 'Saved in another tab' && !data.has(lease);
        writer.saveMine();
        query(asked, 'Save lease: a conflict releases the lease before the Save mine confirmation');
      }
      const result = await saving;
      query(used === 139 && fitting.length === 78 && leaseFailures === 1 && backedUp && !data.has(lease)
        && attempts.length === (outcome === 'quota' ? 2 : 1) && attempts.every(Boolean),
      `Save lease: quota requires a durable draft backup before claiming the lease (${outcome})`);
      if (outcome === 'commit' || outcome === 'conflict') {
        query(result === true && data.get(key) === snapshot && !data.has(draftKey)
          && !writer.win.indexedDB.drafts.has(draftKey) && await reopen(data, snapshot) === undefined,
        `Save lease: a 78-byte snapshot fits after reclaiming the draft and retires the displaced copy (${outcome})`);
      } else {
        query(result === (outcome === 'quota' ? 'QuotaExceededError' : 'SecurityError')
          && data.get(key) === oldRaw && data.get(rev) === '{"n":1}' && await reopen(data) === snapshot,
        `Save lease: reopening after a failed page write offers recovery after reclaiming the draft (${outcome})`);
      }
    }

    for (const withLease of [false, true]) {
      const data = new Map([[key, oldRaw], [rev, '{"n":1}']]);
      const initial = edit('s'.repeat(145));
      const first = edit('First edit'), second = edit('Second edit'.repeat(8));
      const scenario = withLease ? 'fallback lease' : 'Web Locks';
      const paused = Promise.withResolvers(), resume = Promise.withResolvers();
      const attempts = [];
      let current = initial, secondRejected = false, pressure = false, leaseAttempts = 0;
      let preparations = 0;
      const writer = bind(data, async (write) => {
        preparations++;
        const snapshot = current;
        const drafts = draftForSave(key, before, snapshot, () => current, writer.win);
        paused.resolve();
        await resume.promise;
        try { return await write(snapshot, drafts.finish, drafts); }
        catch (error) { return error.name; }
      }, withLease ? null : lockQueue(), (k, value, guarded) => {
        if (k === key) attempts.push([data.has(draftKey), guarded]);
        if (pressure && k === lease && value !== null && guarded) leaseAttempts++;
        try { quota(data, k, value, 145, pressure); }
        catch (error) {
          if (k === draftKey && !attempts.length && value.includes(second)) secondRejected = true;
          throw error;
        }
      }, () => draftForSave(key, before, current, () => current, writer.win));
      globalThis.localStorage = writer.localStorage;
      const saving = writer.conflict.save();
      await paused.promise;
      current = first;
      keepDraft(key, current, before);
      const firstDraft = data.get(draftKey);
      current = second;
      keepDraft(key, current, before);
      query(secondRejected && firstDraft?.includes(first) && data.get(draftKey) === firstDraft,
        `Save quota: only the first of two edits fits while Save is paused (${scenario})`);
      resume.resolve();
      query(await saving === 'QuotaExceededError'
        && JSON.stringify(attempts) === JSON.stringify([[true, withLease], [false, withLease]])
        && data.get(key) === oldRaw && data.get(rev) === '{"n":1}' && !data.has(lease)
        && JSON.stringify(JSON.parse(writer.win.indexedDB.drafts.get(draftKey)?.draft ?? 'null')?.model) === second,
        `Save quota: retry fails after reclaiming the local draft and the saved page and latest edit survive (${scenario})`);
      const reopened = bind(data, () => {});
      reopened.win.document = { createElement, getElementById: () => ({ after() {} }) };
      let model;
      const restore = await offerDraft(key, before, (draft) => { model = draft; }, reopened.win);
      restore?.children[1].click();
      query(JSON.stringify(model) === second && !data.has(draftKey),
        `Save quota: reopening after a failed retry offers the second edit and drops the displaced local draft (${scenario})`);

      const third = edit('Third oversized edit'.repeat(8));
      current = third;
      keepDraft(key, current, before);
      query(!data.has(draftKey), `Save quota: another oversized edit still cannot fit in the empty local slot (${scenario})`);
      query(await writer.conflict.save() === 'QuotaExceededError' && data.get(key) === oldRaw
        && data.get(rev) === '{"n":1}' && !data.has(lease) && !data.has(draftKey) && await reopen(data) === third,
      `Save quota: a second failed Save replaces the IndexedDB-only draft with the newest edit (${scenario})`);

      pressure = true;
      data.set(otherPage, 'x'.repeat(98)); // The page and revision take 27 bytes, leaving only 20 bytes for the lease.
      const fourth = edit('Fourth oversized edit'.repeat(8));
      current = fourth;
      keepDraft(key, current, before);
      query(!data.has(draftKey) && await reopen(data) === third,
        `Save quota: with 20 bytes free, the previous edit is still only in IndexedDB before Save (${scenario})`);
      const beforeSave = preparations;
      const result = await writer.conflict.save();
      query(result === (withLease ? false : 'QuotaExceededError') && leaseAttempts === (withLease ? 2 : 0)
        && preparations === beforeSave + (withLease ? 0 : 1) && !writer.conflict.pending(),
      `Save quota: the exhausted fallback lease fails before page preparation while Web Locks reaches it (${scenario})`);
      query(data.get(key) === oldRaw && data.get(rev) === '{"n":1}' && data.get(otherPage)?.length === 98
        && !data.has(lease) && !data.has(draftKey) && await reopen(data) === fourth,
      `Save quota: reopening after an exhausted lease claim or page write offers the fourth edit (${scenario})`);

      if (withLease) {
        const copies = writer.win.indexedDB.drafts;
        const fifth = edit('Fifth oversized edit'.repeat(8));
        const sixth = edit('Sixth oversized edit'.repeat(8));
        current = fifth;
        copies.set = (slot, value) => {
          const result = Map.prototype.set.call(copies, slot, value);
          if (current === fifth) { current = sixth; keepDraft(key, current, before); }
          return result;
        };
        query(await writer.conflict.save() === false && preparations === beforeSave
          && !data.has(draftKey) && await reopen(data) === sixth,
        'Save quota: a failed lease claim restages an oversized edit made during the backup transaction');
        delete copies.set;
      }
      data.delete(otherPage);

      // A later edit that fits still wins, even with the same timestamp as the staged edit.
      globalThis.localStorage = writer.localStorage;
      keepDraft(key, edit('Third edit'), before);
      const latest = await offerDraft(key, before, (draft) => { model = draft; }, reopened.win);
      latest?.children[1].click();
      query(model?.title === 'Third edit' && data.has(draftKey),
        `Save quota: a subsequent local edit takes precedence over the recovery copy (${scenario})`);
      (await offerDraft(key, before, () => {}, reopened.win))?.children[2].click();
      query(await offerDraft(key, before, () => {}, reopened.win) === null
        && !data.has(draftKey) && !reopened.win.indexedDB.drafts.has(draftKey),
        `Save quota: Discard clears both stores after a failed quota retry (${scenario})`);
    }

    const replaced = new Map([[key, oldRaw], [rev, '{"n":1}']]);
    const newerPage = edit('From another tab'), newerDraft = edit('Another tab kept editing');
    let prepared = false;
    const staleWriter = bind(replaced, () => { prepared = true; }, null, (k, v) => quota(replaced, k, v, 145, true), () => {
      const live = edit('Oversized stale edit'.repeat(8));
      return draftForSave(key, before, live, () => live, staleWriter.win);
    });
    replaced.set(key, newerPage);
    replaced.set(rev, '{"n":2}');
    replaced.set(otherPage, 'x'.repeat(125 - newerPage.length - replaced.get(rev).length));
    staleWriter.win.indexedDB.drafts.set(draftKey, JSON.stringify({ model: JSON.parse(newerDraft) }));
    query(await staleWriter.conflict.save() === false && !prepared && !replaced.has(lease)
      && !replaced.has(draftKey) && await reopen(replaced, newerPage) === newerDraft,
    'Save quota: a stale editor whose claim fails leaves the new saved page and its recovery copy intact');

    for (const withLease of [false, true]) for (const editDuringSave of [false, true]) {
      const data = new Map([[key, oldRaw], [rev, '{"n":1}'], [otherPage, 'x'.repeat(98)]]);
      const stale = edit('Fourth oversized edit'.repeat(8));
      const fitting = edit('f'.repeat(63));
      const newest = edit('Typed during Save'.repeat(9));
      const paused = Promise.withResolvers(), resume = Promise.withResolvers();
      const scenario = `${withLease ? 'fallback lease' : 'Web Locks'}, ${editDuringSave ? 'new edit during Save' : 'no new edit'}`;
      let current = stale;
      const writer = bind(data, async (write) => {
        const snapshot = current;
        const drafts = draftForSave(key, before, snapshot, () => current, writer.win);
        if (snapshot === fitting && editDuringSave) { paused.resolve(); await resume.promise; }
        try { return await write(snapshot, drafts.finish, drafts); }
        catch (error) { return error.name; }
      }, withLease ? null : lockQueue(), (k, v) => quota(data, k, v, 145, true),
      () => draftForSave(key, before, current, () => current, writer.win));
      globalThis.localStorage = writer.localStorage;
      keepDraft(key, stale, before);
      query(await writer.conflict.save() === (withLease ? false : 'QuotaExceededError') && !data.has(draftKey)
        && await reopen(data) === stale, `Save quota: the failing Save keeps its oversized edit only in IndexedDB (${scenario})`);

      data.delete(otherPage);
      current = fitting;
      keepDraft(key, current, before);
      const saving = writer.conflict.save();
      if (editDuringSave) {
        await paused.promise;
        current = newest;
        keepDraft(key, current, before);
        resume.resolve();
      }
      query(fitting.length === 89 && await saving === true && data.get(key) === fitting && !data.has(lease)
        && writer.win.indexedDB.drafts.has(draftKey) === editDuringSave
        && await reopen(data, fitting) === (editDuringSave ? newest : undefined),
      `Save quota: committing a different snapshot retires the stale backup and only offers a newer edit (${scenario})`);
    }

    for (const withLease of [false, true]) for (const edit of ['one edit', 'two edits', 'edit during staging']) {
      const data = new Map([[key, oldRaw]]);
      const before = oldRaw.trimEnd(), empty = JSON.stringify({ title: '', sections: [] });
      const snapshot = empty.replace('""', `"${'s'.repeat(110 - empty.length)}"`);
      const newest = JSON.stringify({ title: 'N'.repeat(90), sections: [] });
      const scenario = `${withLease ? 'fallback lease' : 'Web Locks'}, ${edit}`;
      const paused = Promise.withResolvers(), resume = Promise.withResolvers();
      const written = Promise.withResolvers(), cleanup = Promise.withResolvers();
      const attempts = [];
      let current = snapshot, rejectedNewest = false, blockedFollowup = false;
      const writer = bind(data, async (write) => {
        const drafts = draftForSave(key, before, snapshot, () => current, writer.win);
        paused.resolve();
        await resume.promise;
        return write(snapshot, async () => {
          written.resolve();
          await cleanup.promise;
          return drafts.finish();
        }, drafts);
      }, withLease ? null : lockQueue(), (k, v, guarded) => {
        if (k === key) attempts.push([data.has(draftKey), guarded]);
        try { quota(data, k, v, 145); }
        catch (error) {
          if (k === draftKey && data.get(key) === snapshot) blockedFollowup = true;
          if (k === draftKey && data.get(key) === oldRaw && current === newest) rejectedNewest = true;
          throw error;
        }
      });
      globalThis.localStorage = writer.localStorage;
      keepDraft(key, empty, before);
      const saving = writer.conflict.save();
      await paused.promise;
      current = empty.replace('""', `"${'n'.repeat(103 - data.get(draftKey).length)}"`);
      keepDraft(key, current, before);
      const laterDraft = data.get(draftKey);
      const editAgain = () => { current = newest; keepDraft(key, current, before); };
      if (edit === 'two edits') editAgain();
      if (edit === 'edit during staging') {
        const copies = writer.win.indexedDB.drafts;
        copies.set = (key, value) => {
          const result = Map.prototype.set.call(copies, key, value);
          if (current !== newest) editAgain();
          return result;
        };
      }
      resume.resolve();
      await written.promise;
      const reopened = bind(data, () => {});
      reopened.win.document = { createElement, getElementById: () => ({ after() {} }) };
      let earlyModel;
      const early = await offerDraft(key, snapshot, (draft) => { earlyModel = draft; }, reopened.win);
      early?.children[1].click();
      query(JSON.stringify(earlyModel) === current,
        `Save quota: the latest draft is recoverable as soon as the snapshot is committed (${scenario})`);
      cleanup.resolve();
      query(await saving === true && oldRaw.length === 20 && snapshot.length === 110 && laterDraft.length === 103
        && rejectedNewest === (edit !== 'one edit')
        && JSON.stringify(attempts) === JSON.stringify([[true, withLease], [false, withLease]])
        && data.get(key) === snapshot && blockedFollowup && !data.has(draftKey) && !data.has(lease),
      `Save quota: the captured page commits while the latest draft only fits in recovery storage (${scenario})`);
      let model;
      const restore = await offerDraft(key, snapshot, (draft) => { model = draft; }, reopened.win);
      restore?.children[1].click();
      query(JSON.stringify(model) === current && reopened.win.indexedDB.drafts.has(draftKey),
        `Save quota: reopening after a successful retry offers the latest edit (${scenario})`);
      const restoredWriter = bind(data, (write) => {
        const drafts = draftForSave(key, snapshot, current, () => current, restoredWriter.win);
        return write(current, drafts.finish, drafts);
      }, withLease ? null : lockQueue(), (k, v) => quota(data, k, v, 145));
      query(await restoredWriter.conflict.save() === true && !data.has(draftKey) && !data.has(lease)
        && !reopened.win.indexedDB.drafts.has(draftKey) && await offerDraft(key, current, () => {}, reopened.win) === null,
      `Save quota: saving the restored edit retires its durable draft (${scenario})`);
    }

    for (const withLease of [false, true]) for (const outcome of [
      'edit before cleanup writes', 'edit before cleanup commits', 'edit after a fitting draft',
      'transient open', 'transient abort', 'persistent open', 'persistent abort',
    ]) {
      const data = new Map([[key, oldRaw], [rev, '{"n":1}']]);
      const fits = outcome === 'edit after a fitting draft';
      const snapshot = fits ? edit('S') : edit('s'.repeat(63));
      const earlier = edit('First oversized edit'.repeat(8)), latest = edit('Newest oversized edit'.repeat(8));
      const prepare = Promise.withResolvers(), save = Promise.withResolvers();
      const reachedCleanup = Promise.withResolvers(), resumeCleanup = Promise.withResolvers();
      const scenario = `${withLease ? 'fallback lease' : 'Web Locks'}, ${outcome}`;
      const racing = outcome.startsWith('edit'), persistent = outcome.startsWith('persistent');
      const storageError = new DOMException('Test recovery failure', outcome.endsWith('abort') ? 'AbortError' : 'UnknownError');
      let current = snapshot, saved = before, error, faults = 0, pause = racing, inject = !racing;
      const writer = bind(data, async (write) => {
        const drafts = draftForSave(key, before, snapshot, () => current, writer.win);
        prepare.resolve();
        await save.promise;
        try {
          return await write(snapshot, (reclaimed) => { saved = snapshot; return drafts.finish(reclaimed); }, drafts);
        } catch (cause) { error = cause; return false; }
      }, withLease ? null : lockQueue(), (k, v) => quota(data, k, v, fits ? 220 : 145, !fits));
      const db = writer.win.indexedDB, open = db.open.bind(db);
      const fail = () => inject && (persistent || faults === 0) && data.get(key) === snapshot;
      const hold = async (mode) => {
        if (mode !== 'readwrite' || !pause || data.get(key) !== snapshot) return;
        pause = false;
        reachedCleanup.resolve();
        await resumeCleanup.promise;
      };
      if (outcome.endsWith('open')) db.open = (name) => {
        if (name !== 'fe-draft-recovery' || !fail()) return open(name);
        faults++;
        const request = { error: storageError };
        queueMicrotask(() => request.onerror());
        return request;
      };
      if (outcome.endsWith('abort')) db.beforeDraftTransaction = (mode) => {
        if (mode === 'readwrite' && fail()) { faults++; return storageError; }
      };
      if (racing) {
        if (outcome.endsWith('writes')) db.beforeDraftTransaction = hold;
        else db.afterDraftOperations = hold;
      }

      globalThis.localStorage = writer.localStorage;
      const saving = writer.conflict.save();
      await prepare.promise;
      current = earlier;
      keepDraft(key, current, saved);
      save.resolve();
      if (racing) {
        await reachedCleanup.promise;
        if (fits) {
          current = edit('');
          keepDraft(key, current, saved);
          query(JSON.stringify(JSON.parse(data.get(draftKey) ?? 'null')?.model) === current,
            `Save quota: an intermediate edit fits in the local slot before the larger edit (${scenario})`);
        }
        current = latest;
        keepDraft(key, current, saved);
        query(data.get(key) === snapshot && data.has(draftKey) === fits && writer.conflict.pending(),
          `Save quota: the page is committed while another oversized edit waits on recovery storage (${scenario})`);
        resumeCleanup.resolve();
      }
      const result = await saving;
      inject = false;
      query(data.get(key) === snapshot && !data.has(draftKey) && !data.has(lease) && !writer.conflict.pending()
        && result === !persistent && faults === (racing ? 0 : persistent ? 2 : 1)
        && (persistent ? error?.cause === storageError && current === earlier : !error)
        && await reopen(data, snapshot) === (persistent ? undefined : racing ? latest : earlier),
      `Save quota: recovery converges on the live edit or reports storage failure (${scenario})`);
    }

    const recoveryError = new DOMException('Test recovery open failure', 'UnknownError');
    const failDraftOpen = (request) => { request.error = recoveryError; request.onerror(); };
    const draftQuota = (k, v) => {
      if (k === draftKey && v?.length > 160) throw new DOMException('Draft is too large', 'QuotaExceededError');
    };
    for (const stageFirst of [false, true]) {
      const data = new Map([[key, oldRaw], [rev, '{"n":1}']]);
      const firstPage = edit('First saved page'), nextPage = edit('Successor page');
      const firstEdit = edit('First oversized edit'.repeat(8)), nextEdit = edit('Successor oversized edit'.repeat(8));
      const nextBase = stageFirst ? before : firstPage;
      const scenario = stageFirst ? 'during quota staging' : 'after the first page commits';
      const firstRecovery = Promise.withResolvers();
      let firstModel = firstPage, nextModel = nextPage, nextError, faults = 0, quotaRetries = 0;
      let firstBaseline;
      const requireDraftSpace = (k, v) => {
        draftQuota(k, v);
        if (k === key && data.has(draftKey)) {
          quotaRetries++;
          throw new DOMException('Page needs the draft space', 'QuotaExceededError');
        }
      };
      const firstTab = bind(data, (write) => {
        const drafts = draftForSave(key, before, firstPage, () => firstModel, firstTab.win);
        firstModel = firstEdit;
        keepDraft(key, firstModel, before, firstTab.win);
        firstBaseline = draftBaseline(firstTab.win, key);
        return write(firstPage, (reclaimed) => {
          firstBaseline = draftBaseline(firstTab.win, key);
          return drafts.finish(reclaimed);
        }, drafts).catch((error) => error);
      }, null, stageFirst ? requireDraftSpace : draftQuota);
      const db = firstTab.win.indexedDB;
      db.finishDraftOpen = (_request, finish) => firstRecovery.resolve(finish);
      if (stageFirst) keepDraft(key, firstPage, before, firstTab.win);
      const firstSave = firstTab.conflict.save({ automatic: true });
      const resumeFirst = await firstRecovery.promise;
      query(data.get(key) === (stageFirst ? oldRaw : firstPage) && firstTab.conflict.pending()
        && quotaRetries === Number(stageFirst), `Save lease: the first recovery open pauses ${scenario}`);
      now = JSON.parse(data.get(lease)).until + 1;

      db.finishDraftOpen = (request, finish) => {
        if (data.get(key) === nextPage && faults < 2) { faults++; failDraftOpen(request); }
        else finish();
      };
      const nextTab = bind(data, async (write) => {
        const drafts = draftForSave(key, nextBase, nextPage, () => nextModel, nextTab.win);
        nextModel = nextEdit;
        keepDraft(key, nextModel, nextBase, nextTab.win);
        try { return await write(nextPage, drafts.finish, drafts); }
        catch (error) { nextError = error; return false; }
      }, null, requireDraftSpace);
      keepDraft(key, nextPage, nextBase, nextTab.win);
      const nextResult = await nextTab.conflict.save();
      const staged = db.drafts.get(draftKey);
      query(nextResult === false && nextError?.cause === recoveryError && faults === 2 && quotaRetries === 1 + Number(stageFirst)
        && !data.has(lease) && data.get(key) === nextPage && staged?.forPage && await reopen(data, nextPage) === nextEdit,
      `Save lease: the successor’s staged draft survives two failed recovery opens (${scenario})`);

      resumeFirst();
      const firstResult = await firstSave, reopened = await reopen(data, nextPage);
      query((stageFirst ? firstResult === null : firstResult instanceof Error)
        && db.drafts.get(draftKey) === staged && reopened === nextEdit,
      `Save lease: the expired owner leaves the successor’s staged draft intact (${scenario})`);

      const firstSaved = stageFirst ? before : firstPage;
      await keepDraft(key, firstSaved, firstSaved, firstTab.win, firstBaseline);
      query(db.drafts.get(draftKey) === staged && await reopen(data, nextPage) === nextEdit,
        `Save lease: Undo to the stale tab’s saved snapshot preserves the successor’s only draft (${scenario})`);
      await keepDraft(key, nextPage, nextPage, nextTab.win, draftBaseline(nextTab.win, key));
      query(!db.drafts.has(draftKey) && await reopen(data, nextPage) === undefined,
        `Save lease: Undo in the successor can clear its own staged draft (${scenario})`);
    }

    const samePage = new Map([[key, oldRaw], [rev, '{"n":1}']]);
    const staleTab = bind(samePage, () => {});
    const staleBaseline = draftBaseline(staleTab.win, key);
    samePage.set(rev, '{"n":2}');
    const currentTab = bind(samePage, () => {});
    const currentBaseline = draftBaseline(currentTab.win, key), successorDraft = edit('Successor local edit');
    keepDraft(key, successorDraft, before, currentTab.win, currentBaseline);
    const localDraft = samePage.get(draftKey);
    await keepDraft(key, before, before, staleTab.win, staleBaseline);
    query(samePage.get(draftKey) === localDraft && await reopen(samePage) === successorDraft,
      'Save conflict: Undo cannot clear a local draft based on an identical page at a newer revision');
    await keepDraft(key, before, before, currentTab.win, currentBaseline);
    query(!samePage.has(draftKey), 'Save conflict: Undo clears a local draft from the current revision');

    for (const retryFails of [false, true]) {
      const data = new Map([[key, before], [rev, '{"n":1}']]);
      const ours = edit('Tab A finishes an edit'), newerEdit = edit('C'.repeat(300));
      let open, consumeSpace = true, leaseFailures = 0;
      const tab = bind(data, () => { throw new Error('Open theirs must not save'); }, null, (k, value) => {
        if (consumeSpace && k === lease && value !== null && (data.has(draftKey) || retryFails)) {
          leaseFailures++;
          throw new DOMException('Lease cannot fit', 'QuotaExceededError');
        }
      }, undefined, (...args) => open(...args));
      const firstBaseline = draftBaseline(tab.win, key);
      open = editorOpenTheirs({ window: tab.win, key, model: JSON.parse(ours), savedJson: before, draftBaseline, fillPictures, clearDraft });
      const second = bind(data, (write) => write(before), null);
      query(await second.conflict.save() === true && JSON.parse(data.get(rev)).n === 2,
        'Save lease: Tab B saves identical content at revision 2');
      const third = bind(data, async (write) => {
        const drafts = draftForSave(key, before, newerEdit, () => newerEdit, third.win);
        try { return await write(newerEdit, drafts.finish, drafts); }
        catch (error) { return error.name; }
      }, null, (k, value) => quota(data, k, value, 145));
      keepDraft(key, newerEdit, before, third.win);
      const failedSave = await third.conflict.save();
      const backups = tab.win.indexedDB.drafts, durable = backups.get(draftKey);
      query(failedSave === 'QuotaExceededError' && !data.has(draftKey)
        && JSON.parse(durable?.draft ?? 'null')?.rev === data.get(rev) && await reopen(data) === newerEdit,
      'Save lease: Tab C’s quota failure leaves its revision-2 draft only in IndexedDB');
      keepDraft(key, ours, before, tab.win, firstBaseline);
      const oldLocal = data.get(draftKey);
      query(JSON.parse(oldLocal)?.rev === firstBaseline.revision,
        'Save lease: Tab A fills the empty local slot with its revision-1 draft');

      let request = tab.conflict.save();
      await turn();
      query(leaseFailures === (retryFails ? 2 : 1) && backups.get(draftKey) === durable
        && data.get(draftKey) === (retryFails ? oldLocal : undefined),
      `Save lease: Tab A’s quota retry preserves Tab C’s backup when the lease ${retryFails ? 'fails' : 'fits'}`);
      if (retryFails) {
        query(await request === false && await reopen(data) === newerEdit,
          'Save lease: reload skips the restored stale local draft and offers Tab C’s IndexedDB draft');
        consumeSpace = false;
        request = tab.conflict.save();
        await turn();
      }
      tab.pickConflict('theirs');
      query(await request === null && !tab.conflict.stale() && !data.has(draftKey)
        && backups.get(draftKey) === durable && await reopen(data) === newerEdit,
      'Save lease: Open theirs leaves Tab C’s revision-2 draft available');
    }

    const stageLiveDraft = async (data) => {
      const liveEdit = edit('Tab C edits revision 2');
      const tabB = bind(data, (write) => write(before), null);
      query(await tabB.conflict.save() === true && JSON.parse(data.get(rev)).n === 2,
        'Save lease: Tab B saves identical content while Tab A stays on revision 1');

      const tabC = bind(data, () => {}, null);
      const secondRevision = data.get(rev);
      keepDraft(key, liveEdit, before, tabC.win);
      const liveLocal = data.get(draftKey);
      const committed = Promise.withResolvers(), resumeCleanup = Promise.withResolvers();
      let pageFailures = 0;
      const tabD = bind(data, (write) => {
        const drafts = draftForSave(key, before, before, () => before, tabD.win);
        return write(before, async (reclaimed) => {
          committed.resolve();
          await resumeCleanup.promise;
          return drafts.finish(reclaimed);
        }, drafts).catch((error) => error);
      }, null, (k) => {
        if (k === key && data.has(draftKey)) {
          pageFailures++;
          throw new DOMException('Save needs the live draft space', 'QuotaExceededError');
        }
      });
      const fourthSave = tabD.conflict.save();
      await Promise.race([committed.promise, fourthSave]);
      const thirdRevision = data.get(rev);
      const backups = tabD.win.indexedDB.drafts, staged = backups.get(draftKey);
      query(JSON.parse(liveLocal)?.rev === secondRevision && JSON.parse(thirdRevision).n === 3
        && pageFailures === 1 && data.get(key) === before && !data.has(draftKey)
        && staged?.draft === liveLocal && staged.forPage && staged.forRevision === thirdRevision
        && tabD.conflict.pending() && await reopen(data) === liveEdit,
      'Save lease: Tab D stages Tab C’s revision-2 draft for the identical revision 3 before cleanup');

      now = JSON.parse(data.get(lease)).until + 1;
      return { backups, staged, liveEdit, thirdRevision, resumeCleanup, fourthSave };
    };

    {
      const data = new Map([[key, before], [rev, '{"n":1}']]);
      const staleEdit = edit('Tab A finishes an edit');
      let open, leaseFailures = 0;
      const tabA = bind(data, () => { throw new Error('Open theirs must not save'); }, null, (k, value) => {
        if (k === lease && value !== null && data.has(draftKey)) {
          leaseFailures++;
          throw new DOMException('Lease needs the stale draft space', 'QuotaExceededError');
        }
      }, undefined, (...args) => open(...args));
      const firstBaseline = draftBaseline(tabA.win, key);
      open = editorOpenTheirs({ window: tabA.win, key, model: JSON.parse(staleEdit), savedJson: before, draftBaseline, fillPictures, clearDraft });
      const { backups, staged, liveEdit, resumeCleanup, fourthSave } = await stageLiveDraft(data);
      keepDraft(key, staleEdit, before, tabA.win, firstBaseline);
      query(JSON.parse(data.get(draftKey))?.rev === firstBaseline.revision,
        'Save lease: Tab A fills the local slot with its revision-1 edit while Tab D is paused');
      const request = tabA.conflict.save();
      await turn();
      query(leaseFailures === 1 && tabA.conflict.note() === 'Saved in another tab'
        && !data.has(draftKey) && backups.get(draftKey) === staged,
      'Save lease: Tab A’s quota claim preserves the draft staged for revision 3');
      tabA.pickConflict('theirs');
      query(await request === null && !tabA.conflict.stale() && !data.has(lease)
        && backups.get(draftKey) === staged && await reopen(data) === liveEdit,
      'Save lease: Open theirs preserves Tab C’s staged draft and reload on revision 3 offers its edit');

      resumeCleanup.resolve();
      query(await fourthSave instanceof Error && backups.get(draftKey) === staged,
        'Save lease: Tab D’s expired cleanup leaves the staged draft intact');
    }

    for (const firstRev of ['{"n":1}', null]) for (const thirdTab of [false, true]) {
      const data = new Map([[key, before]]);
      if (firstRev !== null) data.set(rev, firstRev);
      const ours = edit('Tab A’s old edit'), successor = edit('Tab C’s new edit');
      let open, borrowed = false;
      const first = bind(data, () => { throw new Error('Open theirs must not save'); }, null, undefined, undefined, (...args) => open(...args));
      open = editorOpenTheirs({ window: first.win, key, model: JSON.parse(ours), savedJson: before, draftBaseline, fillPictures, clearDraft });
      keepDraft(key, ours, before, first.win);
      const firstDraft = data.get(draftKey), backups = first.win.indexedDB.drafts;
      const second = bind(data, (write) => write(before, () => { throw new Error('Interrupted after committing the revision'); }),
        null, (k, value) => {
          if (k !== key || value === null) return;
          if (data.has(draftKey)) throw new DOMException('Page cannot fit', 'QuotaExceededError');
          borrowed = true;
        });
      const base = firstRev === null ? 'first revision' : 'revision 2';
      const kept = await second.conflict.save().catch((error) => error.message);
      const staged = backups.get(draftKey), liveRev = data.get(rev);
      query(kept === 'Interrupted after committing the revision' && borrowed && !data.has(draftKey)
        && JSON.parse(liveRev).n === (firstRev === null ? 1 : 2) && staged?.draft === firstDraft
        && staged.forRevision === liveRev && await reopen(data) === ours,
      `Save conflict: an interrupted identical Save can recover Tab A’s borrowed draft at the ${base}`);
      let current = staged;
      if (thirdTab) {
        const third = bind(data, () => {});
        keepDraft(key, successor, before, third.win);
        current = { ...staged, draft: data.get(draftKey) };
        data.delete(draftKey);
        backups.set(draftKey, current);
      }
      const request = first.conflict.save();
      await turn();
      first.pickConflict('theirs');
      query(await request === null && !first.conflict.stale() && !data.has(draftKey)
        && backups.get(draftKey) === (thirdTab ? current : undefined)
        && await reopen(data) === (thirdTab ? successor : undefined),
      `Save conflict: Open theirs ${thirdTab ? 'keeps the staged live draft' : 'clears the borrowed old draft'} at the ${base}`);
    }

    for (const [label, firstRev, thirdTab, sameContent, legacy] of [
      ['discarding the first tab’s edits', '{"n":1}', false, true],
      ['discarding the first tab’s edits after the first revision', null, false, true],
      ['a third tab on identical contents', '{"n":1}', true, true],
      ['a third tab on different contents', '{"n":1}', true, false],
      ['a third tab after the first revision', null, true, true],
      ['an older draft with no revision field', '{"n":1}', false, true, true],
    ]) for (const withLease of [false, true]) {
      const data = new Map([[key, before]]);
      if (firstRev !== null) data.set(rev, firstRev);
      const locks = withLease ? null : lockQueue();
      const ours = edit('Edit in the first tab'), theirs = sameContent ? before : edit('Newly saved content');
      const unsaved = edit('Edit in the third tab');
      let open;
      const tab = bind(data, () => { throw new Error('Open theirs must not save'); },
        locks, undefined, undefined, (...args) => open(...args));
      const firstBaseline = draftBaseline(tab.win, key);
      open = editorOpenTheirs({ window: tab.win, key, model: JSON.parse(ours), savedJson: before, draftBaseline, fillPictures, clearDraft });
      keepDraft(key, ours, before, tab.win, firstBaseline);
      const firstDraft = JSON.parse(data.get(draftKey));
      if (legacy) {
        const unversioned = { ...firstDraft };
        delete unversioned.rev;
        data.set(draftKey, JSON.stringify(unversioned));
      }
      const writer = bind(data, (write) => write(theirs), locks);
      const kept = await writer.conflict.save();
      if (thirdTab) {
        const third = bind(data, () => {}, locks);
        keepDraft(key, unsaved, theirs, third.win);
        // A still-open text edit in the first tab can finish while opening the other tab’s Save.
        keepDraft(key, ours, before, tab.win, firstBaseline);
      }
      const local = data.get(draftKey), currentDraft = JSON.parse(local);
      const backups = tab.win.indexedDB.drafts;
      const staged = { draft: local, forPage: currentDraft.base, forRevision: currentDraft.rev };
      backups.set(draftKey, staged);

      const openRequest = tab.conflict.save();
      await turn();
      tab.pickConflict('theirs');
      const result = await openRequest;
      const preserve = thirdTab || legacy;
      const intact = preserve ? data.get(draftKey) === local && backups.get(draftKey) === staged : !data.has(draftKey) && !backups.has(draftKey);
      query(kept === true && firstDraft.rev === firstRev && JSON.parse(data.get(rev)).n === (firstRev === null ? 1 : 2)
        && currentDraft.rev === (legacy ? undefined : thirdTab ? data.get(rev) : firstRev)
        && result === null && !tab.conflict.stale() && intact && await reopen(data, theirs) === (thirdTab ? unsaved : legacy ? ours : undefined),
      `Save conflict: Open theirs handles ${label} in both stores (${withLease ? 'fallback lease' : 'Web Locks'})`);
    }

    {
      const data = new Map([[key, before], [rev, '{"n":1}']]);
      const tab = bind(data, () => {});
      keepDraft(key, edit('Older edit'), before, tab.win);
      const raw = data.get(draftKey), { base: forPage } = JSON.parse(raw);
      tab.win.indexedDB.drafts.set(draftKey, { draft: raw, forPage });
      data.set(rev, '{"n":2}');
      query(await reopen(data) === undefined, 'Save conflict: reopening identical content at a newer revision does not offer the old draft from either store');
    }

    {
      const data = new Map([[key, before], [rev, '{"n":1}']]);
      const successor = edit('Edit made after the identical-content Save');
      const writer = bind(data, (write) => {
        const drafts = draftForSave(key, before, before, () => before, writer.win);
        return write(before, () => {
          keepDraft(key, successor, before, writer.win);
          const draft = data.get(draftKey);
          writer.win.indexedDB.drafts.set(draftKey, draft);
          return drafts.finish();
        }, drafts);
      });
      query(await writer.conflict.save() === true && await reopen(data) === successor
        && writer.win.indexedDB.drafts.get(draftKey) === data.get(draftKey),
      'Save conflict: cleanup preserves both copies of a draft made after an identical-content Save');
    }

    const modelWithFooter = (title) => ({ title, sections: [], footer: [{ id: title, blocks: [] }] });
    const saveTab = (data, model, savedJson, {
      locks = null, beforeMutation, stash = stashPictures, note = () => {}, prepareDrafts = draftForSave, draftForLease,
    } = {}) => {
      let save;
      const tab = bind(data, (...args) => save(...args), locks, beforeMutation, draftForLease);
      save = editorSave({
        window: tab.win, key, model, savedJson, draftBaseline, draftForSave: prepareDrafts, stashPictures: stash, failOf,
        dropOldestVersion, keepSiteFooter, keepVersion, note,
        updateUi() {}, keepSiteSetting: (name) => (snapshot) => tab.localStorage.setItem(name, snapshot.title),
      });
      return tab;
    };

    for (const locks of [null, lockQueue()]) for (const wrapped of [false, true]) {
      const raw = JSON.stringify(modelWithFooter('Page footer')), revision = '{"n":3}';
      const data = new Map([[key, raw], [rev, revision]]);
      const seed = bind(data, () => {}, locks);
      const backups = seed.win.indexedDB.drafts;
      const older = edit('Older raw draft'), newer = edit('Newer raw draft');
      keepDraft(key, older, raw, seed.win);
      const olderDraft = data.get(draftKey);
      backups.set(draftKey, wrapped ? { draft: olderDraft } : olderDraft);
      now++;
      keepDraft(key, newer, raw, seed.win);
      const newerDraft = data.get(draftKey);
      keepSiteFooter(modelWithFooter('Site footer'), seed.localStorage);
      const hydrated = withSiteFooter(JSON.parse(raw), seed.localStorage), hydratedJson = JSON.stringify(hydrated);
      let leaseFailures = 0, pageAttempts = 0;
      const writer = saveTab(data, hydrated, hydratedJson, {
        locks, draftForLease: () => draftForSave(key, hydratedJson, hydratedJson, () => hydratedJson, writer.win),
        beforeMutation(k, value) {
          if (value === null) return;
          if (k === key) pageAttempts++;
          if (k === lease && data.has(draftKey)) leaseFailures++;
          else if (k !== key) return;
          throw new DOMException('Storage is full', 'QuotaExceededError');
        },
      });
      globalThis.localStorage = writer.localStorage;
      const saved = await writer.conflict.save();
      const durable = backups.get(draftKey);
      query(saved === false && leaseFailures === Number(!locks) && pageAttempts === 2
        && data.get(key) === raw && data.get(rev) === revision && !data.has(lease)
        && JSON.parse(newerDraft).at > JSON.parse(olderDraft).at && (locks || !data.has(draftKey))
        && (typeof durable === 'string' ? durable : durable?.draft) === newerDraft
        && await reopen(data, raw, locks) === newer,
      'R37: a failed hydrated Save keeps the newer raw draft (' + (locks ? 'Web Locks' : 'fallback lease')
        + (wrapped ? ', draft object)' : ', draft string)'));
    }

    for (const wrapped of [false, true]) {
      const raw = JSON.stringify(modelWithFooter('Page footer'));
      const data = new Map([[key, raw], [rev, '{"n":2}']]);
      let leaseFailures = 0;
      const tab = bind(data, () => { throw new Error('Cancel must not save'); }, null, (k, value) => {
        if (k === lease && value !== null && data.has(draftKey)) {
          leaseFailures++;
          throw new DOMException('Lease needs draft space', 'QuotaExceededError');
        }
      }, () => { throw new Error('A stale tab must not prepare its draft'); });
      keepDraft(key, edit('Stale revision 2 edit'), raw, tab.win);
      const staleDraft = data.get(draftKey), liveRevision = '{"n":3}';
      data.set(rev, liveRevision);
      data.delete(draftKey);
      keepSiteFooter(modelWithFooter('Site footer'), tab.localStorage);
      const hydrated = JSON.stringify(withSiteFooter(JSON.parse(raw), tab.localStorage));
      const liveEdit = edit('Hydrated revision 3 edit');
      keepDraft(key, liveEdit, hydrated, tab.win);
      const rawDraft = data.get(draftKey), backup = wrapped ? { draft: rawDraft } : rawDraft;
      const backups = tab.win.indexedDB.drafts;
      backups.set(draftKey, backup);
      data.set(draftKey, staleDraft);

      const request = tab.conflict.save();
      await turn();
      const asked = tab.fields.get('#conflict-title').textContent === 'Saved in another tab';
      tab.pickConflict('cancel');
      query(await request === null && asked && leaseFailures === 1 && !data.has(lease)
        && data.get(rev) === liveRevision && data.get(key) === raw && backups.get(draftKey) === backup
        && await reopen(data, hydrated, null) === liveEdit,
      'R37: cancelling a stale Save keeps the hydrated revision-3 backup (' + (wrapped ? 'draft object)' : 'draft string)'));
    }

    for (const locks of [null, lockQueue()]) for (const storage of ['localStorage', 'draft string', 'draft object']) {
      const raw = JSON.stringify(modelWithFooter('Page footer')), revision = '{"n":3}';
      const data = new Map([[key, raw], [rev, revision]]);
      const tab = bind(data, () => {}, locks);
      const drafts = storage === 'localStorage' ? data : tab.win.indexedDB.drafts;
      const liveEdit = edit('Unsaved draft on original footer');
      keepDraft(key, liveEdit, raw, tab.win);
      const rawDraft = data.get(draftKey), record = storage === 'draft object' ? { draft: rawDraft } : rawDraft;
      if (drafts !== data) {
        drafts.set(draftKey, record);
        data.delete(draftKey);
      }
      keepSiteFooter(modelWithFooter('Changed site footer'), tab.localStorage);
      const hydrated = JSON.stringify(withSiteFooter(JSON.parse(raw), tab.localStorage));
      const scenario = (locks ? 'Web Locks' : 'fallback lease') + ', ' + storage;
      const whileChanged = await reopen(data, hydrated, locks);
      await clearDraft(key, hydrated, tab.win);
      const afterClear = drafts.get(draftKey);
      keepSiteFooter(JSON.parse(raw), tab.localStorage);
      query(hydrated !== raw && whileChanged === undefined && afterClear === record
        && await reopen(data, JSON.stringify(withSiteFooter(JSON.parse(raw), tab.localStorage)), locks) === liveEdit,
      'R37: reopening and clearing on a different footer leaves the original draft recoverable (' + scenario + ')');
      await clearDraft(key, raw, tab.win);
      query(!drafts.has(draftKey), 'R37: clearing on the original footer removes its draft (' + scenario + ')');

      drafts.set(draftKey, record);
      data.set(rev, '{"n":4}');
      query(await reopen(data, raw, locks) === undefined && !drafts.has(draftKey),
        'R37: a superseding revision retires the draft (' + scenario + ')');
    }

    for (const [locks, quotaKey, pageFull] of [
      [lockQueue(), key, false], [null, key, false], [null, lease, false], [lockQueue(), key, true], [null, key, true],
    ]) for (const legacy of [false, true]) {
      const base = modelWithFooter('Original footer'), raw = JSON.stringify(base), revision = '{"n":3}';
      const data = new Map([[key, raw], [rev, revision]]);
      const tab = bind(data, () => {}, locks);
      const liveEdit = JSON.stringify({ ...base, title: 'Unsaved draft on original footer' });
      keepDraft(key, liveEdit, raw, tab.win);
      if (legacy) {
        const draft = JSON.parse(data.get(draftKey));
        delete draft.rev;
        data.set(draftKey, JSON.stringify(draft));
      }
      const originalDraft = data.get(draftKey), changed = modelWithFooter('Changed footer');
      keepSiteFooter(changed, tab.localStorage);
      const hydrated = withSiteFooter(base, tab.localStorage), hydratedJson = JSON.stringify(hydrated);
      const mode = locks ? 'Web Locks' : quotaKey === lease ? 'lease retry' : 'page retry under lease';
      const scenario = mode + (legacy ? ', legacy draft' : ', revisioned draft');
      const initiallyHidden = await reopen(data, hydratedJson, locks) === undefined && data.get(draftKey) === originalDraft;
      let quotaFailures = 0;
      const writer = saveTab(data, hydrated, hydratedJson, {
        locks, draftForLease: () => draftForSave(key, hydratedJson, hydratedJson, () => hydratedJson, writer.win),
        beforeMutation(k, value) {
          if (k !== quotaKey || value === null || (!pageFull && !data.has(draftKey))) return;
          quotaFailures++;
          throw new DOMException('Storage is full', 'QuotaExceededError');
        },
      });
      globalThis.localStorage = writer.localStorage;
      const saved = await writer.conflict.save();
      const savedPage = JSON.parse(data.get(key));
      const changedFooterDraft = await reopen(data, JSON.stringify(withSiteFooter(savedPage, tab.localStorage)), locks);
      keepSiteFooter(base, tab.localStorage);
      const originalFooterDraft = await reopen(data, JSON.stringify(withSiteFooter(savedPage, tab.localStorage)), locks);
      if (pageFull) {
        query(initiallyHidden && saved === false && quotaFailures === 2 && data.get(key) === raw && data.get(rev) === revision
          && changedFooterDraft === undefined && originalFooterDraft === liveEdit,
        'P3c: a failed quota retry keeps the hidden draft recoverable on its original footer (' + scenario + ')');
      } else {
        query(initiallyHidden && saved === true && quotaFailures === 1 && data.get(key) === hydratedJson
          && JSON.parse(data.get(rev)).n === 4 && changedFooterDraft === undefined && originalFooterDraft === undefined
          && !data.has(draftKey) && !writer.win.indexedDB.drafts.has(draftKey),
        'P3c: a successful quota retry retires the hidden draft at the new revision (' + scenario + ')');
      }
    }

    for (const scenario of ['oversized edit', 'oversized edit with stale draft after capture', 'identical-content Save', 'Save mine']) {
      const data = new Map([[key, before], [rev, '{"n":1}']]);
      const staleEdit = edit('Tab A finishes an edit');
      const oversized = scenario.startsWith('oversized'), saveMine = scenario === 'Save mine';
      const afterCapture = scenario === 'oversized edit with stale draft after capture';
      const current = oversized ? edit('E'.repeat(300)) : before;
      const attempts = [], notes = [];
      const beforeMutation = (k, value, guarded) => {
        if (k === key) {
          attempts.push([data.has(draftKey), guarded]);
          throw new DOMException('Page cannot fit even without the local draft', 'QuotaExceededError');
        }
        quota(data, k, value, 250);
      };
      const note = (message) => notes.push(message);
      const tabA = saveTab(data, JSON.parse(staleEdit), before, { beforeMutation, note });
      const firstBaseline = draftBaseline(tabA.win, key);
      const { backups, staged, liveEdit, thirdRevision, resumeCleanup, fourthSave } = await stageLiveDraft(data);
      const putStaleDraft = () => {
        keepDraft(key, staleEdit, before, tabA.win, firstBaseline);
        query(JSON.parse(data.get(draftKey) ?? 'null')?.rev === firstBaseline.revision,
          `Save quota: Tab A writes its revision-1 draft into the local slot (${scenario})`);
      };
      if (!afterCapture) putStaleDraft();

      const writer = saveMine ? tabA : saveTab(data, JSON.parse(current), before, {
        beforeMutation, note,
        prepareDrafts: (...args) => {
          const drafts = draftForSave(...args);
          if (afterCapture) putStaleDraft();
          return drafts;
        },
      });
      if (oversized) {
        const local = data.get(draftKey);
        keepDraft(key, current, before, writer.win);
        query(data.get(draftKey) === local, `Save quota: Tab E’s edit cannot fit in the local slot (${scenario})`);
      }
      globalThis.localStorage = writer.localStorage;
      const saving = writer.conflict.save();
      if (saveMine) {
        await turn();
        query(writer.conflict.note() === 'Saved in another tab' && !data.has(lease) && attempts.length === 0,
          'Save quota: stale Tab A must confirm Save mine before attempting to write');
        writer.saveMine();
      }
      query(await saving === false && notes.at(-1)?.includes('storage is full')
        && JSON.stringify(attempts) === JSON.stringify([[true, true], [false, true]])
        && data.get(key) === before && data.get(rev) === thirdRevision && !data.has(lease),
      `Save quota: both page writes fail and leave revision 3 in place (${scenario})`);

      resumeCleanup.resolve();
      query(await fourthSave instanceof Error, `Save quota: Tab D’s expired cleanup cannot complete (${scenario})`);
      if (oversized) {
        const draft = JSON.parse(backups.get(draftKey)?.draft ?? 'null');
        query(!data.has(draftKey) && draft?.rev === thirdRevision && await reopen(data) === current,
          `Save quota: reload offers Tab E’s oversized revision-3 edit (${scenario})`);
      } else {
        query(backups.get(draftKey) === staged && await reopen(data) === liveEdit,
          `Save quota: reload offers Tab C’s intact staged draft (${scenario})`);
      }
    }

    for (const raw of [null, before]) {
      const data = new Map();
      if (raw !== null) data.set(key, raw);
      const liveEdit = edit('An older draft format with no revision'), staleEdit = edit('Edit from a superseded revision');
      let attempts = 0;
      const writer = saveTab(data, JSON.parse(before), before, { beforeMutation: (k) => {
        if (k !== key) return;
        attempts++;
        throw new DOMException('Page cannot fit', 'QuotaExceededError');
      } });
      keepDraft(key, liveEdit, before, writer.win);
      const { rev: legacyRevision, ...legacy } = JSON.parse(data.get(draftKey));
      const backup = JSON.stringify(legacy), backups = writer.win.indexedDB.drafts;
      backups.set(draftKey, backup);
      data.set(draftKey, JSON.stringify({ ...legacy, rev: '{"n":1}', model: JSON.parse(staleEdit) }));
      globalThis.localStorage = writer.localStorage;
      query(legacyRevision === null && await writer.conflict.save() === false && attempts === 2
        && (data.get(key) ?? null) === raw && !data.has(rev)
        && backups.get(draftKey) === backup && await reopen(data) === liveEdit,
      `Save quota: a legacy backup without a revision survives stale recovery (${raw === null ? 'no saved page' : 'unversioned saved page'})`);
    }

    for (const locks of [null, lockQueue()]) {
      const scenario = locks ? 'Web Locks' : 'fallback lease';
      const base = modelWithFooter('Original footer'), raw = JSON.stringify(base);
      const data = new Map([[key, raw], [rev, '{"n":1}']]);
      const tabB = bind(data, (write) => write(raw), locks);
      query(await tabB.conflict.save() === true && JSON.parse(data.get(rev)).n === 2,
        `Save quota: Tab B saves the page at revision 2 (${scenario})`);

      const liveEdit = { ...base, title: 'Tab C edits revision 2' }, liveJson = JSON.stringify(liveEdit);
      let pageFull = true;
      const attempts = [], notes = [];
      const beforeMutation = (k, _value, guarded) => {
        if (k !== key) return;
        attempts.push([data.has(draftKey), guarded]);
        if (pageFull) throw new DOMException('Page cannot fit', 'QuotaExceededError');
      };
      const tabC = saveTab(data, liveEdit, raw, { locks, beforeMutation });
      keepDraft(key, liveJson, raw, tabC.win);
      const liveLocal = data.get(draftKey), secondRevision = data.get(rev);
      const backups = tabC.win.indexedDB.drafts;
      const interrupted = new Error('Tab D closed after the page write');
      const tabD = bind(data, (write) => {
        const drafts = draftForSave(key, raw, raw, () => raw, tabD.win);
        return write(raw, () => { throw interrupted; }, drafts).catch((error) => error);
      }, locks, (k) => {
        if (k === key && data.has(draftKey)) throw new DOMException('Save needs the draft space', 'QuotaExceededError');
      });
      const resultD = await tabD.conflict.save();
      const thirdRevision = data.get(rev), staged = backups.get(draftKey);
      query(resultD === interrupted && JSON.parse(thirdRevision).n === 3 && data.get(key) === raw
        && !data.has(draftKey) && staged?.draft === liveLocal && staged?.forPage === JSON.parse(liveLocal).base
        && JSON.parse(liveLocal).rev === secondRevision && staged?.forRevision === thirdRevision,
      `Save quota: Tab D stages Tab C’s revision-2 draft before closing at revision 3 (${scenario})`);

      const rawEdit = JSON.stringify({ ...base, title: 'Local draft based on the raw page' });
      keepDraft(key, rawEdit, raw, tabD.win);
      const local = JSON.parse(data.get(draftKey));
      keepSiteFooter(modelWithFooter('New site-wide footer'), tabB.localStorage);
      const hydrated = withSiteFooter(JSON.parse(data.get(key)), tabB.localStorage);
      const hydratedJson = JSON.stringify(hydrated);
      const tabE = saveTab(data, hydrated, hydratedJson, { locks, beforeMutation, note: (message) => notes.push(message) });
      globalThis.localStorage = tabE.localStorage;
      query(hydratedJson !== raw && local.rev === thirdRevision && local.base === staged?.forPage
        && await tabE.conflict.save() === false && notes.at(-1)?.includes('storage is full')
        && JSON.stringify(attempts) === JSON.stringify([[true, !locks], [false, !locks]])
        && data.get(key) === raw && data.get(rev) === thirdRevision && backups.get(draftKey) === staged
        && await reopen(data, hydratedJson) === liveJson,
      `Save quota: Tab E’s failed Save on the hydrated page preserves Tab C’s staged draft for Restore (${scenario})`);

      if (locks) {
        globalThis.localStorage = tabC.localStorage;
        const saveMine = async () => {
          const saving = tabC.conflict.save();
          await turn();
          query(tabC.conflict.note() === 'Saved in another tab', 'Save quota: Tab C must approve Save mine');
          tabC.saveMine();
          return saving;
        };
        query(await saveMine() === false && backups.get(draftKey) === staged && await reopen(data, hydratedJson) === liveJson,
          'Save quota: a failed Save mine keeps the staged edit recoverable with Web Locks');
        pageFull = false;
        query(await saveMine() === true && data.get(key) === liveJson && JSON.parse(data.get(rev)).n === 4
          && !data.has(draftKey) && !backups.has(draftKey) && await reopen(data, liveJson) === undefined,
        'Save quota: retrying Save mine with Web Locks commits the recovered edit and retires its draft');
      }
    }

    for (const locks of [null, lockQueue()]) for (const wrapped of [false, true]) {
      const base = modelWithFooter('Saved page'), raw = JSON.stringify(base), thirdRevision = '{"n":3}';
      const data = new Map([[key, raw], [rev, thirdRevision]]);
      const seedDrafts = bind(data, () => {}, locks);
      const backups = seedDrafts.win.indexedDB.drafts, liveEdit = edit('Tab C edits the raw revision 3');
      keepDraft(key, liveEdit, raw, seedDrafts.win);
      const rawDraft = data.get(draftKey), backup = wrapped ? { draft: rawDraft } : rawDraft;
      backups.set(draftKey, backup);
      data.delete(draftKey);
      keepDraft(key, edit('Stale revision 2 edit'), raw, seedDrafts.win, { raw, revision: '{"n":2}' });
      const stale = data.get(draftKey);
      keepSiteFooter(modelWithFooter('Hydrated footer'), seedDrafts.localStorage);
      const hydrated = withSiteFooter(JSON.parse(raw), seedDrafts.localStorage), hydratedJson = JSON.stringify(hydrated);
      const oversized = { ...hydrated, title: 'E'.repeat(300) }, oversizedJson = JSON.stringify(oversized);
      const scenario = (locks ? 'Web Locks' : 'fallback lease') + (wrapped ? ', draft object' : ', draft string');
      const attempts = [], notes = [];
      const options = { locks, note: (message) => notes.push(message), beforeMutation: (k, value, guarded) => {
        if (k === key) attempts.push([data.has(draftKey), guarded]);
        if (k === key || (k === draftKey && value?.length > 300)) {
          throw new DOMException('Page or draft cannot fit', 'QuotaExceededError');
        }
      } };
      const failedWrite = async (tab) => {
        attempts.length = 0;
        notes.length = 0;
        globalThis.localStorage = tab.localStorage;
        return await tab.conflict.save() === false && notes.at(-1)?.includes('storage is full')
          && JSON.stringify(attempts) === JSON.stringify([[true, !locks], [false, !locks]])
          && data.get(key) === raw && data.get(rev) === thirdRevision && !data.has(lease);
      };
      const tab = saveTab(data, hydrated, hydratedJson, options);
      query(hydratedJson !== raw && JSON.parse(rawDraft).rev === thirdRevision && JSON.parse(stale).rev === '{"n":2}'
        && await failedWrite(tab) && backups.get(draftKey) === backup && await reopen(data, raw) === liveEdit,
      'Save quota: an unchanged hydrated Save preserves the unstaged raw draft for Restore (' + scenario + ')');

      const tabE = saveTab(data, oversized, hydratedJson, options);
      keepDraft(key, oversizedJson, hydratedJson, tabE.win);
      const localIsStale = data.get(draftKey) === stale;
      const failed = await failedWrite(tabE), replacement = backups.get(draftKey);
      const draft = JSON.parse(replacement?.draft ?? 'null');
      query(localIsStale && failed && !data.has(draftKey) && replacement !== backup
        && draft?.rev === thirdRevision && draft.base !== JSON.parse(rawDraft).base
        && await reopen(data, hydratedJson) === oversizedJson,
      'Save quota: an oversized edit on the hydrated page replaces the raw backup and restores (' + scenario + ')');
    }

    for (const [locks, target] of [[null, lease], [null, key], [lockQueue(), key]]) {
      const data = new Map(), initial = edit('Initial model'), liveEdit = edit('Draft of the initial model');
      const attempts = [];
      const tab = saveTab(data, JSON.parse(initial), initial, { locks, beforeMutation: (k, value, guarded) => {
        if (k !== target || value === null) return;
        attempts.push([data.has(draftKey), guarded]);
        throw new DOMException('Save cannot fit', 'QuotaExceededError');
      } });
      keepDraft(key, liveEdit, initial, tab.win);
      const { rev: liveRev, ...live } = JSON.parse(data.get(draftKey));
      const backups = tab.win.indexedDB.drafts, backup = JSON.stringify(live);
      backups.set(draftKey, backup);
      keepDraft(key, edit('Draft from a different starting page'), before, tab.win);
      const { rev: staleRev, ...stale } = JSON.parse(data.get(draftKey));
      data.set(draftKey, JSON.stringify(stale));
      globalThis.localStorage = tab.localStorage;
      query(draftBaseline(tab.win, key).raw === null && liveRev === null && staleRev === null && stale.base !== live.base
        && await tab.conflict.save() === false && JSON.stringify(attempts) === JSON.stringify([[true, !locks], [false, !locks]])
        && !data.has(key) && !data.has(rev) && !data.has(lease) && backups.get(draftKey) === backup
        && await reopen(data, initial) === liveEdit,
      'Save quota: an empty page keeps the legacy draft of its initial model ('
        + (target === lease ? 'lease claim' : locks ? 'Web Locks page write' : 'fallback lease page write') + ')');
    }

    for (const outcome of ['successor saves', 'lease expires', 'revision advances', 'recovery fails while still owned']) {
      const original = modelWithFooter('Original'), firstModel = modelWithFooter('First'), nextModel = modelWithFooter('Successor');
      const originalJson = JSON.stringify(original), firstJson = JSON.stringify(firstModel);
      const data = new Map([[key, originalJson], [rev, '{"n":1}']]);
      const notes = [];
      let guardedSettings = true;
      const options = {
        beforeMutation: (k, _v, guarded) => {
          if (k === FOOTER_KEY || k === `${key}:saves`) guardedSettings &&= guarded;
        },
        note: (text) => notes.push(text),
      };
      const firstTab = saveTab(data, firstModel, originalJson, options);
      globalThis.localStorage = firstTab.localStorage;
      keepSiteFooter(original);
      keepVersion(key, originalJson);
      guardedSettings = true;
      const db = firstTab.win.indexedDB, pause = Promise.withResolvers();
      let faults = 0;
      db.finishDraftOpen = (request, finish) => pause.resolve({ request, finish });
      const saving = firstTab.conflict.save();
      const { request, finish } = await pause.promise;
      query(data.get(key) === firstJson && JSON.parse(data.get(rev)).n === 2 && firstTab.conflict.pending()
        && JSON.parse(data.get(`${key}:saves`)).length === 1,
      `Save lease: the first page commits before publishing settings and history (${outcome})`);

      db.finishDraftOpen = null;
      let saved = firstModel, published = original;
      if (outcome === 'successor saves' || outcome === 'lease expires') now = JSON.parse(data.get(lease)).until + 1;
      if (outcome === 'successor saves') {
        const successor = saveTab(data, nextModel, firstJson, options);
        globalThis.localStorage = successor.localStorage;
        query(await successor.conflict.save() === true && !data.has(lease),
          'Save lease: a successor can save its footer while the first Save waits on recovery');
        saved = published = nextModel;
      } else if (outcome === 'revision advances') {
        data.set(rev, '{"n":3,"by":"new-writer"}');
      } else if (outcome === 'recovery fails while still owned') {
        db.finishDraftOpen = (request) => { faults++; failDraftOpen(request); };
        faults++;
        published = firstModel;
      }
      if (faults) failDraftOpen(request);
      else finish();

      const result = await saving;
      const history = JSON.parse(data.get(`${key}:saves`)).map(({ model }) => model.title);
      const expectedHistory = published === original ? [original.title] : [published.title, original.title];
      const settings = ['announcement', 'header', 'promo', 'info', 'code'].map((name) => data.get(name) ?? original.title);
      query(result === false && !data.has(lease) && guardedSettings
        && JSON.stringify(history) === JSON.stringify(expectedHistory)
        && data.get(key) === JSON.stringify(saved)
        && withSiteFooter(JSON.parse(data.get(key))).footer[0].id === published.title
        && settings.every((title) => title === published.title)
        && (faults ? faults === 2 && notes.at(-1) === 'Page saved. Draft recovery could not be updated.' : true),
      `Save lease: settings and history publish only from the current committed revision with an active lease (${outcome})`);
    }

    const picturePage = (title, letter) => {
      const model = modelWithFooter(title);
      model.sections.push({ id: 'images', blocks: [{ type: 'image', src: `data:image/png;base64,${letter.repeat(200)}` }] });
      return model;
    };
    const original = modelWithFooter('Original'), originalJson = JSON.stringify(original), historyKey = `${key}:saves`;
    const protectedKeys = [key, rev, FOOTER_KEY, historyKey];
    for (const locks of [lockQueue(), null]) {
      const data = new Map([[key, originalJson], [rev, '{"n":1}']]);
      const modelB = modelWithFooter('Save B'), jsonB = JSON.stringify(modelB);
      const saveB = saveTab(data, modelB, originalJson, { locks });
      globalThis.localStorage = saveB.localStorage;
      const savedB = await saveB.conflict.save();
      const stateB = JSON.stringify([...data]);
      let calls = 0, guarded, retryResult;
      const saveA = bind(data, async () => {
        const drafts = draftForSave(key, jsonB, originalJson, () => originalJson, saveA.win);
        retryResult = await afterTurn(drafts.guardQuotaRetry(() => {
          calls++;
          guarded = saveA.win.indexedDB.active;
          throw new Error('Quota retry callback failed');
        }).catch(() => 'rejected'));
        return false;
      }, locks);
      query(await saveA.conflict.save() === false && savedB === true && data.get(key) === jsonB
        && retryResult === null && calls === 1 && guarded === !locks && JSON.stringify([...data]) === stateB,
      `Save picture quota: a thrown retry callback resolves to null and preserves Save B (${locks ? 'Web Locks' : 'IndexedDB lease'})`);
    }

    const firstPicture = picturePage('First', 'Q'), nextPicture = picturePage('Successor', 'R');
    const pictureHash = (model) => hashOf(model.sections[0].blocks[0].src);
    for (const outcome of ['successor', 'successor after ownership check', 'revision after ownership check',
      'expiry', 'revision', 'still owned', 'abort before read', 'abort after read', 'no history']) {
      // Each editor has its own picture-store connection and shares the same durable pictures.
      const { stashPictures: stash } = await import(`../../../app/src/picture-store.js?quota=${outcome}`);
      const data = new Map([[key, originalJson], [rev, '{"n":1}']]), pictures = new Map();
      const paused = Promise.withResolvers(), notes = [];
      const quotaError = new DOMException('Picture storage is full', 'QuotaExceededError');
      let opens = 0, writes = 0, removedInGuard = false, successorOpening = false;
      let retryResult;
      const failOpen = (req) => { req.error = quotaError; req.onerror(); };
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: {
        open() {
          const req = { result: { transaction() {
            const tx = { objectStore: () => ({ put(src, hash) { writes++; pictures.set(hash, src); } }) };
            queueMicrotask(() => tx.oncomplete());
            return tx;
          } } };
          if (++opens === 1) paused.resolve(req);
          else {
            const full = outcome.startsWith('revision') || (outcome.startsWith('successor') && !successorOpening);
            queueMicrotask(() => full ? failOpen(req) : req.onsuccess());
          }
          return req;
        },
      } });
      const tab = saveTab(data, firstPicture, originalJson, {
        locks: outcome === 'revision' ? lockQueue() : null, stash, note: (msg) => notes.push(msg),
        prepareDrafts(...args) {
          const drafts = draftForSave(...args);
          const guard = drafts.guardQuotaRetry;
          drafts.guardQuotaRetry = async (run) => (retryResult = await guard(run));
          return drafts;
        },
        beforeMutation(k, value, guarded) {
          if (k === historyKey && value === null) removedInGuard = guarded;
        },
      });
      globalThis.localStorage = tab.localStorage;
      keepSiteFooter(original);
      if (outcome !== 'no history') keepVersion(key, originalJson);
      const saving = tab.conflict.save({ automatic: true });
      const req = await paused.promise;
      query(tab.conflict.pending() && data.get(key) === originalJson && writes === 0,
        `Save picture quota: preparation pauses before any page or picture write (${outcome})`);

      let resumeGuard;
      if (outcome.endsWith('after ownership check')) {
        const db = tab.win.indexedDB;
        db.finishLeaseOpen = (finish) => { resumeGuard = finish; };
        failOpen(req);
        await turn();
        db.finishLeaseOpen = null;
        query(!!resumeGuard && tab.conflict.pending() && JSON.parse(data.get(historyKey) ?? '[]').length === 1,
          `Save picture quota: the eviction guard waits after the initial ownership check (${outcome})`);
      }
      if (outcome.startsWith('successor') || outcome === 'expiry') now = JSON.parse(data.get(lease) ?? '{"until":0}').until + 1;
      if (outcome.startsWith('successor')) {
        const { stashPictures: nextStash } = await import(`../../../app/src/picture-store.js?quota-next=${outcome}`);
        const successor = saveTab(data, nextPicture, originalJson, { stash: nextStash });
        globalThis.localStorage = successor.localStorage;
        const history = () => JSON.parse(data.get(historyKey) ?? '[]').map(({ model }) => model.title).join();
        successorOpening = true;
        const successorResult = await successor.conflict.save();
        successorOpening = false;
        query(successorResult === true && pictures.has(pictureHash(nextPicture))
          && withSiteFooter(JSON.parse(data.get(key))).footer[0].id === nextPicture.title
          && history() === [nextPicture.title, original.title].join(),
        `Save picture quota: the successor saves its page, footer, picture and both history rows (${outcome})`);
        globalThis.localStorage = tab.localStorage;
      }
      if (outcome.startsWith('revision')) data.set(rev, '{"n":2,"by":"other-writer"}');
      const beforeRetry = protectedKeys.map((k) => data.get(k));
      const previousPictures = JSON.stringify([...pictures]);
      const previousOpens = opens;
      if (outcome.startsWith('abort')) tab.win.indexedDB.abortLeaseRead = outcome.split(' ')[1];
      if (resumeGuard) resumeGuard();
      else if (outcome === 'expiry') req.onsuccess();
      else if (!outcome.endsWith('after ownership check')) failOpen(req);
      const result = await saving;
      if (outcome === 'still owned' || outcome === 'abort after read') {
        const history = JSON.parse(data.get(historyKey) ?? '[]').map(({ model }) => model.title);
        query(retryResult === true && result === true && removedInGuard && opens === 2 && writes === 1 && pictures.has(pictureHash(firstPicture))
          && JSON.parse(data.get(key)).sections[0].blocks[0].src === `store:${pictureHash(firstPicture)}`
          && history.join() === firstPicture.title,
        `Save picture quota: the active owner removes the sole history row while guarded and retries successfully (${outcome})`);
      } else if (outcome === 'abort before read') {
        query(retryResult === null && result === false && !removedInGuard && opens === 1 && writes === 0
          && protectedKeys.every((k, i) => data.get(k) === beforeRetry[i]) && !notes.length && !data.has(lease),
        'Save picture quota: an abort before the lease read stops Save with history intact');
      } else if (outcome === 'no history') {
        query(retryResult === false && result === false && opens === 1 && writes === 0 && data.get(key) === originalJson
          && !data.has(historyKey) && !data.has(lease) && notes.length === 1 && notes[0].includes('storage is full'),
        'Save picture quota: a current owner with no history stops retrying and reports full storage');
      } else {
        query(result !== true && opens === previousOpens && JSON.stringify([...pictures]) === previousPictures
          && protectedKeys.every((k, i) => data.get(k) === beforeRetry[i])
          && !notes.length && !data.has(lease),
        `Save picture quota: lost ownership leaves the saved revision, footer, history and pictures intact (${outcome})`);
      }
    }

    for (const withLease of [false, true]) for (const timing of ['before recovery writes', 'before recovery commits', 'persistent failure']) {
      const data = new Map([[key, oldRaw], [rev, '{"n":1}']]);
      const snapshot = edit('Saved page'), oversized = edit('Undone oversized edit'.repeat(8));
      const paused = Promise.withResolvers(), resume = Promise.withResolvers();
      const scenario = `${withLease ? 'fallback lease' : 'Web Locks'}, ${timing}`;
      const persistent = timing === 'persistent failure';
      let current = snapshot, saved = before, held = false, faults = 0, wroteAfterUndo = false, error;
      const writer = bind(data, async (write) => {
        const drafts = draftForSave(key, before, snapshot, () => current, writer.win);
        current = oversized;
        keepDraft(key, current, saved);
        try {
          return await write(snapshot, (reclaimed) => { saved = snapshot; return drafts.finish(reclaimed); }, drafts);
        } catch (cause) { error = cause; return false; }
      }, withLease ? null : lockQueue(), draftQuota);
      const db = writer.win.indexedDB;
      const hold = async (mode) => {
        if (mode !== 'readwrite' || held) return;
        held = true;
        paused.resolve();
        await resume.promise;
      };
      if (timing === 'before recovery writes') {
        db.beforeDraftTransaction = hold;
        db.afterDraftOperations = (mode) => {
          if (mode === 'readwrite' && db.drafts.has(draftKey)) wroteAfterUndo = true;
        };
      } else db.afterDraftOperations = hold;
      globalThis.localStorage = writer.localStorage;
      const saving = writer.conflict.save();
      await paused.promise;
      query(data.get(key) === snapshot && !data.has(draftKey)
        && db.drafts.has(draftKey) === (timing !== 'before recovery writes'),
      `Save quota: an oversized edit is waiting on recovery storage after the page commits (${scenario})`);

      db.finishDraftOpen = (request, finish) => {
        if (faults < (persistent ? 3 : 2)) { faults++; failDraftOpen(request); }
        else finish();
      };
      current = snapshot;
      keepDraft(key, current, saved, writer.win);
      resume.resolve();
      const result = await saving;
      query(result === !persistent && faults === (persistent ? 3 : 2)
        && !wroteAfterUndo && (persistent ? error?.cause === recoveryError : !error)
        && !data.has(lease) && await reopen(data, snapshot) === (persistent ? oversized : undefined),
      `Save quota: Undo during recovery either clears the draft or surfaces the cleanup failure (${scenario})`);
    }

    const noBackup = new Map([[key, oldRaw], [draftKey, draft]]);
    const blockedBackup = bind(noBackup, async (write) => {
      try { return await write(replacement); } catch (error) { return error.name; }
    }, lockQueue(), (k, value) => quota(noBackup, k, value));
    blockedBackup.win.indexedDB = { open() { throw new DOMException('Blocked', 'SecurityError'); } };
    query(await blockedBackup.conflict.save() === 'QuotaExceededError' && noBackup.get(key) === oldRaw && noBackup.get(draftKey) === draft,
      'Save quota: a blocked backup leaves the original local draft intact');

    const atCommit = seed();
    const contender = bind(atCommit, (write) => write(secondRaw), null);
    let contenderSave;
    const commitGuards = [];
    const committing = bind(atCommit, (write) => write(firstRaw), null, (k, _value, guarded) => {
      if (k === key || k === rev) commitGuards.push(guarded);
      if (k !== key) return;
      now = JSON.parse(atCommit.get(lease)).until + 1;
      contenderSave = contender.conflict.save({ automatic: true });
    });
    query(await committing.conflict.save() === true && await contenderSave === null && contender.conflict.stale()
      && commitGuards.length === 2 && commitGuards.every(Boolean)
      && atCommit.get(key) === firstRaw && JSON.parse(atCommit.get(rev)).n === 2 && timers.size === 0,
    'Save lease: expiry after the final ownership check keeps the page and revision write ahead of the waiting contender');

    const duringRelease = seed(), allowSuccessorWrite = Promise.withResolvers();
    let successorClaim;
    const newOwner = bind(duringRelease, async (write) => {
      successorClaim = duringRelease.get(lease);
      await allowSuccessorWrite.promise;
      return write(secondRaw);
    }, null);
    let releaseGuarded, newOwnerSave;
    const oldOwner = bind(duringRelease, () => false, null, (k, value, guarded) => {
      if (k !== lease || value !== null) return;
      releaseGuarded = guarded;
      now = JSON.parse(duringRelease.get(lease)).until + 1;
      newOwnerSave = newOwner.conflict.save();
    });
    await oldOwner.conflict.save();
    await turn();
    const claimSurvived = successorClaim && duringRelease.get(lease) === successorClaim;
    allowSuccessorWrite.resolve();
    const newOwnerResult = await newOwnerSave;
    query(releaseGuarded && claimSurvived && newOwnerResult === true && duringRelease.get(key) === secondRaw
      && JSON.parse(duringRelease.get(rev)).n === 2 && !duringRelease.has(lease) && timers.size === 0,
    'Save lease: expiry after the release ownership check cannot delete the successor’s active lease');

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
