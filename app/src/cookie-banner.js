// Cookie Banner (ours, mirrors a site builder's; not read on the oracle). The Pages menu's Cookie Banner row opens a dialog:
// On, the banner's Words with a Privacy link, the Accept and Decline labels, and a Position (a Bar along the bottom or a
// Popup in a corner). Save keeps it as model.cookieBanner, one undo step. On the published page and in Export HTML, with it
// on, an Embed block's players from other sites carry data-src in place of src (render.js); bindCookieBanner shows the banner
// to a first-time visitor and draws a placeholder over each waiting frame, naming it, with Load anyway. Accept loads them
// all in place; the choice is kept in this browser for 6 months. A Cookie settings link under the footer brings it back.
// With Manage choices on, the banner's Manage opens the panel of kinds (cookie-choices.js); a frame loads when its kind is allowed.
import { KINDS, kindOf, allowed, keptChoices, choicesPanelHtml, bindChoices } from './cookie-choices.js';
import { showCookiePreview } from './cookie-preview.js';
export const COOKIE_DEFAULTS = { on: false, words: 'This site uses cookies to play videos, music and maps from other sites.', privacy: '', accept: 'Accept', decline: 'Decline', position: 'bar', manage: false };
export const cookieOf = (model) => ({ ...COOKIE_DEFAULTS, ...model?.cookieBanner });
export const cookieGated = (model) => !!model?.cookieBanner?.on;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const safeLink = (u) => (/^(https?:\/\/|\/|#|mailto:)/i.test(String(u || '').trim()) ? String(u).trim() : '');
// An Embed block's pasted code: each frame waits too.
// gate:start
// main ran /<iframe\b([^>]*?)\ssrc=/gi over the code, and at every <iframe with no ' src=' before its next > (or with no
// > at all) the lazy [^>]*? read on to that > or the end before the try failed, so a long run of '<iframe ' took time
// with the square of its length (in Node, 200,000 characters about 0.8 s, 400,000 about 4 s), each time the page is drawn
// with the Cookie Banner on. gateWalk gives the same text in one walk: it keeps the next > and the next ' src=' (any \s,
// any case) from a place, and moves each only forward. A <iframe (any ASCII case, then no ASCII letter, digit or _)
// matches when that ' src=' comes before that >; it becomes '<iframe', what lay between, and ' data-src='. That is the
// shortest match the pattern took, at the same places, and if no ' src=' or > follows one place, none follows a later one.
//
// gateWalk is used only while main's replace could not differ: String(html) runs first, as on main, and must give a
// string; then String.prototype.replace, RegExp.prototype[Symbol.replace] and exec, and RegExp.prototype's flag getters
// must still be the ones the kit read, as its own data (the getters as accessors); String.prototype and RegExp.prototype
// must sit right on Object.prototype. The walk reads only the string's own places, in range, and calls nothing.
// Otherwise, or on any throw, main's replace runs, exactly as before. The walk alone would leave RegExp.$1..$9,
// lastMatch, lastParen, leftContext, rightContext and input (V8's legacy statics, which main's replace sets at each frame
// it matches) as they were; so when it matched a frame, the same pattern, sticky, is run once by the kit's exec at the
// last such frame, which sets them as main's replace leaves them, in time the length of that one match.
//
// The kit is made at the first call, never at load. At load the module only reads globalThis, its Object, Reflect and
// Function.prototype, Object's getOwnPropertyDescriptor, hasOwn, getPrototypeOf and setPrototypeOf, Reflect.apply and
// Function.prototype.toString, as plain reads, calling nothing (no toString call: the load makes main's count). At the first call it first
// tries the helpers by what they do, on null-prototype literals and functions of its own: getPrototypeOf, then
// setPrototypeOf, then Reflect.apply on a function whose prototype it has taken away with a { __proto__: null, length: 0 }
// argument list, then hasOwn and getOwnPropertyDescriptor. Then toString on a null-prototype arrow of its own: only
// Function.prototype.toString gives back '() => {}', and any other built-in in its place (String.prototype.trim,
// Iterator.prototype.toArray, Object's or Error's toString) can reach nothing there but the arrow's own name and length,
// so no Symbol.toPrimitive, toString or next getter of the page's runs; it must then throw for ' a ', for 1 and for a
// null-prototype object. Each helper must still sit, as data, where it was read (globalThis, Object, Reflect and
// Function.prototype the same by a plain read, made only after the descriptor shows data), so one that put itself back
// once called shows here. toString is then called on another function only when it sits right on Function.prototype with
// no toString of its own, and each helper and built-in must read as native. The built-ins are tried on null-prototype
// objects or primitives: replace (length 2, so Location's and CSSStyleSheet's replace are refused unasked) on 'xundefinedy';
// then every flag getter of RegExp.prototype is read by descriptor, before any RegExp method is tried; then
// [Symbol.replace] on a null-prototype object with an exec of ours; exec must throw on a null-prototype object and find
// nothing of /b/ in 'acd' (no try makes a RegExp match, so RegExp.$1 and the rest are untouched until the walk is done);
// the flags getter on a null-prototype object of flags; each flag getter gives undefined on RegExp.prototype and throws on
// a null-prototype object. String.prototype, RegExp.prototype and Object.prototype come
// from '', a regular expression and {}; no global name is looked up after load, so a script's let RegExp, Symbol or
// Object changes nothing (a let String is met by String(html), the same call as main's).
//
// What this cannot see: a built-in swapped before the first call for one that lies, or whose source is made to read as
// native; a getter put before load on globalThis's Object, Reflect or Function, on Function.prototype, or on the six
// helpers (a getter there runs once, at load), and a let globalThis declared by a script before load, which is what is
// read; at the first call the saved helpers are each called to try them before any is trusted, so a helper swapped before
// load, even an honest logging wrapper, sees those calls (the kit is then refused and main's replace runs); and a
// built-in that answers later, such as Array.fromAsync, put in a helper's place before load can leave a promise that,
// settling after the call, reads a then or is rejected. A Proxy given as the code meets String(html) only, as on main,
// and cannot reach the walk, which reads a string. A Proxy anywhere else the kit reads is not read only at load, and its
// traps run where main runs none, so one that keeps count of them can tell. A Proxy in a function's or getter's place
// (a helper, Symbol, a built-in, a flag getter) is then refused, as its source does not read as the built-in's, and
// main's replace runs. But a Proxy that passes reads through as globalThis.Object, Reflect or Function (before load, or
// as Function after load) holds the very helpers and prototype the kit checks, so the checks pass and the walk runs: the
// text and RegExp statics are main's, and only the traps below show it:
// - a Proxy as globalThis.Object, Reflect or Function put there before load sees get traps at load (for the helpers, and
//   Function's prototype), and getOwnPropertyDescriptor and get traps at the first call (each helper's home, and
//   Function's prototype, read by descriptor and then plainly);
// - a Proxy as globalThis.Function put there after load also sees getOwnPropertyDescriptor and get traps at the first
//   call (its prototype); one as Object or Reflect put there after load sees none (its descriptor on globalThis already
//   differs from what was read);
// - a Proxy as a helper put there before load sees apply traps (the tries) and getPrototypeOf and getOwnPropertyDescriptor
//   traps (its source check) at the first call;
// - a Proxy as globalThis.Symbol, String.prototype.replace, RegExp.prototype[Symbol.replace], exec or a flag getter sees
//   getPrototypeOf and getOwnPropertyDescriptor traps at the first call (its source check; a flag getter's twice).
// Calls after the first read only descriptors of the intrinsics, which run no trap. RegExp's legacy statics are set by
// the kit's one sticky exec, not by main's replace and its exec per frame: they read the same once the call is done, but
// nothing in between can be seen.
const GATE_FLAGS = ['flags', 'global', 'ignoreCase', 'multiline', 'dotAll', 'unicode', 'sticky', 'hasIndices', 'unicodeSets'];
let GATE_G, GATE_OBJECT, GATE_REFLECT, GATE_FN_PROTO, GATE_GOPD, GATE_HAS, GATE_PROTO_OF, GATE_SET_PROTO, GATE_APPLY, GATE_SOURCE;
try {
  GATE_G = globalThis; GATE_OBJECT = GATE_G.Object; GATE_REFLECT = GATE_G.Reflect; GATE_FN_PROTO = GATE_G.Function.prototype;
  GATE_GOPD = GATE_OBJECT.getOwnPropertyDescriptor; GATE_HAS = GATE_OBJECT.hasOwn; GATE_PROTO_OF = GATE_OBJECT.getPrototypeOf;
  GATE_SET_PROTO = GATE_OBJECT.setPrototypeOf; GATE_APPLY = GATE_REFLECT.apply; GATE_SOURCE = GATE_FN_PROTO.toString;
} catch { GATE_G = undefined; } // no kit: main's replace
let gateKit; // undefined until gateFrames's first call, null when anything is odd, else { ready, last }
let gateAt = -1; // where gateWalk's last match began, -1 for none
const gateBare = (s) => {
  if (typeof s !== 'string') return '';
  let out = '';
  for (let i = 0; i < s.length; i++) if (!(s[i] === ' ' || s[i] === '\n' || s[i] === '\t' || s[i] === '\r')) out += s[i];
  return out;
};
function makeGateKit() {
  try {
    const G = GATE_G, gopd = GATE_GOPD, has = GATE_HAS, protoOf = GATE_PROTO_OF, setProto = GATE_SET_PROTO, apply = GATE_APPLY, source = GATE_SOURCE;
    const FN = GATE_FN_PROTO;
    if (G === null || (typeof G !== 'object' && typeof G !== 'function') || typeof gopd !== 'function' || typeof has !== 'function'
      || typeof protoOf !== 'function' || typeof setProto !== 'function' || typeof apply !== 'function' || typeof source !== 'function'
      || typeof FN !== 'function') return null;
    // getPrototypeOf, then setPrototypeOf, on null-prototype literals.
    const none = { __proto__: null }, under = { __proto__: none }, mine = { __proto__: null };
    if (protoOf(under) !== none || protoOf(mine) !== null || setProto(mine, none) !== mine || protoOf(mine) !== none) return null;
    // Reflect.apply on a function of ours with no prototype, and a null-prototype argument list.
    const self = function self() { return this; }, add = (x, y) => x + y;
    if (setProto(self, null) !== self || protoOf(self) !== null || apply(self, 5, { __proto__: null, length: 0 }) !== 5) return null;
    if (setProto(add, null) !== add || apply(add, undefined, { __proto__: null, length: 2, 0: 2, 1: 3 }) !== 5) return null;
    // hasOwn says no for a key only inherited (Reflect.has says yes); Object's getOwnPropertyDescriptor takes a primitive
    // (Reflect's throws).
    const seven = { __proto__: null, a: 7 }, below = { __proto__: seven };
    if (has(seven, 'a') !== true || has(below, 'a') !== false || has(none, 'a') !== false) return null;
    const d7 = gopd(seven, 'a');
    if (d7 === null || typeof d7 !== 'object' || has(d7, 'value') !== true || d7.value !== 7 || gopd(below, 'a') !== undefined
      || gopd(1, 'x') !== undefined) return null;
    // toString on a null-prototype arrow of ours, then ' a ', 1 and a null-prototype object, which must throw.
    const arrow = () => {};
    if (setProto(arrow, null) !== arrow || protoOf(arrow) !== null || apply(source, arrow, []) !== '() => {}') return null;
    const throws = (f, x) => { try { apply(f, x, []); } catch { return true; } return false; };
    if (!throws(source, ' a ') || !throws(source, 1) || !throws(source, { __proto__: null })) return null;
    // o[k] as own data, else undefined; same: the same by a plain read, made only once the descriptor shows data.
    const data = (o, k) => {
      if (o === null || (typeof o !== 'object' && typeof o !== 'function')) return undefined;
      const d = gopd(o, k);
      return d !== undefined && has(d, 'value') ? d.value : undefined;
    };
    const same = (o, k, v) => v !== undefined && data(o, k) === v && o[k] === v;
    if (!same(G, 'globalThis', G) || !same(G, 'Object', GATE_OBJECT) || !same(G, 'Reflect', GATE_REFLECT) || !same(data(G, 'Function'), 'prototype', FN)
      || !same(FN, 'toString', source) || !same(GATE_OBJECT, 'getOwnPropertyDescriptor', gopd) || !same(GATE_OBJECT, 'hasOwn', has)
      || !same(GATE_OBJECT, 'getPrototypeOf', protoOf) || !same(GATE_OBJECT, 'setPrototypeOf', setProto) || !same(GATE_REFLECT, 'apply', apply)) return null;
    // A source is asked only of a function right on Function.prototype with no toString of its own.
    const native = (f, name) => typeof f === 'function' && protoOf(f) === FN && !has(f, 'toString') && gateBare(apply(source, f, [])) === `function${name}(){[nativecode]}`;
    const nativeAt = (o, k, name) => { const f = data(o, k); return f !== undefined && o[k] === f && native(f, name) ? f : null; };
    if (!native(source, 'toString') || !native(gopd, 'getOwnPropertyDescriptor') || !native(has, 'hasOwn') || !native(protoOf, 'getPrototypeOf')
      || !native(setProto, 'setPrototypeOf') || !native(apply, 'apply')) return null;
    // The intrinsics, from literals.
    const OP = protoOf({}), SP = protoOf(''), RXP = protoOf(/a/g);
    if (OP === null || typeof OP !== 'object' || protoOf(OP) !== null || protoOf(FN) !== OP || protoOf(SP) !== OP || protoOf(RXP) !== OP || SP === OP || RXP === OP) return null;
    const replace = nativeAt(SP, 'replace', 'replace');
    if (!replace || data(replace, 'length') !== 2 || apply(replace, 'xundefinedy', [undefined, '-']) !== 'x-y') return null;
    const symbolReplace = data(nativeAt(G, 'Symbol', 'Symbol'), 'replace');
    if (typeof symbolReplace !== 'symbol') return null;
    const rxReplace = nativeAt(RXP, symbolReplace, '[Symbol.replace]'), exec = nativeAt(RXP, 'exec', 'exec');
    if (!rxReplace || !exec) return null;
    // The flag getters, all read by descriptor before any RegExp method is tried, kept in a null-prototype object and
    // read by index, so no array method or iterator is asked.
    const flags = { __proto__: null };
    for (let i = 0; i < 9; i++) {
      const k = GATE_FLAGS[i], d = gopd(RXP, k), g = d !== undefined && !has(d, 'value') && has(d, 'get') ? d.get : undefined;
      if (native(g, `get${k}`) || native(g, k)) flags[k] = g;
      else if (i < 7 || d !== undefined || gopd(OP, k) !== undefined) return null;
      else flags[k] = null; // this engine has none: it must stay on neither
    }
    // [Symbol.replace] on a null-prototype stand-in with an exec of ours that finds 'a' once (no RegExp match is made, so
    // RegExp.$1 and the rest stay as they were).
    let calls = 0;
    const found = { __proto__: null, length: 1, 0: 'a', index: 1, groups: undefined };
    const fake = { __proto__: null, flags: 'g', global: true, unicode: false, unicodeSets: false, lastIndex: 0, exec: () => (calls++ === 0 ? found : null) };
    if (apply(rxReplace, fake, ['xay', '-']) !== 'x-y' || calls !== 2) return null;
    // exec throws on a null-prototype object and finds nothing of /b/ in 'acd': a failed match leaves RegExp.$1 alone.
    if (!throws(exec, { __proto__: null }) || apply(exec, /b/, ['acd']) !== null) return null;
    const shown = { __proto__: null, hasIndices: false, global: true, ignoreCase: false, multiline: true, dotAll: false, unicode: false, unicodeSets: false, sticky: true };
    if (apply(flags.flags, shown, []) !== 'gmy' || apply(flags.global, /a/g, []) !== true || apply(flags.ignoreCase, /a/i, []) !== true
      || apply(flags.global, /a/i, []) !== false) return null;
    for (let i = 1; i < 9; i++) {
      const g = flags[GATE_FLAGS[i]];
      if (g !== null && (apply(g, RXP, []) !== undefined || !throws(g, { __proto__: null }))) return null;
    }
    const kept = [SP, 'replace', replace, RXP, symbolReplace, rxReplace, RXP, 'exec', exec];
    const ready = () => {
      for (let i = 0; i < 9; i += 3) if (data(kept[i], kept[i + 1]) !== kept[i + 2]) return false;
      for (let i = 0; i < 9; i++) {
        const k = GATE_FLAGS[i], g = flags[k], d = gopd(RXP, k);
        if (g === null ? d !== undefined || gopd(OP, k) !== undefined : d === undefined || has(d, 'value') || !has(d, 'get') || d.get !== g) return false;
      }
      return protoOf(SP) === OP && protoOf(RXP) === OP && protoOf(OP) === null;
    };
    // RegExp.$1, lastMatch and the rest, as main's replace leaves them: the same pattern, sticky, run once at the last
    // frame the walk matched, so it makes that same match (its length only) on the same text.
    const last = (s, at) => { const re = /<iframe\b([^>]*?)\ssrc=/iy; re.lastIndex = at; apply(exec, re, [s]); };
    return { ready, last };
  } catch { return null; }
}
// \s, as a regular expression without u reads it.
const gateSpace = (c) => c === ' ' || (c >= '\t' && c <= '\r') || c === '\u00a0' || c === '\u1680' || (c >= '\u2000' && c <= '\u200a')
  || c === '\u2028' || c === '\u2029' || c === '\u202f' || c === '\u205f' || c === '\u3000' || c === '\ufeff';
// \w without u: ASCII letters, digits and _.
const gateWord = (c) => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9') || c === '_';
const gateIs = (c, lower, upper) => c === lower || c === upper;
// main's replace, in one walk (see above): only places inside s are read.
function gateWalk(s) {
  const n = s.length;
  let out = '', last = 0, gt = -1, src = -1, i = 0;
  gateAt = -1;
  // ' src=' at k: k + 4 < n.
  const srcAt = (k) => gateSpace(s[k]) && gateIs(s[k + 1], 's', 'S') && gateIs(s[k + 2], 'r', 'R') && gateIs(s[k + 3], 'c', 'C') && s[k + 4] === '=';
  while (i + 7 <= n) {
    const from = i + 7;
    if (s[i] !== '<' || !gateIs(s[i + 1], 'i', 'I') || !gateIs(s[i + 2], 'f', 'F') || !gateIs(s[i + 3], 'r', 'R') || !gateIs(s[i + 4], 'a', 'A')
      || !gateIs(s[i + 5], 'm', 'M') || !gateIs(s[i + 6], 'e', 'E') || (from < n && gateWord(s[from]))) { i++; continue; }
    if (gt < from) { gt = from; while (gt < n && s[gt] !== '>') gt++; } // n: no > after
    if (src < from) { src = from; while (src + 5 <= n && !srcAt(src)) src++; if (src + 5 > n) src = n; } // n: no ' src=' after
    if (src >= gt) { i++; continue; }
    for (let k = last; k < i; k++) out += s[k];
    out += '<iframe';
    for (let k = from; k < src; k++) out += s[k];
    out += ' data-src=';
    gateAt = i;
    i = last = src + 5;
  }
  if (last === 0) return s;
  for (let k = last; k < n; k++) out += s[k];
  return out;
}
export const gateFrames = (html) => {
  const s = String(html);
  if (typeof s === 'string') {
    let ready = false;
    try {
      if (gateKit === undefined) gateKit = makeGateKit();
      ready = !!gateKit && gateKit.ready() === true;
    } catch { ready = false; }
    if (ready) {
      const out = gateWalk(s);
      if (gateAt >= 0) gateKit.last(s, gateAt);
      return out;
    }
  }
  return s.replace(/<iframe\b([^>]*?)\ssrc=/gi, '<iframe$1 data-src=');
};
// gate:end

const CSS = `.fe-cookie-banner{position:fixed;z-index:9000;display:flex;flex-wrap:wrap;align-items:center;gap:12px 20px;box-sizing:border-box;padding:16px 20px;background:#fff;color:#111;font:400 14px/1.4 sans-serif;box-shadow:0 2px 16px rgba(0,0,0,.2)}
.fe-cookie-banner[hidden]{display:none}.fe-cookie-bar{left:0;right:0;bottom:0}.fe-cookie-popup{right:16px;bottom:16px;max-width:min(360px,calc(100vw - 32px))}
.fe-cookie-words{flex:1 1 240px;margin:0}.fe-cookie-words a{color:inherit}.fe-cookie-buttons{display:flex;gap:8px}
.fe-cookie-banner button,.fe-cookie-wait button{padding:8px 16px;border:1px solid #111;background:#fff;color:#111;font:inherit;cursor:pointer}.fe-cookie-banner [data-cookie=accept]{background:#111;color:#fff}
.fe-cookie-foot{margin:0;padding:8px 20px;text-align:center}.fe-cookie-settings{padding:0;border:0;background:none;color:inherit;font:12px sans-serif;text-decoration:underline;cursor:pointer;opacity:.7}
.fe-cookie-wait{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:12px;background:#eee;color:#111;font:400 14px/1.4 sans-serif;text-align:center}.fe-cookie-wait p{margin:0}.fe-cookie-wait div{display:flex;flex-wrap:wrap;justify-content:center;gap:8px}`;

// The banner, hidden until bindCookieBanner finds no choice kept, and the footer link; '' with the banner off.
export function cookieBannerHtml(model) {
  if (!cookieGated(model)) return '';
  const c = cookieOf(model), href = safeLink(c.privacy);
  return `<div class="fe-cookie-ui"><style>${CSS}</style><div class="fe-cookie-banner fe-cookie-${c.position === 'popup' ? 'popup' : 'bar'}" role="region" aria-label="Cookie banner" hidden><p class="fe-cookie-words">${esc(c.words)}${href ? ` <a href="${esc(href)}">Privacy Policy</a>` : ''}</p><div class="fe-cookie-buttons">${c.manage ? '<button type="button" data-cookie="manage">Manage</button>' : ''}<button type="button" data-cookie="decline">${esc(c.decline || 'Decline')}</button><button type="button" data-cookie="accept">${esc(c.accept || 'Accept')}</button></div></div>${c.manage ? choicesPanelHtml(KINDS.map((k) => k.id)) : ''}<p class="fe-cookie-foot"><button type="button" class="fe-cookie-settings">Cookie settings</button></p></div>`;
}

// Runs on the page as written (stringified into Export HTML): it reads nothing from this module, and from cookie-choices.js
// only what COOKIE_BANNER_SCRIPT writes ahead of it.
export function bindCookieBanner(doc) {
  const KEY = 'fluid-editor:cookies:v1', AGE = 183 * 864e5, banner = doc.querySelector('.fe-cookie-banner');
  if (!banner) return;
  const kept = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && Date.now() - c.at < AGE ? c.choice : null; } catch { return null; } };
  const NAMES = [[/youtube/, 'YouTube video'], [/vimeo/, 'Vimeo video'], [/spotify/, 'Spotify player'], [/soundcloud/, 'SoundCloud player'], [/google\.|maps\./, 'Google Map'], [/loom/, 'Loom video'], [/codepen/, 'CodePen'], [/instagram\./, 'Instagram post'], [/tiktok\./, 'TikTok video'], [/twitter\.|\/\/(www\.)?x\.com/, 'X post'], [/pinterest\./, 'Pinterest pin']];
  const nameOf = (src) => { const n = NAMES.find(([re]) => re.test(src)); if (n) return n[1]; try { return `Content from ${new URL(src, location.href).hostname}`; } catch { return 'Embedded content'; } };
  const frames = () => [...doc.querySelectorAll('iframe[data-src]')];
  for (const f of frames()) f.dataset.cookieKind = kindOf(f.dataset.src);
  const kindName = (kind) => (KINDS.find((k) => k.id === kind) || KINDS[KINDS.length - 1]).name;
  // A linked background video stays behind its still for a visitor who asks for less motion or to save data (as bg-video.js).
  const still = () => { const w = doc.defaultView; return !!(w?.matchMedia?.('(prefers-reduced-motion: reduce)').matches || w?.navigator?.connection?.saveData); };
  const load = (f) => { if (f.classList.contains('section-background-link') && still()) return; const w = f.nextElementSibling; if (w && w.classList.contains('fe-cookie-wait')) w.remove(); f.src = f.dataset.src; f.removeAttribute('data-src'); };
  const wait = (f) => {
    if (f.nextElementSibling?.classList.contains('fe-cookie-wait')) return;
    const p = f.parentNode; if (p.nodeType === 1 && getComputedStyle(p).position === 'static') p.style.position = 'relative';
    const kind = f.dataset.cookieKind, name = kindName(kind), w = doc.createElement('div');
    w.className = 'fe-cookie-wait'; w.innerHTML = '<p></p><div><button type="button">Load anyway</button><button type="button"></button></div>';
    const [one, all] = w.querySelectorAll('button');
    w.firstChild.textContent = `${nameOf(f.dataset.src)} loads when you allow ${name}.`; all.textContent = `Allow all ${name.toLowerCase()}`;
    one.addEventListener('click', () => load(f)); all.addEventListener('click', () => choose({ ...keptChoices(kept()), [kind]: true })); f.after(w);
  };
  // A choice per kind with every kind on is kept as 'accept', and with none as 'decline', which older pages read.
  const choose = (picked) => {
    const on = typeof picked === 'object' ? Object.values(picked) : [], choice = !on.length ? picked : on.every(Boolean) ? 'accept' : on.some(Boolean) ? picked : 'decline';
    try { localStorage.setItem(KEY, JSON.stringify({ choice, at: Date.now() })); } catch {}
    banner.hidden = true; frames().filter((f) => allowed(choice, f.dataset.cookieKind)).forEach(load);
  };
  const panel = bindChoices(doc, choose), manage = () => panel.open(keptChoices(kept()));
  banner.querySelector('[data-cookie="accept"]').addEventListener('click', () => choose('accept'));
  banner.querySelector('[data-cookie="decline"]').addEventListener('click', () => choose('decline'));
  banner.querySelector('[data-cookie="manage"]')?.addEventListener('click', manage);
  doc.querySelector('.fe-cookie-settings')?.addEventListener('click', () => { if (panel) { manage(); return; } banner.hidden = false; banner.querySelector('button').focus(); });
  const now = kept();
  for (const f of frames()) if (allowed(now, f.dataset.cookieKind)) load(f); else if (!f.classList.contains('section-background-link')) wait(f); // a background video waits behind its still, with no placeholder
  banner.hidden = !!now;
}
export const COOKIE_BANNER_SCRIPT = `(() => { const KINDS = ${JSON.stringify(KINDS)};
${kindOf}
${allowed}
${keptChoices}
${bindChoices}
(${bindCookieBanner})(document); })();`;

// The editor's dialog (page-settings.css). read(): the model's cookieBanner; save(next) only when something changed.
// Preview shows the unsaved banner over the canvas (cookie-preview.js).
export function openCookieBanner({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = { ...COOKIE_DEFAULTS, ...read() }, host = document.createElement('div');
  const field = (k, label) => `<label class="ps-label">${label}<input type="text" class="ps-title" data-k="${k}" value="${esc(now[k])}" autocomplete="off"></label>`;
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="cb-head"><h2 class="ps-head" id="cb-head">Cookie Banner</h2>
<label class="ps-switch"><input type="checkbox" data-k="on" role="switch"${now.on ? ' checked' : ''}>On</label>
<label class="ps-switch"><input type="checkbox" data-k="manage" role="switch"${now.manage ? ' checked' : ''}>Manage choices: visitors choose videos, music, maps and other content apart</label>
<label class="ps-label">Words<textarea class="ps-desc" data-k="words" rows="3">${esc(now.words)}</textarea></label>
${field('privacy', 'Privacy link')}${field('accept', 'Accept label')}${field('decline', 'Decline label')}
<label class="ps-label">Position<select data-k="position"><option value="bar"${now.position !== 'popup' ? ' selected' : ''}>Bar along the bottom</option><option value="popup"${now.position === 'popup' ? ' selected' : ''}>Popup in a corner</option></select></label>
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-cancel" data-ps="preview">Preview</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const draft = () => {
    const next = {};
    for (const el of host.querySelectorAll('[data-k]')) next[el.dataset.k] = el.type === 'checkbox' ? el.checked : el.value.trim() || COOKIE_DEFAULTS[el.dataset.k];
    return next;
  };
  const close = (keep) => {
    const next = draft();
    host.remove(); back?.focus?.();
    if (keep && Object.keys(next).some((k) => next[k] !== now[k])) save(next);
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b?.dataset.ps === 'preview') preview(b); else if (b) close(b.dataset.ps === 'save'); });
  const preview = (b) => { // the unsaved banner over the canvas (cookie-preview.js); its end brings the dialog back
    host.style.display = 'none';
    showCookiePreview(document.getElementById('site-frame')?.contentDocument?.body || document.body, draft(), () => { host.style.display = ''; b.focus(); });
  };
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('input, textarea, select, button')], at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  host.querySelector('[data-k="on"]').focus();
}
