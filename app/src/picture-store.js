// The picture store (ours, not read on the oracle): Save keeps each picture the page holds as a data address (an Image
// block's, a section background's, an effect's, a thumbnail's: any base64 data:image address in the model) in this
// browser's IndexedDB, once per picture under a hash of it, and the saved page's text holds 'store:<hash>' in its place.
// A page full of pictures then saves until the much larger picture store is full, not when about a dozen fill local
// storage. Reading a saved page puts the pictures back (fillPictures). Download Page File and the exports read the model
// itself, so they keep the pictures inside.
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

// A picture's size as stored, for Check Page's heavy pictures (check-weight.js): a data address's own length, a 'store:'
// reference's entry once this tab has read it; null for one not read yet or an outside address.
export function storedSize(src) {
  const s = String(src || '');
  if (s.startsWith('data:')) return s.length;
  const m = /^store:([0-9a-f]{32})$/.exec(s), got = m && known.get(m[1]);
  return got ? got.length : null;
}
