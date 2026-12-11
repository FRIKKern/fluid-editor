// scripts/cases/search/addsec-gallery.mjs: Add a Section's search words for the Images layouts (addsec-search.js ALSO_WORDS;
// ours). "gallery", "photos" and "pictures" find Three in a row and Two by two (Fluid has no Gallery block, T8), "photo" the
// wide picture too, and nothing else: the words sit only on Images templates that hold Image blocks.
import { templateHits, ALSO_WORDS } from '../../../app/src/addsec-search.js';
import { SECTION_TEMPLATES } from '../../../app/src/section-templates.js';

export default ({ query }) => {
  const keys = (q) => templateHits(q, []).map((h) => h.key).join();
  for (const q of ['gallery', 'GALLERY', 'photos', 'pictures', 'Gallery photos']) {
    query(keys(q) === 'images-three,images-grid', `addsec-gallery: templateHits('${q}') is images-three,images-grid, got ${keys(q)}`);
  }
  query(keys('photo') === 'images-three,images-wide-caption,images-grid', `addsec-gallery: templateHits('photo') is the three Images layouts, got ${keys('photo')}`);
  query(keys('images') === 'images-three,images-wide-caption,images-grid', `addsec-gallery: templateHits('images') is still the three Images layouts, got ${keys('images')}`);
  query(keys('gallery zzqx') === '', `addsec-gallery: templateHits('gallery zzqx') is empty, got ${keys('gallery zzqx')}`);
  for (const [key, words] of Object.entries(ALSO_WORDS)) {
    const t = SECTION_TEMPLATES.find((x) => x[0] === key);
    query(!!t && t[1] === 'Images' && t[3].some(([b]) => b.type === 'image') && words.trim().length > 0,
      `addsec-gallery: ALSO_WORDS['${key}'] is on an Images template with Image blocks`);
  }
};
