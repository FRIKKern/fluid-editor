import { TRANSCRIPT_SCRIPT, transcriptHtml, transcriptLines, transcriptMarkdown } from '../../../app/src/audio-transcript.js';

export default function audioTranscriptEdges({ is }) {
  const vtt = [
    '\uFEFFWEBVTT\r\nKind: captions', 'NOTE ignored\r\ncomment', 'STYLE\r\n::cue { color: yellow; }', 'REGION\r\nid:captions',
    'cue id\r\n00:01.250 --> 00:03.000 align:start\r\n<v Pat><b>A &amp; B</b></v>\r\n&lt;hello&gt;', '00:03.000 --> 00:05.000\r\nNext line',
  ].join('\r\n\r\n');
  const vttLines = [{ t: 1.25, end: 3, text: 'A & B <hello>' }, { t: 3, end: 5, text: 'Next line' }];
  is('WebVTT keeps cue bounds and skips the header, NOTE, STYLE, REGION, cue id, and settings', JSON.stringify(transcriptLines(vtt)) === JSON.stringify(vttLines));
  const metadataAndCues = [
    '\uFEFFWEBVTT\tCaptions', 'STYLE\r\n::cue { color: yellow; }', 'REGION\r\nid:captions width:80%', 'NOTE\r\nA comment',
    'STYLE\r\n00:00.000 --> 00:01.000\r\nStyled cue', 'REGION\r\n00:01.000 --> 00:02.000 region:captions\r\nRegion cue',
    'NOTE\r\n00:02.000 --> 00:02.000\r\nZero', 'NOTE\r\n00:02.000 --> 00:03.000\r\nNote cue',
  ].join('\r\n\r\n');
  is('WebVTT accepts a BOM and tab in the header and distinguishes metadata from cue identifiers',
    JSON.stringify(transcriptLines(metadataAndCues)) === JSON.stringify([
      { t: 0, end: 1, text: 'Styled cue' }, { t: 1, end: 2, text: 'Region cue' }, { t: 2, end: 3, text: 'Note cue' },
    ]));
  for (const [name, whitespace] of [['NBSP', '\u00a0'], ['form feed', '\f'], ['en quad', '\u2000']]) {
    const source = `WEBVTT\n\n00:01.000 --> 00:02.000\nFirst line\n${whitespace}\nSecond line`;
    is(`WebVTT joins cue text across a payload line containing ${name}`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([{ t: 1, end: 2, text: 'First line Second line' }]));
  }
  is('A space-and-tab separator starts a new WebVTT cue',
    JSON.stringify(transcriptLines('WEBVTT\n\n00:01.000 --> 00:02.000\nFirst\n \t\n00:02.000 --> 00:03.000\nSecond')) ===
      JSON.stringify([{ t: 1, end: 2, text: 'First' }, { t: 2, end: 3, text: 'Second' }]));
  is('WebVTT prose without cues falls back to ordinary transcript paragraphs',
    JSON.stringify(transcriptLines('WEBVTT is a subtitle format.\n\nThis is the rest of my transcript.')) === JSON.stringify([
      { t: null, text: 'WEBVTT is a subtitle format.' }, { t: null, text: 'This is the rest of my transcript.' },
    ]));
  for (const source of [
    'WEBVTT',
    'WEBVTT\n\nNOTE\nDo not display',
    'WEBVTT\n\nNOTE\nDo not display\n\n00:01.000 --> 00:01.000',
    '\uFEFFWEBVTT\tCaptions\r\n\r\nSTYLE\r\n::cue { color: yellow; }',
    'WEBVTT Captions\n\nSTYLE\n::cue /* explanatory */ { color: yellow; }\n',
    'WEBVTT Captions\n\nSTYLE\n/* before */\n::cue /* first\n/* still in the first comment */\n/**/{ /* } */ color: yellow; /* { */ }',
    'WEBVTT Captions\n\nSTYLE\n:/**/:cue(c/* selector */.speaker) { font-family: "/* literal"; /* note */ color: yellow; }',
    'WEBVTT Captions\n\nSTYLE\n::cue /* note */ { background-image: url(example/*literal); }',
    'WEBVTT Captions\n\nSTYLE\n::cue(:lang(en)) /* note */ { color: yellow; }',
    'WEBVTT Captions\n\nSTYLE\n::cue(:not(/* selector\ncomment */.a)) /* first */ /* second */ { color: yellow; }',
    'WEBVTT Captions\n\nSTYLE\n::cue(v[voice="A (1)"]) { font-family: "/* literal"; /* note */ color: yellow; }',
    'WEBVTT Captions\n\nSTYLE\n::cue(v[voice="*/ ) /*"]) { font-family: \'*/ literal\'; }',
    'WEBVTT Captions\n\nREGION\nid:captions',
    'WEBVTT Captions\n\nNOTE metadata',
    'WEBVTT Captions\n\nNOTE\n00:02.000 --> 00:02.000\nZero\n\n00:03.000 --> 00:02.000\nReversed',
  ]) {
    is(`WebVTT without displayable cues produces no transcript (${JSON.stringify(source)})`,
      transcriptLines(source).length === 0 && transcriptHtml({ auTranscript: source }) === '');
  }
  for (const url of [
    'url', 'URL', String.raw`\url`, String.raw`\75rl`, String.raw`u\72l`, String.raw`u\72 l`,
    String.raw`\000075RL`, String.raw`\75\72\6c`, '\\75\nrl',
  ]) {
    for (const value of ['img/*literal', String.raw`img\)/*{literal}`, '"img/*}literal"', " \t'img/*}literal'"]) {
      const source = `WEBVTT captions\n\nSTYLE\n.example { background-image: ${url}(${value}) }\n::cue { color: white }`;
      is(`WebVTT masks a CSS URL before looking for a cue rule (${JSON.stringify([url, value])})`,
        transcriptLines(source).length === 0 && transcriptHtml({ auTranscript: source }) === '');
    }
  }
  const escapedStyle = String.raw`::c\75 e /* selector } */ { image: u\72l(img\29 /*literal); /* body { */ color: yellow; }`;
  is('WebVTT recognizes escaped cue selectors and URLs alongside CSS comments',
    transcriptLines(`WEBVTT captions\n\nSTYLE\n${escapedStyle}`).length === 0);
  for (const rule of [
    '::cue { --speaker: {name: test}; color: white }',
    '::cue-region { --speaker: {name: {first: test}; label: {short: T}}; color: white }',
    '::cue(:not(.quiet)) /* { */ {\n  --speaker: [{name: "}"}, {name: \'{\'}];\n  color: white\n}',
    String.raw`::cue { --speaker: {left: \{; right: \7d ; /* } { */ name: test}; color: white }`,
    String.raw`::cue { --speaker: {image: u\72l(img/*{literal); alt: url("a/*}b")}; color: white }`,
    '/* ::cue { --speaker: { } */ ::cue { --speaker: {name: test} }',
    '.example { --speaker: {name: test} } /* next rule */ ::cue { color: white }',
    '.example, /* cue selector */ ::cue(:not(.quiet)) { color: white }',
    '@namespace "urn:test"; /**/ ::cue-region { color: white }',
    String.raw`.example { --text: "}; ::cue {"; --close: \}; }::c\75 e { color: white }`,
    '.example { --marker: ` } ::cue { color: yellow }',
    '.example { --marker: { nested: ` }; --other: "}" } /* rule */ ::cue { color: yellow }',
    '@import url("captions;style.css"); ::cue { color: white }',
    '@namespace v url(urn:test); v|caption { color: white } ::cue-region { color: white }',
    'caption.example, #captions, [data-track], *, ::cue-region { color: white }',
    'main > .example, /**/ ::cue { color: white }',
    'section > span:hover, ::cue { color: white }',
    'section > span, ::cue { color: white }',
    'section span, ::cue { color: white }',
    'SECTION SPAN, ::cue { color: white }',
    'section + span, ::cue { color: white }',
    'section ~ span[data-track="a,b"]::before, ::cue-region { color: white }',
    'main article[data-track="a>b"] > span:not(.quiet, .muted), ::cue { color: white }',
    'caption-list caption-item, ::cue { color: white }',
    'my-card, ::cue { color: white }',
    'SECTION { color: red }\n::cue { color: white }',
    'widget { color: red }\n::cue { color: white }',
    'WIDGET { color: red }\n::cue { color: white }',
    'section span { color: red }\n::cue { color: white }',
    'Section span:hover { color: red }\n::cue { color: white }',
    'Section > span { color: red }\n::cue { color: white }',
    'Section span.active { color: red }\n::cue { color: white }',
    'Section [name] span { color: red }\n::cue { color: white }',
    'Section [data-kind="cue"] { color: red }\n::cue { color: white }',
    '[open] [checked] { color: red }\n::cue { color: white }',
    'Section [name] { color: red }\n::cue { color: white }',
    'Section [name]/**/ { color: red }\n::cue { color: white }',
    'Section [/**/name] { color: red }\n::cue { color: white }',
    'Section [name/**/] { color: red }\n::cue { color: white }',
    'widget [name] { color: red }\n::cue { color: white }',
    'widget [name]/**/ { color: red }\n::cue { color: white }',
    'WIDGET [name] { color: red }\n::cue { color: white }',
    'section [name] { color: red }\n::cue { color: white }',
    'widget [name], ::cue { color: white }',
    'widget [name]/**/, ::cue { color: white }',
    'section/**/ span/**/[name] { color: red }\n::cue { color: white }',
    'section/**/>/**/span[name] { color: red }\n::cue { color: white }',
    'section Widget span.active { color: red }\n::cue { color: white }',
    'SECTION span { color: red }\n::cue { color: white }',
    'SECTION SPAN { color: red }\n::cue { color: white }',
    'widget > item { color: red }\n::cue { color: white }',
    'widget > item { item > detail { color: red } }\n::cue { color: white }',
    'widget, ::cue { color: white }',
    'main widget ::cue { color: white }',
    'widget > item, ::cue { color: white }',
    '@media screen { .example { color: red } }\n::cue { color: white }',
    '@supports (display: grid) { section > span { color: red } } ::cue { color: white }',
    '@layer captions { @container (width > 10px) { section { a:hover { color: red } } } } ::cue-region { color: white }',
    '@layer outer { @layer captions, credits; }\n::cue { color: white }',
    '@layer outer { @layer inner { @layer captions, credits; } } ::cue-region { color: white }',
    '@layer outer { @layer captions.dialogue, credits; } ::cue { color: white }',
    '@layer outer { @layer captions/**/.dialogue, credits; }\n::cue { color: white }',
    '@layer/**/captions./**/dialogue/**/,/**/credits; ::cue { color: white }',
    '@layer outer { @import url(captions.css); } ::cue { color: white }',
    '@charset "UTF-8"; @import "captions.css" layer(captions) supports(display: grid) screen and (color); ::cue { color: white }',
    '@charset/**/"UTF-8"/**/; @import/**/url(/**/"captions.css"/**/)/**/screen/**/and (color); @namespace/**/v/**/url(urn:test); ::cue { color: white }',
    'section { > span { color: red } }\n::cue { color: white }',
    'section { + widget { color: red } } ::cue { color: white }',
    'section { ~ widget, > item { color: red } } ::cue { color: white }',
    '@container captions (width > 10px) { section { & > span { --value: {name: red} } } } ::cue { color: white }',
    'section { @media screen { & span { --marker: ` } } } ::cue { color: white }',
    ':/**/:cue(.speaker), /* separator */ ::cue-region { color: white }',
    'a, b, ::cue { color: white }',
    '.example, span, ::cue { color: white }',
    'a, b, ::cue-region { /**/ }',
    '::cue(b), span { color /* declaration */ : white }',
    '.example { color: red }; ::cue { color: white }',
    'div { /**/ }; ; ::cue { color: white }',
    '@layer foo; ; ::cue-region { color: white }',
    '.example[data-tick=`] { --marker: fn(`) } ::cue { color: white }',
  ]) {
    const source = `WEBVTT captions\n\nSTYLE\n${rule}`;
    is(`WebVTT hides STYLE with balanced declaration blocks (${JSON.stringify(rule)})`, transcriptLines(source).length === 0);
    is(`WebVTT renders no transcript for balanced STYLE metadata (${JSON.stringify(rule)})`, transcriptHtml({ auTranscript: source }) === '');
  }
  for (const css of [
    '::cue { ::cue { color: red }',
    '::cue {',
    '::cue { --speaker: {name: test}; color: white',
    '::cue { --speaker: {name: test; color: white }',
    String.raw`::cue { --speaker: {name: "}"; /* } */ close: \}; image: u\72l(img/*}) }`,
    String.raw`::c\75 e(:not(.quiet)) /* } */ { --speaker: {name: test}; ::cue { color: white }`,
    '::cue-region { color: white /* unclosed comment',
    '::cue(b), ::cue(i) {',
    'span, ::cue { --speaker: {name: test}',
    'span, ::cue { color: white; .example {',
  ]) {
    const source = `WEBVTT captions\n\nSTYLE\n${css}`;
    is(`An unclosed cue rule confirms WebVTT STYLE (${JSON.stringify(css)})`, transcriptLines(source).length === 0);
    is(`An unclosed WebVTT cue rule renders no transcript (${JSON.stringify(css)})`, transcriptHtml({ auTranscript: source }) === '');
  }
  for (const body of [
    'Keep The [name] Placeholder {name: value}',
    'Keep The [name="x"] Placeholder {name: value}',
    'Keep The [name]/**/ Placeholder {name: value}',
    'Keep the [name] placeholder {name: value}',
    'Select [name] Time {name: value}',
    'Select [name]/**/ Time {name: value}',
    'Print The [name] caption {name: value}',
    'Keep [name] {name: value}',
    'Keep [name]/**/ {name: value}',
    'Keep [/**/name] {name: value}\n::cue { color: white }',
    'Keep [name/**/] {name: value}\n::cue { color: white }',
    'Section [name] { color: red }',
    'Section [name] {name: value}',
    'Section [name] {}',
    'Section [name]/**/ {}\n::cue { color: white }',
    'Section [name], ::cue { color: white }',
    'Section [name]/**/, ::cue { color: white }',
    'widget item [name] { color: red }',
    'div/**/span { color: red }',
    'div/**/span { color: red }\n::cue { color: white }',
    'div/**/span[name] { color: red }',
    '[name] {name: value}',
    'section [name] { color: red } Keep this prose.',
    'Keep The [name] Placeholder {name: value}\n::cue { color: white }',
    'Keep The [name]/**/ Placeholder {name: value}\n::cue { color: white }',
    'Keep the [name] placeholder {name: value}\n::cue { color: white }',
    'Select [name] Time {name: value}\n::cue { color: white }',
    'Select [name]/**/ Time {name: value}\n::cue { color: white }',
    'Print The [name] caption {name: value}\n::cue { color: white }',
    'Select Time {name: value}',
    'Select Time ::cue { for later.',
    'Select Time {name: value} ::cue {',
    'Select Time {name: value} ::cue { for the example.',
    'Select Time {name: value}\n::cue { color: white }',
    'Select Time, ::cue { color: white }',
    'Select time, ::cue { color: white }',
    'select Time, ::cue { color: white }',
    'select time {name: value} ::cue { for the example.',
    'select time ::cue { for later.',
    'select time ::cue {',
    'open the form, ::cue { color: white }',
    'read the main section, ::cue { color: white }',
    'take your time, ::cue { color: white }',
    'main widget, ::cue { color: white }',
    'main widget { color: red }\n::cue { color: white }',
    'widget main, ::cue-region { color: white }',
    'main élément, ::cue { color: white }',
    'widget, ::cue { for the example.',
    'widget { color: red } ::cue { for the example.',
    'keep these placeholders {name: value}\n::cue { color: white }',
    'widget item { color: red }\n::cue { color: white }',
    'widget item { item detail { color: red } }\n::cue { color: white }',
    'section { widget item { color: red } }\n::cue { color: white }',
    'widget item {} ::cue {',
    '::cue { for the example.',
    'section { > { color: red } } ::cue {',
    '@layer outer { @; } ::cue {',
    '@layer outer { @layer: ask Sam; }\n::cue {',
    '@layer outer { @layer/**/: ask Sam; }\n::cue { color: white }',
    '@layer outer { @layer ask Sam; } ::cue {',
    '@layer outer { @layer captions,; } ::cue {',
    '@layer outer { @import ask Sam; } ::cue {',
    '@layer outer { @import "captions.css" ask Sam; } ::cue {',
    '@layer outer { @namespace "urn:test" extra; } ::cue {',
    '@layer outer { @namespace badurl("urn:test"); } ::cue {',
    '@layer outer { @charset url(UTF-8); } ::cue {',
    '@layer: ask Sam; ::cue {',
  ]) {
    const source = `WEBVTT captions\n\nSTYLE\n${body}`;
    const text = `STYLE ${body.replaceAll('\n', ' ')}`;
    is(`A cue-like fragment in STYLE prose stays visible (${body})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([
        { t: null, text: 'WEBVTT captions' }, { t: null, text },
      ]) && transcriptHtml({ auTranscript: source }).includes(`>${text.replaceAll('>', '&gt;').replaceAll('"', '&quot;')}</p>`));
  }
  const withUnclosedStyle = 'WEBVTT captions\n\nSTYLE\n::cue { ::cue { color: red }\n\n00:01.000 --> 00:02.000\nCaption';
  is('A caption after unclosed WebVTT STYLE retains its cue timing',
    JSON.stringify(transcriptLines(withUnclosedStyle)) === JSON.stringify([{ t: 1, end: 2, text: 'Caption' }]));
  const prose = 'WEBVTT is a subtitle format.\n\nNOTEBOOK\nSTYLE guide\nREGIONAL notes';
  is('Ordinary words that begin like WebVTT metadata still render as prose',
    JSON.stringify(transcriptLines(prose)) === JSON.stringify([
      { t: null, text: 'WEBVTT is a subtitle format.' }, { t: null, text: 'NOTEBOOK STYLE guide REGIONAL notes' },
    ]));
  const proseHeader = 'WEBVTT is a subtitle format.';
  for (const [heading, body] of [
    ['STYLE', 'Use short sentences.'], ['STYLE', 'Keep {placeholders} as written.'],
    ['STYLE', '/* ::cue { color: yellow; } */'], ['STYLE', '/* ::cue { color: yellow; }'],
    ['STYLE', '"::cue { color: yellow; }"'], ['STYLE', '::cu/**/e { color: yellow; }'],
    ['STYLE', '/* ::cue(:not(.a)) { color: yellow; } */'],
    ['STYLE', '::cue(:lang(en) /* unbalanced selector */ { color: yellow; }'],
    ['STYLE', '::cue /* the rest is a comment { color: yellow }'],
    ['STYLE', String.raw`::cue \{ color: yellow`],
    ['STYLE', String.raw`.example { image: my\75rl(img/* unfinished comment) } ::cue { color: yellow }`],
    ['STYLE', String.raw`.example { image: \78 url(img/* unfinished comment) } ::cue { color: yellow }`],
    ['STYLE', String.raw`.example { image: \75rl\28 img/* unfinished comment) } ::cue { color: yellow }`],
    ['STYLE', String.raw`.example { image: \75rl(img::cue{literal) }`],
    ['STYLE', 'Use `::cue {` for cues.'],
    ['STYLE', '`::cue {`'],
    ['STYLE', 'Use `div {color:red} ::cue {` for cues.'],
    ['STYLE', 'Use ``div {color:red} ` ::cue {`` for cues.'],
    ['STYLE', 'Keep {placeholders} ::cue {'],
    ['STYLE', 'Keep {outer {name:value}}; ::cue {'],
    ['STYLE', 'Keep {"label: value"} ::cue {'],
    ['STYLE', 'Keep these placeholders! {name: value} ::cue {'],
    ['STYLE', 'Keep these placeholders {name: value} ::cue { color: yellow }'],
    ['STYLE', 'Placeholders: {name: value; label: "a:b"}; ::cue {'],
    ['STYLE', 'Put .example here? {name: value} ::cue {'],
    ['STYLE', '"Keep" {name: value} ::cue {'],
    ['STYLE', 'Keep {name: {value: label}} ::cue {'],
    ['STYLE', '{name: value} ::cue { color: yellow }'],
    ['STYLE', '@media screen { Keep these placeholders! {name: value} } ::cue {'],
    ['STYLE', '@supports (display: grid) { {name: value} } ::cue {'],
    ['STYLE', '@layer `a prose example`; ::cue {'],
    ['STYLE', 'Use ::cue { for cues.'],
    ['STYLE', 'Try /**/ ::cue-region { in the example.'],
    ['STYLE', '``example; ::cue {``'],
    ['STYLE', 'Use the selector, ::cue { for cues.'],
    ['STYLE', 'Note, ::cue { for cues.'],
    ['STYLE', 'Note, ::cue { for cues: read this }'],
    ['STYLE', 'Note, ::cue { nested { color: white } }'],
    ['STYLE', 'Note, ::cue {'],
    ['STYLE', 'Note., ::cue { for cues.'],
    ['STYLE', 'Use the .selector, ::cue { for cues.'],
    ['STYLE', 'Use the selector, ::cue { color: white }'],
    ['STYLE', 'write this, ::cue { color: white }'],
    ['STYLE', 'Keep the [name] placeholder, ::cue { color: white }'],
    ['STYLE', 'Use shorthand; ::cue { color: white }'],
    ['STYLE', 'Use shorthand; ::cue { for cues.'],
    ['STYLE', 'Use @namespace shorthand; ::cue { for cues.'],
    ['STYLE', '@, ::cue { for cues.'],
    ['STYLE', '@media screen, ::cue { for cues.'],
    ['STYLE', 'Note,; ::cue { for cues.'],
    ['STYLE', '.example { --example: ::cue {'],
    ['STYLE', '.example { --example: { name: test }; --selectors: x, ::cue { color: white } }'],
    ['STYLE', '.example { --example: ::cue { color: white } }'],
    ['STYLE', '.example { --value: url(a) } Explain ::cue {'],
    ['STYLE', ':is(.example, ::cue { color: white })'],
    ['STYLE', '.example[role=x, ::cue { color: white }]'],
    ['REGION', 'Use short sentences.'], ['REGION', 'Scope: captions'], ['REGION', 'width: unknown'],
    ['NOTE', 'Use short sentences.'],
  ]) {
    const source = `${proseHeader}\n\n${heading}\n${body}`;
    is(`A ${heading} prose heading after a WebVTT prose header stays visible (${body})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([
        { t: null, text: proseHeader }, { t: null, text: `${heading} ${body}` },
      ]));
  }
  const crProse = 'WEBVTT is a format.\r\rSecond paragraph.';
  is('Carriage returns without newlines stay in plain transcript paragraphs',
    JSON.stringify(transcriptLines(`${crProse}\r\n\r\n0:03 Timed prose\rcontinued`)) === JSON.stringify([
      { t: null, text: crProse }, { t: 3, text: 'Timed prose\rcontinued' },
    ]));
  is('WebVTT still accepts carriage returns as line breaks',
    JSON.stringify(transcriptLines('WEBVTT\r\r00:00.000 --> 00:01.000\rCaption')) === JSON.stringify([
      { t: 0, end: 1, text: 'Caption' },
    ]));
  for (const header of ['WEBVTTish', 'WEBVTT\u00a0captions', 'WEBVTT\fcaptions']) {
    is(`Only a WebVTT signature starts a cue file (${JSON.stringify(header)})`,
      JSON.stringify(transcriptLines(`${header}\n\n00:00.000 --> 00:01.000\nCaption`)) === JSON.stringify([
        { t: null, text: header }, { t: null, text: '00:00.000 --> 00:01.000 Caption' },
      ]));
  }
  const classedVtt = 'WEBVTT\n\n00:01.000 --> 00:02.000\n<c.français>Bonjour</c> <c.日本語.dialogue>こんにちは</c>';
  is('WebVTT strips cue tags with non-ASCII class names', JSON.stringify(transcriptLines(classedVtt)) === JSON.stringify([
    { t: 1, end: 2, text: 'Bonjour こんにちは' },
  ]));
  const cue = (text) => `WEBVTT\n\n00:01.000 --> 00:03.000\n${text}`;
  const cueText = (text) => transcriptLines(cue(text))[0]?.text;
  is('WebVTT strips voice and language annotations containing a less-than sign and inline timestamps',
    cueText('<v A < B>Hello</v> <lang.dialogue en<us><00:01.500>world</lang>') === 'Hello world');
  is('WebVTT decodes decimal, hexadecimal, and named character references',
    cueText('&copy; &#60; &#x1F642; &mdash; &NotEqualTilde; &CounterClockwiseContourIntegral;') === '© < 🙂 — ≂̸ ∳');
  is('WebVTT maps C1 numeric references and replaces invalid Unicode code points',
    cueText('&#128; &#X9F; &#x81; &#0; &#xD800; &#1114112;') === '€ Ÿ \u0081 � � �');
  is('WebVTT uses the longest matching named reference and keeps unknown references literal',
    cueText('&notin; &notit; &UnknownName; &#x; &#65') === '∉ ¬it; &UnknownName; &#x; A');
  is('WebVTT keeps entity-escaped tags as literal text',
    cueText('&lt;v&gt; &#60;b&#62; &amp;lt;') === '<v> <b> &lt;');
  is('WebVTT keeps character references from spanning stripped tags',
    cueText('&co<b>py;</b> &#x41<i>B;</i>') === '&copy; AB;');

  const srt = '1\r00:00:02,500 --> 00:00:04,000\rSay <b>hello</b> & goodbye\r\r2\r00:00:01,000 --> 00:00:01,500\rEarlier cue\r\r3\r00:00:09,000 --> 00:00:08,000\rReversed cue';
  const srtLines = [{ t: 2.5, end: 4, text: 'Say hello & goodbye' }, { t: 1, end: 1.5, text: 'Earlier cue' }];
  is('SRT skips sequence numbers and reversed ranges and keeps the file order', JSON.stringify(transcriptLines(srt)) === JSON.stringify(srtLines));
  is('SRT keeps cue 4 timed after an isolated index and a nonbreaking-space separator',
    JSON.stringify(transcriptLines('3\n\u00a0\n4\n00:00:06,000 --> 00:00:07,000\nNext caption')) ===
      JSON.stringify([{ t: 6, end: 7, text: 'Next caption' }]));

  const mixedSrt = '1\n00:00:01,000 -->\nMissing end\n\n2\n00:00:20,000 --> 00:00:21,000\nValid cue';
  is('SRT skips a first cue with a missing end and keeps later cue timing', JSON.stringify(transcriptLines(mixedSrt)) === JSON.stringify([
    { t: 20, end: 21, text: 'Valid cue' },
  ]));
  const missingStart = '1\n--> 00:00:02,000\nA\n\n2\n00:00:03,000 --> 00:00:04,000\nB';
  is('SRT skips a first cue with a missing start and keeps later cue timing', JSON.stringify(transcriptLines(missingStart)) === JSON.stringify([
    { t: 3, end: 4, text: 'B' },
  ]));
  for (const timing of [
    '00:00:01,00 --> 00:00:02,00', '00:00:01,000 --> bad', '00:00:01,000 -->bad',
    '00:01:02 --> 00:01:05,000', '00:00:01 -->00:00:02,000', '00:00:01 -->00:00:02,00',
    '99:99:99,999 --> 00:00:02,000', '00:00:xx,000 --> 00:00:02,000',
    '00:00:xx,000 --> 00:00:yy,000', '00:00:xx,000 --> 00:00:yy',
    '00:00:01 --> 00:00:yy,000',
  ]) {
    const source = `1\n${timing}\nBad\n\n2\n00:00:03,000 --> 00:00:04,000\nGood`;
    is(`SRT keeps later cue timing after a malformed cue (${timing})`, JSON.stringify(transcriptLines(source)) === JSON.stringify([
      { t: 3, end: 4, text: 'Good' },
    ]));
  }
  const aroundBlock = (block) => `1\n00:00:00,000 --> 00:00:01,000\nFirst\n\n${block}\n\n3\n00:00:03,000 --> 00:00:04,000\nLast`;
  const betweenCues = (timing) => aroundBlock(`2\n${timing}\nBad`);
  const adjacentCues = [{ t: 0, end: 1, text: 'First' }, { t: 3, end: 4, text: 'Last' }];
  const malformedOnly = ['0__0', '0??0', '0_', '0y', '0y_z', '0yz_'].map((field) => `00:00:01,000 --> ${field}:00:02,000`);
  for (const timing of [...malformedOnly, '00:01.000 -> 0y:02.000', '00:00:01,000 -->', '--> 00:00:02,000']) {
    for (const number of ['', '2\n']) {
      const source = `${number}${timing}\nBroken`;
      is(`A standalone malformed SRT cue leaves no lines or HTML (${JSON.stringify(source)})`,
        transcriptLines(source).length === 0 && transcriptHtml({ auTranscript: source }) === '');
    }
  }
  const invalidCues = malformedOnly.map((timing, index) => `${index + 1}\n${timing}\nBroken`).join('\n\n');
  is('A transcript made entirely of malformed SRT cues stays empty', transcriptLines(invalidCues).length === 0);
  for (const proseBlock of ['1\n12:30.1a -> revision B', '2\n12:v2.000 --> 00:04.000']) {
    const expected = [{ t: null, text: proseBlock.replace('\n', ' ') }];
    is(`A standalone arrow paragraph stays visible (${JSON.stringify(proseBlock)})`,
      JSON.stringify(transcriptLines(proseBlock)) === JSON.stringify(expected));
    is(`A prose paragraph survives beside malformed cues alone (${JSON.stringify(proseBlock)})`,
      JSON.stringify(transcriptLines(`${invalidCues}\n\n${proseBlock}`)) === JSON.stringify(expected));
  }
  const invalidCue = '2\n00:00:01,000 --> 0y_z:00:02,000\nBroken';
  const opening = { t: null, text: 'Opening remarks' };
  const closing = { t: null, text: 'Closing remarks' };
  const version = { t: null, text: '12:v2.000 --> 00:04.000' };
  for (const [blocks, expected] of [
    [[opening.text, invalidCue, closing.text], [opening, closing]],
    [[invalidCue, opening.text, closing.text], [opening, closing]],
    [[opening.text, closing.text, invalidCue], [opening, closing]],
    [[version.text, invalidCue], [version]],
    [[invalidCue, version.text], [version]],
    [[opening.text, invalidCue, '00:05.000 --> 00:06.000\nCaption', version.text, closing.text],
      [opening, { t: 5, end: 6, text: 'Caption' }, version, closing]],
  ]) {
    const source = blocks.join('\n\n');
    is(`Malformed SRT stays hidden without discarding surrounding prose (${JSON.stringify(blocks)})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify(expected) &&
      !transcriptHtml({ auTranscript: source }).includes('Broken'));
  }
  for (const timing of [
    '00:00:02,000 --> 00:00:01,000',
    '00:00:01,000 --> 00:00:01,000',
    '00:00:65,000 --> 00:00:01,000',
    '00:00:01,000 --> 00:00:65,000',
    '00:60:01,000 --> 01:00:02,000',
    '00:00:01,000 --> 00:60:02,000',
    '00:00:01,000 --> 999999999999999:00:02,000',
  ]) {
    const invalid = `2\n${timing}\nBroken`;
    const withProse = `${opening.text}\n\n${invalid}\n\n${closing.text}`;
    is(`An invalid numeric SRT cue stays hidden between prose paragraphs (${timing})`,
      JSON.stringify(transcriptLines(withProse)) === JSON.stringify([opening, closing]) &&
      !transcriptHtml({ auTranscript: withProse }).includes('Broken'));
    is(`An invalid numeric SRT cue stays hidden alongside prose and timed cues (${timing})`,
      JSON.stringify(transcriptLines(`${opening.text}\n\n${aroundBlock(invalid)}\n\n${closing.text}`)) ===
        JSON.stringify([opening, ...adjacentCues, closing]));
  }
  const validDotted = '00:01.000 --> 00:02.000\nExample';
  const reversedDotted = '00:02.000 --> 00:01.000\nReversed example';
  const goodCaption = '1\n00:00:01,000 --> 00:00:02,000\nGood caption';
  const goodLine = { t: 1, end: 2, text: 'Good caption' };
  const reversedDottedCaption = '00:05.000 --> 00:03.000\nReversed dotted caption';
  const reversedSrtCaption = '2\n00:00:05,000 --> 00:00:03,000\nReversed SRT caption';
  for (const blocks of [
    [goodCaption, reversedDottedCaption, reversedSrtCaption, '3'],
    [goodCaption, reversedDottedCaption, reversedSrtCaption, '3\n4'],
    ['00:01.000 --> 00:02.000\nGood caption', reversedDottedCaption, reversedSrtCaption, '3\n\u00a0\n4'],
    [goodCaption, reversedDottedCaption, '\u00a0\n3\n4', reversedSrtCaption],
    [goodCaption, reversedDottedCaption, '\u00a0', reversedSrtCaption],
    [goodCaption, reversedDottedCaption, ' 3 ', reversedSrtCaption],
    [goodCaption, reversedDottedCaption, '3'],
    [goodCaption, '3'],
  ]) {
    const source = blocks.join('\n\n');
    const html = transcriptHtml({ auTranscript: source });
    is(`Dangling SRT indices leave only the valid timed caption (${JSON.stringify(blocks)})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([goodLine]) &&
      html.includes('data-t="1" data-end="2"') && !html.includes('Reversed') &&
      !['3', '4', '3 4'].some((index) => html.includes(`>${index}</p>`)));
  }
  for (const separator of [' ', '\u00a0', ' \u00a0\t']) {
    const source = [
      goodCaption, reversedDottedCaption, reversedSrtCaption,
      `3\n${separator}\n4\n00:00:06,000 --> 00:00:07,000\nNext caption`,
    ].join('\n\n');
    is(`A whitespace-only separator keeps the next SRT caption timed (${JSON.stringify(separator)})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([goodLine, { t: 6, end: 7, text: 'Next caption' }]));
  }
  const mixedWithIndex = [opening.text, goodCaption, reversedDottedCaption, reversedSrtCaption, closing.text, '3'].join('\n\n');
  is('Mixed prose keeps numeric paragraphs and dotted timing examples in order',
    JSON.stringify(transcriptLines(mixedWithIndex)) === JSON.stringify([
      opening, goodLine, { t: null, text: reversedDottedCaption.replace('\n', ' ') }, closing, { t: null, text: '3' },
    ]));
  for (const numeric of ['2026', '2026\n2027']) {
    const source = [opening.text, numeric, reversedSrtCaption, closing.text].join('\n\n');
    const text = numeric.replace('\n', ' ');
    is(`Numeric paragraphs stay visible beside prose and a reversed SRT cue (${JSON.stringify(numeric)})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([opening, { t: null, text }, closing]) &&
      transcriptHtml({ auTranscript: source }).includes(`>${text}</p>`));
  }
  is('A standalone year stays visible without subtitle syntax',
    JSON.stringify(transcriptLines('2026')) === JSON.stringify([{ t: null, text: '2026' }]));
  is('A bare number remains a plain paragraph in a transcript without subtitle syntax',
    JSON.stringify(transcriptLines(`${opening.text}\n\n3`)) === JSON.stringify([opening, { t: null, text: '3' }]));
  for (const invalid of [reversedDotted, '00:01.000 --> 00:01.000\nZero-length example', '00:01.000 --> 00:65.000\nOut-of-range example']) {
    const source = [opening.text, validDotted, invalid, closing.text].join('\n\n');
    is(`An invalid unnumbered dotted timing example stays in surrounding prose (${invalid})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([
        opening, ...[validDotted, invalid].map((block) => ({ t: null, text: block.replace('\n', ' ') })), closing,
      ]) && !transcriptHtml({ auTranscript: source }).includes('data-t='));
    const dottedProse = { t: null, text: invalid.replace('\n', ' ') };
    const malformedSrt = '2\n00:00:05,000 --> 00:00:01,000\nBroken';
    for (const broken of [invalidCue, malformedSrt, malformedSrt.slice(2)]) {
      const mixed = [opening.text, invalid, broken, closing.text].join('\n\n');
      const html = transcriptHtml({ auTranscript: mixed });
      is(`An invalid dotted example stays visible alongside a malformed SRT cue (${invalid}, ${broken})`,
        JSON.stringify(transcriptLines(mixed)) === JSON.stringify([opening, dottedProse, closing]) &&
        html.includes(dottedProse.text.replace('>', '&gt;')) && !html.includes('Broken'));
      const timed = [broken, opening.text, invalid, validDotted, closing.text].join('\n\n');
      is(`A timed caption and a dotted prose example keep their order after a malformed SRT cue (${invalid}, ${broken})`,
        JSON.stringify(transcriptLines(timed)) === JSON.stringify([
          opening, dottedProse, { t: 1, end: 2, text: 'Example' }, closing,
        ]));
    }
    is(`An invalid dotted timing still drops from a file containing only cues (${invalid})`,
      transcriptLines(invalid).length === 0 &&
      JSON.stringify(transcriptLines(`${validDotted}\n\n${invalid}`)) === JSON.stringify([{ t: 1, end: 2, text: 'Example' }]));
  }
  for (const invalid of [
    `2\n${reversedDotted}`,
    '00:02,000 --> 00:01.000\nBroken',
    '00:02.000 --> 00:01,000\nBroken',
  ]) {
    const source = [opening.text, invalid, validDotted, closing.text].join('\n\n');
    is(`An invalid numeric cue with SRT evidence drops while the valid cue stays timed (${invalid})`,
      JSON.stringify(transcriptLines(source)) === JSON.stringify([opening, { t: 1, end: 2, text: 'Example' }, closing]));
  }
  for (const number of ['', '2\n']) {
    for (const lead of ['', 'See below\n', 'See below\nAnother line\n']) {
      for (const arrow of ['->', '-->']) {
        const block = `${number}${lead}A ${arrow} B`;
        const expected = [adjacentCues[0], { t: null, text: block.replaceAll('\n', ' ') }, adjacentCues[1]];
        is(`An arrow in prose keeps both adjacent SRT cues timed (${JSON.stringify(block)})`,
          JSON.stringify(transcriptLines(aroundBlock(block))) === JSON.stringify(expected));
      }
    }
  }
  const laterExample = '2\nSee below\n00:01.000 -> 00:02.000';
  is('A timestamp example on a later prose line stays visible beside timed SRT cues',
    JSON.stringify(transcriptLines(aroundBlock(laterExample))) === JSON.stringify([
      adjacentCues[0], { t: null, text: '2 See below 00:01.000 -> 00:02.000' }, adjacentCues[1],
    ]));
  is('Two unnumbered SRT cues keep their timing around prose with an arrow',
    JSON.stringify(transcriptLines(aroundBlock('See below\nA --> B').replace(/^(\d+\n)/gm, ''))) === JSON.stringify([
      adjacentCues[0], { t: null, text: 'See below A --> B' }, adjacentCues[1],
    ]));
  for (const [start, end, arrow] of [
    ['00:00:01,000', '00:00:02,000', '-->'], ['00:01.000', '00:02.000', '->'],
  ]) {
    for (const [side, stamp] of [['start', start], ['end', end]]) {
      for (let at = 0; at < stamp.length; at++) {
        if (!/\d/.test(stamp[at])) continue;
        for (const damage of ['_', 'y', '?', '!', '\uFFFD']) {
          const broken = stamp.slice(0, at) + damage + stamp.slice(at + 1);
          const timing = side === 'start' ? `${broken} ${arrow} ${end}` : `${start} ${arrow} ${broken}`;
          if (/^\d+:y\d\./.test(broken)) {
            is(`An ambiguous dotted label stays visible and keeps adjacent cue timings (${timing})`,
              JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify([
                adjacentCues[0], { t: null, text: `2 ${timing} Bad` }, adjacentCues[1],
              ]));
            continue;
          }
          is(`SRT drops a damaged ${side} stamp and keeps adjacent cue timings (${timing})`,
            JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
        }
      }
    }
  }
  for (const timing of [
    '0y:01.000 -> 00:02.000 align:start', '00:01.000 -> 0y:02.000 align:start',
    '00:01.000 -> 00:_2.0?!', '0_:00:01,000 ->', '-> 00:00:0_,000', '0_00:00:01,000 -> 00:00:02,000',
  ]) {
    is(`A damaged SRT stamp stays hidden without a sequence number (${timing})`,
      JSON.stringify(transcriptLines(aroundBlock(`${timing}\nBad`))) === JSON.stringify(adjacentCues));
  }
  for (const [start, end, arrow] of [
    ['00:00:01,000', '00:00:02,000', '-->'], ['00:01.000', '00:02.000', '->'],
  ]) {
    for (const [side, stamp] of [['start', start], ['end', end]]) {
      for (const field of stamp.matchAll(/\d+/g)) {
        const at = field.index + 1;
        for (const damage of ['__', '??', '_?', '!�', 'y_', 'y_z']) {
          const broken = stamp.slice(0, at) + damage + stamp.slice(at);
          const timing = side === 'start' ? `${broken} ${arrow} ${end}` : `${start} ${arrow} ${broken}`;
          is(`SRT drops repeated damage in a ${side} field of width ${field[0].length} (${timing})`,
            JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
        }
      }
    }
  }
  for (const timing of [
    '0__0:00:01,000 --> 0??0:00:02,000 align:start',
    '__??:00:01,000 --> 00:00:02,000',
    '00:??:01,___0 --> 00:00:02,000',
    '0??0:00:01,000 ->',
    '-> 0__0:00:02,000',
    '12:v2,000 --> 00:04.000',
    '00:y1,000 -> 00:02.000',
    '00:01.000 -> 00:y2,000',
    '00:12:v2.000 --> 00:04.000',
    'v2:01.000 --> 00:04.000',
  ]) {
    is(`SRT drops damaged clocks with corroborating timing syntax (${timing})`,
      JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
  }
  for (const [stamp, separator] of [['00:00:02,000', '-->'], ['00:02.000', '->']]) {
    for (const field of stamp.matchAll(/\d+/g)) {
      for (const broken of ['0y_z', '0yz_', 'y_z0', 'yz_0', '?y_z_', '0x#y�z']) {
        const damaged = stamp.slice(0, field.index) + broken + stamp.slice(field.index + field[0].length);
        for (const timing of [`${damaged} ${separator} ${stamp}`, `${stamp} ${separator} ${damaged} align:start`]) {
          is(`SRT drops mixed damage in a clock field and preserves its adjacent cues (${timing})`,
            JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
        }
      }
    }
  }
  for (const timing of [
    '00:00:01,000 -> 00:00:02,000', '00:00:01,000 ---> 00:00:02,000', '00:00:01,000 -- > 00:00:02,000',
    '00:00:01,000 ->', '00:00:xx,000 -\t- > 00:00:yy,000', 'xx:00:01,000 -> 00:00:02,000', '-> 00:00:02,000',
    '00:00:01.0x -> 00:00:02.000', '0x0:00:01,000 ->', '00:00:01.0x ->', '00:00:01 -> 0x0:00:02.x0',
    '00:01.0x -> 00:02.000', '00:01.0xx -> 00:02.000', '00:01.000 -> 00:02.0xx', '00:01.0xx ->', '-> 00:02.0xx',
    '00:01.bad -> 00:02.000', '00:01.000 -> 00:02.xx0', '00:00:01 ->', '-> 00:00:02',
  ]) {
    is(`SRT keeps adjacent timed cues after a broken separator (${timing})`,
      JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
  }
  for (const timing of [
    '00:00: 02,000 --> 00:00:03,000', '00:00:02 --> 00:00:\t03,000',
    '00:00:,000 --> 00:00:03,000', '00:xx:02,000 --> 00:00:03,000', '00:00:02 --> 00:xx:,000',
    '00:00:bad,000 --> 00:00:03,000', '00:00:02 --> 00:00:bad,000', '00:00:02,bad --> 00:00:03,000',
    '00:00:02,000 --> 00:00:02,000',
  ]) {
    is(`SRT keeps both adjacent cue timings after a malformed clock (${timing})`,
      JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
  }

  is('Ordinary transcripts keep paragraphs and minute-only times', JSON.stringify(transcriptLines('Chapter 1\n\n75:05 Words\ncontinue')) === JSON.stringify([
    { t: null, text: 'Chapter 1' }, { t: 4505, text: 'Words continue' },
  ]));
  is('An incidental cue timing line leaves all plain transcript paragraphs intact', JSON.stringify(transcriptLines('Intro\n\n00:01.000 --> 00:02.000\nExample\n\nClosing')) === JSON.stringify([
    { t: null, text: 'Intro' }, { t: null, text: '00:01.000 --> 00:02.000 Example' }, { t: null, text: 'Closing' },
  ]));
  is('A numbered prose paragraph stays intact before an incidental cue timing line', JSON.stringify(transcriptLines('1\nJust a numbered paragraph\n\n00:01.000 --> 00:02.000\nExample')) === JSON.stringify([
    { t: null, text: '1 Just a numbered paragraph' }, { t: null, text: '00:01.000 --> 00:02.000 Example' },
  ]));
  is('A literal arrow in numbered prose stays intact before an incidental cue timing line', JSON.stringify(transcriptLines('1\nA --> B\n\n00:01.000 --> 00:02.000\nExample')) === JSON.stringify([
    { t: null, text: '1 A --> B' }, { t: null, text: '00:01.000 --> 00:02.000 Example' },
  ]));
  for (const lead of ['See below', '1\nSee below']) {
    is(`Later prose arrows leave an incidental cue example untimed (${JSON.stringify(lead)})`,
      JSON.stringify(transcriptLines(`${lead}\nA -> B\n\n00:01.000 --> 00:02.000\nExample`)) === JSON.stringify([
        { t: null, text: `${lead.replaceAll('\n', ' ')} A -> B` }, { t: null, text: '00:01.000 --> 00:02.000 Example' },
      ]));
  }
  is('A two-part clock followed by an arrow stays in the plain transcript', JSON.stringify(transcriptLines('1\n12:30 --> Pick up lunch\n\n00:01.000 --> 00:02.000\nExample')) === JSON.stringify([
    { t: null, text: '1' }, { t: 750, text: '--> Pick up lunch' }, { t: null, text: '00:01.000 --> 00:02.000 Example' },
  ]));
  is('A three-part clock followed by an arrow and prose stays in the plain transcript', JSON.stringify(transcriptLines('1\n01:12:30 --> Pick up lunch\n\n00:01.000 --> 00:02.000\nExample')) === JSON.stringify([
    { t: null, text: '1' }, { t: 4350, text: '--> Pick up lunch' }, { t: null, text: '00:01.000 --> 00:02.000 Example' },
  ]));
  is('Two whole-second clocks separated by an arrow stay in the plain transcript', JSON.stringify(transcriptLines('1\n01:12:30 --> 01:13:00\nNotes\n\n00:01.000 --> 00:02.000\nExample')) === JSON.stringify([
    { t: null, text: '1' }, { t: 4350, text: '--> 01:13:00 Notes' }, { t: null, text: '00:01.000 --> 00:02.000 Example' },
  ]));
  is('A prose phrase followed by an arrow and timestamp stays intact in a numbered paragraph', JSON.stringify(transcriptLines('1\nSkip ahead --> 00:02.000\n\n00:03.000 --> 00:04.000\nExample')) === JSON.stringify([
    { t: null, text: '1 Skip ahead --> 00:02.000' }, { t: null, text: '00:03.000 --> 00:04.000 Example' },
  ]));
  for (const line of ['Next --> 00:02.000', 'invalid-->00:02.000', 'Note:later --> 00:02.000', 'Note:version2.0 --> continue']) {
    is(`A prose token before an arrow stays intact (${line})`,
      JSON.stringify(transcriptLines(`1\n${line}\n\n00:03.000 --> 00:04.000\nExample`)) === JSON.stringify([
        { t: null, text: `1 ${line}` }, { t: null, text: '00:03.000 --> 00:04.000 Example' },
      ]));
  }
  for (const line of [
    '12:version2.0 --> continue', '12:v2.0 --> continue', '12:v2.0 --> 00:04.000', '12:v2.0 -> continue', '12:30.release -> continue',
    '12:v2.000 --> 00:04.000', '12:V2.000 --> 00:04.000', '12:v22.000 -> 00:04.000', '12:v2.000 -> revision B',
    '00:04.000 --> 12:v2.000', '12:v2.000 -->', '12:v2.000 --> 12:v3.000', '12:version2.000 --> 00:04.000',
    '12:30.1a -> revision B', '12:30.1abc --> revision B', '00:12:30,000 --> revision B',
    '12:rc2.000 --> 00:04.000', '12:b2.000 --> 00:04.000', '12:r1.000 -> 00:04.000',
    '12:rc.000 --> 00:04.000', '12:alpha1.000 --> 00:04.000', '12:RC-2.000 --> 00:04.000',
    '12:x2.000 --> 00:04.000', '12:β2.000 --> 00:04.000', '00:04.000 --> 12:rc.000',
  ]) {
    is(`Numbered fractional prose keeps its text and the adjacent cue keeps its timing (${line})`,
      JSON.stringify(transcriptLines(`1\n${line}\n\n00:03.000 --> 00:04.000\nExample`)) === JSON.stringify([
        { t: null, text: `1 ${line}` }, { t: 3, end: 4, text: 'Example' },
      ]));
  }
  const versionParagraph = '2\n12:v2.000 --> 00:04.000';
  is('A version label stays untimed between numbered SRT cues',
    JSON.stringify(transcriptLines(aroundBlock(versionParagraph))) === JSON.stringify([
      adjacentCues[0], { t: null, text: '2 12:v2.000 --> 00:04.000' }, adjacentCues[1],
    ]));
  for (const label of ['rév2', 're\u0301v2', 'r\u0315\u0300v2', 'r\u0300\u0315v2']) {
    for (const timing of [`12:${label}.000 --> 00:04.000`, `00:04.000 --> 12:${label}.000`]) {
      is(`Dotted version labels preserve their original spelling beside timed cues (${timing})`,
        JSON.stringify(transcriptLines(aroundBlock(`2\n${timing}`))) === JSON.stringify([
          adjacentCues[0], { t: null, text: `2 ${timing}` }, adjacentCues[1],
        ]));
    }
  }
  for (const field of ['éx', 'e\u0301x', 'éx_', 'e\u0301x_']) {
    for (const timing of [`00:00:${field},000 --> 00:00:02,000`, `00:00:01,000 --> 00:00:${field}.000`]) {
      is(`Combining marks in damaged three-field clocks leave adjacent cues timed (${timing})`,
        JSON.stringify(transcriptLines(betweenCues(timing))) === JSON.stringify(adjacentCues));
    }
  }
  const sectionReference = '2\nSection:12:30.000 --> 00:04.000';
  is('A spelled-out label before two clock fields stays visible beside valid cues',
    JSON.stringify(transcriptLines(aroundBlock(sectionReference))) === JSON.stringify([
      adjacentCues[0], { t: null, text: sectionReference.replace('\n', ' ') }, adjacentCues[1],
    ]));
  is('An opening numbered cue still leaves a later prose block intact', JSON.stringify(transcriptLines('1\n00:00:01,000 --> 00:00:02,000\nExample\n\n2\nClosing')) === JSON.stringify([
    { t: null, text: '1 00:00:01,000 --> 00:00:02,000 Example' }, { t: null, text: '2 Closing' },
  ]));

  const html = transcriptHtml({ auTranscript: vtt }, 'talk"&');
  is('Transcript HTML keeps exact cue starts and escapes text and the region id', html.includes('data-t="1.25" aria-label="Play from 0:01"') && html.includes('A &amp; B &lt;hello&gt;') && html.includes('id="talk&quot;&amp;"'));
  const markup = 'WEBVTT\n\n00:01.000 --> 00:03.000\n<em>literal</em> &amp;lt;';
  is('Unsupported cue tags remain safely escaped and entities decode once', transcriptHtml({ auTranscript: markup }).includes('&lt;em&gt;literal&lt;/em&gt; &amp;lt;'));
  const unfinished = '<v '.repeat(15000).trimEnd();
  const longCue = cue(unfinished);
  const afterUnfinished = transcriptLines(`${longCue}\n\n00:04.000 --> 00:05.000\n<b>Words</b>`);
  is('Repeated unterminated cue tags stay literal and leave the next cue intact',
    afterUnfinished[0]?.text === unfinished && afterUnfinished[1]?.text === 'Words');
  const shortCue = cue('<v '.repeat(1875).trimEnd());
  function scanTime(source) {
    for (let run = 0; run < 12; run++) transcriptLines(source);
    const samples = [];
    for (let sample = 0; sample < 5; sample++) {
      const start = process.cpuUsage();
      for (let run = 0; run < 24; run++) transcriptLines(source);
      const { user, system } = process.cpuUsage(start);
      samples.push((user + system) / 1000);
    }
    return samples.sort((a, b) => a - b)[2];
  }
  // Eight times the input gives 64 times the work when every prefix scans the same suffix.
  const shortTime = scanTime(shortCue);
  is('Unterminated voice annotations scale linearly', scanTime(longCue) <= 24 * shortTime + 5);
  const longClock = (size) => betweenCues(`00:${' '.repeat(size)}:,000 --> 00:00:03,000`);
  const clockTime = scanTime(longClock(1000));
  for (const size of [1000, 2000, 4000, 8000]) {
    const source = longClock(size);
    is(`SRT skips a malformed clock with ${size} spaces`, JSON.stringify(transcriptLines(source)) === JSON.stringify(adjacentCues));
    is(`Malformed clock recovery scales linearly at ${size} spaces`, scanTime(source) <= 3 * (size / 1000) * clockTime + 2);
  }
  for (const suffix of ['> 00:00:02,000', 'unfinished']) {
    const longSeparator = (size) => betweenCues(`00:00:01,000 ${'- '.repeat(size)}${suffix}`);
    const separatorTime = scanTime(longSeparator(1000));
    for (const size of [1000, 2000, 4000, 8000]) {
      const source = longSeparator(size);
      is(`SRT requires a closing angle bracket after ${size} separator dashes (${suffix})`,
        suffix === 'unfinished' ? transcriptLines(source)[0]?.t === null
          : JSON.stringify(transcriptLines(source)) === JSON.stringify(adjacentCues));
      is(`Malformed separator scanning scales linearly at ${size} dashes before ${suffix}`,
        scanTime(source) <= 3 * (size / 1000) * separatorTime + 2);
    }
  }
  is('Markdown export gets plain cue text and a whole-second clock label', transcriptMarkdown({ auTranscript: vtt }, (s) => `[${s}]`) === '0:01 [A & B <hello>]\n\n0:03 [Next line]');

  let rows;
  const readRows = (source) => [...transcriptHtml({ auTranscript: source }).matchAll(/<p class="audio-tr-line" data-t="([^"]+)"(?: data-end="([^"]+)")?/g)]
    .map(([, t, end]) => ({
      dataset: { t, end },
      classList: { marked: false, contains() { return this.marked; }, add() { this.marked = true; }, remove() { this.marked = false; } },
      setAttribute(name, value) { this[name] = value; },
      removeAttribute(name) { delete this[name]; },
    }));
  const transcript = { matches: () => true, querySelectorAll: (q) => q.endsWith('[data-t]') ? rows : rows.filter((p) => p.classList.marked) };
  class Audio {
    closest() { return { nextElementSibling: transcript }; }
  }
  const handlers = new Map(), doc = { defaultView: { HTMLAudioElement: Audio }, addEventListener: (type, run) => handlers.set(type, run) };
  new Function('document', TRANSCRIPT_SCRIPT)(doc);
  const audio = new Audio();
  const markAt = (time) => { audio.currentTime = time; handlers.get('timeupdate')({ target: audio }); };
  rows = readRows('0:12 Later\n0:05 Earlier\n0:20 Last');
  markAt(14);
  is('Plain transcripts mark the closest past time even when lines are out of order', rows[0].classList.marked && !rows[1].classList.marked);

  rows = readRows('WEBVTT\n\n00:01.000 --> 00:02.000\nFirst\n\n00:20.000 --> 00:21.000\nSecond');
  markAt(1.5);
  is('The published transcript highlights a cue while it is active', rows[0].classList.marked && rows[0]['aria-current'] === 'true');
  markAt(2);
  is('A cue loses its highlight and aria-current at its end', !rows[0].classList.marked && rows[0]['aria-current'] === undefined);
  markAt(10);
  is('The published transcript leaves gaps between cues unmarked', rows.every((p) => !p.classList.marked));
  markAt(19.98);
  is('A cue with an explicit start stays unmarked before that start', !rows[1].classList.marked);
  markAt(20);
  is('The next cue highlights at its start', rows[1].classList.marked);
}
