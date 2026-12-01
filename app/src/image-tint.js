// A picture's own main colour (ours): measured once from a 16 by 16 drawing when the editor sets the picture, kept on
// the Image block (b.tint) or the section (s.bgTint). The published page and the canvas paint the picture's box that
// colour until the picture has loaded, then fade it out (site.css; at once for reduced motion). A picture that cannot be
// read (another site without CORS) keeps none, and one set before this has none: both look as before.

const TINT = /^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/;

// The average of an RGBA pixel array, fully see-through pixels left out; null when nothing shows.
export function averageColour(data) {
  let r = 0, g = 0, b = 0, n = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    if (!data[i + 3]) continue;
    r += data[i]; g += data[i + 1]; b += data[i + 2]; n++;
  }
  return n ? `rgb(${Math.round(r / n)}, ${Math.round(g / n)}, ${Math.round(b / n)})` : null;
}

// The colour of something a canvas can draw (an ImageBitmap, a loaded <img>); null when it cannot be read.
export function tintOf(drawable) {
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.drawImage(drawable, 0, 0, 16, 16);
    return averageColour(g.getImageData(0, 0, 16, 16).data);
  } catch { return null; }
}

// The colour of a picture at an address (a data: picture, or another site that allows CORS); null when it will not load.
export function tintOfUrl(src) {
  return new Promise((done) => {
    if (typeof Image === 'undefined' || !src) { done(null); return; }
    const img = new Image();
    if (!/^data:|^blob:/i.test(src)) img.crossOrigin = 'anonymous';
    img.onload = () => done(tintOf(img));
    img.onerror = () => done(null);
    img.src = src;
  });
}

// Keeps a colour on obj[key], or drops an old one when the new picture has none.
export function keepTint(obj, key, tint) {
  if (TINT.test(tint || '')) obj[key] = tint;
  else delete obj[key];
}

// The box's style while it loads, '' without a kept colour.
export const tintStyle = (t) => (TINT.test(t || '') ? `background-color:${t};` : '');
// The picture's onload clears the colour on el (an expression from the <img>, as `this.parentNode`).
export const tintOnload = (t, el) => (tintStyle(t) ? ` onload="${el}.style.backgroundColor='transparent'"` : '');
// A style attribute (' style="…"' or '') with the colour added.
export function withTint(styleAttr, t) {
  const add = tintStyle(t);
  if (!add) return styleAttr;
  return styleAttr ? styleAttr.replace(' style="', ` style="${add} `) : ` style="${add}"`;
}
