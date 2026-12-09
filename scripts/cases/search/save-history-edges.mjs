import { cpuUsage } from '../../lib/case-timing.mjs';
import { changesOf, dropOldestVersion, keepVersion, markSave } from '../../../app/src/save-versions.js';
import { downloadVersion, versionFileName } from '../../../app/src/save-download.js';
import { cleanName } from '../../../app/src/save-pins.js';
import { fillPictures, pictureOf, readSavedPage, stashPictures } from '../../../app/src/picture-store.js';
import { markdownHtml } from '../../../app/src/markdown.js';
import { unusedHashes } from '../../../app/src/picture-storage.js';
import { escapeHtml, renderBlock } from '../../../app/src/render.js';

export default async ({ query }) => {
  const globals = ['localStorage', 'indexedDB'].map((k) => [k, Object.getOwnPropertyDescriptor(globalThis, k)]);
  const at = new Date(2026, 11, 1, 14, 32).getTime(), key = 'page', sk = `${key}:saves`;
  const page = (title) => ({ title, sections: [{ id: 's', blocks: [] }] });
  const open = (tag, attrs = '') => `<${tag}${attrs}>`, end = (tag) => `</${tag}>`;
  const cdata = (body) => open('![CDATA[' + body + ']]');
  const xmlComment = (body) => open('!--' + body + '--');
  const rows = () => JSON.parse(store.get(sk));
  const store = new Map();
  let blocked = false;
  const storage = {
    getItem: (k) => store.get(k),
    setItem(k, v) { if (blocked) throw new Error('quota'); store.set(k, v); },
    removeItem: (k) => store.delete(k),
  };
  const download = (id) => downloadVersion(key, id, undefined, { store: storage, save() {} });
  const hash = 'a'.repeat(32), data = `data:image/png;base64,${'B'.repeat(200)}`;
  const loadHash = 'c'.repeat(32), downloadHash = 'd'.repeat(32);
  const paddedLoadHash = '1'.repeat(32), paddedDownloadHash = '2'.repeat(32);
  const loadData = `data:image/png;base64,${'C'.repeat(200)}`, downloadData = `data:image/png;base64,${'D'.repeat(200)}`;
  const cssHash = '3'.repeat(32), cssData = `data:image/png;base64,${'E'.repeat(200)}`;
  const pictures = new Map([[hash, data], [loadHash, loadData], [downloadHash, downloadData],
    [paddedLoadHash, loadData], [paddedDownloadHash, downloadData], [cssHash, cssData]]);
  const requested = [];
  let pictureWrites = 0;
  const db = {
    open() {
      const req = { result: { transaction(_name, mode) {
        const tx = { objectStore: () => ({
          get(id) {
            requested.push(id);
            const read = { result: pictures.get(id) };
            queueMicrotask(() => read.onsuccess());
            return read;
          },
          put(src, id) { pictureWrites++; pictures.set(id, src); },
        }) };
        if (mode === 'readwrite') queueMicrotask(() => tx.oncomplete());
        return tx;
      } } };
      queueMicrotask(() => req.onsuccess());
      return req;
    },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: db });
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

    const picture = `store:${hash}`, missingHash = 'b'.repeat(32), missing = `store:${missingHash}`;
    const longer = `${picture}a`, prose = `Reference ${picture}.`;
    const model = { ...page(picture), description: prose, [picture]: 'untouched' };
    model.sections[0].blocks = [
      { id: 'image', src: picture }, { id: 'other', src: longer }, { id: 'missing', src: missing },
      { id: 'text', html: `<p>${prose}</p><img src="${picture}"><img src='${longer}'><img src="${missing}">` },
    ];
    store.set(sk, JSON.stringify([{ at, model }]));
    const result = await download(at);
    const parsed = JSON.parse(result.text);
    const [image, other, absent, rich] = parsed.sections[0].blocks;
    query(parsed.title === picture && parsed.description === prose && parsed[picture] === 'untouched' && other.src === longer,
      'Save download: stored pictures leave titles, prose, object keys and longer tokens untouched');
    query(image.src === data && absent.src === '' && rich.html === `<p>${prose}</p><img src="${data}"><img src='${longer}'><img src="">`
      && result.missing === 1 && requested.join() === [hash, missingHash].join(),
      'Save download: real stored pictures fill exact references and missing pictures are counted once');

    const paddedPage = (src, paddedMissing, bareMissing) => ({ ...page('Padded pictures'), sections: [{ blocks: [{ type: 'text',
      html: `<img src="${src}"><img src='${paddedMissing}'><img src="${bareMissing}"><img src="\u00a0${picture}">`,
    }] }] });
    const paddedMissing = ` \t${missing}\n`;
    const paddedLoad = ` store:${paddedLoadHash} `;
    store.set(key, JSON.stringify(paddedPage(paddedLoad, paddedMissing, missing)));
    query(JSON.stringify(await readSavedPage(key)) === JSON.stringify(paddedPage(loadData, paddedMissing, missing))
      && pictureOf(paddedLoad) === loadData && requested.includes(paddedLoadHash),
      'Saved page load: padded picture addresses resolve and missing picture addresses keep their original spelling');
    const paddedDownload = `\t\n\f\r store:${paddedDownloadHash} \t\n\f\r`;
    store.set(sk, JSON.stringify([{ at, model: paddedPage(paddedDownload, paddedMissing, missing) }]));
    const paddedFile = await download(at);
    query(paddedFile?.text === JSON.stringify(paddedPage(downloadData, '', ''))
      && paddedFile.missing === 1 && requested.includes(paddedDownloadHash),
      'Save download: HTML whitespace around picture addresses is accepted and padded and bare misses count once');

    const literal = `store:${'e'.repeat(32)}`;
    const header = (src, fallback) => `<script>const css = '<style>.hero { background: url(${literal}) }</style>';</script>
<style media="screen">
  .hero { background-image: url( '${src}' ); }
  .fallback { background-image: url(${fallback}), url("${fallback}"); }
  .label::before { content: "url(${literal})"; }
  /* url(${literal}) */
</style>`;
    const oldPage = (h) => ({ ...page('Old page'), codeInjection: { pageHeader: header(`store:${h}`, missing) } });
    store.set(key, JSON.stringify(oldPage(loadHash)));
    const loaded = await readSavedPage(key);
    query(loaded?.codeInjection.pageHeader === header(loadData, missing) && requested.includes(loadHash),
      'Saved page load: This Page Header restores a CSS background from IndexedDB and keeps missing references and literals');
    store.set(sk, JSON.stringify([{ at, model: oldPage(downloadHash) }]));
    const oldFile = await download(at);
    query(JSON.parse(oldFile?.text ?? 'null')?.codeInjection.pageHeader === header(downloadData, '')
      && oldFile.missing === 1 && requested.includes(downloadHash) && !requested.includes(literal.slice(6)),
      'Save download: This Page Header restores a CSS background from IndexedDB and counts a repeated missing CSS picture once');

    const original = { ...page(data), [data]: 'untouched' };
    original.sections[0].blocks = [{ src: data, html: `<img src="${data}" alt="${data}">` }];
    const { json } = await stashPictures(JSON.stringify(original));
    const stored = JSON.parse(json);
    query(stored.title === data && stored[data] === 'untouched' && stored.sections[0].blocks[0].src === picture
      && stored.sections[0].blocks[0].html === `<img src="${picture}" alt="${data}">`,
      'Picture store: storing a picture preserves identical text in titles, object keys and alt text');

    const img = `<img src="${data}">`;
    for (const inert of [`<?x ${img}`, `<!x ${img}`, `<style></style data-q='> ${img}'>`,
      `<script>const a = "<!--<script></script><img src='${data}'>";</script>`]) {
      const saved = await stashPictures(JSON.stringify({ html: inert + img }));
      query(saved.json === JSON.stringify({ html: `${inert}<img src="${picture}">` }),
        `Picture store: ${inert.slice(0, inert.indexOf('<img'))} hides the first image and leaves the next image eligible`);
    }

    const comment = `<!-- background:url(${literal}); mask:url(${data}) -->`;
    const svg = (css) => open('svg') + open('style') + css + end('style') + end('svg');
    const commentOnly = { ...page('Commented picture'), html: svg(comment) };
    const requestedBefore = requested.length;
    let missingComments = 0;
    const withComments = await fillPictures(commentOnly, { missing: () => { missingComments++; return ''; } });
    const commentStash = await stashPictures(JSON.stringify(commentOnly));
    store.set(sk, JSON.stringify([{ at, model: commentOnly }]));
    const commentFile = await download(at);
    query(commentStash.json === JSON.stringify(commentOnly) && withComments.html === commentOnly.html
      && requested.length === requestedBefore && missingComments === 0 && commentFile.missing === 0
      && JSON.parse(commentFile.text).html === commentOnly.html,
      'Picture store: SVG XML comments keep data and store URLs intact without reads or missing pictures');

    for (const raw of ['<!-->', '<!--->', '<!--x--!>', `<!-- background:url(${picture}) --!>`]) {
      const style = (src) => svg(`${raw} body{background:url(${src})}`);
      query((await fillPictures({ html: style(picture) })).html === style(data),
        `Picture store: ${raw} stays intact and the active SVG CSS background restores`);
    }

    const stylesheet = (src) => svg(`${comment}<![CDATA[.hero { background:url(${src}) } <!-- .icon { mask:url('${src}') }]]>`
      + `/* before<!-- between -->url(${literal}) */ .icon { background:url(${src}) }`)
      + `<style><!-- .icon { background:url(${src}) } --></style><img src="${src}">`;
    const savedStyle = { html: stylesheet(picture) }, inlineStyle = { html: stylesheet(data) };
    query((await fillPictures(savedStyle)).html === inlineStyle.html,
      'Picture store: SVG CDATA, active SVG and HTML CSS, and the trailing image restore with XML and CSS comments intact');
    query((await stashPictures(JSON.stringify(inlineStyle))).json === JSON.stringify(savedStyle),
      'Picture store: active SVG and HTML CSS pictures stash without shifting the following markup');

    const svgPage = (css) => ({ ...page('SVG style pictures'), html: svg(css) });
    const urlPrefix = '.hero{background:url("', urlSuffix = '")}';
    const plainUrl = (src) => urlPrefix + src + urlSuffix;
    const splitCdata = (a, b, c) => urlPrefix + a + cdata(b) + c + urlSuffix;
    const splitComment = xmlComment(' kept '), splitPi = open('?fe kept?');
    const notes = splitComment + splitPi;
    const splitText = (a, b, c) => urlPrefix + a + splitComment + b + splitPi + c + urlSuffix;
    const compactText = (src) => urlPrefix + src + notes + urlSuffix;
    const splitStyles = [
      ['text across CDATA', splitCdata, plainUrl],
      ['CDATA into text', (a, b, c) => cdata(urlPrefix + a) + b + c + urlSuffix, (src) => cdata(urlPrefix) + src + urlSuffix],
      ['text into CDATA', (a, b, c) => urlPrefix + a + cdata(b + c + urlSuffix), (src) => urlPrefix + src + cdata(urlSuffix)],
      ['two CDATA runs', (a, b, c) => cdata(urlPrefix + a) + cdata(b + c + urlSuffix), (src) => cdata(plainUrl(src))],
      ['text across a comment and PI', splitText, compactText],
      ['CDATA into text across a comment and PI',
        (a, b, c) => cdata(urlPrefix + a) + splitComment + b + splitPi + c + urlSuffix,
        (src) => cdata(urlPrefix) + src + notes + urlSuffix],
      ['text into CDATA across a comment and PI',
        (a, b, c) => urlPrefix + a + splitComment + b + splitPi + cdata(c + urlSuffix),
        (src) => urlPrefix + src + notes + cdata(urlSuffix)],
      ['two CDATA runs across a comment and PI',
        (a, b, c) => cdata(urlPrefix + a) + splitComment + b + splitPi + cdata(c + urlSuffix),
        (src) => cdata(urlPrefix + src) + notes + cdata(urlSuffix)],
    ];
    const splitDataParts = ['data:im', 'age/svg+xml;b', 'ase64,' + 'M'.repeat(200)];
    const splitData = splitDataParts.join('');
    const splitRef = (id) => ['sto', 're:', id];
    const splitLegacyHash = 'f'.repeat(32), splitLegacyData = 'data:image/svg+xml;base64,' + 'N'.repeat(200);
    const tail = '.tail{color:red}';
    pictures.set(splitLegacyHash, splitLegacyData);
    for (const [label, split, compact] of splitStyles) {
      // Expected XML keeps the surrounding CSS in its original text or CDATA context.
      const saved = await stashPictures(JSON.stringify(svgPage(split(...splitDataParts) + tail)));
      const id = [...pictures].find(([, src]) => src === splitData)?.[0];
      store.set(key, saved.json);
      query(!!id && saved.json === JSON.stringify(svgPage(compact('store:' + id) + tail))
        && JSON.stringify(await readSavedPage(key)) === JSON.stringify(svgPage(compact(splitData) + tail)),
      'Picture store: SVG style ' + label + ' stashes and reloads with well-formed XML');

      const absent = split(...splitRef(missingHash));
      const legacy = svgPage(split(...splitRef(splitLegacyHash)) + absent + tail);
      store.set(key, JSON.stringify(legacy));
      query(JSON.stringify(await readSavedPage(key)) === JSON.stringify(svgPage(compact(splitLegacyData) + absent + tail))
        && requested.includes(splitLegacyHash),
      'Saved page load: SVG style ' + label + ' restores a split store reference and preserves a missing one');
      store.set(sk, JSON.stringify([{ at, model: legacy }]));
      const file = await download(at);
      query(file?.missing === 1 && file.text === JSON.stringify(svgPage(compact(splitLegacyData) + compact('') + tail)),
      'Save download: SVG style ' + label + ' clears the missing split URL and leaves well-formed XML');
    }

    const custom = (src, inert) => `.hero{background:url(${src}),url('${src}'),url("${src}")}
/* background:url(${inert}) */ .label::before{content:"url(${inert})"}`;
    const site = (src, inert) => ({ siteStyles: { css: custom(src, inert) } });
    const beforeCssRead = requested.length;
    const restoredCss = await fillPictures(site(`store:${cssHash}`, literal));
    query(restoredCss.siteStyles.css === custom(cssData, literal) && requested.slice(beforeCssRead).join() === cssHash,
      'Picture store: saved Custom CSS restores quoted and bare image URLs from IndexedDB and skips comments and strings');

    const newCssData = `data:image/png;base64,${'F'.repeat(200)}`;
    const beforeCssSave = pictures.size;
    const savedCss = await stashPictures(JSON.stringify(site(newCssData, newCssData)));
    const cssId = [...pictures].find(([, src]) => src === newCssData)?.[0];
    query(!!cssId && pictures.size === beforeCssSave + 1 && savedCss.json === JSON.stringify(site(`store:${cssId}`, newCssData)),
      'Picture store: Custom CSS stashes one picture for all three URL forms and preserves literal data URLs');
    const code = (src) => ({ type: 'code', codeMode: 'css', html: custom(src, literal) });
    query((await fillPictures(code(`store:${cssHash}`))).html === code(cssData).html
      && (await stashPictures(JSON.stringify(code(newCssData)))).json === JSON.stringify(code(`store:${cssId}`)),
    'Picture store: CSS-mode Code blocks also restore and stash CSS picture URLs');

    for (const quote of ['"', "'"]) {
      const escaped = (src) => `.x{content:${quote}a\\\r\nurl(${src})${quote}}`;
      const fresh = `data:image/png;base64,${(quote === '"' ? 'AP' : 'AQ').repeat(100)}`;
      const beforeWrites = pictureWrites;
      const source = JSON.stringify({ css: escaped(fresh) }, null, 2);
      const ref = { css: escaped(`store:${cssHash}`) };
      query((await stashPictures(source)).json === source && (await fillPictures(JSON.parse(source))).css === escaped(fresh)
        && (await fillPictures(ref)).css === ref.css && pictureWrites === beforeWrites,
      `Picture store: CSS ${quote} strings with an escaped CRLF preserve literal URLs without writing pictures`);
      const active = (src) => ({ css: escaped(fresh) + `.y{background:url(${src})}` });
      const saved = await stashPictures(JSON.stringify(active(fresh)));
      const id = [...pictures].find(([, value]) => value === fresh)?.[0];
      query(!!id && pictureWrites === beforeWrites + 1 && saved.json === JSON.stringify(active(`store:${id}`))
        && JSON.stringify(await fillPictures(JSON.parse(saved.json))) === JSON.stringify(active(fresh)),
      `Picture store: CSS ${quote} strings with an escaped CRLF leave the following URL storable`);
    }


    const setHash = '4'.repeat(32), setData = `data:image/png;base64,${'G'.repeat(200)}`;
    const setPage = (src, inert) => ({ ...page('Responsive picture'), siteStyles: { css:
      `.hero{background:image-set("${src}" 1x type("image/png"), /* "${inert}" */ url('${src}') 2x);
  mask:-webkit-image-set('${src}' 1x)}
/* image-set("${inert}" 1x) */ .label::before{content:"image-set('${inert}' 1x)"}`,
    } });
    pictures.set(setHash, setData);
    store.set(key, JSON.stringify(setPage(`store:${setHash}`, literal)));
    query(JSON.stringify(await readSavedPage(key)) === JSON.stringify(setPage(setData, literal)) && requested.includes(setHash),
      'Saved page load: quoted image-set options restore from IndexedDB with CSS comments and literals intact');
    const newSetData = `data:image/png;base64,${'H'.repeat(200)}`;
    const savedSet = await stashPictures(JSON.stringify(setPage(newSetData, newSetData)));
    const setId = [...pictures].find(([, src]) => src === newSetData)?.[0];
    store.set(key, savedSet.json);
    query(!!setId && savedSet.json === JSON.stringify(setPage(`store:${setId}`, newSetData))
      && JSON.stringify(await readSavedPage(key)) === JSON.stringify(setPage(newSetData, newSetData)),
    'Picture store: quoted image-set options stash and round-trip alongside url() options');

    const escapedUrls = (src, inert) => ({ css: String.raw`
      .hero { background: url("fallback\") url(${inert})"), URL( '${src}' ),
        image-set(url( "${src}" ) 1x, '${src}' 2x); mask: url('fallback\') url(${inert})') }` });
    const escapedSave = await stashPictures(JSON.stringify(escapedUrls(newSetData, newCssData)));
    query(escapedSave.json === JSON.stringify(escapedUrls(`store:${setId}`, newCssData))
      && (await fillPictures(JSON.parse(escapedSave.json))).css === escapedUrls(newSetData, newCssData).css,
    'Picture store: escaped quotes keep embedded URL text literal while quoted URLs and image-set options round-trip');

    const checkPictureRoundTrip = async (name, input, saved, restored = input) => {
      const { json } = await stashPictures(JSON.stringify(input));
      store.set(key, json);
      keepVersion(key, json, at);
      const loaded = await readSavedPage(key);
      const file = await download(rows()[0].id ?? at);
      const expected = JSON.stringify(restored);
      query(json === JSON.stringify(saved) && JSON.stringify(loaded) === expected && file?.text === expected && file.missing === 0,
        'Picture store: ' + name);
    };
    const cssPage = (css) => ({ ...page('CSS URLs'), css: `.hero{background:${css}}` });
    const commentedUrls = (src) => cssPage(`url("${src}" /*keep*/),url( "${src}" /*keep*/ )`);
    await checkPictureRoundTrip('quoted URLs stash, reload and download with trailing CSS comments',
      commentedUrls(newSetData), commentedUrls(`store:${setId}`));
    store.set(sk, JSON.stringify([{ at, model: commentedUrls(missing) }]));
    const commentedDownload = await download(at);
    query(commentedDownload?.missing === 1 && commentedDownload.text === JSON.stringify(commentedUrls('')),
      'Save download: missing quoted URLs leave their trailing CSS comments intact');

    for (const [label, makeUrl] of [
      ['comment before a quote', (src) => `url(/*keep*/ "${src}")`],
      ['nested URL', (src) => `url(url(${src}))`],
      ['comment before a nested URL', (src) => `url(/*c*/ url(${src}))`],
      ['escaped close', (src) => String.raw`url(x\) url(${src}))`],
    ]) {
      const badUrl = cssPage(makeUrl(newCssData));
      await checkPictureRoundTrip(`bad URL with ${label} is preserved`, badUrl, badUrl);
    }
    const badUrls = (src, inert) => cssPage(`url(/*keep*/ "${inert}"), url(url(${inert})), url("${inert}" extra), url(${src})`);
    const badSaved = badUrls(`store:${setId}`, missing);
    store.set(key, JSON.stringify(badSaved));
    store.set(sk, JSON.stringify([{ at, model: badSaved }]));
    const badDownload = await download(at);
    const restoredBad = JSON.stringify(badUrls(newSetData, missing));
    query(JSON.stringify(await readSavedPage(key)) === restoredBad && badDownload?.missing === 0 && badDownload.text === restoredBad,
      'Picture store: reload and download keep invalid URL tokens untouched and restore the next valid URL');

    for (const prefix of ['url("a" "b)"), ', 'url("a" /* ) */ "b"), ', 'url("a" ', String.raw`url(x\\), `,
      ...['\r', '\n', '\f', '\r\n'].map((newline) => `url(x\\${newline}), `),
    ]) {
      const urls = (src) => cssPage(prefix + `url(${src})` + (prefix === 'url("a" ' ? ')' : ''));
      await checkPictureRoundTrip(`URL after ${JSON.stringify(prefix)} stashes and restores`, urls(newSetData), urls(`store:${setId}`));
    }
    const unclosedComment = cssPage(`url("a" /* url(${newCssData})`);
    await checkPictureRoundTrip('unclosed CSS comment keeps its URL text', unclosedComment, unclosedComment);

    const checkScaling = async (name, cases, scan, { batch = 1, limit = Infinity, expected = cases } = {}) => {
      let correct = true;
      const cpu = async (input, output) => {
        const start = cpuUsage();
        const wallStart = performance.now();
        for (let i = 0; i < batch; i++) correct = (await scan(input)) === output && correct;
        const wall = (performance.now() - wallStart) / batch;
        const { user, system } = cpuUsage(start);
        return { cpu: (user + system) / (batch * 1_000), wall };
      };
      for (const [i, input] of cases.entries()) { await cpu(input, expected[i]); await cpu(input, expected[i]); }
      const samples = cases.map(() => []);
      const rounds = 9;
      for (let round = 0; round < rounds; round++) {
        for (let offset = 0; offset < cases.length; offset++) {
          const i = (round + offset) % cases.length;
          samples[i].push(await cpu(cases[i], expected[i]));
        }
      }
      const medians = (kind) => samples.map((times) =>
        times.map((time) => time[kind]).sort((a, b) => a - b)[Math.floor(rounds / 2)]);
      const cpuMedians = medians('cpu');
      const format = (times) => times.map((ms) => ms.toFixed(3)).join(' / ');
      const result = `Picture store: ${name} 1k / 2k / 4k / 8k median ${format(cpuMedians)} ms CPU, ${format(medians('wall'))} ms wall`;
      console.log(result);
      query(correct && cpuMedians[3] < limit
        && cpuMedians[3] < 16 * Math.max(cpuMedians[0], 0.1) && cpuMedians[3] < 8 * Math.max(cpuMedians[1], 0.2),
        result + ' (expected output and linear CPU scaling)');
    };
    const sizes = [1_000, 2_000, 4_000, 8_000];
    const stashJson = async (json) => (await stashPictures(json)).json;
    for (const [label, paragraph] of [
      ['', '<p class="note">Example text</p>\n'],
      [' with &amp;', '<p>&amp;</p>'],
      [' with &amp; and style attributes', '<p style="color:red">&amp;</p>'],
    ]) {
      const inputs = sizes.map((n) => JSON.stringify({ html: paragraph.repeat(n) }));
      await checkScaling('stash image-free paragraphs' + label, inputs, stashJson, { batch: 24, limit: 5 });
    }
    for (const text of ["style='a ", 'style="a ', 'style=style=']) {
      const inputs = sizes.map((n) => JSON.stringify({ html: '<p>&amp;</p>' + text.repeat(n) + '<p>&colon;</p>' }));
      await checkScaling(`scan repeated ${JSON.stringify(text)} before the last ampersand`, inputs, stashJson, { batch: 12, limit: 25 });
    }
    const repeatedAttrs = sizes.map((n) => JSON.stringify({ html: open('img', ' src=' + 'src='.repeat(n) + '&colon;') }));
    await checkScaling('scan repeated attribute names inside one value', repeatedAttrs, stashJson, { batch: 12, limit: 25 });
    const splitId = [...pictures].find(([, src]) => src === splitData)?.[0];
    for (const [label, split, compact] of [['CDATA', splitCdata, plainUrl], ['comment and PI', splitText, compactText]]) {
      const inputs = sizes.map((n) => JSON.stringify(svgPage(split(...splitDataParts).repeat(n))));
      const expected = sizes.map((n) => JSON.stringify(svgPage(compact('store:' + splitId).repeat(n))));
      await checkScaling('stash SVG style URLs split across ' + label, inputs, stashJson, { expected });
    }
    for (const token of ['url(', 'url("', 'url(  ']) {
      for (const comment of ['', '/* base64 */']) {
        const label = JSON.stringify(token) + (comment ? ' with base64 comment' : '');
        const cases = sizes.map((n) => ({ css: token.repeat(n) + comment }));
        // Restoring a picture-free model still scans its CSS, bypassing Save's JSON precheck.
        await checkScaling(`scan ${label}`, cases, fillPictures, { limit: 25 });
        await checkScaling(`stash ${label}`, cases.map((model) => JSON.stringify(model)), stashJson, { batch: 24, limit: 5 });
      }
    }
    for (const [token, repeats] of [['url(', 1], ['url("a" /*', 0.5]]) {
      const inputs = sizes.map((n) => ({ css: token.repeat(n * repeats) + ')' }));
      await checkScaling(`scan ${JSON.stringify(token)} with a lone closing parenthesis`, inputs, fillPictures, { batch: 12, limit: 25 });
    }
    for (const token of ['url("a" /*', 'url("a" "b)', 'url("a" x)', `url(/*c*/ "${newCssData}")`, `url(url(${newCssData}))`]) {
      // The inert data marker makes Save scan the CSS even when a malformed fragment contains no address.
      const inputs = sizes.map((n) => JSON.stringify(cssPage('/* data:image/ */' + token.repeat(n))));
      await checkScaling(`stash malformed URL ${JSON.stringify(token.replaceAll(newCssData, 'DATA'))}`,
        inputs, stashJson, { batch: 8 });
    }

    const quotedCss = (src) => open('i', ` style="background:image-set(&quot;${src}&quot; 1x, &#39;${src}&#39; 2x);`
      + `content:&quot;url(${literal})&quot;"`) + end('i');
    const quotedHash = '6'.repeat(32), quotedData = `data:image/png;base64,${'K'.repeat(200)}`;
    pictures.set(quotedHash, quotedData);
    store.set(key, JSON.stringify({ ...page('Quoted CSS'), html: quotedCss(`store:${quotedHash}`) }));
    const beforeQuotedRead = requested.length;
    query((await readSavedPage(key)).html === quotedCss(quotedData) && requested.slice(beforeQuotedRead).join() === quotedHash,
      'Saved page load: HTML-encoded CSS quotes delimit image-set URLs and keep CSS string literals intact');
    const quotedBody = 'L'.repeat(200), quotedNew = `data:image/png;base64,${quotedBody}`;
    const encodedData = `data&#58;image&#47;png&#59;b&#97;se64,${quotedBody}`;
    const quotedStored = JSON.parse((await stashPictures(JSON.stringify({ html: quotedCss(encodedData) }))).json);
    const quotedId = [...pictures].find(([, src]) => src === quotedNew)?.[0];
    query(!!quotedId && quotedStored.html === quotedCss(`store:${quotedId}`) && (await fillPictures(quotedStored)).html === quotedCss(quotedNew),
      'Picture store: HTML-encoded data URLs in CSS options round-trip with the original quote entities');
    const encodedScheme = '&#100;' + quotedNew.slice(1), encodedColon = quotedNew.replace(':', '&#58;');
    for (const [label, html, encoded] of [
      ['a CSS URL after a quoted >', (src) => `<div title="1>0" style="background:url(${src})">`, encodedScheme],
      ['a src after a quoted >', (src) => `<img title="1>0" src="${src}">`, encodedColon],
      ['a CSS URL after > in its style', (src) => `<div style="content:'>';background:url(${src})">`, encodedScheme],
      ['a CSS URL after < in its style', (src) => `<div style="content:'<';background:url(${src})">`, encodedScheme],
      ['a src after a fake quote in another attribute', (src) => `<img data-x='style="a' src="${src}">`, encodedColon],
      ['a src after a fake quote in text', (src) => `<p>style="hello</p><img src="${src}">`, encodedColon],
      ['an unquoted src after a quoted >', (src) => `<img title="1>0" src=${src}>`, encodedColon],
      ['a style with JSON-escaped whitespace after a quoted >', (src) => `<div title="1>0" style\n=\t"background:url(${src})">`, encodedScheme],
      ['a bare style containing a nonbreaking space', (src) => `<div style=--x:\u00a0;background:url(${src})>`, encodedScheme],
      ['a bare style containing a quote', (src) => `<div style=content:"x";background:url(${src})>`, encodedScheme],
      ['a bare style containing <', (src) => `<div style=--x:<;background:url(${src})>`, encodedScheme],
    ]) {
      const model = (src) => ({ ...page(label), html: html(src) });
      await checkPictureRoundTrip(`entity-encoded picture in ${label} stashes, reloads and downloads`,
        model(encoded), model(`store:${quotedId}`), model(quotedNew));
    }
    for (const [space, escape, unicode] of [['\t', 't', '9'], ['\n', 'n', 'a'], ['\f', 'f', 'c'], ['\r', 'r', 'd']]) {
      for (const quote of ['"', "'", '']) {
        const styled = (src) => ({ html: open('i', ` style${space}=${space}${quote}background:url(${src})${quote}`) + end('i') });
        const json = JSON.stringify(styled(encodedData));
        const expected = JSON.stringify(styled(`store:${quotedId}`));
        const saved = await stashPictures(json);
        const unicodeSaved = await stashPictures(json.replaceAll('\\' + escape, '\\u000' + unicode));
        query(!!quotedId && saved.json === expected && unicodeSaved.json === expected,
          `Picture store: an encoded style URL stashes with ${JSON.stringify(space)} around = and quotes ${JSON.stringify(quote)}`);
      }
    }

    const encodedStyle = (src) => ({ html: svg(plainUrl(src) + cdata(plainUrl(encodedData))) });
    for (const [label, model, encoded] of [
      ['SVG CSS beside literal CDATA', encodedStyle, encodedData],
      ['SVG href', (src) => ({ html: `<svg><image href="${src}"/></svg>` }), encodedData],
      ['unquoted HTML src', (src) => ({ html: `<img src=${src}>` }), '&#100;' + quotedNew.slice(1)],
    ]) {
      const saved = await stashPictures(JSON.stringify(model(encoded)));
      query(!!quotedId && saved.json === JSON.stringify(model(`store:${quotedId}`))
        && JSON.stringify(await fillPictures(JSON.parse(saved.json))) === JSON.stringify(model(quotedNew)),
      `Picture store: an entity-encoded picture in ${label} stashes and reloads`);
    }
    for (const attr of ['data-src', 'poster', 'background', 'xlink:href']) {
      const addressAttr = (src) => ({ html: `<svg><image ${attr}\n=\t'${src}'/></svg>` });
      const saved = await stashPictures(JSON.stringify(addressAttr(encodedData)));
      query(!!quotedId && saved.json === JSON.stringify(addressAttr(`store:${quotedId}`)),
      `Picture store: an entity-encoded picture in the ${attr} attribute stashes`);
    }

    const entityEdges = (src) => ({ html: svg(`.icon{mask:url(&quot;${src}&quot;)}`) });
    const entityEdgeData = 'data:image/png;base64,fj' + quotedBody;
    const entityEdgeSaved = await stashPictures(JSON.stringify(entityEdges('&#100;ata:image/png;base64,&fjlig;' + quotedBody)));
    const entityEdgeId = [...pictures].find(([, src]) => src === entityEdgeData)?.[0];
    query(!!entityEdgeId && entityEdgeSaved.json === JSON.stringify(entityEdges(`store:${entityEdgeId}`))
      && JSON.stringify(await fillPictures(JSON.parse(entityEdgeSaved.json))) === JSON.stringify(entityEdges(entityEdgeData)),
    'Picture store: SVG CSS replaces whole decoded entities and retains quote entities outside the URL');
    const duplicateSrc = (active, ignored) => ({ html: `<img src="valid.png" SRC="${ignored}"><img src SRC="${ignored}">`
      + `<img SRC="${active}" src="${ignored}">` });
    query((await stashPictures(JSON.stringify(duplicateSrc(quotedNew, newCssData)))).json
      === JSON.stringify(duplicateSrc(`store:${quotedId}`, newCssData))
      && JSON.stringify(await fillPictures(duplicateSrc(`store:${quotedId}`, missing))) === JSON.stringify(duplicateSrc(quotedNew, missing)),
    'Picture store: the first HTML attribute wins regardless of capitalization or an omitted value');

    const mdHash = '5'.repeat(32), mdData = `data:image/png;base64,${'I'.repeat(200)}`;
    const markdown = (src, inert) => `![Hero](${src}) and [Open [portrait]](<${src}> "Portrait")\r\n\r\n`
      + `![Poster][poster]\n\n[poster]: <${src}>\n\n`
      + `Plain ${inert} and \`![Code](${inert})\`.\n\n<!--\n\n![Comment](${inert})\n-->\n\n\`\`\`md\n![Example](${inert})\n\`\`\``;
    const mdPage = (src, inert) => ({ ...page('Markdown picture'), sections: [{ blocks: [{ type: 'markdown', text: markdown(src, inert) },
      { type: 'quote', text: `![Quote](${inert})` }] }] });
    pictures.set(mdHash, mdData);
    store.set(key, JSON.stringify(mdPage(`store:${mdHash}`, literal)));
    const loadedMd = await readSavedPage(key);
    query(JSON.stringify(loadedMd) === JSON.stringify(mdPage(mdData, literal)) && requested.includes(mdHash),
      'Saved page load: Markdown picture and link destinations restore from IndexedDB');
    const drawnMd = markdownHtml(loadedMd.sections[0].blocks[0].text);
    query(drawnMd.includes(`<img src="${mdData}" alt="Hero">`) && drawnMd.includes(`<img src="${mdData}" alt="Poster">`)
      && !drawnMd.includes(`<a href="${mdData}"`),
    'Saved page load: restored raster images render in Markdown while data links stay blocked');
    const newMdData = `data:image/png;base64,${'J'.repeat(200)}`;
    const savedMd = await stashPictures(JSON.stringify(mdPage(newMdData, newMdData)));
    const mdId = [...pictures].find(([, src]) => src === newMdData)?.[0];
    store.set(key, savedMd.json);
    query(!!mdId && savedMd.json === JSON.stringify(mdPage(`store:${mdId}`, newMdData))
      && JSON.stringify(await readSavedPage(key)) === JSON.stringify(mdPage(newMdData, newMdData)),
    'Picture store: Markdown destinations stash and round-trip with examples and non-Markdown text intact');

    const codeMarkdown = (src, inert, showSource = false) => ({
      id: showSource ? 'markdown-source' : 'markdown-code', type: 'code', codeMode: 'markdown', showSource, html: markdown(src, inert),
    });
    const mixedMarkdown = (src, inert) => ({ ...page('Markdown in two block types'), sections: [{ blocks: [
      { type: 'markdown', text: markdown(src, inert) }, codeMarkdown(src, inert), codeMarkdown(src, inert, true),
      { type: 'code', codeMode: 'html', html: `![HTML mode](${inert})` },
    ] }] });
    const oldCodeHash = 'abc'.repeat(10) + 'de', oldCodeRef = `store:${oldCodeHash}`;
    const oldCodeData = `data:image/png;base64,${'S'.repeat(200)}`;
    const legacyCode = (src) => ({ ...page('Legacy Code'), sections: [{ blocks: [
      codeMarkdown(src, literal), codeMarkdown(src, literal, true),
    ] }] });
    pictures.set(oldCodeHash, oldCodeData);
    store.set(key, JSON.stringify(legacyCode(oldCodeRef)));
    const oldCodePage = await readSavedPage(key);
    const drawnCode = renderBlock(oldCodePage.sections[0].blocks[0], oldCodePage);
    const shownSource = renderBlock(oldCodePage.sections[0].blocks[1], oldCodePage);
    query(JSON.stringify(oldCodePage) === JSON.stringify(legacyCode(oldCodeData))
      && requested.filter((id) => id === oldCodeHash).length === 1
      && ['Hero', 'Poster'].every((alt) => drawnCode.includes(`<img src="${oldCodeData}" alt="${alt}">`))
      && shownSource.includes('class="source-code"') && shownSource.includes(`![Hero](${oldCodeData})`),
    'Saved page load: legacy Markdown Code images render and are restored in source view');

    const newCodeData = `data:image/png;base64,${'T'.repeat(200)}`;
    const newCodePage = mixedMarkdown(newCodeData, literal), beforeCodeSave = pictures.size;
    const savedCode = await stashPictures(JSON.stringify(newCodePage));
    const codeHash = [...pictures].find(([, src]) => src === newCodeData)?.[0];
    store.set(key, savedCode.json);
    query(!!codeHash && pictures.size === beforeCodeSave + 1 && !savedCode.json.includes(newCodeData)
      && savedCode.json === JSON.stringify(mixedMarkdown(`store:${codeHash}`, literal))
      && JSON.stringify(await readSavedPage(key)) === JSON.stringify(newCodePage),
    'Picture store: both Markdown block types stash one shared image and round-trip without altering examples');

    const withCode = (...blocks) => ({ ...page('Code pictures'), sections: [{ blocks }] });
    const sourceBlock = (codeMode, html, showSource = false) => ({ id: 'code', type: 'code', codeMode, html, showSource });
    const markdownBlock = (text) => ({ type: 'markdown', text });
    const images = (src) => `![Photo](${src})\n\n![Wrapped](<${src}> "Title")`;
    const withMarkdownCode = (src, example) => {
      const source = images(src) + `\n\n\`![Example](${example})\``;
      return withCode(sourceBlock('markdown', source), sourceBlock('markdown', source, true));
    };
    // A one-pixel PNG with enough ancillary text to pass the picture store's size threshold.
    const pngPrefix = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAWXRFWHRDb21tZW50AFRU'
      + 'VFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRUVFRU'
      + 'VFRUVFRUVFRUVFRUVFRUVFRUVEC9RFsAAAAMSURBVHicY2AIOAAAAWQBERHkqesAAAAASUVORK5CYII';
    const completePng = pngPrefix + '=', escapedPng = pngPrefix + String.raw`\=`;
    const legacyPaddingHash = '1fe594ac4dbf85586b4f2c13fb67ec07', legacyPaddingRef = `store:${legacyPaddingHash}`;
    pictures.set(legacyPaddingHash, pngPrefix);
    const legacyAddress = legacyPaddingRef + String.raw`\=`;
    const paddedLegacy = withMarkdownCode(legacyAddress, legacyAddress);
    store.set(key, JSON.stringify(paddedLegacy));
    const beforePaddingRead = requested.length, loadedPadding = await readSavedPage(key);
    const [paddedImage, paddedSource] = loadedPadding.sections[0].blocks;
    const drawnPadding = renderBlock(paddedImage, loadedPadding);
    query(JSON.stringify(loadedPadding) === JSON.stringify(withMarkdownCode(escapedPng, legacyAddress))
      && requested.slice(beforePaddingRead).join() === legacyPaddingHash
      && drawnPadding.includes(open('img', ` src="${completePng}" alt="Photo"`))
      && drawnPadding.includes(open('img', ` src="${completePng}" alt="Wrapped" title="Title"`))
      && renderBlock(paddedSource, loadedPadding).includes(open('pre', ' class="source-code"') + escapeHtml(paddedSource.html) + end('pre')),
    'Picture store: legacy Markdown Code destinations restore escaped padding and leave the inline example literal');

    const markdownImages = (src) => withCode(markdownBlock(images(src)), sourceBlock('markdown', images(src)));
    const missingLegacy = `store:${missingHash}` + String.raw`\=`;
    const missingLegacyPage = markdownImages(missingLegacy), missingLegacyJson = JSON.stringify(missingLegacyPage);
    store.set(key, missingLegacyJson);
    store.set(sk, JSON.stringify([{ at, model: missingLegacyPage }]));
    const missingLegacyFile = await download(at);
    query(missingLegacyFile.missing === 1 && !missingLegacyFile.text.includes('store:')
      && missingLegacyFile.text === JSON.stringify(markdownImages(''))
      && JSON.stringify(await readSavedPage(key)) === missingLegacyJson,
    'Save download: missing legacy Markdown destinations are cleared and counted once, while reload preserves them');

    for (const [prefix, letter] of [
      [String.raw`data:image\/png;base64,`, 'Y'],
      [String.raw`data\:image/png;base64,`, 'Z'],
      [String.raw`d\ata\:image\/png\;b\ase64,`, 'y'],
    ]) {
      const payload = letter.repeat(200), dataUrl = `data:image/png;base64,${payload}`;
      const stashed = await stashPictures(JSON.stringify(markdownImages(prefix + payload)));
      const id = [...pictures].find(([, src]) => src === dataUrl)?.[0];
      store.set(key, stashed.json);
      query(!!id && stashed.json === JSON.stringify(markdownImages(`store:${id}`))
        && JSON.stringify(await readSavedPage(key)) === JSON.stringify(markdownImages(dataUrl)),
      `Picture store: ${prefix} stashes and round-trips in Markdown and Markdown Code`);
    }

    const beforePaddingSave = pictures.size;
    const paddingSave = await stashPictures(JSON.stringify(withMarkdownCode(escapedPng, literal)));
    const paddingId = [...pictures].find(([, src]) => src === completePng)?.[0];
    store.set(key, paddingSave.json);
    const freshPadding = await readSavedPage(key), freshPaddedBlock = freshPadding.sections[0].blocks[0];
    query(!!paddingId && pictures.size === beforePaddingSave + 1 && !paddingSave.json.includes(pngPrefix)
      && paddingSave.json === JSON.stringify(withMarkdownCode(`store:${paddingId}`, literal))
      && JSON.stringify(freshPadding) === JSON.stringify(withMarkdownCode(completePng, literal))
      && renderBlock(freshPaddedBlock, freshPadding).includes(open('img', ` src="${completePng}" alt="Photo"`)),
    'Picture store: fresh Markdown Code saves store a complete image once and reopen both destination forms with their titles and examples');

    const scriptHash = '72'.repeat(16), unused = '74'.repeat(16);
    const scriptRef = `store:${scriptHash}`, scriptData = `data:image/png;base64,${'W'.repeat(200)}`;
    const freshScriptData = `data:image/png;base64,${'X'.repeat(200)}`;
    const refs = [scriptRef, `${scriptRef}A`, `${scriptRef}_`];
    const examples = refs.map((ref) => `![Example](${ref})`).join(' ');
    const snippet = open('img', ` src="${freshScriptData}"`);
    const htmlExample = open('span', ` title="${refs.join(' ')}"`) + refs.join(' ') + end('span')
      + open(`!-- ${refs.join(' ')} --`);
    const literalCode = withCode(
      sourceBlock('javascript', `const ids = ${JSON.stringify(refs)};\nconst snippet = '${snippet}';`),
      sourceBlock('plain', refs.concat(snippet).join('\n')),
      sourceBlock('html', htmlExample),
      sourceBlock(undefined, htmlExample),
      sourceBlock('css', `/* ${refs.join(' ')} */ .label::before{content:"${refs.join(' ')}"}`),
      sourceBlock('markdown', `\`${examples}\`\n\n\`\`\`md\n${examples}\n\`\`\``),
    );
    pictures.set(scriptHash, scriptData);
    const loadedPicture = await fillPictures({ src: scriptRef });
    const sourceJson = JSON.stringify(literalCode, null, 2);
    const beforeSourceRead = requested.length, beforeSourceSave = pictures.size;
    const savedSource = await stashPictures(sourceJson);
    store.set(key, savedSource.json);
    store.set(sk, JSON.stringify([{ at, model: literalCode }]));
    const sourceFile = await download(at);
    query(loadedPicture.src === scriptData && savedSource.json === sourceJson && pictures.size === beforeSourceSave
      && JSON.stringify(await readSavedPage(key)) === JSON.stringify(literalCode)
      && sourceFile.text === JSON.stringify(literalCode) && sourceFile.missing === 0 && requested.length === beforeSourceRead,
    'Picture store: all Code modes preserve literal store tokens on Save, reload and download even when the picture is known');
    query(unusedHashes([scriptHash, legacyPaddingHash, unused], [sourceJson, JSON.stringify(paddedLegacy)]).join() === unused,
      'Picture storage cleanup keeps hashes still present in Code examples and legacy Markdown destinations');

    const mdWithContainers = (src, inert) => `- item\r\n    ![Hero](${src})\r\n\r\n`
      + `  - nested\r\n      ![Nested](${src})\r\n\r\n`
      + `    \`\`\`md\r\n    ![Example](${inert})\r\n    \`\`\`\r\n\r\n`
      + `        ![Code](${inert})\r\n\r\n`
      + `Before <span title="![Literal](${inert})">after</span> ![Inline](${src})`;
    const mdRef = `store:${mdHash}`;
    const inAutolinks = (src) => withCode(
      markdownBlock(`See https://example.test/![photo](${mdRef}) today.`),
      sourceBlock('markdown', `See WWW.example.test/![photo](${newMdData}) today.`),
      markdownBlock(`[See https://example.test/x](${src}) foohttps://example.test/![photo](${src})`),
    );
    const mdStored = `store:${mdId}`;
    await checkPictureRoundTrip('Markdown autolinks keep literal pictures while real destinations stash, reload and download',
      inAutolinks(newMdData), inAutolinks(mdStored));
    const [httpLink, wwwLink, visible] = inAutolinks(newMdData).sections[0].blocks;
    query(markdownHtml(httpLink.text).includes(`href="https://example.test/![photo](${mdRef})"`)
      && markdownHtml(wwwLink.html).includes(`href="http://WWW.example.test/![photo](${newMdData})"`)
      && markdownHtml(visible.text).includes(`<img src="${newMdData}" alt="photo">`),
    'Picture store: Markdown renders the same autolink boundaries used to scan picture addresses');

    for (const [sample, visible] of [
      ['<https://example.test/x>![photo](SRC)', true],
      ['<https://example.test/![photo](SRC)>', false],
      ['<foo![photo](SRC)>', true],
    ]) {
      const source = (src) => sample.replace('SRC', src);
      const model = (src) => withCode(markdownBlock(source(src)), sourceBlock('markdown', source(src)));
      await checkPictureRoundTrip(`Markdown angle spans survive Save, reload and download in ${sample}`,
        model(newMdData), model(visible ? mdStored : newMdData));
      const filled = await fillPictures(model(mdStored));
      const html = markdownHtml(source(newMdData));
      query(JSON.stringify(filled) === JSON.stringify(model(visible ? newMdData : mdStored))
        && html.includes(`<img src="${newMdData}" alt="photo">`) === visible,
      `Picture store: Markdown rendering and fillPictures agree on image visibility in ${sample}`);
    }

    for (const [sample, visible] of [
      ['_https://example.test/![photo](SRC)_', false],
      ['*https://example.test/![photo](SRC)*', false],
      ['~~https://example.test/![photo](SRC)~~', false],
      ['*https://example.test/x*![photo](SRC)', true],
      ['_https://example.test/x_![photo](SRC)', true],
      ['~~https://example.test/x~~![photo](SRC)', true],
      ['foo_https://example.test/![photo](SRC)_', true],
      ['a*https://example.test/x*![photo](SRC)', true],
    ]) {
      const source = (src) => sample.replace('SRC', src);
      const model = (src) => withCode(markdownBlock(source(src)), sourceBlock('markdown', source(src)));
      const input = model(newMdData), stored = model(visible ? mdStored : newMdData);
      await checkPictureRoundTrip(`Markdown emphasis boundaries survive Save, reload and download in ${sample}`, input, stored);
      const filled = await fillPictures(model(mdStored));
      const html = markdownHtml(source(newMdData));
      query(JSON.stringify(filled) === JSON.stringify(model(visible ? newMdData : mdStored))
        && (visible ? html.includes(`<img src="${newMdData}" alt="photo">`)
          : html.includes(`href="https://example.test/![photo](${newMdData})"`) && !html.includes('<img')),
      `Picture store: Markdown rendering and fillPictures agree on image visibility in ${sample}`);
    }
    const noPictureRefs = withCode(markdownBlock('![x](a (bad '.repeat(8_000)),
      sourceBlock('markdown', '_a '.repeat(8_000) + '![x](a)'));
    const beforeMarkdownRead = requested.length;
    query(await fillPictures(noPictureRefs) === noPictureRefs && requested.length === beforeMarkdownRead,
      'Picture store: fillPictures leaves Markdown with no stored picture references intact and makes no IndexedDB reads');

    const commentHash = '414a1c5e93598635f9e07611f284f29e', commentRef = `store:${commentHash}`;
    pictures.set(commentHash, mdData);
    const { stashPictures: stashWithoutPictures } = await import('../../../app/src/picture-store.js?markdown-literals');
    const fence = '```';
    const unstored = `data:image/png;base64,${'Aa'.repeat(100)}`;
    const rawBlocks = [
      ['multiline comment', (body) => xmlComment(` ${body}`)],
      ['list item comment', (body) => `- <!-- ${body.replace(/\n(?=.)/g, '\n  ')}  -->`],
      ['nested list comment', (body) => `  - - <!-- ${body.replace(/\n(?=.)/g, '\n      ')}      -->`],
      ['quoted comment', (body) => `> <!-- ${body.replaceAll('\n', '\n> ')}-->`],
      ['list item fence', (body) => `123456789. ${fence}\n           ${body.replace(/\n(?=.)/g, '\n           ')}           ${fence}`],
      ...['pre', 'textarea', 'script', 'style'].map((tag) => [tag, (body) => open(tag) + body + end(tag)]),
      ['fence inside a comment', (body) => xmlComment(`\n${fence}\n${body}`)],
      ['comment inside a fence', (body) => `${fence}\n<!-- ${body}${fence}`],
    ];
    let unavailableOpens = 0;
    Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: { open() {
      unavailableOpens++;
      throw new DOMException('Picture storage is unavailable', 'SecurityError');
    } } });
    try {
      for (const [label, wrap] of rawBlocks) {
        const source = (src) => wrap(`example\n\n[ref]: ${src}\n`) + '\n\n![Live][ref]';
        const model = (src) => withCode(markdownBlock(source(src)), sourceBlock('markdown', source(src)));
        const literalData = JSON.stringify(model(unstored)), literalRef = model(commentRef);
        const beforeRead = requested.length;
        const saved = await stashWithoutPictures(literalData);
        const filled = await fillPictures(literalRef);
        query(saved.json === literalData && !saved.fail && unavailableOpens === 0
          && filled === literalRef && requested.length === beforeRead
          && markdownHtml(source(unstored)).endsWith('<p>![Live][ref]</p>'),
        `Picture store: ${label} preserves Markdown data and known store URLs without picture storage`);
      }
      const active = JSON.stringify(markdownBlock(`[ref]: ${unstored}`));
      query((await stashWithoutPictures(active)).fail === 'blocked' && unavailableOpens === 1,
        'Picture store: an active Markdown reference requires picture storage');
    } finally {
      Object.defineProperty(globalThis, 'indexedDB', { configurable: true, value: db });
    }
    for (const [source, expected] of [
      [`a <!-- ![](${commentRef})`, `a <!-- ![](${mdData})`],
      [`a <!-- ![Hidden](${commentRef}) --> ![](${commentRef})`, `a <!-- ![Hidden](${commentRef}) --> ![](${mdData})`],
      [`[a <!-- ![](${commentRef})](/about) <!-- ![Hidden](${commentRef}) -->`,
        `[a <!-- ![](${mdData})](/about) <!-- ![Hidden](${commentRef}) -->`],
    ]) {
      const restored = await fillPictures(markdownBlock(source));
      const html = markdownHtml(restored.text);
      query(restored.text === expected && html.includes(`<img src="${mdData}" alt="">`) && !html.includes('Hidden'),
        `Picture store: Markdown comment boundaries preserve the visible image in ${source}`);
    }
    const mdInContainers = await fillPictures(markdownBlock(mdWithContainers(mdRef, literal)));
    const htmlWithContainers = markdownHtml(mdInContainers.text);
    query(mdInContainers.text === mdWithContainers(mdData, literal)
      && ['Hero', 'Nested', 'Inline'].every((alt) => htmlWithContainers.includes(`<img src="${mdData}" alt="${alt}">`))
      && htmlWithContainers.includes(`title="![Literal](${literal})"`),
      'Picture store: Markdown images in list continuations render and literal raw HTML attributes stay intact');
    const stashContainers = await stashPictures(JSON.stringify(markdownBlock(mdWithContainers(newMdData, newMdData))));
    query(JSON.parse(stashContainers.json).text === mdWithContainers(`store:${mdId}`, newMdData),
      'Picture store: Markdown list images stash while code and raw HTML attributes retain their original text');

    for (const [label, prefix] of [
      ['pre continuation', '- item\r\n  <pre>\r\n  ![Literal](LITERAL)'],
      ['nested unclosed comment', '- item\r\n  - child\r\n    <!-- ![Literal](LITERAL)'],
      ['nested closed comment', '- item\r\n  - child\r\n    <!-- ![Literal](LITERAL)\r\n    -->'],
    ]) {
      const model = (src, literal) => markdownBlock(prefix.replace('LITERAL', literal) + `\r\n\r\n[ref]: ${src}\r\n\r\n![Live][ref]`);
      const restored = await fillPictures(model(mdRef, commentRef));
      const stashed = await stashPictures(JSON.stringify(model(newMdData, unstored)));
      query(restored.text === model(mdData, commentRef).text
        && markdownHtml(restored.text).endsWith(`<p><img src="${mdData}" alt="Live"></p>`)
        && stashed.json === JSON.stringify(model(`store:${mdId}`, unstored)),
      `R37 Picture store: ${label} preserves literal addresses and maps the following reference`);
    }

    for (const [label, text] of [
      ['ATX headings', '# `Open\n![Hero](SRC)\n# Close`'],
      ['paragraphs with a blank line', '`Open\r\n \t\r\n![Hero](SRC)\r\nClose`'],
      ['a paragraph and a heading inside a quote', '> `Open\n> # Close` ![Hero](SRC)'],
      ['separate list items', '- `Open\n- Close` ![Hero](SRC)'],
      ['a setext heading and paragraph', '`Open\n===\n![Hero](SRC)\nClose`'],
    ]) {
      const model = (src) => markdownBlock(text.replace('SRC', src));
      const restored = await fillPictures(model(mdRef));
      const stored = await stashPictures(JSON.stringify(model(newMdData)));
      query(restored.text === model(mdData).text && markdownHtml(restored.text).includes(`<img src="${mdData}" alt="Hero">`)
        && stored.json === JSON.stringify(model(`store:${mdId}`)),
      `Picture store: unmatched backticks across ${label} leave the Markdown image visible and storable`);
    }
    const sameParagraph = (src) => markdownBlock(`\`Open\n![Code](${src})\nClose\` ![Hero](${src})`);
    const multilineCode = sameParagraph(mdRef), restoredCode = await fillPictures(multilineCode);
    query(restoredCode.text === multilineCode.text.replace(`![Hero](${mdRef})`, `![Hero](${mdData})`),
      'Picture store: a multiline code span inside one paragraph keeps its literal image example');

    const legacyHash = '8'.repeat(32), legacyData = `data:image/png;base64,${'N'.repeat(200)}`;
    const legacy = (quoted, cell, example) => '> ![Quoted](\r\n>\t<' + quoted + '> "Title")\r\n\r\n'
      + '| First | Second | Third |\n| --- | --- | --- |\n'
      + '`Open | ![One \\| Two](' + cell + ') | Close`\n'
      + '| ' + '`![Literal](' + example + ')` | Text | Text |';
    const legacyPage = (src, example) => ({ ...page('Legacy Markdown'), sections: [{ blocks: [markdownBlock(legacy(src, src, example))] }] });
    const legacyRef = `store:${legacyHash}`;
    pictures.set(legacyHash, legacyData);
    store.set(key, JSON.stringify(legacyPage(legacyRef, legacyRef)));
    const restoredLegacy = await readSavedPage(key);
    const drawnLegacy = markdownHtml(restoredLegacy.sections[0].blocks[0].text);
    query(JSON.stringify(restoredLegacy) === JSON.stringify(legacyPage(legacyData, legacyRef)) && requested.includes(legacyHash)
      && drawnLegacy.includes(`<img src="${legacyData}" alt="Quoted" title="Title">`)
      && drawnLegacy.includes(`<img src="${legacyData}" alt="One | Two">`),
    'Picture store: legacy images render in quoted continuations and table cells while inline code stays literal');
    query((await stashPictures(JSON.stringify(legacyPage(newMdData, newMdData)))).json === JSON.stringify(legacyPage(`store:${mdId}`, newMdData)),
      'Picture store: saving quoted continuations and table destinations preserves the original Markdown');

    const linkLabel = '[``before ![Foo `literal](SRC)](/about) ``';
    for (const source of ['![Foo `literal](SRC) `', '![Foo `literal](SRC "a ` title")',
      '# ![Foo `literal](SRC) `', '> ![Foo `literal](SRC) `', '| Image |\n| --- |\n| ![Foo `literal](SRC) ` |',
      '[![Foo `literal](SRC)](/about) `', linkLabel, `## ${linkLabel}`, `| Image |\n| --- |\n| ${linkLabel} |`,
      `> A quote\r\n${linkLabel}`, '[``before ![Foo `literal](SRC)](/about "a `` title")',
      '[``before ![Foo `literal](SRC)][about] ``\n\n[about]: /about']) {
      const model = (src) => markdownBlock(source.replace('SRC', src));
      const restored = await fillPictures(model(legacyRef));
      query(restored.text === model(legacyData).text && markdownHtml(restored.text).includes(`<img src="${legacyData}" alt="Foo \`literal"`)
        && (await stashPictures(JSON.stringify(model(newMdData)))).json === JSON.stringify(model(`store:${mdId}`)),
      `Picture store: the image destination survives a literal backtick in ${source}`);
    }
    for (const source of [
      '[``![Example](CODE)`` ![Hero](SRC)](/about "literal ` in the title")',
      '## [``![Example](CODE)`` ![Hero](SRC)](/about)',
      '| Images |\n| --- |\n| [``![Example](CODE)`` ![Hero](SRC)](/about) |',
      '> [``![Example](CODE)\ncontinued`` ![Hero](SRC)](/about)',
      '\\``![Example](CODE)` ![Hero](SRC)',
    ]) {
      const model = (src) => markdownBlock(source.replace('CODE', legacyRef).replace('SRC', src));
      const restored = await fillPictures(model(legacyRef));
      const html = markdownHtml(restored.text);
      query(restored.text === model(legacyData).text && html.includes(`<code>![Example](${legacyRef})`)
        && html.includes(`<img src="${legacyData}" alt="Hero">`),
      `Picture store: a code span stays literal beside a real image in ${source}`);
    }

    store.set(sk, JSON.stringify([{ at, model: { sections: 'broken' } }]));
    query(await download(at) === null, 'Save download: a malformed history row cannot produce a page file');
  } finally {
    for (const [k, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, k, descriptor); else delete globalThis[k];
    }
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
