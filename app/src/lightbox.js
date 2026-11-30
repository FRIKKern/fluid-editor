// The image Lightbox (IMAGEDESIGN.json): a press on the picture opens it over a black 0.95 page;
// the close button or a press beside the picture ends it. Preview passes its guard; the published
// page and Export HTML run it as LIGHTBOX_SCRIPT, so it names nothing outside itself.
export function bindLightbox(d, live = () => true) {
  d.addEventListener('click', (e) => {
    if (!live()) return;
    const box = d.querySelector('.cdk-image-lightbox');
    if (box) { if (!e.target.closest('.cdk-image-lightbox-padder img')) box.remove(); return; }
    const img = e.target.closest('.image-lightbox .fluid-image-container')?.querySelector('img');
    if (!img) return;
    const big = d.createElement('div');
    big.className = 'cdk-image-lightbox';
    big.innerHTML = '<div class="sqs-lightbox-overlay"></div><div class="cdk-image-lightbox-padder"><img alt=""></div><button type="button" class="sqs-lightbox-close" aria-label="Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
    const pic = big.querySelector('img');
    pic.src = img.src; pic.alt = img.alt;
    pic.style.setProperty('--lightbox-aspect', img.naturalWidth / img.naturalHeight || 1);
    d.body.append(big);
  });
}
export const LIGHTBOX_SCRIPT = `(${bindLightbox})(document);`;
