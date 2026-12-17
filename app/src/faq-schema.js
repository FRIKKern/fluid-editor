// An Accordion marked as FAQ (ours): its Content tab's switch, and on the published page a schema.org FAQPage in the
// structured data (page-schema.js). Each item with a title and a description is a Question named by the title, its
// acceptedAnswer the description as plain words: tags removed, entities decoded, spaces folded. Two FAQ accordions
// give one FAQPage with both lists in page order; none with a filled item gives nothing.
//
//   { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }…] }

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const code = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
// Each tag, a '<' to the first '>' after it, becomes a space; a '<' with no '>' after it stays. One pass: /<[^>]*>/g
// scanned to the end again from every '<' with no '>' after it, so 100,000 of them took about 10 s.
const tagsOut = (s) => {
  let out = '';
  let at = 0;
  for (let lt = s.indexOf('<'); lt >= 0; lt = s.indexOf('<', at)) {
    const gt = s.indexOf('>', lt + 1);
    if (gt < 0) break;
    out += `${s.slice(at, lt)} `;
    at = gt + 1;
  }
  return out + s.slice(at);
};
export const plainWords = (html) => tagsOut(String(html ?? ''))
  .replace(/&(?:#(\d+)|#x([0-9a-f]+)|([a-z]+));/gi, (m, d, h, name) => (d ? code(Number(d)) : h ? code(parseInt(h, 16)) : NAMED[name.toLowerCase()] ?? m))
  .replace(/\s+/g, ' ').trim();

export function faqSchema(blocks) {
  const mainEntity = (blocks || []).filter((b) => b?.type === 'accordion' && b.faq).flatMap((b) => b.items || [])
    .map((it) => ({ name: plainWords(it.title), text: plainWords(it.description) }))
    .filter((q) => q.name && q.text)
    .map(({ name, text }) => ({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }));
  return mainEntity.length ? { '@type': 'FAQPage', mainEntity } : null;
}

// The Content tab's switch under Add Item; editor.js's input[data-acc-set] handler makes it one undo step.
export const faqRowHtml = (on) => `<div class="sp-row bp-acc-faq"><span class="sp-label">Questions and answers (FAQ)</span><label class="sp-switch"><input type="checkbox" aria-label="Questions and answers (FAQ)" data-acc-set="faq"${on ? ' checked' : ''}><span aria-hidden="true"></span></label></div>`;
