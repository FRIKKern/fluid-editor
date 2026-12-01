// Changes Save has not kept outlive a closed tab or a crash (ours; not read on the oracle). Each undo step keeps a draft of
// the page, its model and the time, under the page's own key with ':draft' (keyFor, model-key.js); Save and Exit's discard
// clear it. The next visit whose draft differs from what Save kept offers it back in a bar under the top bar: Restore puts
// it on the canvas as one undo step, Discard deletes it. Storage that is full or blocked keeps no draft and says nothing.
// A draft made on top of a Save that has since been replaced (another tab, an import) is dropped without a word.
const draftKey = (key) => `${key}:draft`;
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
export function clearDraft(key) { try { localStorage.removeItem(draftKey(key)); } catch {} }
// Back on the saved page (undone to it), no draft is needed.
export function keepDraft(key, modelJson, savedJson) {
  if (modelJson === savedJson) { clearDraft(key); return; }
  try { localStorage.setItem(draftKey(key), `{"at":${Date.now()},"base":${JSON.stringify(baseOf(savedJson))},"model":${modelJson}}`); } catch {}
}
const clock = (at) => { const d = new Date(at); return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
// restore(model) puts the draft on the canvas; the bar goes either way.
export function offerDraft(key, savedJson, restore) {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(draftKey(key)) || 'null'); } catch {}
  if (!d) return null;
  if (!d.model?.sections || (d.base && d.base !== baseOf(savedJson)) || JSON.stringify(d.model) === savedJson) { clearDraft(key); return null; }
  const bar = document.createElement('div');
  bar.className = 'draft-bar';
  bar.setAttribute('role', 'status');
  const top = document.querySelector('header.bar')?.getBoundingClientRect().bottom ?? 55;
  bar.style.cssText = `position: fixed; top: ${top + 8}px; left: 50%; transform: translateX(-50%); z-index: 70; display: flex; align-items: center; gap: 11px; padding: 8px 8px 8px 16px; background: #fff; color: #0e0e0e; border-radius: 3px; box-shadow: rgba(0, 0, 0, 0.12) 0 8px 32px, rgba(0, 0, 0, 0.08) 0 0 1px; font: 400 13px/20px "Helvetica Neue", Helvetica, Arial, sans-serif;`;
  const text = document.createElement('span');
  text.textContent = Number.isFinite(d.at) ? `Unsaved changes from ${clock(d.at)} were found` : 'Unsaved changes from an earlier visit were found';
  const button = (label, act) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.addEventListener('click', () => { bar.remove(); act(); }); return b; };
  bar.append(text, button('Restore', () => restore(d.model)), button('Discard', () => clearDraft(key)));
  document.body.append(bar);
  return bar;
}
