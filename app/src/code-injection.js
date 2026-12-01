// Code Injection (ours, mirrors a site builder's Header and Footer code, and a page's own; not read on the oracle). The
// Pages menu's Code Injection row opens a dialog with three code boxes, coloured as an HTML Code block is: Site Header,
// Site Footer and This Page Header. Save sets model.codeInjection as one undo step; the editor's Save keeps the site's two
// under a key of their own (as the site footer is, site-footer.js) and the page's own stays in its model. page.html
// (?saved), Export HTML and every page of Export Site write Site Header then This Page Header at the end of <head>, and
// Site Footer before </body>; scripts there run there, as a Code block's do. The canvas and Preview never run them.
import { lookBox } from './code-look.js';
import { fullOf } from './code-fold.js';
import { withPhoneCopies } from './export-srcset.js';
import { bindInjectLint } from './inject-lint.js';

export const CODE_KEY = 'fluid-editor:code-injection:v1';
const PARTS = [['siteHeader', 'Site Header'], ['siteFooter', 'Site Footer'], ['pageHeader', 'This Page Header']];
const str = (v) => (typeof v === 'string' ? v : '');
export const codeOf = (model) => { const c = model?.codeInjection || {}; return { siteHeader: str(c.siteHeader), siteFooter: str(c.siteFooter), pageHeader: str(c.pageHeader) }; };
const headOf = (c) => [c.siteHeader, c.pageHeader].filter((s) => s.trim()).map((s) => `${s}\n`).join('');
const footOf = (c) => (c.siteFooter.trim() ? `${c.siteFooter}\n` : '');

// Save keeps the open page's Site Header and Site Footer for the site; every page read back here takes them.
export function keepSiteCode(model, store = globalThis.localStorage) {
  if (!model?.codeInjection || typeof model.codeInjection !== 'object') return;
  const c = codeOf(model);
  try { store.setItem(CODE_KEY, JSON.stringify({ siteHeader: c.siteHeader, siteFooter: c.siteFooter })); } catch {}
}
export function withSiteCode(model, store = globalThis.localStorage) {
  if (!model) return model;
  let k = null;
  try { k = JSON.parse(store.getItem(CODE_KEY)); } catch {}
  return k && typeof k === 'object' ? { ...model, codeInjection: { ...(model.codeInjection || {}), siteHeader: str(k.siteHeader), siteFooter: str(k.siteFooter) } } : model;
}

// An exported page with the code in: the head parts before its </head>, the footer before its </body>. Its large
// pictures name their phone copies first (model.phoneCopies, export-srcset.js).
export function withInjection(html, model) {
  const c = codeOf(model), head = headOf(c), foot = footOf(c);
  html = withPhoneCopies(html, model?.phoneCopies);
  const h = head ? html.indexOf('</head>') : -1;
  let out = h < 0 ? html : html.slice(0, h) + head + html.slice(h);
  const b = foot ? out.lastIndexOf('</body>') : -1;
  if (b >= 0) out = out.slice(0, b) + foot + out.slice(b);
  return out;
}

// page.html: the code at the end of the head and of the body, each script made again so it runs, in order. A redraw
// takes the last draw's out first.
let placed = [];
export function placeCode(doc, model) {
  for (const n of placed) n.remove();
  placed = [];
  const c = codeOf(model);
  for (const [parent, html] of [[doc.head, headOf(c)], [doc.body, footOf(c)]]) {
    if (!html) continue;
    const t = doc.createElement('template');
    t.innerHTML = html;
    let nodes = [...t.content.childNodes];
    parent.append(t.content);
    for (const old of nodes.flatMap((n) => (n.nodeType !== 1 ? [] : n.matches('script') ? [n] : [...n.querySelectorAll('script')]))) {
      const s = doc.createElement('script');
      for (const a of old.attributes) s.setAttribute(a.name, a.value);
      if (s.src && !old.hasAttribute('async')) s.async = false; // a file waits its turn, as written
      s.text = old.text;
      old.replaceWith(s);
      nodes = nodes.map((n) => (n === old ? s : n));
    }
    placed.push(...nodes);
  }
}

const esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]);
// Save with problems listed says so for a moment; what is typed is saved as it is.
function savedNote(n) {
  const note = Object.assign(document.createElement('div'), { className: 'ci-saved', textContent: `Saved with ${n} problem${n === 1 ? '' : 's'}` });
  note.setAttribute('role', 'status');
  document.body.append(note);
  setTimeout(() => note.remove(), 3000);
}
// The editor's dialog (page-settings.css). read(): the model's codeInjection; paint(box): the editor's code painter;
// save(next) when changed.
export function openCodeInjection({ read, save, paint, back }) {
  if (document.querySelector('.page-settings')) return;
  const was = codeOf({ codeInjection: read() }), host = document.createElement('div');
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog ci-dialog" role="dialog" aria-modal="true" aria-labelledby="ci-head"><h2 class="ps-head" id="ci-head">Code Injection</h2>
<p class="ps-note">HTML here is added to the published page and the export. Scripts run there, not in the editor.</p>
${PARTS.map(([k, label]) => `<div class="ps-label" id="ci-${k}">${esc(label)}${lookBox(`data-ci="${k}"`, was[k], 'html', { label, cls: ' ci-box' })}<div class="ci-problems-at" data-ci-problems="${k}" aria-live="polite"></div></div>`).join('\n')}
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const boxes = [...host.querySelectorAll('[data-ci]')];
  for (const f of boxes) paint?.(f);
  host.addEventListener('input', (e) => { if (e.target.matches('[data-ci]')) paint?.(e.target); });
  const problems = bindInjectLint(host, boxes, (k) => (k === 'siteFooter' ? 'footer' : 'head')); // warns, never blocks
  const close = (keep) => {
    const next = Object.fromEntries(boxes.map((f) => [f.dataset.ci, fullOf(f)]));
    const n = keep ? problems() : 0;
    host.remove(); back?.focus?.();
    if (n) savedNote(n);
    if (keep && JSON.stringify(codeOf({ codeInjection: next })) !== JSON.stringify(was)) save(codeOf({ codeInjection: next }));
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b) close(b.dataset.ps === 'save'); });
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('textarea, button')], at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  boxes[0].focus();
}
