// Paste in Place: Cmd+Shift+V (Ctrl+Shift+V off a Mac) on the canvas pastes the copied block or group at the very rows
// and columns it was copied from, in the selected block's section or else the one under the pointer, on top of whatever
// sits there, the section growing rows when needed; a group keeps its blocks' places. Text copied later in another app
// still pastes as a Text block, as Cmd+V decides (text-paste.js). The block menu and the section menu have the row too.
// Ours, not read on the oracle.

// Cmd+Shift+V with no Option. e.code, so Shift's capital V is the same key.
export const isPlaceKey = (e) => (e.metaKey || e.ctrlKey) && e.shiftKey && !e.altKey && e.code === 'KeyV';
export const PLACE_STEP = 'Pasted in place';
