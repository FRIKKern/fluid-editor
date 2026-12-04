// An Accordion marked as FAQ (ours): its Content tab's switch, and on the published page a schema.org FAQPage in the
// structured data (page-schema.js). Each item with a title and a description is a Question named by the title, its
// acceptedAnswer the description as plain words: tags removed, entities decoded, spaces folded. Two FAQ accordions
// give one FAQPage with both lists in page order; none with a filled item gives nothing.
//
//   { '@type': 'FAQPage', mainEntity: [{ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } }…] }

const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const code = (n) => (n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '');
export const plainWords = (html) => String(html ?? '')
  .replace(/<[^>]*>/g, ' ')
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
