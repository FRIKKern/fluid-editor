// Scout 18, slice 4. Walk the demo with real keys, including a redraw and a second Preview at phone width.
// Count distinct headings, so circling back to the same button cannot make up for a missing one.
import { BASE } from '../../lib/base.mjs';
import { STUB_JS } from '../../lib/clip-guard.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  const read = (body) => evalJs(S, `(() => { const f = document.getElementById('site-frame'), d = f.contentDocument;
    const inFrame = document.activeElement === f, e = inFrame ? d.activeElement : document.activeElement; ${body} })()`);
  const state = () => read(`return JSON.stringify({ preview: document.body.classList.contains('is-preview'), width: f.contentWindow.innerWidth,
    tabs: [...d.querySelectorAll('.fluid-engine > .fe-block')].filter(b => b.tabIndex >= 0).map(b => b.dataset.blockId),
    links: d.querySelectorAll('.fe-hlink').length });`);
  const key = async (k, ms = 50) => { browser(S, 'press', k); await pause(ms); };
  const walk = async () => {
    const stops = [];
    evalJs(S, STUB_JS);
    for (let i = 0; i < 22; i++) {
      await key('Tab', 180); // the # fades in over 150 ms
      const stop = read(`if (!inFrame) return null;
        const cs = getComputedStyle(e), q = e.getBoundingClientRect();
        return JSON.stringify({ editor: e.matches('.fe-block') || !!e.closest('.fe-indicator, .fe-label, .fe-grid-row, .fe-phone-empty, .blank-hint, .fe-footer-rule'),
          name: e.getAttribute('aria-label') || e.innerText?.trim() || '', copy: e.matches('button.fe-hlink') ? e.parentElement.id : '',
          ring: e.matches(':focus-visible') && cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 && cs.outlineColor !== 'rgba(0, 0, 0, 0)'
            && +cs.opacity > 0 && q.width > 0 && q.height > 0 && q.bottom > 0 && q.top < f.contentWindow.innerHeight });`);
      if (!stop) break;
      if (stop.copy && !stops.some(s => s.copy)) await key('Enter');
      stops.push(stop);
    }
    const editor = stops.filter(s => s.editor), links = stops.filter(s => s.copy);
    const copied = read('return f.contentWindow.__fxClip.data;');
    return { stops: stops.length, editor: editor.length, unnamed: editor.filter(s => !s.name).length,
      reached: new Set(links.map(s => s.copy)).size, rings: links.filter(s => s.ring && /^Copy link to .+/.test(s.name)).length,
      copied: !!links.length && copied === BASE + '/page.html?saved#' + encodeURIComponent(links[0].copy) };
  };
  viewport(S, 1440, 900); cleanStart(S, BASE);
  evalJs(S, "sessionStorage.clear(); sessionStorage.setItem('fluid-editor:phone-width:v1', '390');");
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe && !!document.getElementById("site-frame")?.contentDocument?.querySelector(".fe-block"))()', 20);
  await pause(800);
  const edit = state();
  browser(S, 'click', '#preview'); await pause(600);
  const opened = state();
  await key('Shift+Tab'); const reload = read('return e.id;');
  await key('Shift+Tab'); const device = read('return e.id;');
  await key('Tab'); await key('Enter', 600); // Reload page preview
  const redrawn = state();
  await key('Tab'); const toggle = read('return e.id;');
  const desktop = await walk();
  await key('Escape', 500);
  const back = state();
  read("document.getElementById('preview').focus(); return 1;");
  await key('Tab');
  const block = read("return inFrame && e.matches('.fe-block') && e.dataset.blockId;");
  await key('Enter', 250);
  const picked = read('return fe.sel?.bid || null;');
  const restored = !edit.preview && !edit.links && edit.tabs.length > 0 && JSON.stringify(edit) === JSON.stringify(back) && !!block && picked === block;

  browser(S, 'click', '#bp-mobile'); await pause(500);
  browser(S, 'click', '#preview'); await pause(600);
  const reopened = state(), phone = await walk();
  await key('Escape', 500);
  const ok = reload === 'reload-preview' && device === 'bp-desktop' && toggle === 'preview' && restored && reopened.width === 390 &&
    [opened, redrawn, reopened].every(s => s.preview && !s.tabs.length && s.links >= 8) &&
    [desktop, phone].every(w => !w.editor && !w.unnamed && w.reached >= 8 && w.rings === w.reached && w.copied) &&
    desktop.reached === redrawn.links && phone.reached === reopened.links;
  add('Preview Tab scout 18: the bar leads to named heading links with visible rings, skips editor blocks and gives Edit its keys back',
    ok, JSON.stringify({ reload, device, toggle, tabs: [edit, opened, redrawn, back].map(s => s.tabs.length), desktop, restored, phoneWidth: reopened.width, phone }));
  evalJs(S, '(() => { sessionStorage.clear(); localStorage.clear(); return 1; })()');
};
