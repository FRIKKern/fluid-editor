// scripts/cases/chrome/new-tab-links-linear.mjs: new-tab-links.js marks a page's new-tab links in one pass.
// Its /(<a\b[^>]*>)([\s\S]*?)(<\/a>)/gi tried every <a with no > after it, and every <a ...> with no </a> after it, to
// the end of the page, so time grew with the square of the page: 60,000 '<a ' took about 18 s, 60,000 '<a>x' about
// 5 s, and publishing froze on them. markNewTabLinks is that pass (newTabLinks runs it after fileLinks and printHrefs);
// same answers as before.
import { NEW_TAB_WORDS, markNewTabLinks, newTabLinks } from '../../../app/src/new-tab-links.js';

export default ({ errors }) => {
  const same = (what, got, want) => { if (got !== want) errors.push(`new tab links linear: ${what}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };
  const ARROW = '<span class="fe-new-tab-arrow" aria-hidden="true"></span>', SR = `<span class="fe-sr"> ${NEW_TAB_WORDS}</span>`;

  same('a text link', markNewTabLinks('<p><a href="/x" target="_blank">Go</a></p>'), `<p><a href="/x" target="_blank">Go${ARROW}${SR}</a></p>`);
  same('upper case, single quotes', markNewTabLinks("<A TARGET='_BLANK'>Go</A>"), `<A TARGET='_BLANK'>Go${ARROW}${SR}</A>`);
  same('a class keeps its look', markNewTabLinks('<a class="b" target=_blank>Go</a>'), `<a class="b" target=_blank>Go${SR}</a>`);
  same('an aria-label', markNewTabLinks('<a aria-label="Menu " target=_blank>Go</a>'), `<a aria-label="Menu ${NEW_TAB_WORDS}" target=_blank>Go</a>`);
  same('an empty aria-label', markNewTabLinks("<a target=_blank aria-label=''>Go</a>"), `<a target=_blank aria-label='${NEW_TAB_WORDS}'>Go</a>`);
  same('an aria-label that says it', markNewTabLinks(`<a target=_blank aria-label="Go ${NEW_TAB_WORDS} ">Go</a>`), `<a target=_blank aria-label="Go ${NEW_TAB_WORDS} ">Go</a>`);
  same('words already in the link', markNewTabLinks(`<a target=_blank>Go ${NEW_TAB_WORDS}</a>`), `<a target=_blank>Go ${NEW_TAB_WORDS}</a>`);
  same('no new tab', markNewTabLinks('<a target=_self>Go</a><a>x</a>'), '<a target=_self>Go</a><a>x</a>');
  same('not an a', markNewTabLinks('<abbr target=_blank>x</abbr>'), '<abbr target=_blank>x</abbr>');
  same('a link to its first </a>', markNewTabLinks('<a target=_blank><a>x</a>y</a>'), `<a target=_blank><a>x${ARROW}${SR}</a>y</a>`);
  same('the open tag to its first >', markNewTabLinks('<a x<a target=_blank>y</a>'), `<a x<a target=_blank>y${ARROW}${SR}</a>`);
  same('an <a with no > after it', markNewTabLinks('<a target=_blank>x</a><a target=_blank'), `<a target=_blank>x${ARROW}${SR}</a><a target=_blank`);
  same('an <a with no </a> after it', markNewTabLinks('<a target=_blank>x</a><a target=_blank>y</A'), `<a target=_blank>x${ARROW}${SR}</a><a target=_blank>y</A`);
  same('empty', markNewTabLinks(''), '');
  same('a file on another site, through newTabLinks', newTabLinks('<a href="https://e.test/m.pdf" target="_blank">Menu</a>'),
    `<a href="https://e.test/m.pdf" target="_blank" data-print-href="e.test/m.pdf">Menu<span class="fe-file-kind" aria-hidden="true"> PDF</span><span class="fe-sr">, PDF file</span>${ARROW}${SR}</a>`);

  // The first three took seconds on 80,000; the rest read one long tag or many links. Each is one pass (a few ms here).
  const fast = (what, text, want) => {
    const t = performance.now(), got = markNewTabLinks(text), ms = performance.now() - t;
    same(what, got, want);
    if (ms > 1500) errors.push(`new tab links linear: ${what} took ${ms.toFixed(0)} ms, over 1500 ms`);
  };
  const n = 80000;
  fast('80,000 <a with no >', '<a '.repeat(n), '<a '.repeat(n));
  fast('80,000 <a> with no </a>', '<a target=_blank>x'.repeat(n), '<a target=_blank>x'.repeat(n));
  fast('a link, then 80,000 <a with no >', `<a target=_blank>x</a>${'<A '.repeat(n)}`, `<a target=_blank>x${ARROW}${SR}</a>${'<A '.repeat(n)}`);
  fast('80,000 links', '<a target=_blank>x</a>'.repeat(n), `<a target=_blank>x${ARROW}${SR}</a>`.repeat(n));
  fast('80,000 spaces in an aria-label', `<a target=_blank aria-label="${' '.repeat(n)}">x</a>`, `<a target=_blank aria-label="${NEW_TAB_WORDS}">x</a>`);
  fast('80,000 target= in one tag', `<a${' target='.repeat(n)}>x</a>`, `<a${' target='.repeat(n)}>x</a>`);
  const open = ' aria-label="';
  fast('80,000 open aria-labels in one tag', `<a target=_blank aria-label='x${open.repeat(n)}>x</a>`,
    `<a target=_blank aria-label='x aria-label=" aria-label= ${NEW_TAB_WORDS}"${open.repeat(n - 2)}>x</a>`);
};
