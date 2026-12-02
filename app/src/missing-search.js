// Page Not Found's help (ours, as helpful not-found pages do; not read on the oracle). Above the list of pages it offers
// 'Did you mean About?', linking the one to three site pages whose names are closest to the missing address: by letters
// typed wrong, swapped or missing (editDistance) or by a word in common. Under it a Search the site box looks through the
// site's pages' words as the published Search Field's page list does (any case, inside words), listing each matching page
// with its first matching words; Enter opens the first. The address's words prefill the box ('/opening-hours' fills
// opening hours) and their matches are drawn already. Every page's row is in the markup, shown or hidden by the box's
// inline handler, so page.html's link rewriting at draw reaches them all and an exported 404.html needs no script file.
import { demoModel } from './demo.js';
import { fileName } from './page-file.js';
import { escapeHtml } from './render.js';
import { editDistance } from './search-suggest.js';
import { PAGE as ABOUT } from './pages/about.js';
import { PAGE as CONTACT } from './pages/contact.js';
import { PAGE as HOME } from './pages/home.js';
import { PAGE as SERVICES } from './pages/services.js';

const IMPORTED = { about: ABOUT, contact: CONTACT, home: HOME, services: SERVICES };

// A page's link: the exported .html file (files), else page.html's address.
export const missingHref = ({ name, title }, files) => (files ? fileName(title, 'html') : name ? `/${name}` : 'page.html');

// Letters typed wrong, missing, extra or two swapped, each one step (search-suggest.js keeps it for the Search Field too).
export { editDistance };

// The missing address as words: '/opening-hours' is 'opening hours'; '' when it holds none ('/12', '/-').
export function wordsOf(address) {
  let s = String(address ?? '');
  try { s = decodeURIComponent(s); } catch {}
  s = s.toLowerCase().replace(/[?#].*$/, '').replace(/\.html?$/, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  return s.split(' ').filter((w) => /\p{L}/u.test(w)).join(' ');
}

// How far the address is from a page: its whole name or title, or 0.5 for a word in common (or one letter off a long one).
export function farness(said, page) {
  const names = [page.name, page.title].filter(Boolean).map((n) => wordsOf(n)).filter(Boolean);
  let best = Infinity;
  for (const n of names) {
    const d = editDistance(said, n);
    if (d <= Math.max(1, Math.floor(Math.max(said.length, n.length) / 3))) best = Math.min(best, d);
    for (const w of said.split(' ')) for (const p of n.split(' ')) {
      if (w.length >= 3 && (w === p || (Math.min(w.length, p.length) >= 5 && editDistance(w, p) === 1))) best = Math.min(best, 0.5);
    }
  }
  return best;
}

// The names of the one to three pages closest to the address, closest first; none when every page is too far.
export function nearPages(name, pages) {
  const said = wordsOf(name);
  if (!said) return [];
  return (pages || []).filter((p) => p?.name).map((p, k) => ({ name: p.name, k, d: farness(said, p) }))
    .filter((r) => r.d !== Infinity).sort((a, b) => a.d - b.d || a.k - b.k).slice(0, 3).map((r) => r.name);
}

// A page's words as a visitor reads them: its Text blocks and Buttons, one line, addresses left out (the email guard
// would rewrite them inside the row's data).
const plain = (h) => String(h ?? '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
  .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
export function pageWords(model) {
  const out = [];
  const walk = (b) => {
    if (b?.type === 'text') out.push(plain(b.html));
    else if (b?.type === 'button' && b.label) out.push(String(b.label));
    for (const c of b?.children || []) walk(c);
  };
  for (const s of model?.sections || []) for (const b of s.blocks || []) walk(b);
  return out.join(' ').split(/\s+/).filter((w) => w && !w.includes('@')).join(' ').slice(0, 4000);
}

// The words round the first place the needle stands, '…' where cut; '' when it is not there.
export function firstWords(text, needle) {
  const i = needle ? text.toLowerCase().indexOf(needle) : -1;
  if (i === -1) return '';
  const a = Math.max(0, i - 24), e = Math.min(text.length, i + needle.length + 36);
  return `${a ? '…' : ''}${text.slice(a, e)}${e === text.length ? '' : '…'}`;
}

// The box's handlers: typing shows each row whose words hold the typed words, with its first matching words; Enter opens
// the first row shown. No < or > in them: the email guard splits tags on those.
const INPUT_JS = "var q=this.value.trim().toLowerCase();this.form.querySelectorAll('.fe-missing-hit').forEach(function(li){var t=li.getAttribute('data-words'),i=q?t.toLowerCase().indexOf(q):-1,a=Math.max(0,i-24),e=Math.min(t.length,i+q.length+36);li.style.display=i==-1?'none':'';li.lastChild.textContent=i==-1?'':' '+(a?'…':'')+t.slice(a,e)+(e==t.length?'':'…')})";
const SUBMIT_JS = "event.preventDefault();var h=[].find.call(this.querySelectorAll('.fe-missing-hit'),function(li){return li.style.display!='none'});if(h)location.href=h.querySelector('a').href";

// The box's form resets to the address in Export Site's single file (missing-route.js showRoute, which the file's script
// sets): the route the visitor typed fills it and its 'Did you mean'. No < or > in it either.
const RESET_JS = "event.preventDefault();if(window.__feMissingRoute)window.__feMissingRoute(this)";

// pages: [{ name, title }] (sitePages); a page's words are its imported model's (the demo's for the demo). routes: Export
// Site's single file, whose Page Not Found is written once from no address: the links are its #/pages (the first page #/),
// each row names its page, and the 'Did you mean' line and the box are filled in the file from the #/route (missing-route.js).
export function missingSearchHtml(name, pages, files = false, { routes = false } = {}) {
  const near = nearPages(name, pages).map((n) => pages.find((p) => p.name === n));
  const href = (p) => (routes ? `#/${pages.indexOf(p) ? fileName(p.title, 'html').replace(/\.html$/, '') : ''}` : missingHref(p, files));
  const link = (p, cls) => `<a class="${cls}" href="${escapeHtml(href(p))}">${escapeHtml(p.title)}</a>`;
  const said = near.length ? `<p class="fe-missing-near" style="white-space:pre-wrap;">Did you mean ${near.map((p, k) => `${k ? (k === near.length - 1 ? ' or ' : ', ') : ''}${link(p, 'fe-missing-near-link')}`).join('')}?</p>` : '';
  const q = wordsOf(name);
  const rows = (pages || []).map((p) => {
    const text = pageWords(p.name ? IMPORTED[p.name] : demoModel()), shown = firstWords(text, q);
    return `<li class="fe-missing-hit"${routes && p.name ? ` data-name="${escapeHtml(p.name)}"` : ''} data-words="${escapeHtml(text)}"${shown ? '' : ' style="display:none"'}>${link(p, 'fe-missing-hit-link')}<span>${shown ? escapeHtml(` ${shown}`) : ''}</span></li>`;
  }).join('');
  return `${said}<form class="fe-missing-search" role="search" onsubmit="${escapeHtml(SUBMIT_JS)}"${routes ? ` onreset="${escapeHtml(RESET_JS)}"` : ''}><label>Search the site <input type="search" name="q" value="${escapeHtml(q)}" autocomplete="off" style="font:inherit;padding:4px 8px;" oninput="${escapeHtml(INPUT_JS)}"></label><ul style="list-style:none;padding:0;">${rows}</ul></form>`;
}
