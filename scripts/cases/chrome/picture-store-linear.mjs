// scripts/cases/chrome/picture-store-linear.mjs: a picture's srcset in a text block's HTML (picture-store.js markupPictures)
// is read in linear time. Its addresses were found with /(^|,\s*)(\s*)(data:…|store:…)/, two runs of white space side by
// side, so a comma and a long run of spaces were split every way at the comma: 40,000 spaces took about 0.6 s and 100,000
// about 4 s, once on each saved page read back (fillPictures) and once on each save (stashPictures). Every srcset gives the
// same text as before.
import { fillPictures, stashPictures } from '../../../app/src/picture-store.js';

const H1 = '0123456789abcdef0123456789abcdef', H2 = 'fedcba9876543210fedcba9876543210';
const PIC = (h) => `data:image/png;base64,${h}`;
const missing = (ref) => PIC(ref.slice(6));
const SPACES = ' '.repeat(100000);

export default async ({ errors }) => {
  const same = (what, got, want) => {
    if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`picture store linear: ${what}: got ${JSON.stringify(got)?.slice(0, 160)}, want ${JSON.stringify(want)?.slice(0, 160)}`);
  };
  const timed = async (what, run) => {
    const t = performance.now();
    const got = await run();
    const ms = performance.now() - t;
    if (ms > 1000) errors.push(`picture store linear: ${what} took ${Math.round(ms)} ms`);
    return got;
  };
  const srcset = (s) => `<p>x</p><img alt="" srcset="${s}">`;
  const fill = async (s) => (await fillPictures({ type: 'text', html: srcset(s) }, { missing })).html;

  // The long runs, read back and saved.
  same('a comma then 100,000 spaces, read back', await timed('a comma then 100,000 spaces, read back', () => fill(`,${SPACES}x`)), srcset(`,${SPACES}x`));
  same('100,000 spaces after a comma before a stored picture', await timed('100,000 spaces after a comma before a stored picture', () => fill(`a.png 1x,${SPACES}store:${H1} 2x`)),
    srcset(`a.png 1x,${SPACES}${PIC(H1)} 2x`));
  same('100,000 spaces then a line break after a comma', await timed('100,000 spaces then a line break after a comma', () => fill(`a.png,${SPACES}\nx`)), srcset(`a.png,${SPACES}\nx`));
  const page = JSON.stringify({ type: 'text', html: srcset(`${PIC('QUJD')},${SPACES}x`) });
  same('a save with 100,000 spaces after a comma', await timed('a save with 100,000 spaces after a comma', () => stashPictures(page)), { json: page });

  // Every srcset reads as before.
  same('two stored pictures', await fill(`store:${H1} 1x, store:${H2} 2x`), srcset(`${PIC(H1)} 1x, ${PIC(H2)} 2x`));
  same('spaces before the first are kept', await fill(`  store:${H1} 1x`), srcset(`  ${PIC(H1)} 1x`));
  same('a line break and a tab after the comma are kept', await fill(`a.png 1x,\n\t store:${H1} 2x`), srcset(`a.png 1x,\n\t ${PIC(H1)} 2x`));
  same('a comma with no space', await fill(`a.png,store:${H1}`), srcset(`a.png,${PIC(H1)}`));
  same('one at the very end', await fill(`store:${H1}`), srcset(PIC(H1)));
  same('glued to a word is no picture', await fill(`xstore:${H1}`), srcset(`xstore:${H1}`));
  same('glued to more text is no picture', await fill(`store:${H1}.png 1x`), srcset(`store:${H1}.png 1x`));
  same('only spaces', await fill('   '), srcset('   '));
  same('only commas and spaces', await fill(' , ,, '), srcset(' , ,, '));
  same('a short reference stays', await fill(`store:${H1.slice(0, 8)} 1x`), srcset(`store:${H1.slice(0, 8)} 1x`));
};
