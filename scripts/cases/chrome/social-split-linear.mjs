// scripts/cases/chrome/social-split-linear.mjs: Social Links' Add box (render.js splitSocialLinks) cuts a refused
// piece's last commas in one pass. /,+$/ was retried by V8 at every comma of a run that does not end the piece and read on
// to the run's end each time, so time grew with the square of the run: 'javascript:' then 40,000 commas and an x took
// about 0.6 s, 80,000 about 2.3 s, on every Add. The links and the pieces left read as before.
import { splitSocialLinks, socialUrl, trimAddress } from '../../../app/src/render.js';
import { safeUrl } from '../../../app/src/markdown.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`social split linear: ${what}`);
  const same = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) say(`${what}: got ${JSON.stringify(got)?.slice(0, 200)}, want ${JSON.stringify(want)?.slice(0, 200)}`); };
  const fast = (what, text, want, budget = 400) => {
    const t = performance.now(), got = splitSocialLinks(text), ms = performance.now() - t;
    if (ms > budget) say(`${what} (${text.length} characters) took ${Math.round(ms)} ms`);
    same(what, got, want);
  };
  const n = 120000, commas = ','.repeat(n);
  fast('javascript: then 120,000 commas and an x', `javascript:${commas}x`, { urls: [], left: [`javascript:${commas}x`] });
  fast('data: then 120,000 commas, a word, then commas to the end', `data:${commas}x,,,`, { urls: [], left: [`data:${commas}x`] });
  fast('120,000 commas that do end the piece', `vbscript:x${commas}`, { urls: [], left: ['vbscript:x'] });
  fast('a link, then javascript: and 120,000 commas and an x', `github.com/a javascript:${commas}x`, { urls: ['https://github.com/a'], left: [`javascript:${commas}x`] });

  // The old splitSocialLinks, kept as the reference: the same, with /,+$/.
  const before = (text) => {
    const urls = [], left = [];
    const read = (w) => socialUrl(trimAddress(w));
    const refused = (p) => !safeUrl(p) && !read(p);
    for (const line of String(text).split(/[\r\n]+/)) {
      let words = [];
      const piece = () => {
        if (!words.length) return;
        if (!words.some(read)) left.push(words.join(' '));
        else for (const w of words) { const u = read(w); if (u) urls.push(u); else left.push(w); }
        words = [];
      };
      for (const word of line.trim().split(/\s+/).filter(Boolean)) {
        const parts = word.split(',');
        for (let i = 0; i < parts.length; i++) {
          if (i) piece();
          if (refused(parts[i])) { words.push(parts.slice(i).join(',').replace(/,+$/, '')); if (/,$/.test(word)) piece(); break; }
          if (parts[i]) words.push(parts[i]);
        }
      }
      piece();
    }
    return { urls, left };
  };
  const run = (f, ...a) => { try { return ['ok', f(...a)]; } catch (e) { return ['throw', e.constructor.name]; } };
  // Seeded (mulberry32) short texts of commas, refused schemes, social addresses, plain words and line breaks.
  let seed = 139;
  const rand = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const parts = [',', ',', ',,', ' ', '\n', '\r\n', 'javascript:', 'JavaScript:', 'data:', 'vbscript:', 'x', 'alert(1)', 'github.com/a',
    'https://x.com/b', 'instagram.com/c', 'example.com:8080', 'not', 'a link', 'mailto:a@b.c', 'é', '.', '/', ':', '(', ')'];
  let diffs = 0, cut = 0, links = 0;
  for (let i = 0; i < 20000; i++) {
    let s = '';
    for (let k = Math.floor(rand() * 12); k > 0; k--) s += parts[Math.floor(rand() * parts.length)];
    const got = run(splitSocialLinks, s), want = run(before, s);
    if (JSON.stringify(got) !== JSON.stringify(want) && ++diffs <= 3) say(`seeded text ${JSON.stringify(s)}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`);
    if (want[0] === 'ok' && want[1].urls.length) links++;
    if (s.split(/\s+/).some((w) => { const p = w.split(','); const r = p.findIndex((x) => x && !safeUrl(x) && !socialUrl(trimAddress(x))); return r >= 0 && /,$/.test(p.slice(r).join(',')); })) cut++;
  }
  if (diffs) say(`${diffs} of 20,000 seeded texts read otherwise`);
  // No skip-pass: the seeded texts reach refused pieces whose end commas are cut, and texts with links.
  if (cut < 500 || links < 500) say(`seeded texts reach too few cases: ${cut} with end commas cut, ${links} with links`);

  same('a refused piece keeps its inner commas and loses its last ones', [
    splitSocialLinks('data:text/html,evil.com'), splitSocialLinks('javascript:a,b,,,'), splitSocialLinks('javascript:,,,'),
    splitSocialLinks('github.com/a,javascript:x,, instagram.com/b'),
  ], [
    { urls: [], left: ['data:text/html,evil.com'] }, { urls: [], left: ['javascript:a,b'] }, { urls: [], left: ['javascript:'] },
    { urls: ['https://github.com/a', 'https://instagram.com/b'], left: ['javascript:x'] },
  ]);
  for (const [what, text] of [['null', null], ['undefined', undefined], ['a number', 42], ['a Symbol', Symbol('x')], ['an object with toString', { toString: () => 'javascript:x,,' }]]) {
    same(what, run(splitSocialLinks, text), run(before, text));
  }
};
