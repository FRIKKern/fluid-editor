// scripts/cases/chrome/copy-fallback.mjs: without the clipboard API (an export opened from a file or over plain http, an
// old browser), the Map card's Copy address (map-place.js) and the lightbox's Share (lightbox-link.js) copy through a
// hidden textarea and execCommand('copy'), and say so; a refused copy says it could not copy. A small stand-in DOM.
import { bindMapPlace } from '../../../app/src/map-place.js';
import { bindLightboxLink } from '../../../app/src/lightbox-link.js';

class El {
  constructor(tag, cls = '', text = '') { this.tag = tag; this.className = cls; this.textContent = text; this.children = []; this.parentElement = null; this.attrs = {}; this.style = {}; this.value = ''; this.on = {}; }
  get classList() { return { contains: (c) => this.className.split(' ').includes(c), toggle() {} }; }
  is(sel) { return sel.startsWith('.') ? this.classList.contains(sel.slice(1)) : this.tag === sel; }
  append(...k) { for (const c of k) { c.parentElement = this; this.children.push(c); } }
  before(c) { const p = this.parentElement; c.parentElement = p; p.children.splice(p.children.indexOf(this), 0, c); }
  remove() { const p = this.parentElement; if (p) p.children.splice(p.children.indexOf(this), 1); this.parentElement = null; }
  all() { return this.children.flatMap((c) => [c, ...c.all()]); }
  querySelectorAll(sel) {
    const parts = sel.split(',').map((s) => s.trim());
    const out = [];
    for (const c of this.all()) for (const s of parts) {
      const m = /^:scope > (\w+)$/.exec(s);
      if (m ? c.parentElement === this && c.tag === m[1] : c.is(s)) { out.push(c); break; }
    }
    return out;
  }
  querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
  contains(e) { for (; e; e = e.parentElement) if (e === this) return true; return false; }
  closest(sel) { for (let e = this; e; e = e.parentElement) if (e.is(sel)) return e; return null; }
  setAttribute(k, v) { this.attrs[k] = String(v); }
  getAttribute(k) { return this.attrs[k] ?? null; }
  removeAttribute(k) { delete this.attrs[k]; }
  addEventListener(t, f) { this.on[t] = f; }
  select() {}
  focus() {}
}

const page = ({ clipboard, refuse }) => {
  const body = new El('body'), copies = [];
  const win = { navigator: clipboard ? { clipboard } : {}, getComputedStyle: () => ({ right: '0px' }), location: { href: 'http://example.test/gallery#image-1', hash: '', pathname: '/gallery', search: '' }, history: { replaceState() {} }, addEventListener() {} };
  win.top = win;
  const doc = {
    defaultView: win, body, readyState: 'complete', title: 'Gallery', on: {},
    createElement: (t) => new El(t),
    querySelector: (s) => body.querySelector(s), querySelectorAll: (s) => body.querySelectorAll(s), getElementById: () => null,
    addEventListener(t, f) { this.on[t] = f; },
    execCommand(c) { copies.push([c, body.querySelector('textarea')?.value]); if (refuse) return false; return true; },
  };
  return { win, doc, body, copies };
};
const tick = () => new Promise((r) => setImmediate(r));

export default async ({ errors }) => {
  const mapCase = async (refuse) => {
    const { doc, body, copies } = page({ refuse });
    const pm = new El('div', 'page-map'), card = new El('div', 'fe-map-card'), acts = new El('div', 'fe-map-card-acts'), btn = new El('button', 'fe-map-copy', 'Copy address');
    card.append(new El('b', '', 'Harbor Cafe'), new El('span', '', '1 Pier Rd'), new El('span', '', 'Oslo, Norway'), acts);
    card.hidden = false; acts.append(btn); pm.append(card); body.append(pm);
    bindMapPlace(doc, null, null, null);
    doc.on.click({ target: btn, detail: 1 });
    await tick();
    const note = card.querySelector('.fe-map-copy-note');
    clearTimeout(btn.feCopied); clearTimeout(note?.feWait);
    const what = refuse ? 'Map Copy address, copy refused' : 'Map Copy address, no clipboard API';
    if (JSON.stringify(copies) !== JSON.stringify([['copy', 'Harbor Cafe\n1 Pier Rd\nOslo, Norway']])) errors.push(`${what}: want one execCommand copy of the name and address lines, got ${JSON.stringify(copies)}`);
    if (body.querySelector('textarea')) errors.push(`${what}: the hidden textarea is left in the page`);
    const want = refuse ? ['Copy address', 'Could not copy the address'] : ['Copied', 'Address copied'];
    if (btn.textContent !== want[0] || note?.textContent !== want[1] || note?.getAttribute('role') !== 'status') errors.push(`${what}: want the button "${want[0]}" and a status line "${want[1]}", got "${btn.textContent}" and ${JSON.stringify(note && [note.textContent, note.getAttribute('role')])}`);
  };
  await mapCase(false);
  await mapCase(true);

  // With the clipboard API, Copy address still uses it and not execCommand.
  {
    let put = null;
    const { doc, body, copies } = page({ clipboard: { writeText: (t) => { put = t; return Promise.resolve(); } } });
    const card = new El('div', 'fe-map-card'), btn = new El('button', 'fe-map-copy', 'Copy address');
    card.append(new El('b', '', 'Harbor Cafe'), btn); body.append(card);
    bindMapPlace(doc, null, null, null);
    doc.on.click({ target: btn, detail: 1 });
    await tick();
    clearTimeout(btn.feCopied); clearTimeout(card.querySelector('.fe-map-copy-note')?.feWait);
    if (put !== 'Harbor Cafe' || copies.length || btn.textContent !== 'Copied') errors.push(`Map Copy address with the clipboard API: want writeText('Harbor Cafe') and no execCommand, got ${JSON.stringify({ put, copies, label: btn.textContent })}`);
  }

  const shareCase = async (refuse) => {
    const { win, doc, body, copies } = page({ refuse });
    let seen = null;
    win.MutationObserver = class { constructor(f) { seen = f; } observe() {} };
    bindLightboxLink(doc);
    const box = new El('div', 'cdk-image-lightbox'), zoom = new El('button', 'cdk-lightbox-zoom');
    box.append(zoom); body.append(box);
    seen([{ addedNodes: [box], removedNodes: [] }]);
    const share = box.querySelector('.fe-lightbox-share');
    const what = refuse ? 'Lightbox Share, copy refused' : 'Lightbox Share, no share or clipboard API';
    if (!share) { errors.push(`${what}: no Share button`); return; }
    share.on.click({ stopPropagation() {} });
    await tick();
    const note = box.querySelector('.fe-lightbox-share-note');
    clearTimeout(note?.feWait);
    if (JSON.stringify(copies) !== JSON.stringify([['copy', 'http://example.test/gallery#image-1']])) errors.push(`${what}: want one execCommand copy of the page address, got ${JSON.stringify(copies)}`);
    const want = refuse ? 'Could not copy the link' : 'Link copied';
    if (note?.textContent !== want) errors.push(`${what}: want the note "${want}", got ${JSON.stringify(note?.textContent)}`);
  };
  await shareCase(false);
  await shareCase(true);
};
