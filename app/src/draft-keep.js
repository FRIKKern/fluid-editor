// Changes Save has not kept outlive a closed tab or a crash (ours; not read on the oracle). Each undo step keeps a draft of
// the page, its model and the time, under the page's own key with ':draft' (keyFor, model-key.js); Save and Exit's discard
// clear it. The next visit whose draft differs from what Save kept offers it back in a bar under the top bar: Restore puts
// it on the canvas as one undo step, Discard deletes it. A quota retry backs up the draft in IndexedDB before borrowing
// its localStorage space, so another writer can fill that space without losing the recovery copy.
// A draft made on top of a Save that has since been replaced (another tab, an import) is dropped without a word.
import { failOf } from './picture-store.js';

const draftKey = (key) => `${key}:draft`;
const leaseKey = (key) => `fluid-editor:save:${key}`;
const DB = 'fe-draft-recovery', STORE = 'drafts';

function openStore(win, database, store) {
  return new Promise((resolve, reject) => {
    const request = win.indexedDB.open(database, 1);
    let failed = false;
    const fail = (error) => { failed = true; win.clearTimeout(timer); reject(error); };
    const label = database === DB ? 'draft recovery' : 'save lease';
    const timer = win.setTimeout(() => fail(new Error(`Timed out opening ${label} storage`)), 1000);
    request.onblocked = () => fail(new Error(`${label} storage is blocked`));
    request.onerror = () => fail(request.error);
    request.onupgradeneeded = () => {
      if (failed) request.transaction.abort();
      else request.result.createObjectStore(store);
    };
    request.onsuccess = () => {
      win.clearTimeout(timer);
      if (failed) request.result.close();
      else resolve(request.result);
    };
  });
}

async function withStore(win, mode, run, database = DB, store = STORE) {
  const db = await openStore(win, database, store);
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(store, mode, { durability: 'strict' });
      const request = run(tx.objectStore(store));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
}

function updateBackup(win, slot, update) {
  return withStore(win, 'readwrite', (store) => {
    const read = store.get(slot);
    read.onsuccess = () => {
      const next = update(read.result);
      if (next === read.result) return;
      if (next == null) store.delete(slot);
      else store.put(next, slot);
    };
    return read;
  });
}

// A short fingerprint of the saved model the draft was made on top of; cached, as Save changes it far less than each step.
let hashed = null, hash = '';
function baseOf(savedJson) {
  if (savedJson !== hashed) {
    let h = 5381;
    for (let i = 0; i < savedJson.length; i++) h = ((h << 5) + h + savedJson.charCodeAt(i)) | 0;
    hashed = savedJson; hash = `${savedJson.length}.${(h >>> 0).toString(36)}`;
  }
  return hash;
}
// Capture the persisted revision alongside the editor's saved model, which may have hydrated pictures or site settings.
export function draftBaseline(win, key) {
  try {
    const store = win.localStorage;
    return { raw: store.getItem(key), revision: store.getItem(`${key}:rev`) };
  } catch { return {}; }
}

export function clearDraft(key, savedJson, win = globalThis, baseline = draftBaseline(win, key), guardBaseline = baseline) {
  const base = baseOf(savedJson);
  const rev = baseline.revision ?? null;
  const guardRev = guardBaseline.revision ?? null, revChanged = rev !== guardRev;
  const slot = draftKey(key);
  const current = recoveryGuard(win, key, false, guardBaseline);
  if (!current()) return Promise.resolve();
  const matches = (record) => {
    const draft = readDraft(backedUpDraft(record));
    // Open theirs may discard the old revision's draft, including its backup.
    return draft && (!revChanged || draft.rev === rev)
      && (matchesDraftBase(draft, base, rev) || stagedFor(record, baseline, draft));
  };
  try {
    const store = win.localStorage;
    if (matches(store.getItem(slot)) && current()) store.removeItem(slot);
  } catch {}
  return updateBackup(win, slot, (record) => matches(record) && current() ? undefined : record).catch(() => {});
}

function readDraft(raw) {
  try { return JSON.parse(raw ?? 'null'); } catch { return null; }
}

// Check again inside the recovery transaction. Opening the database can outlast the Save lease,
// and another writer can commit a new revision even when its page contents are identical.
function recoveryGuard(win, key, activeLease = false, baseline = draftBaseline(win, key)) {
  try {
    const store = win.localStorage, rev = `${key}:rev`;
    const fallback = !win.navigator?.locks?.request;
    const readLease = () => fallback ? readDraft(store.getItem(leaseKey(key))) : null;
    const { raw, revision } = baseline, owner = readLease()?.by;
    return () => {
      try {
        const lease = readLease();
        return store.getItem(key) === raw && store.getItem(rev) === revision && lease?.by === owner
          && (!activeLease || !fallback || (typeof owner === 'string' && lease.until > Date.now()));
      } catch { return false; }
    };
  } catch { return () => false; }
}

const draftJson = (model, base, at = Date.now(), rev) =>
  `{"at":${at},"base":${JSON.stringify(base)}${rev === undefined ? '' : `,"rev":${JSON.stringify(rev)}`},"model":${model}}`;
const backedUpDraft = (record) => typeof record === 'string' ? record : record?.draft;
const matchesRevision = (draft, rev) => draft.rev === undefined || draft.rev === rev;
const matchesDraftBase = (draft, base, rev) => matchesRevision(draft, rev) && (!draft.base || draft.base === base);
function stagedFor(record, baseline, draft) {
  const rev = baseline.revision ?? null;
  return record?.forPage !== undefined && baseline.raw != null && record.forPage === baseOf(baseline.raw)
    && (record.forRevision === rev || matchesRevision(draft, rev));
}

// Capture the draft with the page snapshot. A later draft may already be in IndexedDB when quota
// forces the guarded write to borrow its localStorage space.
export function draftForSave(key, before, snapshot, readModel, win = globalThis, savedBaseline) {
  const slot = draftKey(key);
  const beforeBaseline = draftBaseline(win, key), beforeRev = beforeBaseline.revision ?? null;
  // Save mine can run after the stored revision has moved on from the editor's saved model.
  const modelBaseline = savedBaseline ?? beforeBaseline, draftRev = modelBaseline.revision ?? null;
  let captured;
  try { captured = win.localStorage.getItem(slot); } catch {}
  let publish;
  const ownsSave = recoveryGuard(win, key, true);
  const finish = async (reclaimed) => {
    const afterBaseline = draftBaseline(win, key), afterRev = afterBaseline.revision ?? null;
    const ownsRecovery = recoveryGuard(win, key, true);
    const verifyRecovery = () => {
      if (!ownsRecovery()) throw new Error('Save lost ownership of draft recovery');
    };
    const oldBase = baseOf(before), newBase = baseOf(snapshot);
    let lastLocal, lastRecovery, retried = false;
    while (true) {
      verifyRecovery();
      const current = readModel(), latest = current === snapshot ? null : draftJson(current, newBase, undefined, afterRev);
      let fallback = latest, displaced;
      try {
        const store = win.localStorage, raw = store.getItem(slot), draft = readDraft(raw);
        let next = latest;
        if (raw !== captured && raw !== reclaimed && raw !== lastLocal && raw !== null) {
          if (draft && !matchesDraftBase(draft, oldBase, beforeRev) && (!latest || !matchesDraftBase(draft, newBase, afterRev))) next = raw;
          else if (!latest) {
            if (draft?.model) {
              const model = JSON.stringify(draft.model);
              next = model === snapshot ? null : draftJson(model, newBase, Number.isFinite(draft.at) ? draft.at : null, afterRev);
            } else next = raw;
          }
        }
        if (next !== raw) {
          if (next === null) store.removeItem(slot);
          else {
            fallback = next;
            displaced = raw;
            store.setItem(slot, next);
            lastLocal = next;
            fallback = null;
          }
        } else if (draft?.base === newBase && matchesRevision(draft, afterRev) && JSON.stringify(draft.model) === current) {
          lastLocal = raw;
          fallback = null;
        }
      } catch { /* a newer draft may still exceed the localStorage quota */ }

      try {
        let recovery = lastRecovery, updated = false;
        await updateBackup(win, slot, (record) => {
          if (!ownsRecovery() || readModel() !== current) return record;
          const raw = backedUpDraft(record), draft = readDraft(raw);
          if (draft && !matchesDraftBase(draft, oldBase, beforeRev) && raw !== lastRecovery
            && !stagedFor(record, beforeBaseline, draft)
            && (!fallback || !matchesDraftBase(draft, newBase, afterRev))) return record;
          updated = true;
          recovery = fallback;
          return fallback;
        });
        verifyRecovery();
        lastRecovery = recovery;
        // An older local draft would hide the new durable copy. Delete it only if it is still the one we displaced.
        try {
          if (updated && fallback && displaced != null && win.localStorage.getItem(slot) === displaced) win.localStorage.removeItem(slot);
        } catch {}
      } catch (error) {
        verifyRecovery();
        if (readModel() === current) {
          if (retried) throw new Error('Could not update draft recovery after Save', { cause: error });
          retried = true;
          continue;
        }
      }
      if (readModel() === current) return;
      retried = false;
    }
  };
  return {
    finish, readModel, ownsSave,
    async guardQuotaRetry(run) {
      const retry = () => {
        try { return ownsSave() ? run() : null; } catch { return null; }
      };
      if (win.navigator?.locks?.request) return retry();
      // Use the same readwrite lock as Save's fallback lease, even when picture
      // preparation failed before the page write could supply its guard.
      let ran = false, result = null;
      try {
        await withStore(win, 'readwrite', (store) => {
          const request = store.get(leaseKey(key));
          request.onsuccess = () => {
            result = retry();
            ran = true;
          };
          return request;
        }, 'fe-save-leases', 'locks');
      } catch {
        // An abort cannot roll back the synchronous localStorage change.
        return ran ? result : null;
      }
      return result;
    },
    guardCommit(guard) {
      const current = recoveryGuard(win, key, true);
      publish = (run) => guard(() => current() && run());
    },
    publish: (run) => publish?.(run),
    savedBaseFor(live) {
      // When this tab matches the stored baseline, its hydrated saved model is what offerDraft checks on reopen.
      return modelBaseline.raw === live.raw && modelBaseline.revision === live.revision ? baseOf(before) : undefined;
    },
    forRetry(model, stored) {
      const draft = readDraft(stored), base = baseOf(before);
      const sameBase = Boolean(draft && matchesDraftBase(draft, base, draftRev));
      // A local draft written since capture can come from another tab while our snapshot stays the same.
      if (model === before || (model === snapshot && stored !== null && stored !== captured && sameBase)) return stored;
      if (sameBase && JSON.stringify(draft.model) === model) return stored;
      return draftJson(model, base, undefined, draftRev);
    },
  };
}

// Wait for the backup transaction to commit before a page write or lease claim can borrow local space.
export async function writeWithDraftSpace(win, key, pageJson, guard, write, getDrafts, pageRevision) {
  let canStage;
  // Capture the committed revision before leaving the write guard. Publishing re-enters that guard
  // after draft recovery, when the fallback lease may already have expired or changed hands.
  const commit = (staged) => {
    const kept = write(staged);
    if (kept && pageJson !== null) getDrafts?.()?.guardCommit?.(guard);
    return kept;
  };
  try {
    return await guard(() => {
      try { return commit(); }
      catch (error) {
        if (failOf(error) === 'full') canStage = recoveryGuard(win, key, pageJson !== null);
        throw error;
      }
    });
  }
  catch (error) {
    if (!canStage) throw error;
    const slot = draftKey(key), store = win.localStorage;
    const drafts = getDrafts?.();
    if (!drafts && store.getItem(slot) === null) throw error;
    const restage = Symbol();
    while (true) {
      let local, model, recovery;
      try {
        await updateBackup(win, slot, (record) => {
          if (!canStage()) return record;
          local = store.getItem(slot);
          model = drafts?.readModel();
          recovery = model === undefined ? local : drafts.forRetry(model, local);
          if (recovery == null) return record;
          const liveBaseline = draftBaseline(win, key), liveRev = liveBaseline.revision ?? null;
          const rawBase = liveBaseline.raw == null ? null : baseOf(liveBaseline.raw);
          const savedBase = drafts?.savedBaseFor(liveBaseline);
          const existing = readDraft(backedUpDraft(record)), incoming = readDraft(recovery);
          // Without a current editor baseline, the stored page cannot tell us what settings were hydrated.
          const liveBackup = existing && (
            (savedBase === undefined ? matchesRevision(existing, liveRev) : matchesDraftBase(existing, savedBase, liveRev))
            || (rawBase !== null && matchesDraftBase(existing, rawBase, liveRev))
            || (record?.forRevision === liveRev && stagedFor(record, liveBaseline, existing))
          );
          // Even an unchanged hydrated tab can borrow a newer local draft based on the raw page.
          const sameBase = existing && matchesRevision(existing, liveRev)
            && (!incoming?.base || !existing.base || incoming.base === existing.base);
          const incomingLive = incoming && matchesRevision(incoming, liveRev) && (
            (savedBase !== undefined && matchesDraftBase(incoming, savedBase, liveRev))
            || (sameBase && (savedBase === undefined || (rawBase !== null && matchesDraftBase(incoming, rawBase, liveRev))))
          );
          if (liveBackup && !incomingLive) return record;
          // Keep a hidden draft on its old baseline in case the retry fails and that baseline returns.
          const hidden = incoming && savedBase !== undefined && !matchesDraftBase(incoming, savedBase, liveRev);
          if (pageJson !== null && !hidden) return { draft: recovery, forPage: baseOf(pageJson), forRevision: pageRevision };
          // Legacy drafts need an explicit revision to retire when the page advances.
          if (hidden && incoming.rev === undefined) return { draft: JSON.stringify({ ...incoming, rev: liveRev }) };
          return recovery === backedUpDraft(record) ? record : { draft: recovery };
        });
      } catch { throw error; }
      const result = await guard(() => {
        if (!canStage()) return commit();
        if (store.getItem(slot) !== local || drafts?.readModel() !== model) return restage;
        return commit(local === null ? undefined : { local, recovery });
      });
      if (result !== restage) return result;
    }
  }
}

// Called inside the synchronous save guard. Only remove the local draft seen when the backup was staged.
export function borrowDraftSpace(store, key, staged, write) {
  const slot = draftKey(key);
  if (!staged || store.getItem(slot) !== staged.local) return write(false);
  store.removeItem(slot);
  let kept;
  try { kept = write(true); return kept; }
  finally {
    // Putting an older edit back here would hide the newer backup on reopen.
    try { if (!kept && store.getItem(slot) === null) store.setItem(slot, staged.recovery); }
    catch { /* the durable backup remains available if the recovery draft cannot fit */ }
  }
}

// Back on the saved page (undone to it), no draft is needed.
export function keepDraft(key, modelJson, savedJson, win = globalThis, baseline = draftBaseline(win, key)) {
  if (modelJson === savedJson) return clearDraft(key, savedJson, win, baseline);
  const rev = baseline.revision ?? null;
  try {
    const store = win.localStorage, slot = draftKey(key);
    if ((store.getItem(`${key}:rev`) ?? null) !== rev) {
      const draft = readDraft(store.getItem(slot));
      if (draft && draft.rev !== rev) return;
    }
    store.setItem(slot, draftJson(modelJson, baseOf(savedJson), undefined, rev));
  } catch {}
}
const clock = (at) => { const d = new Date(at); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// restore(model) puts the draft on the canvas. If it fails, the offer stays so the draft can still be discarded.
export async function offerDraft(key, savedJson, restore, win = globalThis, baseline = draftBaseline(win, key), onDismiss = () => {}) {
  const slotKey = draftKey(key);
  const current = recoveryGuard(win, key, false, baseline);
  const base = baseOf(savedJson);
  const rev = baseline.revision ?? null;
  const recoverable = (record) => {
    const draft = readDraft(backedUpDraft(record));
    return draft?.model?.sections && (matchesDraftBase(draft, base, rev) || stagedFor(record, baseline, draft))
      && JSON.stringify(draft.model) !== savedJson ? draft : null;
  };
  // A different hydrated baseline can hide a same-revision draft in either store.
  const mayRetire = (raw) => {
    const draft = readDraft(raw);
    return !draft?.model?.sections || !matchesRevision(draft, rev) || matchesDraftBase(draft, base, rev);
  };
  let d = null;
  try {
    const raw = win.localStorage.getItem(slotKey);
    d = recoverable(raw);
    if (!d) {
      const recovered = await withStore(win, 'readonly', (store) => store.get(slotKey));
      const durable = recoverable(recovered);
      const latest = win.localStorage.getItem(slotKey);
      d = recoverable(latest) ?? durable;
      if (current() && !d && raw !== null && raw === latest && !recovered?.forPage && mayRetire(raw)) {
        win.localStorage.removeItem(slotKey);
      }
      // A staged copy can still be in flight.
      if (recovered && recovered.forPage === undefined && !durable) {
        const rawBackup = backedUpDraft(recovered);
        if (mayRetire(rawBackup)) {
          await updateBackup(win, slotKey, (latest) => current() && latest?.forPage === undefined
            && backedUpDraft(latest) === rawBackup ? undefined : latest);
        }
      }
    }
  } catch {}
  if (!d) return null;
  const { document } = win;
  const slot = document.createElement('div');
  slot.className = 'draft-slot';
  const bar = document.createElement('div');
  bar.className = 'draft-bar';
  bar.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = Number.isFinite(d.at) ? `Unsaved changes from ${clock(d.at)} were found` : 'Unsaved changes from an earlier visit were found';
  const button = (label, style, act) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = style;
    b.textContent = label;
    b.addEventListener('click', act);
    return b;
  };
  // The bar leaves with the focus on Save when Save is on screen and can be pressed (after Restore), else on the Pages
  // button (after Discard), never on the page's body (scout 7).
  const land = () => {
    const save = document.getElementById('save');
    const to = save && !save.disabled && save.getClientRects?.().length ? save : document.getElementById('pages-toggle');
    to?.focus?.({ preventScroll: true });
  };
  bar.append(text, button('Restore', 'btn btn-primary', () => {
    try {
      restore(d.model);
      land();
      slot.remove();
      onDismiss();
    } catch {
      text.textContent = 'Could not restore unsaved changes';
    }
  }), button('Discard', 'btn', () => {
    land();
    slot.remove();
    onDismiss();
    clearDraft(key, savedJson, win, baseline);
  }));
  slot.append(bar);
  document.getElementById('top-bar').after(slot);
  return bar;
}
