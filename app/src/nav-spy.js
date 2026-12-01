// The published header marks the link to the section in view (ours: a common one-page-site pattern). A header link
// (a nav link, or an action such as 'Contact' to #contact) whose address is this page with a #name (#services, /#about
// on the home page, page.html?page=home#team after page.html's rewrite) points at the element of that id; the one
// holding the middle of the window marks its links aria-current="location" (site.css underlines it, in the phone menu
// too). Above the first such section none is marked; a link that had aria-current="page" gets it back when its
// section leaves. Following one of those links moves the mark once the scroll ends, not on each section it passes.
// Links to other pages are left alone. The copies of the nav links in the header's More menu (header-more.js, class
// header-more-item) are marked as their links are.
// header-menu.js runs this after MENU_SCRIPT on every header draw; it names nothing outside itself (page.html passes
// an addEventListener that a redraw aborts).
export function bindNavSpy(d, add) {
  const header = d.getElementById('header'), w = d.defaultView;
  if (!header) return;
  const was = new WeakMap(); // each link's aria-current as drawn
  const key = (u) => u.origin + u.pathname.replace(/\/index\.html$/, '/') + u.search;
  // [link, its section] for each header link to an element on this page; read each time, so a changed nav counts.
  const pairs = () => {
    const here = key(new URL(w.location.href)), out = [];
    for (const a of header.querySelectorAll('.header-nav-item, .header-more-item, .header-action')) {
      let u, id;
      try { u = new URL(a.href); id = decodeURIComponent(u.hash.slice(1)); } catch { continue; }
      const el = id && key(u) === here ? d.getElementById(id) : null;
      if (!el || header.contains(el)) continue;
      if (!was.has(a)) was.set(a, a.getAttribute('aria-current'));
      out.push([a, el]);
    }
    return out;
  };
  const update = () => {
    const mid = w.innerHeight / 2, all = pairs();
    const hit = all.find(([, el]) => { const r = el.getBoundingClientRect(); return r.height > 0 && r.top <= mid && r.bottom > mid; });
    for (const [a, el] of all) {
      const v = hit && el === hit[1] ? 'location' : was.get(a);
      if (v) a.setAttribute('aria-current', v); else a.removeAttribute('aria-current');
    }
  };
  let raf = 0, held = 0;
  const later = () => { if (!raf) raf = w.requestAnimationFrame(() => { raf = 0; update(); }); };
  const release = () => { clearTimeout(held); held = 0; update(); };
  // A followed link: the mark waits for the scroll to end (scrollend, or 150 ms with no scroll where it has none).
  header.addEventListener('click', (e) => {
    const a = e.target.closest?.('.header-nav-item, .header-more-item, .header-action');
    if (!a || !pairs().some(([x]) => x === a)) return;
    clearTimeout(held); held = setTimeout(release, 150);
  });
  add('scroll', () => { if (held) { clearTimeout(held); held = setTimeout(release, 150); } else later(); }, { passive: true });
  add('scrollend', () => { if (held) release(); });
  add('resize', later);
  update();
}
export const NAV_SPY_SCRIPT = `(${bindNavSpy})(document, addEventListener);`;
