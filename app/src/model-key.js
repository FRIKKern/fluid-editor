// The localStorage key the editor saves its model under; page.html?saved reads it back (Exit opens that page).
export const KEY = 'fluid-editor:model:v2';
// Each imported page (?page=about) saves under a key of its own; no name is the demo's KEY. An odd name gets null.
export const keyFor = (name) => (!name ? KEY : /^[a-z0-9-]+$/.test(name) ? `${KEY}:${name}` : null);
