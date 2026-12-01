// The site footer is one for the whole site (footer-edit.js), but each page model carries a copy of it (app/src/pages).
// Save keeps the open page's footer under a key of its own too, and every page model read back in this browser (the
// editor, page.html?saved, Export Site) draws that footer in place of its copy: a footer edited on Home shows on About.
// Ours, not read on the oracle. A model with no footer (none to draw) is left as it is.
export const FOOTER_KEY = 'fluid-editor:footer:v1';
// The footer bar's Page Links switch (page-pager.js) is kept with it, for the whole site: '1' on, '' off.
export const PAGE_LINKS_KEY = 'fluid-editor:page-links:v1';

export function keepSiteFooter(model, store = globalThis.localStorage) {
  if (!Array.isArray(model?.footer)) return;
  try { store.setItem(FOOTER_KEY, JSON.stringify(model.footer)); store.setItem(PAGE_LINKS_KEY, model.pageLinks ? '1' : ''); } catch {}
}

// The model with the site's last saved footer and Page Links, else the model unchanged.
export function withSiteFooter(model, store = globalThis.localStorage) {
  if (!model || !Array.isArray(model.footer)) return model;
  let footer = null, links = null;
  try { links = store.getItem(PAGE_LINKS_KEY); } catch {}
  try { footer = JSON.parse(store.getItem(FOOTER_KEY)); } catch {}
  const out = Array.isArray(footer) ? { ...model, footer } : model;
  // A model that already reads the same is left as it is (no pageLinks: false added), so the page opens as the model
  // it was saved as and its kept undo steps still match it (undo-keep.js).
  return links === null || (links === '1') === !!model.pageLinks ? out : { ...out, pageLinks: links === '1' };
}

// The footer's sections, each drawn by the `renderSection` handed in (render.js) with an index past the page's
// sections: below the first, so a published page fetches their pictures and videos as the visitor scrolls near.
export function footerSectionsHtml(model, renderSection) {
  const after = model.sections?.length ?? 0;
  return model.footer.map((s, i) => renderSection(s, model, after + i)).join('');
}
