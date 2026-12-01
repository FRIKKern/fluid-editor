// The site footer is one for the whole site (footer-edit.js), but each page model carries a copy of it (app/src/pages).
// Save keeps the open page's footer under a key of its own too, and every page model read back in this browser (the
// editor, page.html?saved, Export Site) draws that footer in place of its copy: a footer edited on Home shows on About.
// Ours, not read on the oracle. A model with no footer (none to draw) is left as it is.
export const FOOTER_KEY = 'fluid-editor:footer:v1';

export function keepSiteFooter(model, store = globalThis.localStorage) {
  if (!Array.isArray(model?.footer)) return;
  try { store.setItem(FOOTER_KEY, JSON.stringify(model.footer)); } catch {}
}

// The model with the site's last saved footer, else the model unchanged.
export function withSiteFooter(model, store = globalThis.localStorage) {
  if (!model || !Array.isArray(model.footer)) return model;
  let footer = null;
  try { footer = JSON.parse(store.getItem(FOOTER_KEY)); } catch {}
  return Array.isArray(footer) ? { ...model, footer } : model;
}

// The footer's sections, each drawn by the `renderSection` handed in (render.js) with an index past the page's
// sections: below the first, so a published page fetches their pictures and videos as the visitor scrolls near.
export function footerSectionsHtml(model, renderSection) {
  const after = model.sections?.length ?? 0;
  return model.footer.map((s, i) => renderSection(s, model, after + i)).join('');
}
