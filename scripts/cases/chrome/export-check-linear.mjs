// scripts/cases/chrome/export-check-linear.mjs: Export's look through the pages first (export-check.js) reads long text and
// addresses in linear time. The <a href> in stored text were found with /<a\b(?:"[^"]*"|'[^']*'|[^"'>])*?\shref…/gi, which
// read on from each <a to the next > or the end, so '<a <a <a …>' took seconds; a block's label dropped its tags with
// /<[^>]*>/g, which read to the end from every < with no > after it; a relative address lost its end slashes with
// /\/+$/, which read each run of / to its end; the email test /^[^\s@/:?#]+@[^\s@/:?#]+\.[^\s@/:?#]+$/ read to the end
// from every '.' after the @; a page link's #name came from /#(.*)$/, which read to a line break from every #; and every
// row read its block's whole text again for the label. 100,000 < took about 8 s, 40,000 '<a ' about 3 s, a Text with 5,000
// broken links about 3 s. Every page is judged as before: the same rows, in the same order, with the same words.
import { blockLabel, exportProblems } from '../../../app/src/export-check.js';

export default async ({ errors }) => {
  const say = (what) => errors.push(`export check linear: ${what}`);
  const j = (v) => JSON.stringify(v);
  const short = (s) => j(typeof s === 'string' && s.length > 90 ? `${s.slice(0, 40)}… (${s.length})` : s);
  const site = (blocks) => [
    { name: null, title: 'Home', model: { sections: [{ id: 's1', anchor: 'top', blocks }] } },
    { name: 'team', title: 'Our team', model: { sections: [{ id: 't1', blocks: [{ id: 'lead', type: 'text', html: '<h2 id="people">People</h2>' }] }] } },
  ];
  const rowsOf = async (blocks) => (await exportProblems(site(blocks), () => null)).map((r) => r.text);
  const NOWHERE = 'leads nowhere: it is no page of this site and no web address.';
  const PICK = `${NOWHERE} Pick a page in the link editor, or write the whole address with https://`;
  const TEAM = `${NOWHERE} Did you mean Our team? Pick it in the link editor, or write the whole address with https://`;
  const MAIL = 'leads nowhere: an email address needs mailto: in front. Type it again in the link editor, or pick Email there';
  const same = (what, got, want) => { if (j(got) !== j(want)) say(`${what} is ${short(j(got))}, want ${short(j(want))}`); };

  for (const [b, want] of [
    [{ type: 'text', html: '<b>Hi</b> there, <i>you</i> lot and more' }, 'Text "Hi there, you lot…"'],
    [{ type: 'text', html: 'a < b <i>c</i> d <' }, 'Text "a c d <"'],
    [{ type: 'text', html: '<<b>x&nbsp;y &amp; z $&' }, 'Text "x y z $&"'],
    [{ type: 'text', html: '' }, 'Text'],
    [{ type: 'button', label: 'Go', html: '<b>no</b>' }, 'Button "Go"'],
    [{ html: '<p>Tail <img src=x' }, 'Block "Tail <img src=x"'],
  ]) same(`blockLabel(${short(j(b))})`, blockLabel(b), want);

  const H = 'Home, section 1, ';
  const T = `${H}Text "x y ' href=q$&r>…": `;
  for (const [what, blocks, want] of [
    ['links in a Text', [{ id: 'a', type: 'text', html: `<p>See <a href="abut">us</a>, <A HREF='mailto:x'>mail</A> and <a title="<a href=nope1>" href="/#top">top</a></p>` }],
      [`${H}Text "See us , mail…": abut ${PICK}`]],
    ['a Text of odd tags', [{ id: 'b', type: 'text', html: `<a <a href=ours>x</a> <abbr href=no1> <a\nhref = 'Our%20Team'> <a href="&#x2F;gone">y</a> <a x='>' href=q$&r> <a href="open` }],
      [`${T}ours ${PICK}`, `${T}Our%20Team ${TEAM}`, `${T}/gone is not a page of this site`, `${T}q$&r ${PICK}`]],
    ['an unclosed <a', [{ id: 'c', type: 'text', html: '<a title="x href=no2" <a href=last' }], [`${H}Text "<a title="x href=no2" <a…": last ${PICK}`]],
    ['addresses', [
      { id: 'd', type: 'button', label: 'Mail', href: 'hello@bakery.no' },
      { id: 'e', type: 'button', label: 'Odd', href: 'a@b.b.b:' },
      { id: 'f', type: 'button', label: 'Team', href: './team///' },
      { id: 'g', type: 'button', label: 'Hash', href: '/team#a\n#nobody' },
      { id: 'h', type: 'button', label: 'Hash2', href: '/team#people' },
      { id: 'i', type: 'button', label: 'Dollar', href: "x$`y$'z$$" },
      { id: 'j', type: 'image', alt: 'Cat', href: ' ' },
    ], [
      `${H}Button "Mail": hello@bakery.no ${MAIL}`,
      `${H}Button "Odd": a@b.b.b: ${PICK}`,
      `${H}Button "Team": ./team/// ${TEAM}`,
      `${H}Button "Hash": /team#a\n#nobody: no section, block or heading on Our team has that name`,
      `${H}Button "Dollar": x$\`y$'z$$ ${PICK}`,
      `${H}Image "Cat": the image link has no address`,
    ]],
  ]) same(what, await rowsOf(blocks), want);

  const N = 100000, A = 40000, K = 5000;
  const btn = (href) => [{ id: 'b', type: 'button', label: 'Go', href }];
  const slashes = `a${'/'.repeat(N)}b`, dots = `a@${'b.'.repeat(N * 0.6)}`;
  const links = Array.from({ length: K }, (_, i) => `<a href="nope${i}">w</a>`).join('');
  for (const [what, run, want] of [
    ['the label of 100,000 <', () => blockLabel({ type: 'text', html: '<'.repeat(N) }), `Text "${'<'.repeat(N)}"`],
    ['a Text of 40,000 <a', () => rowsOf([{ id: 'b', type: 'text', html: '<a'.repeat(A) }]), []],
    ['a Text of 40,000 \'<a \' and one >', () => rowsOf([{ id: 'b', type: 'text', html: `${'<a '.repeat(A)}><a href=late>` }]), [`${H}Text: late ${PICK}`]],
    ['a Text of 30,000 \'<a "\'', () => rowsOf([{ id: 'b', type: 'text', html: '<a "'.repeat(A * 0.75) }]), []],
    ['100,000 / inside an address', () => rowsOf(btn(slashes)), [`${H}Button "Go": ${slashes} ${PICK}`]],
    ['an address of 60,000 dots and a :', () => rowsOf(btn(`${dots}:`)), [`${H}Button "Go": ${dots}: ${PICK}`]],
    ['an email of 60,000 dots', () => rowsOf(btn(`${dots}c`)), [`${H}Button "Go": ${dots}c ${MAIL}`]],
    ['60,000 # before a line break', () => rowsOf(btn(`/team${'#'.repeat(N * 0.6)}\n#nobody`)), [`${H}Button "Go": /team${'#'.repeat(N * 0.6)}\n#nobody: no section, block or heading on Our team has that name`]],
    ['a Text of 5,000 broken links', () => rowsOf([{ id: 'b', type: 'text', html: links }]).then((r) => [r.length, r[0], r[K - 1]]),
      [K, `${H}Text "w w w w…": nope0 ${PICK}`, `${H}Text "w w w w…": nope${K - 1} ${PICK}`]],
  ]) {
    const t = performance.now();
    const got = await run();
    const ms = performance.now() - t;
    same(what, got, want);
    if (ms > 300) say(`${what} took ${Math.round(ms)} ms`);
  }
};
