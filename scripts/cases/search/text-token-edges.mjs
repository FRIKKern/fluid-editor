import { fillTokens } from '../../../app/src/text-tokens.js';
import { cpuUsage, unitBaseline } from '../../lib/case-timing.mjs';

export default ({ query }) => {
  const ctx = { year: 2026, site: '<A & B>', page: 'About', now: new Date(2026, 11, 8).getTime() };
  const check = (input, expected) => {
    const actual = fillTokens(input, ctx);
    query(actual === expected, `Text tokens in ${JSON.stringify(input)}: ${JSON.stringify(actual)}`);
  };
  check('<p title="1 > 0 {year}" data-note=\'{page} > x\'>{site} {{year}}</p>',
    '<p title="1 > 0 {year}" data-note=\'{page} > x\'>&lt;A &amp; B&gt; {year}</p>');
  check('<!-- <code> > {year} --> <pre><code>{page}</code>{site}</pre> {page}',
    '<!-- <code> > {year} --> <pre><code>{page}</code>{site}</pre> About');
  check('<!-->{page}', '<!-->About');
  check('<!--->{page}', '<!--->About');
  check('<!--x--!>{page}', '<!--x--!>About');
  check('<!--x-><code>{page}', '<!--x-><code>{page}');
  check('<?x {year}>tail', '<?x {year}>tail');
  check('</!{year}>tail', '</!{year}>tail');
  check('<?x "{year}> {page}', '<?x "{year}> About');
  check('</ {year}', '</ {year}');
  check('<svg><title/></svg>{page}', '<svg><title/></svg>About');
  check('<svg><g><title data-label="> {year}" /></g></svg>{page}',
    '<svg><g><title data-label="> {year}" /></g></svg>About');
  check('<svg><title>{page}</title><style/><script/></svg>{page}',
    '<svg><title>About</title><style/><script/></svg>About');
  check('<svg><foreignObject><title/>{page}</title>{page}</foreignObject></svg>{page}',
    '<svg><foreignObject><title/>{page}</title>About</foreignObject></svg>About');
  check('<svg/><title/>{page}</title>{page}', '<svg/><title/>{page}</title>About');
  check('<svg id=chart/><title>{page}</title></svg>{page}', '<svg id=chart/><title>About</title></svg>About');
  const cdata = '<![CDATA[Price > {year} <code>{page}</code> {{site}} ]]]>';
  const bogus = '<![CDATA[Price > <span data-token="year">2026</span> <code>{page}</code> {site} ]]]>';
  check(`<svg><text>${cdata}</text></svg>{page}`, `<svg><text>${cdata}</text></svg>About`);
  check('<svg><text><![CDATA[Price > {year}]]', '<svg><text><![CDATA[Price > {year}]]');
  check(`<p>${cdata}</p>{page}`, `<p>${bogus}</p>About`);
  for (const tag of ['title', 'desc', 'foreignObject']) {
    check(`<svg><${tag}>${cdata}<div>${cdata}</div>${cdata}</${tag}></svg>`,
      `<svg><${tag}>${cdata}<div>${bogus}</div>${cdata}</${tag}></svg>`);
  }
  check(`<math><mtext>${cdata}<span>${cdata}</span><mglyph>${cdata}</mglyph></mtext></math>`,
    `<math><mtext>${cdata}<span>${bogus}</span><mglyph>${cdata}</mglyph></mtext></math>`);
  check(`<math><annotation-xml encoding='text/html'>${cdata}<div>${cdata}</div></annotation-xml></math>`,
    `<math><annotation-xml encoding='text/html'>${cdata}<div>${bogus}</div></annotation-xml></math>`);
  check(`<math><annotation-xml encoding='Application&sol;XHTML&#43;XML'><div>${cdata}</div></annotation-xml></math>`,
    `<math><annotation-xml encoding='Application&sol;XHTML&#43;XML'><div>${bogus}</div></annotation-xml></math>`);
  check(`<svg><g><p>${cdata}</p>`, `<svg><g><p>${bogus}</p>`);
  check(`<svg><g><font face='serif'>${cdata}</font>`, `<svg><g><font face='serif'>${bogus}</font>`);
  check(`<svg><desc><g><svg><text>${cdata}</text></svg>${cdata}</g>${cdata}</desc></svg>`,
    `<svg><desc><g><svg><text>${cdata}</text></svg>${bogus}</g>${cdata}</desc></svg>`);
  check(`<svg><foreignObject><br>${cdata}</foreignObject></svg>`, `<svg><foreignObject><br>${cdata}</foreignObject></svg>`);
  const pageCdata = '<![CDATA[> {page}]]>', pageInHtml = '<![CDATA[> About]]>';
  const paragraphClosers = 'address article aside blockquote center dd details dialog dir div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hgroup li listing main menu nav ol p pre search section summary table ul xmp'.split(' ');
  const integrationPoints = [
    ...['desc', 'foreignObject', 'title'].map((tag) => `<svg><${tag}>`),
    ...['mi', 'mo', 'mn', 'ms', 'mtext'].map((tag) => `<math><${tag}>`),
    '<math><annotation-xml encoding="text/html">', '<math><annotation-xml encoding="application/xhtml+xml">',
  ];
  check(`<svg><foreignObject><p>x<hr>${pageCdata}`, `<svg><foreignObject><p>x<hr>${pageCdata}`);
  for (const point of integrationPoints) {
    for (const close of ['<hr>', '<hr/>', ...paragraphClosers.map((tag) => `<${tag}>y</${tag}>`)]) {
      const prefix = `${point}<p><span>x${close}`;
      check(`${prefix}${pageCdata}{page}`, `${prefix}${pageCdata}About`);
    }
    for (const [tags, foreign] of [
      ['<p><br>', false], ['<p><button><hr></button>', false], ['<p><object><hr></object>', false],
      ['<p><option>y</option>', false], ['<p><optgroup>y</optgroup>', false],
      ['<option>x<option>y</option>', true], ['<option>x<optgroup>y</optgroup>', true],
      ['<h1><p><h2>y</h2>', true], ['<li><div><p><li>y</li>', true], ['<dt><p><dd>y</dd>', true],
      ['<button><p><button>y</button>', true],
      ['<li><ul><p><li>y</li></ul>', false], ['<p><ruby><rb>x<rtc>y<rt>z</ruby>', false],
    ]) {
      check(`${point}${tags}${pageCdata}{page}`, `${point}${tags}${foreign ? pageCdata : pageInHtml}About`);
    }
  }
  check(`<svg><foreignObject><p><svg><desc><hr>${pageCdata}</desc></svg>${pageCdata}`,
    `<svg><foreignObject><p><svg><desc><hr>${pageCdata}</desc></svg>${pageInHtml}`);
  check('<svg><foreignObject><select><select><![CDATA[>{site}]]></foreignObject></svg>',
    '<svg><foreignObject><select><select><![CDATA[>{site}]]></foreignObject></svg>');
  for (const [tags, foreign] of [
    ['<select><option><select>', true], ['<select><div><input>', true], ['<select><input type="hidden">', true],
    ['<select><textarea>{page}</textarea>', false], ['<select><textarea>{page}</textarea></select>', true],
    ['<select><keygen>', false], ['<select><div></select>', true], ['<select><object><input></object>', false],
    ['<select><object></select></object>', false], ['<select><template><input></template>', false],
    ['<select><template><select></select></template>', false],
    ['<select><svg><desc><input></desc></svg>', false], ['<select><svg><g></select>', true],
    ['<table><table></table>', true], ['<table><caption><table></table>', false],
    ['<table><tr><td><table></table>', false], ['<table><tr><td><table></td></table></table>', true],
    ['<table><td><select><td></td></table>', true], ['<table><td><select></tbody></table>', true],
    ['<table><tbody><tr><td><select></thead>', false], ['<table><select><input type="HIDDEN">', false],
    ['<table><tr><td><svg><desc><tr></table>', true], ['<table><colgroup><div></table>', true],
    ['<colgroup>', true], ['<td>', true], ['<thead>', true],
    ['<object><div></object>', true], ['<form><div></form>', false], ['<form><div></form></div>', true],
    ['<h1><span></h2>', true], ['<ol><li><ol></li></ol>', false], ['<a><a></a>', true], ['<nobr><nobr></nobr>', true],
  ]) {
    const prefix = `<svg><foreignObject>${tags}`;
    check(`${prefix}${pageCdata}{page}`, `${prefix}${foreign ? pageCdata : pageInHtml}About`);
  }
  check(`<form><svg><foreignObject><p>x<form>y</form>${pageCdata}`,
    `<form><svg><foreignObject><p>x<form>y</form>${pageInHtml}`);
  check(`<form><svg><foreignObject><template><p>x<form>y</form></template>${pageCdata}`,
    `<form><svg><foreignObject><template><p>x<form>y</form></template>${pageCdata}`);
  const cdataToken = '<![CDATA[>{page}]]>';
  const htmlToken = '<![CDATA[>ABOUT]]>';
  const filledCdata = '<![CDATA[>About]]>';
  const checkScope = (prefix, foreign, suffix = '') => {
    const actual = fillTokens(prefix + cdataToken + suffix, { page: 'ABOUT' });
    query(actual === prefix + (foreign ? cdataToken : htmlToken) + suffix, `Text token namespace in ${actual}`);
  };
  for (const [tags, foreign] of [
    ['<form><p></form>', true], ['<form></form>', true], ['<form><p><b></form>', false],
    ['<form><p><b></form></b></p>', true], ['<form><div><p></form></div>', true],
    ['<form><b></form></b>', true], ['<p><a></p><a></a>', true],
    ['<select><b><input>', false], ['<select><b><i><input></i></b>', true], ['<select><b><i></b><input>', false],
    ['<select><b></b><input>', true], ['<select><object><b></object><input>', true],
    ['<select><b><input type="hidd&#101;n">', false],
    ['<select><b><select>', true], ['<select><b><select><input>', false],
    ['<select><textarea>{page}</textarea><select>', true],
    ['<select><textarea>{page}</textarea><input>', true],
  ]) {
    checkScope(`<svg><foreignObject>${tags}`, foreign, '</foreignObject></svg>');
  }
  for (const [tags, foreign] of [
    ['<div><select></div>', false], ['<p><select><hr>', false],
    ['<a><div></a></div>', true], ['<p><b></p><span></b>', true],
    ['<a><b><div></a></div></b>', true], ['<select><b><select>X', false],
    ['<select><b><b><b><b><input></b></b></b>', true],
    ['<select><b x=a y=b><b Y=b X=&#97;><b x=&acE; y=b><b y=b x=∾̳><input></b></b></b>', false],
    ['<select><b x="∾̳" y=b><b Y=b X=&acE;><b x=&acE; y=b><b y=b x=∾̳><input></b></b></b>', true],
    ['<p><b></p><![CDATA[x]]>', false], ['<p><b></p><![CDATA[]]>', true],
    ['<template><b><object></template>X', false], ['<template><b></template>X', true],
  ]) checkScope(`<svg><desc>${tags}`, foreign);
  check('<svg><desc><p><b></p><![CDATA[>{page}]]><![CDATA[>{page}]]>',
    '<svg><desc><p><b></p><![CDATA[>{page}]]><![CDATA[>About]]>');
  for (const tag of ['rb', 'rtc', 'rp', 'rt']) {
    const prefix = `<svg><foreignObject><p><b></p><${tag}></${tag}>`;
    // The ruby start tag leaves <b> detached. Only the characters in the first CDATA reconstruct it.
    check(`${prefix}${cdataToken}${cdataToken}`, `${prefix}${cdataToken}${filledCdata}`);
  }
  for (const tag of ['a', 'b']) {
    // One end tag can move the subject past eight blocks. It takes another end tag to remove it.
    for (const ends of [1, 2]) {
      const prefix = `<svg><desc><${tag}>${'<div>'.repeat(8)}${`</${tag}>`.repeat(ends)}${'</div>'.repeat(8)}`;
      check(`${prefix}${cdataToken}${cdataToken}`, `${prefix}${cdataToken}${ends === 1 ? filledCdata : cdataToken}`);
    }
  }
  checkScope('<svg><desc><span><a><span><div><span></a></span></div></span>', true);
  for (const [tags, reconstructs] of [
    ['<a><b><i><em><u><div></a></div></u></em></i>', false],
    ['<a><b><div><i><section></a></i></section></div></b>', false],
    ['<a><b><b><b><b><div></a></div></b></b></b>', false],
    ['<b id=outer><b id=inner><div></b></b></div>', false],
    ['<p><b><i></p><span><div></b></div></span></i>', false],
    ['<a><i><div><p><b></p><span></a></span></div></i>', true],
    ['<a><i><div><p><b></p><span></a></span></div></i></b>', false],
  ]) {
    const prefix = `<svg><desc>${tags}`;
    check(`${prefix}${cdataToken}${cdataToken}`, `${prefix}${cdataToken}${reconstructs ? filledCdata : cdataToken}`);
  }
  checkScope('<svg><foreignObject><select><b><input></foreignObject>', false, `</b>${cdataToken}</foreignObject></svg>`);
  for (const tag of ['td', 'th', 'tr', 'tbody', 'thead', 'tfoot', 'caption']) {
    checkScope(`<svg><foreignObject><template><${tag}><svg><desc></${tag}>`, false);
  }
  checkScope('<svg><foreignObject><template><colgroup><col></colgroup><td><svg><desc></td>', false);
  checkScope('<svg><foreignObject><template><col><div><svg>', false);
  checkScope('<svg><foreignObject><template><td></td><th><svg><desc></th>', false);
  checkScope('<svg><foreignObject><template><tr></tr><th><svg><desc></tr>', false);
  checkScope('<svg><foreignObject><template><div><td><svg><desc></td>', true);
  checkScope('<svg><foreignObject><template><template><td></td></template><td><svg><desc></td>', false);
  checkScope('<svg><foreignObject><template><td><b><select></td><th><select><input></th></template><input>', true);
  for (const group of ['', '<table>', '<tbody>', '<thead>', '<tfoot>']) {
    checkScope(`<svg><desc><template>${group}<tr><svg></table>`, false);
  }
  for (const tag of ['caption', 'colgroup', 'col', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th']) {
    const prefix = '<svg><desc><template>';
    checkScope(`${prefix}<${tag}><svg></table>`, ['colgroup', 'td', 'th'].includes(tag));
    checkScope(`${prefix}<table><${tag}><svg></table>`, false);
  }
  checkScope('<svg><desc><table><template><tr><svg></table></template>', false);
  checkScope('<svg><desc><table><template><caption><svg></table></template>', false);
  checkScope('<svg><desc><template><caption><b><svg></table></template>', true, cdataToken);

  const tableSelect = '<svg><foreignObject><table><select>';
  checkScope(tableSelect + '<input type="hidd&#101;n"><svg><desc></select>', true);
  // The non-integration point lets </select> reach an open select through foreign content.
  for (const type of ['hidd&#101;n', 'H&#x49;DD&#69;N', 'hidd&#101n', 'hidden']) {
    for (const input of [`<input type="${type}">`, `<input type=${type} type="text">`]) {
      checkScope(tableSelect + input + '<svg><g></select>', false);
    }
  }
  for (const type of ['hidden&Tab;', 'hidden&#10;', 'hidd&amp;#101;n', 'hidd&#xD800;n', 'hidd&#x6en']) {
    checkScope(tableSelect + `<input type="${type}"><svg><g></select>`, true);
  }
  checkScope(tableSelect + '<input type="text" TYPE="hidd&#101;n"><svg><g></select>', true);
  for (const [encoding, foreign] of [
    ['text&sol;html', false], ['application&#x2f;xhtml&plus;xml', false], ['text&solhtml', true],
    ['text&amp;sol;html', true], ['text/html&Tab;', true], ['text/html&NewLine;', true],
  ]) {
    checkScope(`<math><annotation-xml encoding="${encoding}"><section>`, foreign);
  }
  const svgScript = '<svg><script><![CDATA[> </script> {year}]]></script></svg>';
  check(`${svgScript}{page}`, `${svgScript}About`);
  check('<svg><text><![cdata[Price > {page}]]></text></svg>', '<svg><text><![cdata[Price > About]]></text></svg>');
  check('<svg><text><!malformed > {page}</text></svg>', '<svg><text><!malformed > About</text></svg>');
  check('<code-sample>{page}</code-sample> {year}', '<code-sample>About</code-sample> <span data-token="year">2026</span>');
  check('<style>.label { content: "{site}" }</style><textarea>{page} <code></textarea> {page}',
    '<style>.label { content: "{site}" }</style><textarea>{page} <code></textarea> About');
  const script = '<script><!--<script type="text/plain">{year}</sCRipt > "{year}"</script>';
  check(`${script}<p>{year}</p>`, `${script}<p><span data-token="year">2026</span></p>`);
  const repeated = '<script><!--<script></script><script></script>{year}--></script>';
  check(`${repeated} {page}`, `${repeated} About`);
  const unquoted = "<script>{year}</script data-note=x'>";
  check(`${unquoted} <p>{year}</p>`, `${unquoted} <p><span data-token="year">2026</span></p>`);
  const mixed = `<script>{year}</script data-note=x" another='> {year}'>`;
  check(`${mixed} <p>{year}</p>`, `${mixed} <p><span data-token="year">2026</span></p>`);
  const inert = '<script type=text/plain data-note=x">{page}</script>';
  check(`${inert}<p>{page}</p>`, `${inert}<p>About</p>`);
  check('<iframe><code>{page}</iframe>{page}', '<iframe><code>{page}</iframe>About');
  for (const tag of ['style', 'textarea', 'title', 'iframe', 'noembed', 'noframes', 'noscript', 'xmp']) {
    const raw = `<${tag} data-note=x' alt="> {year}">{page} <code></${tag} data-note=x" another='> {site}'>`;
    check(`${raw} {page}`, `${raw} About`);
  }
  const plaintext = '<plaintext><code>{page}</code></plaintext>{page}';
  check(plaintext, plaintext);
  check(`<p data-note=x"{site} another='> {year}'>{page}</p>`, `<p data-note=x"{site} another='> {year}'>About</p>`);
  check('7 < 8 {page} {{days until 2026-12-09}} {days until 2026-12-09}',
    '7 < 8 About {days until 2026-12-09} <span data-token="until" data-at="2026-12-09">tomorrow</span>');

  const reconstructedPrefix = '<svg><desc><p><i x=early><em></p>x<a><b><div></a></div><p><u></p>x</u></b></em>';
  checkScope(reconstructedPrefix, false);
  check(`${reconstructedPrefix}</i>${cdataToken}${cdataToken}`, `${reconstructedPrefix}</i>${cdataToken}${cdataToken}`);
  const distinct = (n, tag, attr, tail = '') => Array.from({ length: n }, (_, i) => `<${tag} ${attr}=${i}>${tail}`).join('');
  const anchorsWithClosedItalic = (n) => Array.from({ length: n }, (_, i) => `<a x=${i}><i y=${i}></i>`).join('') + '</a>';
  checkScope(`<svg><desc>${anchorsWithClosedItalic(80)}`, true);

  const sizes = [1000, 2000, 4000, 8000, 16000];
  const repeatedClose = (tag, block) => (n) => `<${tag}>${block.repeat(n)}${`</${tag}>`.repeat(n)}`;
  const distinctBold = (n, tail) => distinct(n, 'b', 'id', tail);
  for (const [label, htmlAt] of [
    ['Repeated </a>', repeatedClose('a', '<div>')],
    ['Repeated </b>', repeatedClose('b', '<span><section>')],
    ['Repeated </a> through bold', repeatedClose('a', '<b><div>')],
    ['Repeated </a> through bold and italic', repeatedClose('a', '<b><i><div>')],
    ['Repeated </a> through distinct bold entries', (n) => '<a>' + distinctBold(n, '<div>') + '</a>'.repeat(n)],
    ['Alternating </a> and </b>', (n) => '<a><b>' + '<div>'.repeat(n) + '</a></b>'.repeat(n)],
    ['Repeated </b> after removing intervening spans', (n) =>
      distinctBold(n, '') + '<a>' + '<span>'.repeat(n) + '<div></a>' + '</b>'.repeat(n)],
    ['Repeated <a> after distinct italic entries', (n) => distinct(n, 'i', 'x') + '<a>'.repeat(n)],
    ['Adoption and reconstruction after distinct italic entries', (n) =>
      distinct(n, 'i', 'x') + '<a><b><div></a></div><p><u></p>x'.repeat(n)],
    ['Distinct anchors with closed italic children', anchorsWithClosedItalic],
    ['Distinct open anchors below reconstructed italic entries', (n) =>
      distinct(n, 'a', 'x', '<div>'.repeat(8)) + '<p>' + distinct(n, 'i', 'y') + '</p>x'],
  ]) {
    const medians = [];
    const budget = (n) => 2.5 * n / sizes[0] * unitBaseline(medians, sizes) + 8;
    for (const n of sizes) {
      const html = htmlAt(n);
      for (let warmup = 0; warmup < 3; warmup++) fillTokens(html, ctx);
      const repeats = n <= sizes[1] ? 4 : 1;
      let result;
      const samples = Array.from({ length: 7 }, () => {
        const start = cpuUsage();
        for (let repeat = 0; repeat < repeats; repeat++) result = fillTokens(html, ctx);
        const { user, system } = cpuUsage(start);
        return (user + system) / 1000 / repeats;
      });
      query(result === html, `${label} preserves markup at depth ${n}`);
      const median = samples.sort((a, b) => a - b)[3];
      medians.push(median);
      if (medians.length > 1 && median > 250 && median > budget(n)) break;
    }
    // Use the full range to tolerate isolated GC pauses while still catching quadratic growth.
    query(medians.length === sizes.length && medians.at(-1) <= budget(sizes.at(-1)),
      `${label} CPU scaling at 1k / 2k / 4k / 8k / 16k: ${medians.map((ms) => ms.toFixed(2)).join(' / ')} ms`);
  }
};
