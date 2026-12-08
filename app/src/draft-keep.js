// Changes Save has not kept outlive a closed tab or a crash (ours; not read on the oracle). Each undo step keeps a draft of
// the page, its model and the time, under the page's own key with ':draft' (keyFor, model-key.js); Save and Exit's discard
// clear it. The next visit whose draft differs from what Save kept offers it back in a bar under the top bar: Restore puts
// it on the canvas as one undo step, Discard deletes it. A quota retry backs up the draft in IndexedDB before borrowing
// its localStorage space, so another writer can fill that space without losing the recovery copy.
// A draft made on top of a Save that has since been replaced (another tab, an import) is dropped without a word.
import { failOf } from './picture-store.js';

const draftKey = (key) => `${key}:draft`;
const DB = 'fe-draft-recovery', STORE = 'drafts';

function openBackup(win) {
  return new Promise((resolve, reject) => {
    const request = win.indexedDB.open(DB, 1);
    let failed = false;
    const fail = (error) => { failed = true; win.clearTimeout(timer); reject(error); };
    const timer = win.setTimeout(() => fail(new Error('Timed out opening draft recovery storage')), 1000);
    request.onblocked = () => fail(new Error('Draft recovery storage is blocked'));
    request.onerror = () => fail(request.error);
    request.onupgradeneeded = () => {
      if (failed) request.transaction.abort();
      else request.result.createObjectStore(STORE);
    };
    request.onsuccess = () => {
      win.clearTimeout(timer);
      if (failed) request.result.close();
      else resolve(request.result);
    };
  });
}

async function backup(win, mode, run) {
  const db = await openBackup(win);
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode, { durability: 'strict' });
      const request = run(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onabort = () => reject(tx.error);
    });
  } finally { db.close(); }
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
export function clearDraft(key, win = globalThis) {
  const slot = draftKey(key);
  try { win.localStorage.removeItem(slot); } catch {}
  return backup(win, 'readwrite', (store) => store.delete(slot)).catch(() => {});
}

// Wait for the backup transaction to commit before the guarded retry can remove the draft.
export async function writeWithDraftSpace(win, key, write) {
  try { return await write(); }
  catch (error) {
    if (failOf(error) !== 'full') throw error;
    const slot = draftKey(key), draft = win.localStorage.getItem(slot);
    if (draft === null) throw error;
    try { await backup(win, 'readwrite', (store) => store.put(draft, slot)); }
    catch { throw error; }
    return write(draft);
  }
}

// Called inside the synchronous save guard. Only remove the exact draft that was backed up.
export function borrowDraftSpace(store, key, backedUp, write) {
  const slot = draftKey(key);
  if (backedUp === undefined || store.getItem(slot) !== backedUp) return write(false);
  store.removeItem(slot);
  let kept;
  try { kept = write(true); return kept; }
  finally {
    try { if (!kept && store.getItem(slot) === null) store.setItem(slot, backedUp); }
    catch { /* the durable backup remains available when localStorage has filled again */ }
  }
}

// Back on the saved page (undone to it), no draft is needed.
export function keepDraft(key, modelJson, savedJson) {
  if (modelJson === savedJson) { clearDraft(key); return; }
  try { localStorage.setItem(draftKey(key), `{"at":${Date.now()},"base":${JSON.stringify(baseOf(savedJson))},"model":${modelJson}}`); } catch {}
}
const clock = (at) => { const d = new Date(at); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// restore(model) puts the draft on the canvas; the bar goes either way.
export async function offerDraft(key, savedJson, restore, win = globalThis) {
  const slotKey = draftKey(key);
  let d = null;
  try {
    let raw = win.localStorage.getItem(slotKey);
    if (raw === null) {
      const recovered = await backup(win, 'readonly', (store) => store.get(slotKey));
      raw = win.localStorage.getItem(slotKey) ?? recovered;
    }
    d = JSON.parse(raw || 'null');
  } catch {}
  if (!d) return null;
  if (!d.model?.sections || (d.base && d.base !== baseOf(savedJson)) || JSON.stringify(d.model) === savedJson) { await clearDraft(key, win); return null; }
  const { document } = win;
  const slot = document.createElement('div');
  slot.className = 'draft-slot';
  const bar = document.createElement('div');
  bar.className = 'draft-bar';
  bar.setAttribute('role', 'status');
  const text = document.createElement('span');
  text.textContent = Number.isFinite(d.at) ? `Unsaved changes from ${clock(d.at)} were found` : 'Unsaved changes from an earlier visit were found';
  const button = (label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { slot.remove(); act(); }); return b; };
  bar.append(text, button('Restore', () => restore(d.model)), button('Discard', () => clearDraft(key, win)));
  slot.append(bar);
  document.getElementById('top-bar').after(slot);
  return bar;
}
