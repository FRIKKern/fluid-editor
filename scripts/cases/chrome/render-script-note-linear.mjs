// scripts/cases/chrome/render-script-note-linear.mjs: a Code block's scripts give way to the Script Disabled note on the
// editor canvas (render.js withoutScripts) in one pass. /<script\b[^>]*>[\s\S]*?(?:<\/script\s*>|$)/gi read on to the text's
// end from every '<script' with no '>' after it, so time grew with the square of the run: 80,000 unclosed '<script ' took
// about 18 s on every draw of the block. The new pattern differs from the old one only by a lookbehind: the same matches,
// at the same index, with the same text, and no groups, as the corpus below holds against the old pattern.
import { readFileSync } from 'node:fs';
import { renderBlock, setLiveView } from '../../../app/src/render.js';

const OLD = /<script\b[^>]*>[\s\S]*?(?:<\/script\s*>|$)/gi;
const NOTE = '<div class="removed-script">Script Disabled</div>';
const STATUS = `<div class="sqs-blockStatus"><div class="sqs-blockStatus-box"><div class="sqs-blockStatus-box-title">Embedded Scripts</div><div class="sqs-blockStatus-box-message">This block contains embedded scripts. Embedded scripts are disabled while you're logged in and editing your site.</div><div class="sqs-blockStatus-box-button" role="button">Preview in safe mode</div></div></div>`;

// Every match as the replace callback sees it: its text, index and the whole input.
const matches = (re, s) => { const out = []; const r = s.replace(re, (...a) => { out.push([a.length, a[0], a[1], a[2] === s]); return '#'; }); return JSON.stringify([r, out]); };
// The old pattern's withoutScripts, for the text a block should draw.
const before = (html) => { let found = false; const out = html.replace(OLD, () => { found = true; return NOTE; }); return found ? STATUS + out : out; };

export default ({ errors }) => {
  const fail = (what, detail) => errors.push(`render script note linear: ${what}${detail ? `: ${String(detail).slice(0, 240)}` : ''}`);
  // The shipped pattern, read from render.js: one /<script\b…/gi in withoutScripts.
  const src = readFileSync(new URL('../../../app/src/render.js', import.meta.url), 'utf8');
  const body = src.slice(src.indexOf('function withoutScripts('), src.indexOf('// IDs reserved by the page'));
  const lit = [...body.matchAll(/\.replace\(\/((?:\\.|\[(?:\\.|[^\]\\])*\]|[^/\\[])+)\/([a-z]*),/g)];
  if (lit.length !== 1) { fail('withoutScripts has not one replace pattern', lit.length); return; }
  const NEW = new RegExp(lit[0][1], lit[0][2]);
  if (NEW.flags !== OLD.flags) fail('the flags changed', NEW.flags);
  if (new RegExp(`${NEW.source}|`).exec('').length !== 1) fail('the pattern has groups');

  const layout = { desktop: { area: [1, 1, 2, 2] }, mobile: { area: [1, 1, 2, 2] } };
  // The block keeps its text in a template's data-fe-raw, escaped for the attribute.
  const esc = (t) => t.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const draw = (html) => renderBlock({ id: 'code-1', type: 'code', html, layout }, { sections: [] });
  setLiveView('desktop');
  try {
    // A long run of unclosed '<script' draws at once, and draws as before: the old pattern, read on 2,000 of each piece
    // here, gives no match in the run, so the text stays as it is; a whole script before the run still gives its note.
    const runs = [
      ['unclosed <script', '', '<script '],
      ['unclosed <SCRIPT with no space', '', '<SCRIPT'],
      ['unclosed <script after a >', '<p>x</p>', '<script src=a '],
      ['unclosed <script after a script', '<script>run()</script>', '<ScRiPt '],
    ];
    for (const [what, head, piece] of runs) {
      const small = head + piece.repeat(2000);
      if (draw(small) !== draw(before(small)) || !draw(small).includes(esc(before(small)))) fail(`2,000 ${what} draw otherwise than before`);
      const html = head + piece.repeat(80000), t = performance.now(), got = draw(html), ms = performance.now() - t;
      if (ms > 1500) fail(`80,000 ${what} (${html.length} characters) took ${Math.round(ms)} ms`);
      const note = head.startsWith('<script>'), want = note ? `${STATUS}${NOTE}${piece.repeat(80000)}` : html;
      if (!got.includes(esc(want)) || got.split('Script Disabled').length !== (note ? 2 : 1)) fail(`80,000 ${what} draw otherwise than before`);
    }
    // The pattern alone on longer runs: none matches in a run with no '>' after it, and one run with a '>' is one match to the end.
    for (const [what, s, want] of [
      ['<script ×100,000', '<script '.repeat(100000), (s) => JSON.stringify([s, []])],
      ['<script x ×50,000 then >', `${'<script x'.repeat(50000)}>tail`, (s) => JSON.stringify(['#', [[3, s, 0, true]]])],
    ]) {
      const t = performance.now(), got = matches(NEW, s), ms = performance.now() - t;
      if (ms > 1500) fail(`the pattern on ${what} took ${Math.round(ms)} ms`);
      if (got !== want(s)) fail(`the pattern on ${what} matches otherwise than before`, got.slice(0, 120));
      const small = s.slice(0, 16000) + s.slice(-5);
      if (matches(NEW, small) !== matches(OLD, small)) fail(`the pattern on a short ${what} matches otherwise than before`);
    }

    // Normal blocks read as before.
    for (const [what, html, want] of [
      ['one script', '<p>a</p><script>alert(1)</script><p>b</p>', `${STATUS}<p>a</p>${NOTE}<p>b</p>`],
      ['an unclosed script runs to the end', '<p>a</p><script src="x">tail', `${STATUS}<p>a</p>${NOTE}`],
      ['upper case and a spaced close', '<SCRIPT type=module>x</SCRIPT  >after', `${STATUS}${NOTE}after`],
      ['<scripts> is not a script', '<scripts>x</scripts>', '<scripts>x</scripts>'],
      ['two scripts in a row', '<script>a</script><script>b</script>', `${STATUS}${NOTE}${NOTE}`],
      ['a script inside an unclosed <script', '<script <script>x</script>y', `${STATUS}${NOTE}y`],
      ['no script', '<p>plain</p>', '<p>plain</p>'],
    ]) if (before(html) !== want) fail(`${what}: the old reading moved`, before(html));

    // A seeded corpus of script pieces: the new pattern gives every match the old one gives, at the same place.
    let seed = 0x9e3779b9;
    const rand = (n) => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) % n; };
    const parts = ['<script', '<SCRIPT', '<ScRiPt', '<scripts', '<script>', '<script ', '<script\n', '<script/', '</script>', '</script >',
      '</SCRIPT\t>', '</script', '</scrip', '<scrip', '>', '>>', ' ', 'a', '\n', '<', '/', 'src=x', '"', "'", 'ſ', 'K', 'İ', '-->', '<!--', 't', ' '];
    let rows = 0, bad = 0;
    for (let k = 0; k < 20000; k++) {
      let s = '';
      for (let n = rand(24); n > 0; n--) s += parts[rand(parts.length)];
      rows++;
      if (matches(NEW, s) !== matches(OLD, s)) { if (bad++ < 3) fail('the pattern matches otherwise than before', JSON.stringify(s)); }
      if (k % 50 === 0 && draw(s) !== draw(before(s))) { if (bad++ < 3) fail('a block draws otherwise than before', JSON.stringify(s)); }
    }
    // Long pieces too: runs of each piece with a few others between.
    for (const p of parts) for (const q of parts) {
      const s = `${p.repeat(40)}${q}${p.repeat(40)}`;
      rows++;
      if (matches(NEW, s) !== matches(OLD, s) && bad++ < 3) fail('the pattern matches otherwise than before', JSON.stringify(s.slice(0, 80)));
    }
    if (rows < 20000) fail('the corpus ran short', rows);
  } finally {
    setLiveView(null);
  }
};
