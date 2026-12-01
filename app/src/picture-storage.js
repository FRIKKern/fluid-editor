// Picture storage words (ours, not read on the oracle): which pictures of the picture store (picture-store.js) a kept
// text names, which stored ones none names, and the developer menu's line about the store's size.

// The hashes a text names as 'store:<hash>', each once, in the order they first appear.
export const storeRefs = (text) => [...new Set([...String(text ?? '').matchAll(/store:([0-9a-z]+)/gi)].map((m) => m[1]))];

// The hashes of all that none of keptTexts names: every page saved in this browser, its earlier saves, its draft and
// Undo after a reload, saved sections and the site footer all keep their pictures.
export function unusedHashes(all, keptTexts) {
  const used = new Set();
  for (const t of keptTexts || []) for (const h of storeRefs(t)) used.add(h);
  return (all || []).filter((h) => !used.has(h));
}

// '38.2 MB', '640 KB', '1.2 GB' (1000 to a kilobyte, as the browser's own storage settings count).
export function sizeWords(bytes) {
  const b = Math.max(0, Number(bytes) || 0);
  if (b >= 1e9) return `${(b / 1e9).toFixed(1)} GB`;
  if (b >= 1e6) return `${(b / 1e6).toFixed(1)} MB`;
  return `${b > 0 ? Math.max(1, Math.round(b / 1e3)) : 0} KB`;
}

// '46 pictures, 38.2 MB. About 12% of what this browser allows'; the share left out when the browser gives no estimate
// (navigator.storage.estimate(): { usage, quota } in bytes).
export function storageWords(count, bytes, estimate) {
  const head = `${count} ${count === 1 ? 'picture' : 'pictures'}, ${sizeWords(bytes)}`;
  const usage = Number(estimate?.usage), quota = Number(estimate?.quota);
  if (!(quota > 0) || !(usage >= 0)) return head;
  const p = (usage / quota) * 100;
  return `${head}. ${p > 0 && p < 1 ? 'Under 1%' : `About ${Math.round(p)}%`} of what this browser allows`;
}
