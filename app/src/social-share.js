// Share this page (ours, not read on the oracle): a Social Links block's Content tab has a Mode choice, Profiles (the site-wide
// list, as before) or Share this page. In Share mode the block draws X, Facebook, LinkedIn, Email, Copy link and Share in the
// same icon style, size and colours; each has its switch, kept on the block as the list of the ones turned off. The site-wide
// profile list is not touched. Published and in Export HTML, SOCIAL_SHARE_SCRIPT points each at the page's own address and
// title: the networks open in a new tab, Email in place (IN_PLACE), Copy link copies the address and says Link copied, and
// Share opens the device's own share sheet, shown only where the browser has one. On the canvas and in Preview they go nowhere.
import { GLYPHS } from './social-networks.js';

// Our own drawing on the 24 grid: an arrow up out of a tray.
export const SHARE_GLYPH = 'M12 2l5 5h-3.5v8h-3V7H7l5-5zM4 11h4v2H6v7h12v-7h-2v-2h4v11H4V11z';
// [key, name, glyph, label] in the bar's order.
export const SHARE_NETS = [
  ['x', 'X', GLYPHS.x, 'Share on X'],
  ['facebook', 'Facebook', GLYPHS.facebook, 'Share on Facebook'],
  ['linkedin', 'LinkedIn', GLYPHS.linkedin, 'Share on LinkedIn'],
  ['email', 'Email', GLYPHS.email, 'Share by email'],
  ['copy', 'Copy link', GLYPHS.url, 'Copy link'],
  ['native', 'Share', SHARE_GLYPH, 'Share'],
];

// The network's share address for a page's address and title; '' for a key that has none. Runs as page source too: it uses
// nothing outside itself.
export function shareHref(net, url, title) {
  const e = encodeURIComponent, u = String(url || ''), t = String(title || '');
  if (net === 'x') return `https://x.com/intent/post?${t ? `text=${e(t)}&` : ''}url=${e(u)}`;
  if (net === 'facebook') return `https://www.facebook.com/sharer/sharer.php?u=${e(u)}`;
  if (net === 'linkedin') return `https://www.linkedin.com/sharing/share-offsite/?url=${e(u)}`;
  if (net === 'email') return `mailto:?subject=${e(t)}&body=${e(u)}`;
  return '';
}

// The Content tab's rows: in Share mode a switch per button, then the Mode choice. Mode comes last, so the profile rows keep
// the places read on the oracle (T11.json).
export function shareSwitchesHtml(c, esc) {
  const off = new Set(c.shareOff || []);
  return SHARE_NETS.map(([k, name]) => `<div class="sp-row"><span class="sp-label">${esc(name)}</span><label class="sp-switch"><input type="checkbox" aria-label="${esc(name)}" data-soc-share="${k}"${off.has(k) ? '' : ' checked'}><span aria-hidden="true"></span></label></div>`).join('');
}
export function shareModeHtml(c) {
  const seg = (v, label) => { const on = (c.socialMode === 'share') === (v === 'share'); return `<button type="button" role="radio" class="bp-sgrp-b${on ? ' is-on' : ''}" aria-checked="${on}" data-soc-mode="${v}">${label}</button>`; };
  return `<div class="bp-soccap">Mode</div><div class="bp-sgrp bp-sgrp-2" role="radiogroup" aria-label="Mode">${seg('profiles', 'Profiles')}${seg('share', 'Share this page')}</div>`;
}

// The bar's buttons for block b; icon(d, i) draws a glyph as the profile links' icons are drawn (render.js socialHtml).
// canvas: the editor's canvas and Preview, where no button has an address.
export function shareBarHtml(b, icon, canvas) {
  const off = new Set(b.shareOff || []), esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const items = SHARE_NETS.filter(([k]) => !off.has(k)).map(([k, , d, label], i) => {
    const cls = `sqs-svg-icon--wrapper ${k === 'copy' ? 'url' : k === 'native' ? 'share' : k}-unauth fe-share`, inner = `<div>${icon(d, i)}</div>`;
    if (canvas) return `<a class="${cls}" data-share="${k}" aria-label="${label}" aria-disabled="true">${inner}</a>`;
    if (k === 'copy' || k === 'native') return `<button type="button" class="${cls}" data-share="${k}" aria-label="${label}"${k === 'native' ? ' hidden' : ''}>${inner}</button>`;
    return `<a class="${cls}" data-share="${k}" href="${esc(shareHref(k, '', ''))}"${k === 'email' ? '' : ' target="_blank" rel="noopener noreferrer"'} aria-label="${label}">${inner}</a>`;
  }).join('');
  return items + (canvas || off.has('copy') ? '' : '<span class="fe-share-said" role="status"></span>');
}

// The page script (page.html, Export HTML): the page's own address and title in every link, Copy link and Share.
export function bindShareBar(doc, hrefOf) {
  const win = doc.defaultView;
  if (win.__shareBar) return;
  win.__shareBar = true;
  const page = win.location.href.replace(/#.*$/, ''), title = doc.title;
  for (const a of doc.querySelectorAll('a.fe-share[data-share]:not([aria-disabled])')) a.href = hrefOf(a.dataset.share, page, title);
  if (typeof win.navigator.share === 'function') for (const n of doc.querySelectorAll('button.fe-share[data-share="native"]')) n.hidden = false;
  const put = (text) => {
    if (win.navigator.clipboard?.writeText) return win.navigator.clipboard.writeText(text);
    const t = doc.createElement('textarea');
    t.value = text; t.setAttribute('readonly', ''); t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
    doc.body.append(t); t.select();
    let ok = false;
    try { ok = doc.execCommand('copy'); } catch { ok = false; }
    t.remove();
    return ok ? Promise.resolve() : Promise.reject(new Error('copy refused'));
  };
  doc.addEventListener('click', (e) => {
    const b = e.target.closest?.('button.fe-share[data-share]');
    if (!b) return;
    if (b.dataset.share === 'native') { win.navigator.share?.({ title, url: page }).catch(() => {}); return; }
    const said = b.closest('nav')?.querySelector('.fe-share-said');
    put(page).then(() => {
      if (!said) return;
      said.textContent = 'Link copied';
      win.clearTimeout(said.__t);
      said.__t = win.setTimeout(() => { said.textContent = ''; }, 2000);
    }, () => {});
  });
}

export const SOCIAL_SHARE_SCRIPT = `(${bindShareBar})(document, ${shareHref});`;
