import { changesOf, dropOldestVersion, keepVersion, markSave } from '../../../app/src/save-versions.js';
import { downloadVersion, versionFileName } from '../../../app/src/save-download.js';
import { cleanName } from '../../../app/src/save-pins.js';

export default async ({ query }) => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const at = new Date(2026, 11, 1, 14, 32).getTime(), key = 'page', sk = `${key}:saves`;
  const page = (title) => ({ title, sections: [{ id: 's', blocks: [] }] });
  const rows = () => JSON.parse(store.get(sk));
  const store = new Map();
  let blocked = false;
  const storage = {
    getItem: (k) => store.get(k),
    setItem(k, v) { if (blocked) throw new Error('quota'); store.set(k, v); },
    removeItem: (k) => store.delete(k),
  };
  const download = (id) => downloadVersion(key, id, undefined, { store: storage, save() {}, fill: async (m) => m });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  try {
    keepVersion(key, JSON.stringify(page('First')), at);
    keepVersion(key, JSON.stringify(page('Second')), at);
    const [second, first] = rows();
    markSave(key, first.at, { pin: true });
    const secondFile = await download(second.id);
    query(first.at === second.at && rows()[1].pin === true && !rows()[0].pin
      && JSON.parse(secondFile?.text ?? 'null')?.title === 'Second' && secondFile.name === 'second-14-32.json',
    'Save history: same-millisecond saves can be pinned and downloaded independently at their original time');

    store.set(sk, JSON.stringify([{ at, model: page('Second') }, { at, model: page('First') }]));
    query(JSON.parse((await download(`${at}:2`))?.text ?? 'null')?.title === 'First',
      'Save history: both versions can be selected in an older history with equal timestamps');

    const before = store.get(sk);
    blocked = true;
    const marked = markSave(key, at, { name: 'Pinned copy' });
    const dropped = store.has(sk) && dropOldestVersion(key);
    query(marked === false && dropped === false && store.get(sk) === before, 'Save history: failed writes preserve the existing list and report failure');
    blocked = false;

    const picture = `store:${'a'.repeat(32)}`, prose = `Reference ${picture}a`;
    const model = { ...page(prose), [picture]: 'untouched' };
    model.sections[0].blocks = [{ id: 'image', src: picture }, { id: 'text', html: `<img src="${picture}">` }];
    store.set(sk, JSON.stringify([{ at, model }]));
    const result = await download(at);
    const parsed = JSON.parse(result.text);
    query(parsed.title === prose && parsed[picture] === 'untouched' && parsed.sections[0].blocks[0].src === ''
      && parsed.sections[0].blocks[1].html === '<img src="">' && result.missing === 1,
    'Save download: missing pictures are counted once, with keys and longer tokens preserved');
    store.set(sk, JSON.stringify([{ at, model: { sections: 'broken' } }]));
    query(await download(at) === null, 'Save download: a malformed history row cannot produce a page file');
  } finally {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor); else delete globalThis.localStorage;
  }

  const longName = versionFileName('東京'.repeat(200), at);
  query(new TextEncoder().encode(longName).length <= 255 && longName.endsWith('-14-32.json'), 'Save download: long Unicode names fit a filename and retain the clock');
  query(versionFileName('/..?<>', at) === 'page-14-32.json', 'Save download: a title with no filename characters uses page');
  query(cleanName(` ${'a'.repeat(79)}🦊b `) === `${'a'.repeat(79)}🦊`, 'Save pin: an emoji at the end of a name stays whole');

  const model = { sections: [{ id: 'a', blocks: [] }, { id: 'b', blocks: [] }], footer: [{ id: 'f', blocks: [{ id: 'text', html: '<p>Before</p>' }] }] };
  const reordered = { ...model, sections: [...model.sections].reverse() };
  query(changesOf(model, reordered) === '2 sections changed', 'Save history: reordering sections counts the sections that move');
  const footerEdit = structuredClone(model);
  footerEdit.footer[0].blocks[0].html = '<p>After</p>';
  query(changesOf(model, footerEdit) === '1 section, 1 block changed', 'Save history: edits to a footer block count in the diff');
};
