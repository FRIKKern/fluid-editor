// Fixed header (ours, mirrors a site builder's fixed header; not read on the oracle). The Pages menu's Site Header row
// opens a dialog with Fixed Position: Off (the header lies over the first section and scrolls away, as before), Basic
// (it stays at the top of the window while the page scrolls) or Scroll Back (it slides away while the visitor scrolls
// down and slides back as soon as they scroll up; at the top of the page it always shows). Save sets model.header.fixed
// as one undo step and keeps it for the whole site under a key of its own, as the Announcement Bar is.
// On the published page and in Export HTML a fixed header keeps its theme and, once the page has scrolled, takes a solid
// background from the first section's theme so words under it stay readable. --header-fixed-top-offset, which sticky
// blocks read (render.js stickyCss), is its height, and a link to a section scrolls the target below it. Opening the
// phone menu, following a link to a section and the keyboard focus moving into the header show it. Less motion: Scroll
// Back shows and hides without sliding. The editor's canvas does not run the script, so it draws the header as before.
export const HEADER_FIXED_KEY = 'fluid-editor:header-fixed:v1';
export const FIXED_MODES = [['off', 'Off'], ['basic', 'Basic'], ['scroll', 'Scroll Back']];
const modeOf = (m) => (FIXED_MODES.some(([k]) => k === m) ? m : 'off');

// The header's attribute: ' data-fixed="basic"' or ' data-fixed="scroll"', '' with it off.
export const headerFixedAttr = (h) => { const m = modeOf(h?.fixed); return m === 'off' ? '' : ` data-fixed="${m}"`; };

// The rules for a fixed header, '' with it off. They hold only once the page's script marks the header .fe-fixed.
// The header stays in the flow (sticky) and pulls what follows up by its own height, so it still lies over the first
// section, which HEADER_SCRIPT pads by that height.
export function headerFixedCss(mode) {
  const m = modeOf(mode);
  if (m === 'off') return '';
  const on = '.site-header.fe-fixed';
  const base = `${on} { position: sticky; top: 0 !important; margin-bottom: calc(-1 * var(--fe-header-h, 0px)); transition: background-color 0.2s ease; }
${on}.is-scrolled { background: var(--fe-header-bg, hsla(var(--white-hsl), 1)); }
:root { scroll-padding-top: var(--header-fixed-top-offset, 0px); }`;
  if (m === 'basic') return base;
  return `${base}
${on} { transition: background-color 0.2s ease, transform 0.3s ease; }
${on}.is-away:not(.is-menu-open):not(:focus-within) { transform: translateY(-100%); }
@media (prefers-reduced-motion: reduce) { ${on} { transition: none; } }`;
}

// Scroll Back: was is { y, shown } at the last scroll, y the page's scroll now, height the header's. Within the
// header's height of the top it shows; scrolling down hides it, scrolling up shows it, no move keeps it as it was.
export function scrollBackState(was, y, height) {
  if (y <= height) return { shown: true };
  if (y > was.y) return { shown: false };
  if (y < was.y) return { shown: true };
  return { shown: was.shown };
}

// Runs on the page as written (stringified into Export HTML): it reads nothing from this module but scrollBackState,
// passed in as text. page.html passes an addEventListener that a redraw aborts.
export function bindHeaderFixed(d, add, step) {
  const header = d.getElementById('header'), w = d.defaultView, r = d.documentElement;
  const mode = header && header.dataset.fixed;
  if (mode !== 'basic' && mode !== 'scroll') { r.style.removeProperty('--header-fixed-top-offset'); return; }
  header.classList.add('fe-fixed');
  const first = d.querySelector('main#page .page-section');
  const measure = () => {
    if (!header.isConnected) return;
    const h = header.getBoundingClientRect().height;
    header.style.setProperty('--fe-header-h', h + 'px');
    if (!header.classList.contains('is-menu-open')) r.style.setProperty('--header-fixed-top-offset', h + 'px');
  };
  measure();
  if (w.ResizeObserver) { const ro = new w.ResizeObserver(() => (header.isConnected ? measure() : ro.disconnect())); ro.observe(header); }
  add('resize', measure);
  let was = { y: w.scrollY, shown: true }, hold = 0;
  const show = () => { was = { y: w.scrollY, shown: true }; header.classList.remove('is-away'); };
  const onScroll = () => {
    const y = w.scrollY, scrolled = y > 0;
    if (scrolled !== header.classList.contains('is-scrolled')) {
      if (scrolled) header.style.setProperty('--fe-header-bg', (first && w.getComputedStyle(first).getPropertyValue('--section-bg').trim()) || 'var(--paper)');
      header.classList.toggle('is-scrolled', scrolled);
    }
    if (mode !== 'scroll') return;
    if (Date.now() < hold || header.classList.contains('is-menu-open')) { show(); return; }
    was = { y, shown: step(was, y, header.getBoundingClientRect().height).shown };
    header.classList.toggle('is-away', !was.shown);
  };
  onScroll();
  add('scroll', onScroll, { passive: true });
  if (mode !== 'scroll') return;
  // A link to a section on this page scrolls down to it: the header shows and stays while it does.
  const toSection = () => { hold = Date.now() + 1000; show(); };
  add('hashchange', toSection);
  add('click', (e) => {
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const a = e.target.closest?.('a[href*="#"]'), here = w.location;
    if (a?.hash && a.origin === here.origin && a.pathname === here.pathname && a.search === here.search) toSection();
  });
  header.addEventListener('focusin', show);
  header.addEventListener('transitionend', measure);
}
export const HEADER_FIXED_SCRIPT = `(${bindHeaderFixed})(document, addEventListener, ${scrollBackState});`;

// Save keeps the mode for the whole site; a page read back in this browser draws the kept one.
export function keepSiteHeaderFixed(model, store = globalThis.localStorage) {
  if (!model?.header) return;
  try { store.setItem(HEADER_FIXED_KEY, modeOf(model.header.fixed)); } catch {}
}
export function withSiteHeaderFixed(model, store = globalThis.localStorage) {
  if (!model?.header) return model;
  let m = null;
  try { m = store.getItem(HEADER_FIXED_KEY); } catch {}
  // A header already in that mode is left as it is (no fixed: 'off' added), so the page opens as the model it was saved
  // as and its kept undo steps still match it (undo-keep.js).
  return m && FIXED_MODES.some(([k]) => k === m) && m !== modeOf(model.header.fixed) ? { ...model, header: { ...model.header, fixed: m } } : model;
}

// The editor's dialog (page-settings.css). read(): the header's mode; save(mode) only when it changed.
export function openHeaderFixed({ read, save, back }) {
  if (document.querySelector('.page-settings')) return;
  const now = modeOf(read()), host = document.createElement('div');
  host.className = 'page-settings';
  host.innerHTML = `<div class="ps-shade" data-ps="cancel"></div><div class="ps-dialog" role="dialog" aria-modal="true" aria-labelledby="hf-head"><h2 class="ps-head" id="hf-head">Site Header</h2>
<label class="ps-label">Fixed Position<select data-k="fixed">${FIXED_MODES.map(([v, n]) => `<option value="${v}"${now === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
<div class="ps-row"><button type="button" class="ps-cancel" data-ps="cancel">Cancel</button><button type="button" class="ps-save" data-ps="save">Save</button></div></div>`;
  document.body.append(host);
  const pick = host.querySelector('[data-k="fixed"]');
  const close = (keep) => {
    const next = pick.value;
    host.remove(); back?.focus?.();
    if (keep && next !== now) save(next);
  };
  host.addEventListener('click', (e) => { const b = e.target.closest('[data-ps]'); if (b) close(b.dataset.ps === 'save'); });
  host.addEventListener('keydown', (e) => {
    e.stopPropagation(); // the dialog's keys are its own
    if (e.key === 'Escape') { e.preventDefault(); close(false); return; }
    if (e.key !== 'Tab') return;
    const all = [...host.querySelectorAll('select, button')], at = all.indexOf(document.activeElement);
    e.preventDefault(); all[e.shiftKey ? (at <= 0 ? all.length - 1 : at - 1) : (at + 1) % all.length].focus();
  });
  pick.focus();
}
