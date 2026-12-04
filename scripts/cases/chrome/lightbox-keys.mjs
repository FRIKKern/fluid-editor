// scripts/cases/chrome/lightbox-keys.mjs: in an open lightbox the arrows with Alt, Ctrl or Cmd stay the browser's (Alt+Left
// is Back), Home and End show the first and last picture (lightbox.js), and the ? sheet (page-keys.js) lists those keys,
// F, 0 and the accordions' Alt+Shift+Down and Up.
import { bindLightbox } from '../../../app/src/lightbox.js';
import { PAGE_KEY_GROUPS } from '../../../app/src/page-keys.js';

const fakeEl = (extra = {}) => ({
  style: { setProperty() {}, removeProperty() {} },
  dataset: {},
  setAttribute() {}, focus() {}, remove() {},
  closest: () => null,
  ...extra,
});

export default ({ errors }) => {
  const handlers = {};
  let box = null;
  const pics = [1, 2, 3].map((n) => {
    const img = { src: `p${n}.jpg`, alt: `Picture ${n}`, naturalWidth: 4, naturalHeight: 3 };
    return fakeEl({ querySelector: (s) => (s === 'img' ? img : null), getClientRects: () => [{}] });
  });
  const parts = {
    '.cdk-image-lightbox-padder img': fakeEl(),
    '.cdk-lightbox-count': fakeEl({ textContent: '' }),
    '.sqs-lightbox-close': fakeEl(),
  };
  const d = {
    documentElement: { style: {}, clientWidth: 1000 },
    defaultView: {
      innerWidth: 1000, scrollX: 0, scrollY: 0, frameElement: {},
      getComputedStyle: () => ({ paddingRight: '0px', getPropertyValue: () => '' }),
      addEventListener() {}, scrollTo() {},
    },
    body: { append: (b) => { box = b; } },
    createElement: () => fakeEl({ querySelector: (s) => parts[s] || null }),
    querySelector: (s) => (s === '.cdk-image-lightbox' ? box : null),
    querySelectorAll: (s) => (s === '.image-lightbox .fluid-image-container' ? pics : []),
    addEventListener: (type, fn) => { (handlers[type] ||= []).push(fn); },
  };
  bindLightbox(d);
  const fire = (type, e) => { for (const fn of handlers[type] || []) fn(e); };
  const key = (k, mods = {}) => {
    const e = { key: k, target: {}, ctrlKey: false, metaKey: false, altKey: false, shiftKey: false, prevented: false, ...mods };
    e.preventDefault = () => { e.prevented = true; };
    fire('keydown', e);
    return e;
  };
  const count = () => parts['.cdk-lightbox-count'].textContent;

  fire('click', { target: { closest: (s) => (s === '.image-lightbox .fluid-image-container' ? pics[0] : null) } });
  if (!box) { errors.push('lightbox keys: a press on the fake picture opened no lightbox'); return; }
  if (count() !== '1 of 3') errors.push(`lightbox keys: the open box reads '${count()}', not '1 of 3'`);

  for (const mod of ['altKey', 'ctrlKey', 'metaKey']) {
    for (const k of ['ArrowRight', 'ArrowLeft']) {
      const e = key(k, { [mod]: true });
      if (e.prevented) errors.push(`lightbox keys: ${mod}+${k} was prevented, so the browser's own key is swallowed`);
      if (count() !== '1 of 3') errors.push(`lightbox keys: ${mod}+${k} stepped the picture to '${count()}'`);
    }
  }
  if (!key('ArrowRight').prevented || count() !== '2 of 3') errors.push(`lightbox keys: ArrowRight shows '${count()}', not '2 of 3'`);
  if (!key('End').prevented || count() !== '3 of 3') errors.push(`lightbox keys: End shows '${count()}', not '3 of 3'`);
  if (!key('Home').prevented || count() !== '1 of 3') errors.push(`lightbox keys: Home shows '${count()}', not '1 of 3'`);
  if (key('End', { altKey: true }).prevented || count() !== '1 of 3') errors.push('lightbox keys: Alt+End was taken by the lightbox');

  const rows = (name) => (PAGE_KEY_GROUPS.find((g) => g.name === name)?.rows || []).map((r) => r[0]);
  const lb = rows('Lightbox');
  for (const k of ['F', '0', 'Home and End']) if (!lb.includes(k)) errors.push(`lightbox keys: the ? sheet's Lightbox rows leave out ${k}`);
  if (!rows('Accordions').some((k) => k.includes('Alt+Shift'))) errors.push("lightbox keys: the ? sheet's Accordions rows leave out Alt+Shift+Down and Up");
};
