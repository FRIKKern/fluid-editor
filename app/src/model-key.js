// The localStorage key the editor saves its model under; page.html?saved reads it back (Exit opens that page).
export const KEY = 'fluid-editor:model:v2';
// Each imported page (?page=about) saves under a key of its own; no name is the demo's KEY. An odd name gets null.
export const keyFor = (name) => (!name ? KEY : /^[a-z0-9-]+$/.test(name) ? `${KEY}:${name}` : null);
// The view (Desktop or Mobile) each page was last shown in, in this browser. Only a reload opens it again: a fresh visit
// opens Desktop, as before. Anything stored but 'mobile', or storage that throws, is Desktop. Ours: the oracle keeps its
// view per session; not read.
const viewKey = (name) => `fluid-editor:view:v1${name ? `:${name}` : ''}`;
export const keepView = (name, view) => { try { localStorage.setItem(viewKey(name), view); } catch {} };
export const viewToReopen = (name) => {
  try {
    return performance.getEntriesByType('navigation')[0]?.type === 'reload' && localStorage.getItem(viewKey(name)) === 'mobile' ? 'mobile' : 'desktop';
  } catch {
    return 'desktop';
  }
};
