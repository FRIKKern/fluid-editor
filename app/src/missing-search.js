// Page Not Found's help (ours, as helpful not-found pages do; not read on the oracle). Above the list of pages it offers
// 'Did you mean About?', linking the one to three site pages whose names are closest to the missing address: by letters
// typed wrong, swapped or missing (editDistance) or by a word in common. Under it a Search the site box looks through the
// site's pages' words as the published Search Field's page list does (any case, inside words), listing each matching page
// with its first matching words; Enter opens the first. The address's words prefill the box ('/opening-hours' fills
// opening hours) and their matches are drawn already. Every page's row is in the markup, shown or hidden by the box's
// inline handler, so page.html's link rewriting at draw reaches them all and an exported 404.html needs no script file.
// The box is no wider than the page's column (max-width, its padding inside), so with 200 % text on a phone it drops under
// its label inside the window (scout 17: 19 to 365 in 320, size 20 at 32 px).
import { demoModel } from './demo.js';
import { fileName } from './page-file.js';
import { escapeHtml } from './render.js';
import { editDistance } from './search-suggest.js';
import { bindMissingRoute, routeName, wordsOf } from './missing-route.js';
import { PAGE as ABOUT } from './pages/about.js';
import { PAGE as CONTACT } from './pages/contact.js';
import { PAGE as HOME } from './pages/home.js';
import { PAGE as SERVICES } from './pages/services.js';

const IMPORTED = { about: ABOUT, contact: CONTACT, home: HOME, services: SERVICES };

// A page's link: the single file's #/route (routes; '#/' the first page), the exported .html file (files), else page.html's
// address. The archive can supply its own route for each page.
export const missingHref = ({ name, title }, files, routes = false) => (routes ? `#/${name ? fileName(title, 'html').replace(/\.html$/, '') : ''}`
  : typeof files === 'function' ? files({ name, title }) : files ? fileName(title, 'html') : name ? `/${name}` : 'page.html');

// Letters typed wrong, missing, extra or two swapped, each one step (search-suggest.js keeps it for the Search Field too).
export { editDistance };

// The missing address as words: '/opening-hours' is 'opening hours'; '' when it holds none ('/12', '/-') (missing-route.js).
export { wordsOf };

// How far the address is from a page: its whole name or title, or 0.5 for a word in common (or one letter off a long one).
// The whole name is measured only when its letters number within the limit of the address's (the distance is at least the
// difference). A word in common is found without trying every pair: equal words through a Set, words one step apart
// (editDistance 1: one letter wrong, missing, extra or two swapped) by hashes of each word with one letter left out or
// two swapped, each hit checked letter by letter. The single file's script holds this text, so all it uses is inside it.
function farness(said, page) {
  const names = [page.name, page.title].filter(Boolean).map((n) => wordsOf(n)).filter(Boolean);
  const size = (s) => [...s.normalize()].length;
  // Two words (code point lists) exactly one step apart, in one walk.
  const one = (a, b) => {
    if (a.length < b.length) [a, b] = [b, a];
    if (a.length - b.length > 1) return false;
    let i = 0, e = 0;
    while (i < b.length && a[i] === b[i]) i++;
    while (e < b.length - i && a[a.length - 1 - e] === b[b.length - 1 - e]) e++;
    if (a.length > b.length) return i + e >= b.length;
    const gap = b.length - i - e;
    return gap === 1 || (gap === 2 && a[i] === b[i + 1] && a[i + 1] === b[i]);
  };
  const M1 = 67108859, M2 = 67108837, B1 = 1114129, B2 = 1114171;
  // A word's hashes: whole, with letter i left out (del), with letters i and i + 1 swapped (swap).
  const hashes = (c) => {
    const n = c.length, h1 = [0], h2 = [0], p1 = [1], p2 = [1];
    for (let i = 0; i < n; i++) {
      h1.push((h1[i] * B1 + c[i]) % M1); h2.push((h2[i] * B2 + c[i]) % M2);
      p1.push((p1[i] * B1) % M1); p2.push((p2[i] * B2) % M2);
    }
    const tail = (h, p, m, i) => (h[n] - (h[i] * p[n - i]) % m + m) % m;
    const del = (i) => `${n - 1}:${((h1[i] * p1[n - 1 - i]) % M1 + tail(h1, p1, M1, i + 1)) % M1},${((h2[i] * p2[n - 1 - i]) % M2 + tail(h2, p2, M2, i + 1)) % M2}`;
    const swap = (i) => {
      const d = c[i + 1] - c[i];
      const s1 = (h1[n] + (d * p1[n - 1 - i]) % M1 - (d * p1[n - 2 - i]) % M1 + 2 * M1) % M1;
      const s2 = (h2[n] + (d * p2[n - 1 - i]) % M2 - (d * p2[n - 2 - i]) % M2 + 2 * M2) % M2;
      return `${n}:${s1},${s2}`;
    };
    return { whole: `${n}:${h1[n]},${h2[n]}`, del, swap, n };
  };
  // Is any word of ws equal to, or (both 5 or more long) one step from, a word of ps (each word at least 3 long)?
  const near = (ws, ps) => {
    const exact = new Set(ps);
    if (ws.some((w) => w.length >= 3 && exact.has(w))) return true;
    const ids = new Map(), words = [];
    const list = (xs) => {
      const out = new Map();
      for (const x of xs) {
        if (x.length < 5) continue;
        const k = x.normalize();
        if (!ids.has(k)) { ids.set(k, words.length); words.push([...k].map((ch) => ch.codePointAt(0))); }
        out.set(ids.get(k), true);
      }
      return [...out.keys()];
    };
    const mine = list(ws), theirs = list(ps);
    if (!mine.length || !theirs.length) return false;
    const whole = new Map(), less = new Map(), same = new Map();
    const put = (map, key, id) => { const at = map.get(key); if (!at) map.set(key, [id]); else if (at.length < 2 && at[0] !== id) at.push(id); };
    for (const id of theirs) {
      const h = hashes(words[id]);
      put(whole, h.whole, id);
      for (let i = 0; i < h.n; i++) { const k = h.del(i); put(less, k, id); put(same, `${i}|${k}`, id); }
    }
    const hit = (map, key, id) => (map.get(key) || []).some((o) => o !== id && one(words[id], words[o]));
    for (const id of mine) {
      const h = hashes(words[id]), c = words[id];
      if (hit(less, h.whole, id)) return true;
      for (let i = 0; i < h.n; i++) {
        const k = h.del(i);
        if (hit(whole, k, id) || hit(same, `${i}|${k}`, id)) return true;
        if (i + 1 < h.n && c[i] !== c[i + 1] && hit(whole, h.swap(i), id)) return true;
      }
    }
    return false;
  };
  let best = Infinity;
  const mine = size(said);
  for (const n of names) {
    const most = Math.max(1, Math.floor(Math.max(said.length, n.length) / 3));
    if (Math.abs(mine - size(n)) <= most) {
      const d = editDistance(said, n);
      if (d <= most) best = Math.min(best, d);
    }
    if (best > 0.5 && near(said.split(' '), n.split(' '))) best = 0.5;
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
// would rewrite them inside the row's data). A tag (< then at least one character up to the next >) becomes a space, in one
// walk that stops once no > is left: /<[^>]+>/g ran from every < with no > after it to the text's end.
const untag = (s) => {
  let out = '', i = 0, from = 0;
  for (;;) {
    const lt = s.indexOf('<', from), gt = lt < 0 ? -1 : s.indexOf('>', lt + 1);
    if (gt < 0) return out + s.slice(i);
    if (gt === lt + 1) { from = gt; continue; }
    out += `${s.slice(i, lt)} `;
    i = from = gt + 1;
  }
};
const plain = (h) => untag(String(h ?? '')).replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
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

// The single file's script after the box (missing-route.js): one template, its helpers written in as their own text.
const ROUTE_SCRIPT = () => `(function () {\n${editDistance}\n${wordsOf}\n${farness}\n${nearPages}\n${routeName}\n(${bindMissingRoute})(document, window, document.currentScript, nearPages, routeName);\n})();`;

// pages: [{ name, title }] (sitePages); a page's words are its imported model's (the demo's for the demo). routes: Export
// Site's single file, whose links are #/routes and whose box and Did you mean (there, hidden, to be filled) are filled from
// the address as the page shows (missing-route.js).
export function missingSearchHtml(name, pages, files = false, { routes = false } = {}) {
  const near = routes ? [] : nearPages(name, pages).map((n) => pages.find((p) => p.name === n));
  const link = (p, cls) => `<a class="${cls}" href="${escapeHtml(missingHref(p, files, routes))}">${escapeHtml(p.title)}</a>`;
  const said = routes ? '<p class="fe-missing-near" style="white-space:pre-wrap;display:none;"></p>' : near.length ? `<p class="fe-missing-near" style="white-space:pre-wrap;">Did you mean ${near.map((p, k) => `${k ? (k === near.length - 1 ? ' or ' : ', ') : ''}${link(p, 'fe-missing-near-link')}`).join('')}?</p>` : '';
  const q = routes ? '' : wordsOf(name);
  const rows = (pages || []).map((p) => {
    const text = pageWords(p.name ? IMPORTED[p.name] : demoModel()), shown = firstWords(text, q);
    return `<li class="fe-missing-hit" data-words="${escapeHtml(text)}"${shown ? '' : ' style="display:none"'}>${link(p, 'fe-missing-hit-link')}<span>${shown ? escapeHtml(` ${shown}`) : ''}</span></li>`;
  }).join('');
  return `${said}<form class="fe-missing-search" role="search" onsubmit="${escapeHtml(SUBMIT_JS)}"><label>Search the site <input type="search" name="q" value="${escapeHtml(q)}" autocomplete="off" style="font:inherit;padding:4px 8px;max-width:100%;box-sizing:border-box;" oninput="${escapeHtml(INPUT_JS)}"></label><ul style="list-style:none;padding:0;">${rows}</ul></form>${routes ? `<script>${ROUTE_SCRIPT()}</script>` : ''}`;
}
