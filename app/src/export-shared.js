// Export Site's shared files (ours, a standard static-site layout): every exported page carries the same site CSS and
// the same page scripts word for word (render.js exportPage). Here they come out of each page once, as site.css and
// site.js, and each page links them in their place. Only the page's own parts stay inline: its section and block CSS,
// its Site Styles, its animation rows and its model-specific script. Export HTML of one page is left whole.
import { HEADER_SCRIPT } from './render.js';
import { IMAGE_EFFECT_PAUSE_SCRIPT } from './image-effect-pause.js';

export const CSS_LINK = '<link rel="stylesheet" href="site.css">';
export const JS_LINK = '<script src="site.js"></script>';

// The page scripts every page shares: exportPage's script from HEADER_SCRIPT through IMAGE_EFFECT_PAUSE_SCRIPT, the
// last of the parts written whatever the model. '' when the page has no such script.
export function sharedScript(html) {
  const start = html.lastIndexOf(`<script>${HEADER_SCRIPT}`);
  if (start < 0) return '';
  const end = html.indexOf(IMAGE_EFFECT_PAUSE_SCRIPT, start);
  return end < 0 ? '' : html.slice(start + '<script>'.length, end + IMAGE_EFFECT_PAUSE_SCRIPT.length);
}

// One page with the shared texts taken out: the site CSS's <style> becomes a <link>, the shared script a <script src>;
// what is left of that script (cookie banner, animation rows, site animation) stays in a <script> of its own after it.
export function sharePage(html, siteCss, js) {
  let out = html;
  const style = `<style>${siteCss}</style>`, at = out.indexOf(style);
  if (at >= 0) out = out.slice(0, at) + CSS_LINK + out.slice(at + style.length);
  const script = js && `<script>${js}`, from = js ? out.lastIndexOf(script) : -1;
  if (from >= 0) {
    const close = out.indexOf('</script>', from + script.length);
    const rest = out.slice(from + script.length, close);
    out = out.slice(0, from) + JS_LINK + (rest.trim() ? `\n<script>${rest}</script>` : '') + out.slice(close + '</script>'.length);
  }
  return out;
}

const bytes = (text) => new TextEncoder().encode(text).length;

// Export Site's files [{ name, text }] (pages first) with site.css and site.js joined to them, and `saved`: how many
// bytes smaller the pages are in all, less the two shared files.
export function shareAssets(pages, siteCss) {
  const js = pages.map((p) => sharedScript(p.text)).find(Boolean) || '';
  let saved = -bytes(siteCss) - bytes(js);
  const files = pages.map((p) => {
    const text = sharePage(p.text, siteCss, js);
    saved += bytes(p.text) - bytes(text);
    return { ...p, text };
  });
  return { files: [...files, { name: 'site.css', text: siteCss }, { name: 'site.js', text: js }], saved };
}
