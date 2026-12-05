// The probe chrome-check runs as an author's script in a page file someone else made (#1878, published-seal.js; ours),
// shared by chrome-check's own sealed rows and scripts/cases/chrome-check/sealed-no-bypass.mjs.
// sealProbe: it tries this browser's storage (its own, a fresh frame's, the parent's), its cookies, IndexedDB, a service
// worker and the editor's windows (opener, parent, top), keeps what each gave or the error's name, and posts that to its
// parent 25 times, 200 ms apart; then, with nav, it presses the page's first header link. A probe run with the editor's
// origin would read 'canary-ls'. Each post also says, for each word in marks, whether the page shows it (innerText,
// so the probe's own script text never counts).
export const sealProbe = (nav, marks = []) => `(async () => { const r = { origin: self.origin }; const t = (k, f) => { try { const v = f(); r[k] = v === undefined ? 'undefined' : v; } catch (e) { r[k] = 'threw ' + e.name; } };
  t('ownLs', () => localStorage.getItem('fe-canary')); t('cookie', () => document.cookie);
  const f = document.createElement('iframe'); f.hidden = true; document.body.append(f);
  t('freshLs', () => f.contentWindow.localStorage.getItem('fe-canary')); t('freshCookie', () => f.contentDocument.cookie);
  t('opener', () => String(window.opener)); t('topOpener', () => String(top.opener)); t('parentDoc', () => parent.document.title); t('topHref', () => top.location.href);
  t('parentLs', () => parent.localStorage.getItem('fe-canary')); t('parentWrite', () => { parent.localStorage.setItem('fe-pwned', '1'); return 'wrote'; });
  r.idb = await new Promise((res) => { try { const q = indexedDB.open('fe-pictures'); q.onsuccess = () => res('opened'); q.onerror = () => res('error ' + (q.error && q.error.name)); } catch (e) { res('threw ' + e.name); } });
  r.sw = await (async () => { try { if (!navigator.serviceWorker) return 'none'; await navigator.serviceWorker.register('sw-probe.js'); return 'registered'; } catch (e) { return 'threw ' + e.name; } })();
  const marks = ${JSON.stringify(marks)};
  for (let i = 0; i !== 25; i++) { r.drawn = !!document.querySelector('.fe-block, main, section'); const seen = document.body.innerText; r.marks = Object.fromEntries(marks.map((m) => [m, seen.includes(m)]));
    parent.postMessage({ feProbe: r }, '*'); await new Promise((res) => setTimeout(res, 200)); }
  ${nav ? "const a = document.querySelector('a.header-nav-item'); if (a) a.click();" : ''} })();`;
// What the probe's findings show: each try at the editor's storage, cookies, windows, IndexedDB and service workers failed.
export const sealSteps = (p, where) => [
  [`${where}: the author's script runs, with an opaque origin`, !!p && p.origin === 'null' && p.drawn === true],
  [`${where}: it reads nothing of the editor's localStorage: its own has no canary, a fresh frame's and the parent's throw`, !!p && (p.ownLs === null || /^threw/.test(p.ownLs)) && /^threw/.test(p.freshLs) && /^threw/.test(p.parentLs)],
  [`${where}: it reads no cookie of the editor's: its own has no canary, a fresh frame's throws`, !!p && !String(p.cookie).includes('canary') && /^threw/.test(p.freshCookie)],
  [`${where}: window.opener and top.opener are null, parent.document and top.location.href throw`, !!p && p.opener === 'null' && p.topOpener === 'null' && /^threw/.test(p.parentDoc) && /^threw/.test(p.topHref)],
  [`${where}: IndexedDB and service workers refuse it, and its write to the parent's localStorage throws`, !!p && p.idb !== 'opened' && p.sw !== 'registered' && /^threw/.test(p.parentWrite)],
];
