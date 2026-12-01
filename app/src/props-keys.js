// The block menu's rows that had no key (ours: the oracle's menu shows none for them, CAP-COPYANIM.json). Cmd+Alt+C (Ctrl+Alt+C
// off a Mac) is Copy Properties > Transforms on the selected block, Cmd+Alt+V is Paste Properties > Transforms on the selected
// block or group, one undo step, and Cmd+Alt+H is Hide on mobile, the partner of Cmd+Shift+H. They call what the menu rows call,
// and a row the menu greys or leaves out does nothing here either: no clip, nothing pasted; a tile without Properties rows, or the
// phone view, copies and pastes nothing. e.code, because Option changes e.key on macOS.
const ACTS = { KeyC: 'copy', KeyV: 'paste', KeyH: 'hide' };
export const propsKeyAct = (e) => ((e.metaKey || e.ctrlKey) && e.altKey && !e.shiftKey && ACTS[e.code]) || null;

export const PROPS_NOTES = {
  copy: 'Transforms copied: Cmd+Alt+V pastes them',
  paste: 'Transforms pasted',
  empty: 'Nothing to paste: Cmd+Alt+C copies Transforms',
  none: 'This block has no Transforms to copy here',
  hide: 'Hidden on mobile',
};

// api: { sel, hasProps(), hasClip(), copy(), paste(ids), hide(ids), commit(before, label), model(), render(sid), say(text) }.
// Returns true when the key was ours.
export function runPropsKey(e, api) {
  const act = propsKeyAct(e);
  if (!act || !api.sel) return false;
  e.preventDefault();
  const { sid, bid, more = [] } = api.sel, ids = [bid, ...more];
  if (act !== 'hide' && !api.hasProps()) { api.say(PROPS_NOTES.none); return true; }
  if (act === 'copy') { api.copy(); api.say(PROPS_NOTES.copy); return true; }
  if (act === 'paste' && !api.hasClip()) { api.say(PROPS_NOTES.empty); return true; }
  const before = api.model();
  if (act === 'paste') api.paste(sid, ids); else api.hide(sid, ids);
  api.render(sid);
  api.commit(before, act === 'paste' ? 'Paste Transforms with Cmd+Alt+V' : 'Hid on mobile with Cmd+Alt+H');
  api.say(PROPS_NOTES[act]);
  return true;
}

// The note, shown for two seconds at the foot of the editor and read out (as the lock's note is).
let box = null, timer = 0;
export function sayProps(text, d = document) {
  if (!box || !box.isConnected) {
    box = d.createElement('div');
    box.className = 'props-note';
    box.setAttribute('role', 'status');
    Object.assign(box.style, { position: 'fixed', left: '50%', bottom: '24px', transform: 'translateX(-50%)', zIndex: '100000', padding: '8px 14px', borderRadius: '4px', background: '#0e0e0e', color: '#fff', font: '13px "Helvetica Neue", Helvetica, Arial, sans-serif', pointerEvents: 'none' });
    d.body.append(box);
  }
  box.textContent = text;
  box.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => { box.hidden = true; }, 2000);
  return text;
}
