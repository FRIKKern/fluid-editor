// single file page views: each page Export Site's one file switches to counts for a Promotional Pop-up (promo-pageviews.js).
import { onPageShown } from '../../../app/src/promo-pageviews.js';
import { qualifies } from '../../../app/src/promo-visits.js';
import { PROMO_SCRIPT } from '../../../app/src/promo-popup.js';

const fakeStore = () => {
  const m = new Map();
  return { get length() { return m.size; }, key: (i) => [...m.keys()][i] ?? null, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); } };
};

export default function ({ is }) {
  const waits = [], win = { localStorage: fakeStore(), feWaitPromo: (on) => waits.push(on) };
  const box = { dataset: { visits: JSON.stringify({ pages: 3 }), days: '7' } };
  onPageShown(win, box, { route: '' });
  onPageShown(win, box, { route: 'about' });
  const v = onPageShown(win, box, { route: 'about' });
  is("single file page views: routes '', 'about', 'about' count pages 2 (the repeat counts nothing)", v?.pages === 2 && !waits.length);
  const v4 = onPageShown(win, box, { route: 'services' });
  is("single file page views: a fourth for 'services' makes qualifies({ pages: 3 }) true and starts the wait", v4?.pages === 3 && qualifies({ pages: 3 }, v4) && waits.join() === 'true');
  const v5 = onPageShown(win, box, { route: '404', missing: true });
  is('single file page views: a call for the missing page counts nothing', v5?.pages === 3);
  const v6 = onPageShown(win, box, { route: 'contact', first: true });
  is('single file page views: the page shown at load counts nothing more', v6?.pages === 3);
  const only = [], one = { localStorage: fakeStore(), feWaitPromo: (on) => only.push(on) }, onlyBox = { dataset: { route: '', days: '7' } };
  onPageShown(one, onlyBox, { route: 'about' }); onPageShown(one, onlyBox, { route: '' });
  is('single file page views: a pop-up for one page waits only on that page', only.join() === 'false,true');
  let parses = true;
  try { new Function(PROMO_SCRIPT); } catch { parses = false; }
  is("single file page views: PROMO_SCRIPT holds 'onPageShown' and parses with new Function", PROMO_SCRIPT.includes('function onPageShown') && PROMO_SCRIPT.includes("'fe-page-shown'") && parses);
}
