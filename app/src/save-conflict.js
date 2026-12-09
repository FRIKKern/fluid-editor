import { borrowDraftSpace, writeWithDraftSpace } from './draft-keep.js';

// Revision conflicts (Y3, ours: two tabs on one page are not read on the oracle). Each Save of a page writes a revision
// beside it, under the page's key with ':rev': { n, at, by }, n one on from the newest stored or this tab's own, at the
// time, by a mark of the tab that saved. A tab keeps the revision it opened from or last saved. When another tab saves the
// same page (the storage event), or Save finds a newer revision stored, the top bar says 'Saved in another tab' and Save
// asks first, in a modal question: Save mine (saves, one revision on), Open theirs (the editor's open(): the stored page
// as one undo step, marked saved) or Cancel (nothing changes). A page removed in another tab offers Save mine only.
// Escape and the veil are Cancel; Tab goes round the buttons; closing gives the focus back to Save, as Exit's question does.
// A tab's own Save is never another tab's: the browser sends the storage event only to the others, and the revision is mine.
export const revKey = (key) => `${key}:rev`;

// The revision a stored ':rev' value (its text or the object) names, else null: none, not JSON, not a revision.
export function revisionOf(stored) {
  let r = stored;
  if (typeof r === 'string') { try { r = JSON.parse(r); } catch { return null; } }
  if (!r || typeof r !== 'object' || !Number.isInteger(r.n) || r.n < 1) return null;
  return { n: r.n, at: Number.isFinite(r.at) ? r.at : 0, by: typeof r.by === 'string' ? r.by : '' };
}

// True when the stored revision is one this tab has not seen: another tab saved since. None stored is never newer.
export const isNewer = (mine, stored) => !!stored && (!mine || stored.n > mine.n || (stored.n === mine.n && (stored.at !== mine.at || stored.by !== mine.by)));

export function readSaveState(win, key) {
  try {
    const store = win.localStorage;
    return { raw: store.getItem(key), rev: revisionOf(store.getItem(revKey(key))) };
  } catch { return {}; }
}

const sameSave = (a, b) => a.raw === b.raw && !isNewer(a.rev, b.rev) && !isNewer(b.rev, a.rev);

const LEASE_MS = 15_000, POLL_MS = 50, OPEN_TIMEOUT_MS = 1_000;
const LEASE_DB = 'fe-save-leases', LEASE_STORE = 'locks';
class SaveLeaseClosed extends Error {}

function openLeaseDb(win) {
  return new Promise((resolve, reject) => {
    const req = win.indexedDB.open(LEASE_DB, 1);
    let failed = false;
    const fail = (error) => {
      failed = true;
      win.clearTimeout(timer);
      reject(error);
    };
    // An open queued behind a delete or upgrade may never receive its own blocked event.
    const timer = win.setTimeout(() => fail(new Error('Timed out opening save lease storage')), OPEN_TIMEOUT_MS);
    req.onblocked = () => fail(new Error('Save lease storage is blocked'));
    req.onerror = () => fail(req.error);
    req.onupgradeneeded = () => {
      if (failed) req.transaction.abort();
      else req.result.createObjectStore(LEASE_STORE);
    };
    req.onsuccess = () => {
      const db = req.result;
      if (failed) { db.close(); return; }
      win.clearTimeout(timer);
      resolve(db);
    };
  });
}

// A readwrite transaction serializes the synchronous lease and page mutations across tabs. Keep picture
// preparation and lease polling outside it, so a tab that stops there can still be overtaken after expiry.
function underLeaseGuard(db, key, run) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(LEASE_STORE, 'readwrite');
    tx.onabort = () => reject(tx.error);
    const request = tx.objectStore(LEASE_STORE).get(key);
    request.onsuccess = () => {
      try { resolve(run()); } catch (e) { reject(e); }
    };
  });
}

function waitForLease(win, store, key, signal) {
  let wake, timer;
  const changed = (e) => { if (e.storageArea === store && (e.key === key || e.key === null)) wake(); };
  return new Promise((resolve) => {
    wake = resolve;
    win.addEventListener('storage', changed);
    signal.addEventListener('abort', wake, { once: true });
    timer = win.setTimeout(resolve, POLL_MS);
  }).finally(() => {
    win.clearTimeout(timer);
    win.removeEventListener('storage', changed);
    signal.removeEventListener('abort', wake);
  });
}

async function withSaveLease(win, pageKey, key, by, run, getDrafts) {
  const store = win.localStorage;
  const db = await openLeaseDb(win);
  const connection = new AbortController(), { signal } = connection;
  const guard = (task) => !signal.aborted && underLeaseGuard(db, key, () => !signal.aborted && task());
  const read = () => {
    const raw = store.getItem(key);
    let lease;
    try { lease = JSON.parse(raw); } catch { return null; }
    return typeof lease?.by === 'string' && Number.isFinite(lease.until) ? lease : null;
  };
  const claim = () => store.setItem(key, JSON.stringify({ by, until: Date.now() + LEASE_MS }));
  const owns = () => {
    const lease = read();
    return lease?.by === by && lease.until > Date.now();
  };
  const release = () => underLeaseGuard(db, key, () => { if (read()?.by === by) store.removeItem(key); });
  const invalidate = () => connection.abort(new SaveLeaseClosed('Save lease storage closed'));
  db.onclose = invalidate;
  db.onversionchange = () => {
    invalidate();
    // Queue release before closing. IndexedDB waits for the transaction to finish, even if Save already returned.
    release().catch(() => {});
    db.close();
  };
  let timer, stopped = false;
  const renew = async () => {
    try {
      const renewed = await guard(() => {
        if (stopped || !owns()) return false;
        claim();
        return true;
      });
      if (renewed && !stopped) timer = win.setTimeout(renew, LEASE_MS / 3);
    } catch { return; }
  };
  const acquire = async () => {
    while (!signal.aborted) {
      let reclaimed;
      const acquired = await writeWithDraftSpace(win, pageKey, null, guard, (backup) => {
        const lease = read();
        if (lease && lease.until > Date.now()) return false;
        return borrowDraftSpace(store, pageKey, backup, (removed) => {
          claim();
          if (removed) reclaimed = backup.recovery;
          return true;
        });
      }, getDrafts);
      if (signal.aborted) return false;
      if (acquired) {
        timer = win.setTimeout(renew, LEASE_MS / 3);
        return run(owns, guard, signal, reclaimed);
      }
      await waitForLease(win, store, key, signal);
    }
    return false;
  };
  const lost = new Promise((_, reject) => signal.addEventListener('abort', () => reject(signal.reason), { once: true }));
  try {
    return await Promise.race([lost, acquire()]);
  } finally {
    stopped = true;
    win.clearTimeout(timer);
    if (!signal.aborted) {
      try { await Promise.race([lost, release()]); } catch {}
      if (!signal.aborted) db.close();
    }
  }
}

const TEXT = {
  saved: ['Saved in another tab', 'This page was saved in another tab after you opened it. Saving now replaces those changes.'],
  removed: ['Removed in another tab', 'This page was removed in another tab after you opened it. Saving now keeps it again.'],
};

// save(write): prepares the page, then calls write(raw, afterWrite, drafts) to commit it. The optional callback runs after
// the page is stored, while the write is still guarded, and receives the draft displaced by lease acquisition, if any.
// The optional drafts supply the live edit for a quota retry. draftForLease supplies it if the lease cannot be claimed.
// open(raw): loads the stored page, false when there is none.
// Save and open receive the fallback connection's abort signal so delayed preparation can stop when it closes.
// status(): redraws the top bar note.
// Automatic saves leave a detected conflict for the next manual Save.
export function bindSaveConflict({ win, key, save, open, status, back, draftForLease, started = readSaveState(win, key), unavailable = () => {} }) {
  const doc = win.document;
  const by = Math.random().toString(36).slice(2, 10);
  // A separate namespace keeps even the demo's lease out of the named page keys.
  const lockName = `fluid-editor:save:${key}`;
  let mine = started, had = mine.raw != null, state = '', busy = false, leaseDraft;
  // A Save can run before the storage event arrives. A failed read is distinct from a missing page.
  const look = ({ raw, rev }) => {
    if (raw === undefined) return;
    if (raw === null) state = had ? 'removed' : '';
    else {
      had = true;
      state = (mine.raw !== undefined && mine.raw !== raw) || isNewer(mine.rev, rev) ? 'saved' : '';
    }
  };
  const refresh = (stored = readSaveState(win, key)) => { const was = state; look(stored); if (state !== was) status(); };
  win.addEventListener('storage', (e) => {
    let local = null; try { local = win.localStorage; } catch {}
    if (e.storageArea !== local || (e.key !== null && e.key !== key && e.key !== revKey(key))) return;
    refresh();
  });

  const veil = doc.createElement('div'); veil.className = 'exit-overlay'; veil.hidden = true;
  const box = doc.createElement('div'); box.className = 'exit-dialog'; box.id = 'conflict-dialog'; box.hidden = true;
  box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'conflict-title'); box.setAttribute('aria-describedby', 'conflict-body');
  box.innerHTML = '<p class="exit-title" id="conflict-title"></p><p id="conflict-body"></p><div class="exit-row"><button type="button" data-pick="mine">Save mine</button><button type="button" data-pick="theirs">Open theirs</button><button type="button" data-pick="cancel">Cancel</button></div>';
  doc.body.append(veil, box);
  const buttons = () => [...box.querySelectorAll('button')].filter((b) => !b.hidden);
  let done = null;
  const close = (pick) => { if (!done) return; const d = done; done = null; box.hidden = veil.hidden = true; back?.focus(); d(pick); };
  veil.addEventListener('click', () => close('cancel'));
  box.addEventListener('click', (e) => { const b = e.target.closest('[data-pick]'); if (b) close(b.dataset.pick); });
  // The question is modal: no key reaches the editor behind it. Enter and Space press the focused button.
  win.addEventListener('keydown', (e) => {
    if (box.hidden) return;
    e.stopImmediatePropagation();
    const all = buttons(), at = all.indexOf(doc.activeElement);
    if (e.key === 'Escape') { e.preventDefault(); close('cancel'); return; }
    if (e.key === 'Tab') { if (at < 0 || (e.shiftKey ? at === 0 : at === all.length - 1)) { e.preventDefault(); all[e.shiftKey ? all.length - 1 : 0].focus(); } return; }
    if ((e.key === 'Enter' || e.key === ' ') && at >= 0) return;
    if (e.metaKey || e.ctrlKey || e.key.startsWith('Arrow') || e.key === 'Backspace' || e.key === 'Delete' || e.key === 'Enter' || e.key === ' ') e.preventDefault();
  }, true);
  const ask = (why) => new Promise((res) => {
    const [title, body] = TEXT[why];
    box.querySelector('#conflict-title').textContent = title;
    box.querySelector('#conflict-body').textContent = body;
    box.querySelector('[data-pick="theirs"]').hidden = why === 'removed';
    done = res; box.hidden = veil.hidden = false;
    buttons()[0].focus();
  });

  const keep = async (stored, owns, guard, automatic, signal) => {
    let interrupted = false;
    const current = () => {
      const fresh = readSaveState(win, key);
      if (fresh.raw !== undefined && sameSave(stored, fresh) && owns()) return fresh;
      interrupted = true;
      return null;
    };
    const kept = await save(async (raw, afterWrite, drafts) => {
      let cleanup;
      const next = { n: Math.max(mine.rev?.n || 0, stored.rev?.n || 0) + 1, at: Date.now(), by };
      const pageRevision = JSON.stringify(next);
      const committed = await writeWithDraftSpace(win, key, raw, guard, (backup) => {
        const store = win.localStorage;
        // Check after picture preparation and after staging a backup, while lease changes are excluded.
        const fresh = current();
        if (!fresh) return false;
        const accepted = borrowDraftSpace(store, key, backup, (removed) => {
          const accepted = removed ? current() : fresh;
          if (accepted) store.setItem(key, raw);
          return accepted;
        });
        if (!accepted) return false;
        let rev = accepted.rev;
        try { store.setItem(revKey(key), pageRevision); rev = next; } catch {}
        // The stored page is also compared, in case quota allowed the page but not its revision record.
        mine = { raw, rev }; had = true;
        cleanup = afterWrite?.(leaseDraft);
        leaseDraft = undefined;
        return true;
      }, () => drafts, pageRevision);
      await cleanup;
      return committed;
    }, signal);
    if (signal?.aborted) return false;
    const latest = readSaveState(win, key);
    refresh(latest);
    if (interrupted) {
      if (state && latest.raw !== undefined) return automatic ? null : { stored: latest, why: state };
      unavailable();
      return false;
    }
    return kept;
  };
  // Both lock paths release the page before asking a question.
  const locked = async (run, prepareDraft) => {
    let acquired = false;
    const attempt = (owns = () => true, guard = (task) => task(), signal, reclaimed) => {
      acquired = true;
      // A conflict question releases the lease before the next attempt can consume its draft backup.
      if (reclaimed !== undefined) leaseDraft = reclaimed;
      return run(owns, guard, signal);
    };
    const getDrafts = () => {
      // Recovery against this editor's base must not overwrite a draft for a page saved by another tab.
      const current = () => mine.raw !== undefined && sameSave(mine, readSaveState(win, key));
      if (!prepareDraft || !current()) return;
      const drafts = prepareDraft();
      return { ...drafts, readModel: () => current() ? drafts.readModel() : undefined };
    };
    try {
      const locks = win.navigator?.locks;
      return await (locks?.request ? locks.request(lockName, () => attempt()) : withSaveLease(win, key, lockName, by, attempt, getDrafts));
    } catch (e) {
      if (acquired && !(e instanceof SaveLeaseClosed)) throw e;
      unavailable();
      return false;
    }
  };
  look(readSaveState(win, key));
  return {
    note: () => (state ? TEXT[state][0] : ''),
    stale: () => !!state,
    pending: () => busy,
    async save({ automatic = false } = {}) {
      if (busy) return null;
      busy = true;
      try {
        let approved = null;
        while (true) {
          const result = await locked((owns, guard, signal) => {
            const stored = readSaveState(win, key);
            refresh(stored);
            if (!state || (approved && sameSave(approved, stored))) return keep(stored, owns, guard, automatic, signal);
            return automatic ? null : { stored, why: state };
          }, draftForLease);
          if (!result?.why) return result;
          const pick = await ask(result.why);
          if (pick === 'cancel') return null;
          if (pick === 'theirs') {
            return await locked(async (_owns, _guard, signal) => {
              const theirs = readSaveState(win, key);
              const opened = await open(theirs.raw, signal);
              if (signal?.aborted) return false;
              if (opened !== false) { mine = theirs; had = true; leaseDraft = undefined; }
              refresh();
              return null;
            });
          }
          approved = result.stored;
        }
      } finally { busy = false; }
    },
  };
}
