// The Pages menu in the top bar (ours: the oracle's Pages panel was not read). The chevron beside the page name opens a
// list of the site's pages: Home first, then the demo, then the other imported pages (app/src/pages) by name. The page being edited is
// marked aria-current="page"; a page with a model kept in this browser (keyFor) is tagged Edited. A pick hands the
// page's editor address to go(), which leaves or first asks the Exit question. ArrowUp/ArrowDown go round, Home and End
// take the ends, Enter or a press picks, Escape or a press away closes and Escape gives the focus back to the button.
// New Page follows the pages. Under a 'This page' heading: Page Settings, Duplicate Page and Keep as Starter. Under a
// 'Site' heading, the site's own settings, each opening its dialog: Site Header (header-fixed.js), Announcement Bar
// (announcement-bar.js), Code Injection (code-injection.js), Cookie Banner (cookie-banner.js), Promotional Pop-up
// (promo-popup.js) and Mobile Information Bar (info-bar.js). Each heading names its group for a screen reader
// (role group). New Page and Duplicate Page each ask for a name in a step of their own: a Back button and the step's
// title, a labelled name box and a Create (Duplicate) button; Enter or the button makes it, an empty name is refused
// with a note, and Escape or Back goes back to the list it came from with the focus on the row that opened it. The page
// (blank, or a copy of the one being edited) is kept under its own key in this browser and the editor opens on it.
// Open page file… runs the file picker and gets focus back on cancel. Last, Export… opens the Export dialog.
// Pages made here are listed after the site's, tagged Made here, each with a Remove that asks first (or Delete on its
// row), saying it can't be undone; Tab and the side arrows go between its Remove and Cancel, Escape goes back to the row.
// Removing the page being edited opens the demo with the focus on Pages and a line saying so. A site page has none. A made page is in no site navigation and Export Site leaves it out until it is published
// (the Export dialog's Publish and include, export-dialog.js), so until then its status line reads 'Page · Not Published'
// (pageStatus), where a site page reads the oracle's 'Page · Published' (TOPBAR.json). A
// name that clashes with a listed page gets ' 2' (then ' 3'). With starters (page-starters.js, handed in by the editor),
// New Page first shows a 'Start from' step: Blank, About, Contact, Services and FAQ, each with a line on what it holds,
// so they are not taken for the pages of the same names; Escape or Back there goes back to the pages, on New Page. A
// starter fills the name box with its free name and makes the page from its sections. A made page's Rename (or F2 on
// its row) turns the row into the name box: Enter moves the page to the new name and address (renamePage,
// page-rename.js), Escape goes back, an empty name is refused; then the stored pages still linking to the old address
// are named, with Update links. Keep as Starter asks for a name the same way and keeps the page's sections as one of
// the owner's starters (page-own-starters.js), listed in Start from under 'Yours', each with a Remove that asks first.
// The page name itself is this menu's button (page-rename.js), and This page's Rename Page renames the page being
// edited in a name step: Enter renames it, an empty name or one another listed page has is refused with a note, Escape
// closes the menu with the focus back on the name. A made page moves as its row's Rename moves it, Update links and all;
// a site page keeps its address, so only its title changes, one undo step. Ours, not read on the oracle.
import { keyFor } from './model-key.js';
import { renamePage, linksTo, storedPages, relinkPages } from './page-rename.js';

const SITE_PAGES = ['About', 'Contact', 'Home', 'Services'];
export const DEMO_TITLE = 'How Fluid Engine works';
export const DEMO_SLUG = 'how-fluid-engine-works';
export const sitePages = () => [{ name: null, title: DEMO_TITLE }, ...SITE_PAGES.map((title) => ({ name: title.toLowerCase(), title }))];
export const pageHref = (name) => (name ? `index.html?page=${name}` : 'index.html');
// A page made here (New Page, Duplicate Page) opens with the focus on its name, the Pages button, rather than on <body>: its
// name is kept in session storage until the editor opens on it (takeMadeFocus, at boot). Any other opening clears it.
const MADE_FOCUS = 'fluid-editor:made-focus';
export const markMadeFocus = (name, store = globalThis.sessionStorage) => { try { store.setItem(MADE_FOCUS, name); } catch {} };
export const takeMadeFocus = (name, store = globalThis.sessionStorage) => { try { const kept = store.getItem(MADE_FOCUS); store.removeItem(MADE_FOCUS); return !!name && kept === name; } catch { return false; } };
// Removing the page being edited opens the demo (scout 10's slice 12: it opened with the focus on <body> and no words):
// the removed page's title is kept in session storage until the editor opens, and bindPageList then says 'Removed <title>'
// in a line at the window's foot, with the focus on the Pages button. Any other opening clears it.
const REMOVED = 'fluid-editor:removed-page';
export const markRemoved = (title, store = globalThis.sessionStorage) => { try { store.setItem(REMOVED, title); } catch {} };
export const takeRemoved = (store = globalThis.sessionStorage) => { try { const kept = store.getItem(REMOVED); store.removeItem(REMOVED); return kept || ''; } catch { return ''; } };
export const removedWords = (title) => `Removed ${title}. The demo page is open.`;
// Removing a made page that isn't open (scout 11's slice 4: the row went with no word, and the focus jumped to Home): the
// list stays open with the focus on the row that took its place (the next made page, or New Page), and the same line says
// 'Removed <title>.' politely.
export const removedHereWords = (title) => `Removed ${title}.`;
// A made page or a starter is deleted at once and has no Undo, so the question says so.
export const NO_UNDO = 'This can\'t be undone.';
export const isEdited = (name, store = globalThis.localStorage) => { try { return store.getItem(keyFor(name)) != null; } catch { return false; } };

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// The pages made here, kept in this browser as [{ name, title }]; the page itself is under keyFor(name).
const MADE_KEY = 'fluid-editor:pages:v1';
export const madePages = (store = globalThis.localStorage) => {
  try { const a = JSON.parse(store.getItem(MADE_KEY) || '[]'); return Array.isArray(a) ? a.filter((p) => p && p.name && keyFor(p.name) && typeof p.title === 'string') : []; } catch { return []; }
};
export const keepMade = (pages, store) => { try { store.setItem(MADE_KEY, JSON.stringify(pages)); return true; } catch { return false; } };
function listedPages(made) {
  const pages = new Map(sitePages().map((p) => [p.name, p]));
  for (const page of made) if (!pages.has(page.name)) pages.set(page.name, { ...page, made: true });
  return [...pages.values()];
}
// Older storage could have a made page on the demo's route. Keep that page's address and give the demo a free route.
export function pageRoutes(store) {
  const pages = listedPages(madePages(store)), names = new Set(pages.map((p) => p.name));
  let demo = DEMO_SLUG;
  for (let n = 2; names.has(demo); n++) demo = `${DEMO_SLUG}-${n}`;
  return pages.map((p) => ({ ...p, slug: p.name ?? demo }));
}
export const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'page';
// The title as typed, else with ' 2', ' 3'... until neither it nor its address clashes with a listed or stored page.
//
// Each title tried was checked against every listed page (pages.some, each page's title lower-cased and the title's
// address worked out again), so naming a page after k listed pages of the same name ('Untitled', 'Untitled 2' ...)
// tried k + 1 titles against k pages: k * k checks, about 0.85 s at 4,000 such pages and 3.4 s at 8,000 (in Node;
// 4 ms now).
// Now every listed page's lower-cased title and address go into a table once, and each title tried is looked up there,
// while that cannot differ from main's checks: the checks run none of the page's code, and stored, the one call that
// can, is made exactly as before (the same names, in the same order); after each stored call that says taken, the
// table is made again from the pages as they then stand.
//
// The kit is made at the first call, never at load. At load the module only reads globalThis.Object, .Reflect and
// .Function.prototype and their getOwnPropertyDescriptor, hasOwn, getPrototypeOf, setPrototypeOf, apply and toString,
// calling nothing. At the first call it first tries the helpers by what they do, on objects of its own with no
// prototype, so no look-alike of another name (Reflect.has or Reflect's getOwnPropertyDescriptor, Function.prototype.apply)
// meets anything of the page's. Then toString is tried on an arrow function of its own whose prototype it has taken
// away: only Function.prototype.toString gives back its source, and any other built-in in its place (String.prototype.trim,
// Object's or Error's toString, an Iterator method) can reach nothing there but the arrow's own name and length, so a
// Symbol.toPrimitive, toString or next getter on Function.prototype or Object.prototype never runs; toString must also
// throw for an object with no prototype, for ' a ' and for 1. Only then is toString called on any other function, and
// only on one whose prototype is Function.prototype and that has no toString of its own. Each helper must then still
// sit, as data, where it was read (globalThis, Object, Reflect and Function.prototype the same by a plain read too), so
// one that puts itself back once called shows itself, and read as native. Then each built-in the checks would meet
// must be found as data where it lives, the same by a plain read, a function of Function.prototype, read as native, and give
// the right answer on a target with no prototype: Array.isArray, Array.prototype.some (Iterator.prototype.some has the
// same name and throws there), String.prototype.toLowerCase and replace, Symbol.replace and RegExp.prototype's
// [Symbol.replace], exec and its flag getters (hasIndices and unicodeSets, where this engine has none, must be on
// neither RegExp.prototype nor Object.prototype). At each call (and each table made again) they must still be there,
// pages a plain array of this realm with no own some, every entry its own data, an object with title (a string) and
// name both its own data, and the typed title a string. Anything odd, or a throw, and the call goes main's way from that
// title on, so every stored call, read, thrown error and name given is the same; only the checks skipped are gone. The
// names Array, String, Object, RegExp, Symbol and the rest are never looked up after load (the intrinsics come from [],
// '' and a regular expression), so a lexical let of one of them changes nothing.
//
// What this cannot see: a built-in swapped before then for one that lies, or whose source is made to read as native;
// a Proxy as pages or as a page (its traps are run by the kit's reads); and a getter put on globalThis.Object,
// globalThis.Reflect, globalThis.Function, Function.prototype or the six helpers before this module loads (read once,
// at load). And at the first call the saved helpers (getOwnPropertyDescriptor, getPrototypeOf, setPrototypeOf, hasOwn,
// Reflect.apply and toString) are each called to try them before any is trusted, so a helper swapped before load, even
// an honest logging wrapper, sees those calls (the kit then finds it odd and the call goes main's way); and a built-in
// that works later, such as Array.fromAsync, put in a helper's place before load can still leave a promise that, when
// it settles after the call, reads a then or is rejected.
const GLOBAL = globalThis, OBJECT = GLOBAL.Object, REFLECT = GLOBAL.Reflect, FN_PROTO = GLOBAL.Function?.prototype;
const GOPD = OBJECT?.getOwnPropertyDescriptor, HAS_OWN = OBJECT?.hasOwn, PROTO_OF = OBJECT?.getPrototypeOf, SET_PROTO = OBJECT?.setPrototypeOf;
const APPLY = REFLECT?.apply, SOURCE = FN_PROTO?.toString;
// The flag getters RegExp.prototype[Symbol.replace] reads; the last two only where this engine has them.
const FLAGS = ['flags', 'global', 'ignoreCase', 'multiline', 'dotAll', 'unicode', 'sticky', 'hasIndices', 'unicodeSets'];
let freeKit; // undefined until freeName's first call, null when anything is odd
const bareSource = (s) => {
  if (typeof s !== 'string') return '';
  let out = '';
  for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
  return out;
};
function makeFreeKit() {
  try {
    if (typeof GOPD !== 'function' || typeof HAS_OWN !== 'function' || typeof PROTO_OF !== 'function' || typeof SET_PROTO !== 'function'
      || typeof APPLY !== 'function' || typeof SOURCE !== 'function') return null;
    // The helpers by what they do, every argument an object or function of the kit's own with no prototype, so nothing
    // in a helper's place (String, JSON.stringify, Object.defineProperty, Reflect.get, an Iterator method ...) can reach
    // a getter of the page's. getPrototypeOf first, then setPrototypeOf (Reflect.get and the rest of two arguments
    // throw on a key with no prototype, or change nothing), then Reflect.apply on a function and an argument list with
    // no prototype (it gives back this; Function.prototype.apply, called so, throws), then hasOwn (it says no for a key
    // only inherited, Reflect.has says yes) and getOwnPropertyDescriptor (a descriptor of its own value).
    const none = { __proto__: null }, under = { __proto__: { __proto__: null, a: 1 } }, mine = { __proto__: null };
    if (PROTO_OF({ __proto__: none }) !== none || PROTO_OF(mine) !== null) return null;
    SET_PROTO(mine, none);
    if (PROTO_OF(mine) !== none) return null;
    const self = function self() { return this; };
    SET_PROTO(self, null);
    if (PROTO_OF(self) !== null || APPLY(self, 5, { __proto__: null, length: 0 }) !== 5) return null;
    if (HAS_OWN({ __proto__: null, a: 1 }, 'a') !== true || HAS_OWN(under, 'a') !== false || HAS_OWN(none, 'a') !== false) return null;
    const seven = GOPD({ __proto__: null, a: 7 }, 'a');
    if (seven === null || typeof seven !== 'object' || !HAS_OWN(seven, 'value') || seven.value !== 7 || GOPD(under, 'a') !== undefined
      || APPLY(GOPD, undefined, [1, 'x']) !== undefined) return null; // Reflect's throws for a primitive
    // toString on an arrow of its own with no prototype: only Function.prototype.toString gives back '() => {}', and
    // nothing in its place can reach past the arrow's own name and length.
    const probe = () => {};
    SET_PROTO(probe, null);
    if (PROTO_OF(probe) !== null || APPLY(SOURCE, probe, []) !== '() => {}') return null;
    const throws = (x) => { try { APPLY(SOURCE, x, []); } catch { return true; } return false; };
    if (!throws({ __proto__: null }) || !throws(' a ') || !throws(1)) return null;
    // From here toString is called only on a function of Function.prototype with no toString of its own.
    const isFn = (f) => typeof f === 'function' && PROTO_OF(f) === FN_PROTO && !HAS_OWN(f, 'toString');
    const text = (f) => (isFn(f) ? bareSource(APPLY(SOURCE, f, [])) : '');
    // o[k] as data, the same by a plain read, a function of Function.prototype, its source native and named name.
    const data = (o, k) => { const d = GOPD(o, k); return d !== undefined && HAS_OWN(d, 'value') ? d.value : undefined; };
    const native = (o, k, name) => {
      const f = data(o, k);
      return isFn(f) && o[k] === f && text(f) === `function${name}(){[nativecode]}` ? f : null;
    };
    const getter = (o, k) => {
      const d = GOPD(o, k);
      if (d === undefined || HAS_OWN(d, 'value') || !HAS_OWN(d, 'get')) return null;
      const f = d.get, s = text(f);
      return s === `functionget${k}(){[nativecode]}` || s === `function${k}(){[nativecode]}` ? f : null;
    };
    // Each helper still where it was read, as data, and the same by a plain read: one that put itself back shows here.
    const same = (o, k, v) => data(o, k) === v && o[k] === v;
    if (!same(GLOBAL, 'globalThis', GLOBAL) || !same(GLOBAL, 'Object', OBJECT) || !same(GLOBAL, 'Reflect', REFLECT)
      || !same(data(GLOBAL, 'Function'), 'prototype', FN_PROTO)) return null;
    if (native(FN_PROTO, 'toString', 'toString') !== SOURCE || native(OBJECT, 'getOwnPropertyDescriptor', 'getOwnPropertyDescriptor') !== GOPD
      || native(OBJECT, 'hasOwn', 'hasOwn') !== HAS_OWN || native(OBJECT, 'getPrototypeOf', 'getPrototypeOf') !== PROTO_OF
      || native(OBJECT, 'setPrototypeOf', 'setPrototypeOf') !== SET_PROTO || native(REFLECT, 'apply', 'apply') !== APPLY) return null;
    // The intrinsics, from literals: no global name is asked.
    const OP = PROTO_OF({}), AP = PROTO_OF([]), SP = PROTO_OF(''), RXP = PROTO_OF(/a/g);
    if (PROTO_OF(OP) !== null || PROTO_OF(FN_PROTO) !== OP || PROTO_OF(AP) !== OP || PROTO_OF(SP) !== OP || PROTO_OF(RXP) !== OP) return null;
    const isArray = native(data(GLOBAL, 'Array'), 'isArray', 'isArray');
    if (!isArray || isArray([]) !== true || isArray({ __proto__: null, length: 0 }) !== false) return null;
    // Array.prototype.some on an array-like with no prototype (Iterator.prototype.some throws there).
    const some = native(AP, 'some', 'some'), like = { __proto__: null, length: 2, 0: 1, 1: 5 };
    if (!some || APPLY(some, like, [(x) => x === 5]) !== true || APPLY(some, like, [(x) => x === 7]) !== false) return null;
    const lower = native(SP, 'toLowerCase', 'toLowerCase'), replace = native(SP, 'replace', 'replace');
    if (!lower || APPLY(lower, 'AbC', []) !== 'abc' || !replace || APPLY(replace, 'xundefinedy', [undefined, '-']) !== 'x-y') return null;
    const symbolReplace = data(native(GLOBAL, 'Symbol', 'Symbol'), 'replace');
    if (typeof symbolReplace !== 'symbol') return null;
    const rxReplace = native(RXP, symbolReplace, '[Symbol.replace]'), exec = native(RXP, 'exec', 'exec');
    if (!rxReplace || !exec) return null;
    // Kept in objects with no prototype and read by index, so no array method or iterator is ever asked.
    const flags = { __proto__: null };
    for (let i = 0; i < 9; i++) {
      const k = FLAGS[i], g = getter(RXP, k);
      if (g) flags[k] = g;
      else if (i < 7 || GOPD(RXP, k) !== undefined || GOPD(OP, k) !== undefined) return null;
      else flags[k] = null; // must stay on neither
    }
    const kept = [AP, 'some', some, SP, 'toLowerCase', lower, SP, 'replace', replace, RXP, symbolReplace, rxReplace, RXP, 'exec', exec];
    const ready = () => {
      for (let i = 0; i < 15; i += 3) if (data(kept[i], kept[i + 1]) !== kept[i + 2]) return false;
      for (let i = 0; i < 9; i++) {
        const k = FLAGS[i], g = flags[k], d = GOPD(RXP, k);
        if (g === null ? d !== undefined || GOPD(OP, k) !== undefined : d === undefined || HAS_OWN(d, 'value') || !HAS_OWN(d, 'get') || d.get !== g) return false;
      }
      return PROTO_OF(AP) === OP && PROTO_OF(SP) === OP && PROTO_OF(RXP) === OP && PROTO_OF(OP) === null;
    };
    return {
      lower: (s) => APPLY(lower, s, []),
      // The listed titles (lower case) and addresses as main's checks read them, or null when they could differ.
      table: (pages) => {
        if (!ready() || !isArray(pages) || PROTO_OF(pages) !== AP || GOPD(pages, 'some') !== undefined) return null;
        const n = data(pages, 'length'), titles = { __proto__: null }, names = { __proto__: null };
        if (typeof n !== 'number') return null;
        for (let i = 0; i < n; i++) {
          const d = GOPD(pages, i);
          if (d === undefined || !HAS_OWN(d, 'value')) return null;
          const p = d.value;
          if (p === null || typeof p !== 'object') return null;
          const t = GOPD(p, 'title'), m = GOPD(p, 'name');
          if (t === undefined || !HAS_OWN(t, 'value') || typeof t.value !== 'string' || m === undefined || !HAS_OWN(m, 'value')) return null;
          titles[APPLY(lower, t.value, [])] = true;
          const name = m.value ?? DEMO_SLUG;
          if (typeof name === 'string') names[name] = true; // any other name is never === an address
        }
        return { titles, names };
      },
    };
  } catch { return null; }
}
// freeName's table of pages, or null for main's way.
const freeTable = (pages) => {
  if (freeKit === undefined) freeKit = makeFreeKit();
  if (!freeKit) return null;
  try { return freeKit.table(pages); } catch { return null; }
};
export const freeName = (typed, pages, stored = () => false) => {
  const base = typed.trim(), taken = (t) => pages.some((p) => p.title.toLowerCase() === t.toLowerCase() || (p.name ?? DEMO_SLUG) === slug(t)) || stored(slug(t));
  let title = base, table = typeof base === 'string' ? freeTable(pages) : null;
  for (let n = 2; ; n++) {
    if (table) {
      if (table.titles[freeKit.lower(title)] !== true && table.names[slug(title)] !== true) {
        if (!stored(slug(title))) break;
        table = freeTable(pages); // stored ran: the pages and built-ins are read again
      }
    } else if (!taken(title)) break;
    title = `${base} ${n}`;
  }
  return { name: slug(title), title };
};
// Keeps the model as a new page named after the title; null when the browser would not keep it.
export const makePage = (typed, model, store = globalThis.localStorage) => {
  const made = madePages(store), page = freeName(typed, [...sitePages(), ...made], (n) => isEdited(n, store));
  try { store.setItem(keyFor(page.name), JSON.stringify({ ...model, title: page.title })); } catch { return null; }
  if (keepMade([...made, page], store)) return page;
  try { store.removeItem(keyFor(page.name)); } catch {}
  return null;
};
// The listed page other than current whose title is the typed one (any case), or, for a made page, whose address it
// would take; null when the name is free.
export const nameTaken = (typed, current, store = globalThis.localStorage) => {
  const t = String(typed ?? '').trim().toLowerCase(), moves = isMade(current, store);
  return [...sitePages(), ...madePages(store)].find((p) => (p.name ?? null) !== (current ?? null) && (p.title.trim().toLowerCase() === t || (moves && p.name === slug(t)))) || null;
};
// Rename Page's and Page Settings' words for a name another listed page has (nameTaken).
export const takenNote = (taken) => `There is already a page called ${taken.title}`;
export const removePage = (name, store = globalThis.localStorage) => {
  keepMade(madePages(store).filter((p) => p.name !== name), store);
  try { store.removeItem(keyFor(name)); store.removeItem(`${keyFor(name)}:draft`); } catch {}
};

// A made page is in no navigation and Export Site leaves it out until it is published: its status says so. A site page
// keeps the oracle's.
export const isMade = (name, store) => !!name && madePages(store).some((p) => p.name === name);
export const isPublished = (name, store) => madePages(store).some((p) => p.name === name && p.published === true);
export const pageStatus = (name, store) => (isMade(name, store) && !isPublished(name, store) ? 'Page · Not Published' : 'Page · Published');
// The made pages not yet published, as pageRoutes gives them: [{ name, title, slug, made }].
export const unpublishedPages = (store) => pageRoutes(store).filter((p) => p.made && p.published !== true);
// The pages Export Site writes, in the Pages menu's order: the site's, then each made page that is published or named in
// include (the Export dialog's Publish and include, before they are marked). Each as pageRoutes gives it, with its slug.
export const exportPages = (include = [], store) => {
  const extra = new Set(include);
  return pageRoutes(store).filter((p) => !p.made || p.published === true || extra.has(p.name));
};
// Marks the named made pages Published (Export Site takes them from now on); false when the browser would not keep it.
export const publishPages = (names, store = globalThis.localStorage) => {
  const want = new Set(names);
  return keepMade(madePages(store).map((p) => (want.has(p.name) ? { ...p, published: true } : p)), store);
};

const MADE_TAG = (title) => `<span class="pl-side"><span class="pl-edited pl-made">Made here</span><button type="button" tabindex="-1" class="pl-remove" data-rename aria-label="Rename ${esc(title)}">Rename</button><button type="button" tabindex="-1" class="pl-remove" data-remove aria-label="Remove ${esc(title)}">Remove</button></span>`;
const ACT = (attr, label, cls) => `<li role="button" tabindex="-1" class="pl-page ${cls}" ${attr}>${label}</li>`;
// A heading over its rows, the rows a group named by it.
const GROUP = (id, head, rows) => `<li role="none" class="pl-group"><div class="pl-group-head" id="${id}" aria-hidden="true">${head}</div><ul class="pl-group-list" role="group" aria-labelledby="${id}">${rows.join('')}</ul></li>`;
export const PAGE_ROWS = [['data-settings', 'Page Settings', 'pl-settings'], ['data-rename-page', 'Rename Page', 'pl-make'], ['data-copy', 'Duplicate Page', 'pl-make'], ['data-keep-starter', 'Keep as Starter', 'pl-make']];
export const SITE_ROWS = [['data-header-fixed', 'Site Header'], ['data-announce', 'Announcement Bar'], ['data-code', 'Code Injection'], ['data-cookies', 'Cookie Banner'], ['data-promo', 'Promotional Pop-up'], ['data-info', 'Mobile Information Bar']];
// Export… stays last so End reaches it from anywhere in Pages.
export const EXPORT_ROW = ACT('data-export', 'Export…', 'pl-make');
// The menu lists Home first (the oracle's Pages panel was not read, so its order is not ours to copy), then the rest as
// listedPages() gives them; sitePages() keeps its own order, the one Export Site writes the pages in.
const homeFirst = (pages) => [...pages.filter((p) => p.name === 'home'), ...pages.filter((p) => p.name !== 'home')];
export const pageListHtml = (current, edited = isEdited, made = madePages()) => homeFirst(listedPages(made)).map(({ name, title, made: m }) => `<li role="option" tabindex="-1" class="pl-page" data-page="${name ?? ''}"${(name ?? null) === (current ?? null) ? ' aria-current="page" aria-selected="true"' : ' aria-selected="false"'}><span class="pl-title">${esc(title)}</span>${m ? MADE_TAG(title) : edited(name) ? '<span class="pl-edited">Edited</span>' : ''}</li>`).join('')
  + ACT('data-new', 'New Page', 'pl-make pl-new')
  + GROUP('pages-head-page', 'This page', PAGE_ROWS.map(([a, t, c]) => ACT(a, t, c)))
  + GROUP('pages-head-site', 'Site', SITE_ROWS.map(([a, t]) => ACT(a, t, 'pl-settings')))
  + ACT('data-open-file', 'Open page file…', 'pl-make')
  + EXPORT_ROW;

// The line after the page being edited was removed: a status (said politely) at the foot of the window, drawn as the
// editor's own 'Removed …' note (undo-toast.js) but by its inline style (ours), inside the window at 320; the focus goes
// to the Pages button unless something took it (its ring is .page-name:focus-visible's). The line goes on the next press,
// or when Pages opens, or after 15 s. Said while the list is still open (a made page that isn't open, removed), it also
// is drawn over the list (its z-index is 70; a phone's list runs to the window's foot and hid the line) and goes on the
// list's next key, so it never covers a row the focus moves to.
function sayRemoved(button, words, { focus = true, list = null } = {}) {
  for (const was of document.querySelectorAll('.pl-removed-note')) was.remove();
  const line = document.createElement('p');
  line.className = 'pl-removed-note';
  line.setAttribute('role', 'status');
  line.style.cssText = `position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:${list ? 71 : 60};box-sizing:border-box;width:max-content;max-width:calc(100vw - 16px);`
    + `margin:0;padding:8px 14px;background:#f2f2f2;border-radius:3px;box-shadow:0 2px 10px rgba(0,0,0,${list ? '.3' : '.15'});${list ? 'border:1px solid #8a8a8a;' : ''}font:13px/1.3 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#0e0e0e;overflow-wrap:anywhere`;
  document.body.append(line);
  let timer = 0;
  const hide = () => { clearTimeout(timer); line.remove(); document.removeEventListener('pointerdown', hide, true); button.removeEventListener('click', hide); list?.removeEventListener('keydown', hide, true); };
  requestAnimationFrame(() => requestAnimationFrame(() => {
    line.textContent = words;
    if (focus && (!document.activeElement || document.activeElement === document.body)) button.focus({ preventScroll: true });
    document.addEventListener('pointerdown', hide, true);
    button.addEventListener('click', hide);
    list?.addEventListener('keydown', hide, true);
    timer = setTimeout(hide, 15000);
  }));
}

// The name step: Back and the step's title, a labelled name box and its button, and a note for a refused name.
export const nameStepHtml = ({ title, field, submit, backLabel }) => `<li class="pl-name-row" role="none"><form class="pl-name-form" novalidate><div class="pl-step-head"><button type="button" class="pl-back" aria-label="${esc(backLabel)}">Back</button><span class="pl-step-title">${esc(title)}</span></div><label class="pl-name-label" for="pages-name-box">${esc(field)}</label><div class="pl-name-line"><input type="text" id="pages-name-box" class="pl-name" maxlength="80" autocomplete="off" spellcheck="false" aria-describedby="pages-name-note"><button type="submit" class="pl-create">${esc(submit)}</button></div><span class="pl-rename-note" id="pages-name-note" role="status"></span></form></li>`;
// Start from's head: Back to the pages and the step's title.
export const START_HEAD = '<li class="pl-step-head pl-start-head" role="none"><button type="button" class="pl-back" data-back-pages aria-label="Back to pages">Back</button><span class="pl-step-title" id="pages-head-start">Start from</span></li>';

export function bindPageList(button, list, { current, go, title, settings, headerFixed, announce, cookies, promo, info, code, blank, copy, starters, openFile, exporter }) {
  const options = () => [...list.querySelectorAll('.pl-page')];
  let away = null; // the address of the page being edited, once it was renamed: closing the list goes there
  const close = (refocus) => {
    if (list.hidden) return;
    list.hidden = true; button.setAttribute('aria-expanded', 'false');
    if (away) { location.assign(away); return; }
    if (refocus) button.focus();
  };
  // The pages use a listbox. Start from and the name step group their controls under the step's name.
  let view = 'pages';
  const show = (v, label, html) => {
    view = v;
    list.setAttribute('role', v === 'pages' ? 'listbox' : 'group');
    list.setAttribute('aria-label', label);
    list.innerHTML = html;
  };
  const open = () => {
    show('pages', 'Pages', pageListHtml(current)); // drawn on each open: Edited follows the latest Save
    list.hidden = false; button.setAttribute('aria-expanded', 'true');
    // The list ends 8 px above the window's bottom wherever it opens (under a stacked bar on a phone it opens lower), so
    // its last rows (Export…) scroll inside it and the page itself never scrolls.
    list.style.maxHeight = `${Math.max(160, Math.floor(innerHeight - list.getBoundingClientRect().top - 8))}px`;
    (list.querySelector('[aria-current="page"]') || options()[0])?.focus();
  };
  // The name step takes the list's place; Enter or its button keeps the page and goes to it, an empty name gets a note,
  // Escape or Back goes back (back(), else the pages with the focus on the row that opened it). Tab and Shift+Tab move
  // between Back, the box and the button, and close the list past either end. Keep as Starter hands its own make (the
  // typed name and the step's note) and words.
  const makeAndGo = (typed, model, note) => { const page = makePage(typed, model()); if (page) { markMadeFocus(page.name); close(false); go(pageHref(page.name)); } else note.textContent = 'This browser would not keep the page'; };
  const ask = (start, model, back, { make = makeAndGo, title = 'New page', field = 'Page name', submit = 'Create', backLabel = 'Back to pages', emptyNote = 'A page needs a name', from = '[data-new]', escape = null } = {}) => {
    show('name', title, nameStepHtml({ title, field, submit, backLabel }));
    const form = list.querySelector('.pl-name-form'), input = form.querySelector('.pl-name'), note = form.querySelector('.pl-rename-note');
    const goBack = () => (back ? back() : redraw(null, from));
    input.value = start; input.focus(); input.select();
    form.querySelector('.pl-back').addEventListener('click', goBack);
    input.addEventListener('input', () => { if (input.hasAttribute('aria-invalid')) { input.removeAttribute('aria-invalid'); note.textContent = ''; } });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      if (input.value.trim()) { make(input.value, model, note); return; }
      note.textContent = emptyNote; input.setAttribute('aria-invalid', 'true'); input.focus();
    });
    form.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); (escape || goBack)(); }
      else if (e.key === 'Tab') { const f = [...form.querySelectorAll('button, input')], at = f.indexOf(document.activeElement); if (e.shiftKey ? at <= 0 : at >= f.length - 1) close(false); }
    });
  };
  // Rename Page: the page being edited takes the typed name (see the head of this file). The same name again just closes.
  const renameHere = (typed, _model, note) => {
    const name = typed.trim(), input = list.querySelector('.pl-name'), taken = nameTaken(name, current);
    if (taken) { note.textContent = takenNote(taken); input.setAttribute('aria-invalid', 'true'); input.focus(); return; }
    if (name === title.read()) { close(true); return; }
    if (!isMade(current)) { title.rename(name); close(true); return; }
    const page = renamePage(current, name);
    if (!page) { note.textContent = 'This browser would not keep the new name'; return; }
    away = pageHref(page.name);
    showLinks(current, page.name);
  };
  const keepAsStarter = (typed, model, note) => { if (starters.keep(typed, model())) close(true); else note.textContent = 'Could not keep the starter'; };
  const askRemove = (row) => {
    const title = row.querySelector('.pl-title')?.textContent || '', name = row.dataset.page;
    const id = name ? ` id="pages-remove-${name}"` : '', description = name ? ` aria-describedby="pages-remove-${name}"` : '';
    const n = name ? linksTo(name, storedPages()).reduce((sum, page) => sum + page.count, 0) : 0;
    const count = name ? `<br><span class="pl-edited">${n === 1 ? '1 link goes here.' : n ? `${n} links go here.` : 'No links go here.'}</span>` : '';
    row.innerHTML = `<span class="pl-title"${id}>Remove ${esc(title)}?${count}<br><span class="pl-edited pl-no-undo">${NO_UNDO}</span></span><span class="pl-side"><button type="button" class="pl-remove" data-remove-yes${description}>Remove</button><button type="button" class="pl-remove" data-remove-no${description}>Cancel</button></span>`;
    row.querySelector('[data-remove-no]').focus();
  };
  // Escape in the question (or its Cancel) goes back to the row, the list open; an owner's starter goes back to Start from.
  const cancelRemove = (row) => (row.dataset.starter ? showStarters(row.dataset.starter) : redraw(row.dataset.page));
  // New Page's starters: Blank as before, or a starter's sections under the blank page's header, named as freeName would.
  // Start from is a step of its own, under its heading; Escape or Back goes back to the pages, on New Page.
  const showStarters = (kind = 'blank') => { show('starters', 'Start from', START_HEAD + starters.list()); (options().find((o) => o.dataset.starter === kind) || options()[0])?.focus(); };
  const pickStarter = (kind, name) => {
    const back = () => showStarters(kind), words = { backLabel: 'Back to Start from' };
    if (kind === 'blank') return ask('', blank, back, words);
    ask(freeName(name, [...sitePages(), ...madePages()], (n) => isEdited(n)).title, () => ({ ...blank(), ...starters.model(kind) }), back, { ...words, title: `New page from ${name}` });
  };
  // Rename: the row holds the name box; Enter moves the page (an empty name stays with a note), Escape goes back.
  const askRename = (row) => {
    const name = row.dataset.page, title = row.querySelector('.pl-title')?.textContent || '';
    row.innerHTML = '<input type="text" class="pl-name" aria-label="Page name" placeholder="Page name" maxlength="80"><span class="pl-rename-note" role="status"></span>';
    const input = row.querySelector('.pl-name');
    input.value = title; input.focus(); input.select();
    input.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); redraw(name); }
      else if (e.key === 'Tab') close(false);
      else if (e.key === 'Enter') {
        e.preventDefault();
        if (!input.value.trim()) { row.querySelector('.pl-rename-note').textContent = 'A page needs a name'; input.setAttribute('aria-invalid', 'true'); return; }
        const page = renamePage(name, input.value);
        if (!page) { row.querySelector('.pl-rename-note').textContent = 'This browser would not keep the new name'; return; }
        if (name === current) away = pageHref(page.name);
        showLinks(name, page.name);
      }
    });
  };
  // After a rename, the stored pages that still link to the old address, with Update links; none: the list as it is now.
  const showLinks = (from, to) => {
    const n = linksTo(from, storedPages()).reduce((a, p) => a + p.count, 0);
    if (!n && away) { close(false); return; }
    redraw(to);
    if (!n) return;
    list.insertAdjacentHTML('afterbegin', `<li role="button" tabindex="-1" class="pl-page pl-links" data-relink="${from}" data-relink-to="${to}"><span class="pl-title">${n} link${n === 1 ? '' : 's'} still go${n === 1 ? 'es' : ''} to /${esc(from)}</span><span class="pl-side"><span class="pl-remove">Update links</span></span></li>`);
    list.querySelector('.pl-links').focus();
  };
  const relink = (opt) => {
    const here = linksTo(opt.dataset.relink, storedPages()).some((p) => (p.name ?? null) === (current ?? null)), n = relinkPages(opt.dataset.relink, opt.dataset.relinkTo);
    if (away) { close(false); return; }
    if (here) { close(false); location.assign(pageHref(current)); return; } // the page being edited opens again with its new links
    opt.querySelector('.pl-title').textContent = `Updated ${n} link${n === 1 ? '' : 's'}`; opt.querySelector('.pl-side')?.remove(); opt.removeAttribute('data-relink');
  };
  const redraw = (name, row) => { show('pages', 'Pages', pageListHtml(current)); (list.querySelector(row || `[data-page="${name}"]`) || options()[0])?.focus(); };
  const pick = (opt) => {
    if (opt.hasAttribute('data-relink')) { relink(opt); return; }
    if (opt.classList.contains('pl-links')) return;
    if (opt.hasAttribute('data-code')) { close(false); code?.(); return; }
    if (opt.hasAttribute('data-settings')) { close(false); settings?.(); return; }
    if (opt.hasAttribute('data-header-fixed')) { close(false); headerFixed?.(); return; }
    if (opt.hasAttribute('data-announce')) { close(false); announce?.(); return; }
    if (opt.hasAttribute('data-cookies')) { close(false); cookies?.(); return; }
    if (opt.hasAttribute('data-promo')) { close(false); promo?.(); return; }
    if (opt.hasAttribute('data-info')) { close(false); info?.(); return; }
    if (opt.hasAttribute('data-open-file')) { openFile?.({ back: () => opt.focus(), picked: () => close(true) }); return; }
    if (opt.hasAttribute('data-export')) { close(false); exporter?.(); return; }
    if (opt.hasAttribute('data-new')) { if (blank) (starters ? showStarters() : ask('', blank, null)); return; }
    if (opt.hasAttribute('data-starter')) { if (blank && starters) pickStarter(opt.dataset.starter, (opt.querySelector('.pl-title') || opt).textContent); return; }
    if (opt.hasAttribute('data-keep-starter')) { const m = starters?.keep && copy?.(); if (m) ask(m.title || 'Page', () => m, null, { make: keepAsStarter, title: 'Keep as starter', field: 'Starter name', submit: 'Keep', emptyNote: 'A starter needs a name', from: '[data-keep-starter]' }); return; }
    if (opt.hasAttribute('data-rename-page')) { if (title) ask(title.read(), null, null, { make: renameHere, title: 'Rename page', submit: 'Rename', from: '[data-rename-page]', escape: () => close(true) }); return; }
    if (opt.hasAttribute('data-copy')) { const m = copy?.(); if (m) ask(`${m.title || 'Page'} copy`, () => m, null, { title: 'Duplicate page', submit: 'Duplicate', from: '[data-copy]' }); return; }
    const name = opt.dataset.page || null;
    close(false);
    if (name === (current ?? null)) { button.focus(); return; }
    go(pageHref(name));
  };
  button.addEventListener('click', () => (list.hidden ? open() : close(true)));
  list.addEventListener('click', (e) => {
    const row = e.target.closest('.pl-page'), name = row?.dataset.page;
    if (e.target.closest('[data-back-pages]')) return redraw(null, '[data-new]');
    if (row?.querySelector('.pl-name')) return; // the row is the Rename box
    if (e.target.closest('[data-rename]')) return askRename(row);
    if (e.target.closest('[data-remove]')) return askRemove(row);
    const own = row?.dataset.starter; // one of the owner's starters: Remove forgets it and New Page's list stays
    if (own && e.target.closest('[data-remove-no]')) return showStarters(own);
    if (own && e.target.closest('[data-remove-yes]')) { starters.remove(own); return showStarters(); }
    if (e.target.closest('[data-remove-no]')) return redraw(name);
    if (e.target.closest('[data-remove-yes]')) {
      const gone = madePages().find((p) => p.name === name)?.title || name, at = options().indexOf(row);
      removePage(name);
      if (name === current) { markRemoved(gone); close(false); location.assign(pageHref(null)); return; } // the page being edited is gone: the demo opens, and says so
      redraw(null);
      const rows = options();
      rows[Math.max(0, Math.min(at, rows.length - 1))]?.focus();
      sayRemoved(button, removedHereWords(gone), { focus: false, list });
      return;
    }
    if (row) pick(row);
  });
  list.addEventListener('keydown', (e) => {
    // The remove question (Remove and Cancel, scout 10's slice 5): Tab, Shift+Tab, ArrowLeft and ArrowRight move between its
    // two buttons and never leave it, Escape cancels back to the row, Enter and Space are the focused button's own press.
    const answer = e.target.closest?.('[data-remove-yes], [data-remove-no]');
    if (answer) {
      const row = answer.closest('.pl-page');
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cancelRemove(row); return; }
      if (e.key === 'Tab' || e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); e.stopPropagation();
        row.querySelector(answer.matches('[data-remove-no]') ? '[data-remove-yes]' : '[data-remove-no]')?.focus();
        return;
      }
      if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; }
    }
    const all = options(), at = all.indexOf(document.activeElement);
    let to = null;
    if (e.key === 'ArrowDown') to = (at + 1) % all.length;
    else if (e.key === 'ArrowUp') to = at < 0 ? all.length - 1 : (at - 1 + all.length) % all.length;
    else if (e.key === 'Home') to = 0;
    else if (e.key === 'End') to = all.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { if (at >= 0) { e.preventDefault(); e.stopPropagation(); pick(all[at]); } return; }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (view === 'starters') redraw(null, '[data-new]'); else close(true); return; }
    else if ((e.key === 'Delete' || e.key === 'Backspace') && all[at]?.querySelector('[data-remove]')) { e.preventDefault(); e.stopPropagation(); askRemove(all[at]); return; }
    else if (e.key === 'F2' && all[at]?.querySelector('[data-rename]')) { e.preventDefault(); e.stopPropagation(); askRename(all[at]); return; }
    else if (e.key === 'Tab') { close(false); return; }
    else return;
    e.preventDefault(); e.stopPropagation();
    all[to]?.focus();
  });
  document.addEventListener('pointerdown', (e) => { if (!list.hidden && !list.contains(e.target) && !button.contains(e.target)) close(false); }, true);
  const removed = takeRemoved();
  if (removed && !current) sayRemoved(button, removedWords(removed));
  return { open, close };
}
