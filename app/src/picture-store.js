// The picture store (ours, not read on the oracle): Save keeps each picture the page holds as a data address (an Image
// block's, a section background's, an effect's, a thumbnail's: any base64 data:image address in the model) in this
// browser's IndexedDB, once per picture under a hash of it, and the saved page's text holds 'store:<hash>' in its place.
// A page full of pictures then saves until the much larger picture store is full, not when about a dozen fill local
// storage. Reading a saved page puts the pictures back (fillPictures). Download Page File and the exports read the model
// itself, so they keep the pictures inside.
import { unusedHashes, storageWords, sizeWords } from './picture-storage.js';

const DB = 'fe-pictures', STORE = 'pictures';
const PIC = /data:image\/[a-z0-9.+-]+;base64,[a-z0-9+/=]{200,}/gi;
const REF = /store:([0-9a-f]{32})/g;
const known = new Map(); // hash -> data address, every picture stored or read in this tab
const hashes = new Map(); // data address -> hash, so a picture is hashed once per tab
const stored = new Set(); // hashes this tab knows are in the store

// Two 64-bit-ish mixes of the address's characters (cyrb53 with two seeds): a picture's own name, the same in every tab.
function mix(s, seed) {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
}
export function hashOf(src) {
  let h = hashes.get(src);
  if (!h) { h = mix(src, 1) + mix(src, 2); hashes.set(src, h); known.set(h, src); }
  return h;
}

let opening = null;
const open = () => (opening ??= new Promise((res, rej) => {
  const req = indexedDB.open(DB, 1);
  req.onupgradeneeded = () => req.result.createObjectStore(STORE);
  req.onsuccess = () => res(req.result);
  req.onerror = () => { opening = null; rej(req.error); };
  req.onblocked = () => { opening = null; rej(new DOMException('blocked', 'SecurityError')); };
}));
const done = (tx) => new Promise((res, rej) => { tx.oncomplete = () => res(); tx.onerror = tx.onabort = () => rej(tx.error || new DOMException('aborted', 'AbortError')); });

// 'full' when the browser said its storage is full, else 'blocked'.
export const failOf = (e) => (e?.name === 'QuotaExceededError' || e?.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e?.code === 22 || e?.code === 1014
  || (e?.name === 'AbortError' && /quota/i.test(e?.message || '')) ? 'full' : 'blocked');

// The page's json for local storage, each picture swapped for its reference, after the pictures not yet stored are
// written. Resolves { json } or { fail: 'full' | 'blocked' }.
export async function stashPictures(pageJson) {
  const fresh = new Map();
  const json = pageJson.replace(PIC, (src) => { const h = hashOf(src); if (!stored.has(h)) fresh.set(h, src); return `store:${h}`; });
  if (!fresh.size) return { json };
  try {
    const tx = (await open()).transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
    for (const [h, src] of fresh) os.put(src, h);
    await done(tx);
  } catch (e) { return { fail: failOf(e) }; }
  for (const h of fresh.keys()) stored.add(h);
  return { json };
}

// A saved model with its 'store:' references swapped back for the pictures; one the store lacks stays as it is.
export async function fillPictures(m) {
  if (!m || typeof m !== 'object') return m;
  const json = JSON.stringify(m);
  if (!json.includes('store:')) return m;
  const want = new Set([...json.matchAll(REF)].map((x) => x[1]).filter((h) => !known.has(h)));
  if (want.size) {
    try {
      const os = (await open()).transaction(STORE, 'readonly').objectStore(STORE);
      await Promise.all([...want].map((h) => new Promise((res) => { const r = os.get(h); r.onsuccess = () => { if (typeof r.result === 'string') { known.set(h, r.result); hashes.set(r.result, h); stored.add(h); } res(); }; r.onerror = () => res(); })));
    } catch { /* no store: the references stay */ }
  }
  return JSON.parse(json.replace(REF, (ref, h) => known.get(h) ?? ref));
}

// The saved page under key in local storage, its pictures back; null when there is none or it is not JSON.
export async function readSavedPage(key) {
  let m = null;
  try { m = key && JSON.parse(localStorage.getItem(key)); } catch { return null; }
  return m ? fillPictures(m) : null;
}

// Every picture in the store as hash -> its size (a data address is plain ASCII, so its length is its bytes).
async function storedSizes() {
  const os = (await open()).transaction(STORE, 'readonly').objectStore(STORE);
  return new Promise((res, rej) => {
    const out = new Map(), req = os.openCursor();
    req.onsuccess = () => { const c = req.result; if (!c) { res(out); return; } out.set(String(c.key), typeof c.value === 'string' ? c.value.length : 0); c.continue(); };
    req.onerror = () => rej(req.error);
  });
}
// Every text this browser keeps for this site, local and session storage both (saved pages, earlier saves, drafts, Undo
// after a reload, saved sections, the footer); throws when either cannot be read, so nothing is called unused blind.
function keptTexts() {
  const out = [];
  for (const s of [localStorage, sessionStorage]) for (let i = 0; i < s.length; i++) out.push(s.getItem(s.key(i)) || '');
  return out;
}
// { count, bytes, unused: [hash], unusedBytes } for the store as it is now.
async function storeSummary() {
  const sizes = await storedSizes();
  const unused = unusedHashes([...sizes.keys()], keptTexts());
  let bytes = 0, unusedBytes = 0;
  for (const n of sizes.values()) bytes += n;
  for (const h of unused) unusedBytes += sizes.get(h);
  return { count: sizes.size, bytes, unused, unusedBytes };
}
// Deletes the stored pictures no kept text names (counted again now); resolves { count, bytes } freed. A removed
// picture is no longer taken as stored, so the open page's next Save writes it again if it still shows it.
async function removeUnused() {
  const { unused, unusedBytes } = await storeSummary();
  if (!unused.length) return { count: 0, bytes: 0 };
  const tx = (await open()).transaction(STORE, 'readwrite'), os = tx.objectStore(STORE);
  for (const h of unused) os.delete(h);
  await done(tx);
  for (const h of unused) stored.delete(h);
  return { count: unused.length, bytes: unusedBytes };
}
const pictures = (n) => `${n} ${n === 1 ? 'picture' : 'pictures'}`;

// The developer menu's Picture storage row (menu: #dev-pop) and its panel: the store's size, the pictures no kept page
// uses, how full the browser says its storage is, and Remove unused pictures. Nothing in the open page changes.
export function bindPictureStorage(menu) {
  if (!menu) return;
  const toggle = document.getElementById('dev-toggle');
  const item = document.createElement('button');
  item.className = 'btn'; item.id = 'picture-storage-open'; item.textContent = 'Picture storage';
  menu.insertBefore(item, menu.querySelector('#page-check-open')?.nextSibling || menu.querySelector('#shortcuts-open')?.nextSibling || null);
  const panel = document.createElement('div');
  panel.className = 'page-check picture-storage'; panel.id = 'picture-storage'; panel.hidden = true;
  panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Picture storage');
  panel.innerHTML = '<div class="page-check-head"><h2>Picture storage</h2><button type="button" class="page-check-close" aria-label="Close Picture storage">×</button></div><p class="page-check-count picture-storage-size"></p><p class="page-check-count picture-storage-unused"></p><p class="page-check-count picture-storage-note" role="status" aria-live="polite"></p><div class="picture-storage-do"><button type="button" class="btn picture-storage-remove">Remove unused pictures</button></div>';
  document.body.append(panel);
  const $ = (c) => panel.querySelector(c), remove = $('.picture-storage-remove');
  let opener = null, busy = false;
  async function refresh() {
    remove.disabled = true;
    $('.picture-storage-size').textContent = 'Counting…';
    $('.picture-storage-unused').textContent = '';
    try {
      const [s, estimate] = await Promise.all([storeSummary(), navigator.storage?.estimate?.().catch(() => null)]);
      $('.picture-storage-size').textContent = storageWords(s.count, s.bytes, estimate);
      $('.picture-storage-unused').textContent = s.unused.length ? `${pictures(s.unused.length)} (${sizeWords(s.unusedBytes)}) no kept page uses` : 'Every picture is used by a kept page';
      remove.disabled = busy || !s.unused.length;
    } catch {
      $('.picture-storage-size').textContent = 'This browser would not let the picture store be read';
    }
  }
  function open() {
    if (!menu.hidden) { menu.hidden = true; toggle?.setAttribute('aria-expanded', 'false'); }
    opener = document.activeElement;
    panel.hidden = false;
    $('.picture-storage-note').textContent = '';
    $('.page-check-close').focus();
    refresh();
  }
  function close() {
    if (panel.hidden) return;
    panel.hidden = true;
    (opener?.isConnected && opener !== document.body ? opener : toggle)?.focus({ preventScroll: true });
  }
  remove.addEventListener('click', async () => {
    if (busy) return;
    busy = true; remove.disabled = true;
    const note = $('.picture-storage-note');
    try {
      const s = await storeSummary();
      if (!s.unused.length) { note.textContent = 'No unused pictures to remove'; return; }
      if (!confirm(`Remove ${pictures(s.unused.length)} (${sizeWords(s.unusedBytes)}) that no kept page uses? This cannot be undone.`)) return;
      const freed = await removeUnused();
      note.textContent = freed.count ? `Removed ${pictures(freed.count)}, freed ${sizeWords(freed.bytes)}` : 'No unused pictures to remove';
    } catch {
      note.textContent = 'This browser would not let the pictures be removed';
    } finally {
      busy = false;
      if (!panel.hidden) refresh();
    }
  });
  item.addEventListener('click', open);
  $('.page-check-close').addEventListener('click', close);
  panel.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the panel's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(); }
  });
}
