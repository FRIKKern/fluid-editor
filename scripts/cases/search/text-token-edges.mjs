import { fillTokens } from '../../../app/src/text-tokens.js';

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
};
