// Picture storage's words and sums (ours, not read on the oracle): the developer menu's Picture storage panel
// (picture-store.js) names how many pictures this browser's picture store holds, their size, how full the browser says
// its storage is, and which pictures no kept text names. Loose on purpose: a 'store:' word of any letters counts as a
// reference, so a text that might name a picture keeps it.
const REFS = /store:([0-9a-z]+)/g;

// The picture hashes a saved text names, each once, in the order it names them.
export const storeRefs = (text) => [...new Set([...String(text ?? '').matchAll(REFS)].map((m) => m[1]))];

// The hashes of all that no text of keptTexts names.
export function unusedHashes(all, keptTexts) {
  const named = new Set(keptTexts.flatMap((t) => storeRefs(t)));
  return all.filter((h) => !named.has(h));
}

// '38.2 MB', '640 KB', '12 bytes'.
export function sizeWords(bytes) {
  if (bytes >= 1e6) return `${(bytes / 1e6).toFixed(1)} MB`;
  if (bytes >= 1e3) return `${Math.round(bytes / 1e3)} KB`;
  return `${bytes} ${bytes === 1 ? 'byte' : 'bytes'}`;
}
export const pictureWords = (count, bytes) => `${count} ${count === 1 ? 'picture' : 'pictures'}, ${sizeWords(bytes)}`;

// '46 pictures, 38.2 MB. About 12% of what this browser allows'; estimate is navigator.storage.estimate()'s answer,
// left out when the browser gives none.
export function storageWords(count, bytes, estimate) {
  const words = pictureWords(count, bytes);
  const { usage, quota } = estimate || {};
  if (!(quota > 0) || !(usage >= 0)) return words;
  const share = (usage / quota) * 100;
  return `${words}. ${usage && share < 1 ? 'Under 1%' : `About ${Math.round(share)}%`} of what this browser allows`;
}
