// The quote marks smart punctuation writes in a Text, by the page's Language (Page Settings; ours, not read on the oracle):
// [opening, closing] for a typed " (double) and a typed ' (single). French keeps a no-break space inside its guillemets.
// A language not listed writes English marks.
const ENGLISH = { double: ['“', '”'], single: ['‘', '’'] };
const LOW = { double: ['„', '“'], single: ['‚', '‘'] };
const GUILLEMETS = { double: ['«', '»'], single: ['‘', '’'] };
const NORDIC = { double: ['”', '”'], single: ['’', '’'] };
const CORNER = { double: ['「', '」'], single: ['『', '』'] };

export const QUOTE_SETS = {
  en: ENGLISH,
  fr: { double: ['« ', ' »'], single: ['‹ ', ' ›'] },
  de: LOW, cs: LOW, pl: LOW,
  es: GUILLEMETS, it: GUILLEMETS, pt: GUILLEMETS, ru: GUILLEMETS, no: GUILLEMETS, nb: GUILLEMETS, nn: GUILLEMETS,
  sv: NORDIC, fi: NORDIC,
  ja: CORNER, zh: CORNER,
  hu: { double: ['„', '”'], single: ['»', '«'] },
};

// The set for a language code ('de', 'de-AT', 'FR'); English for none or one not listed.
export const quotesFor = (lang) => QUOTE_SETS[String(lang || '').toLowerCase().split('-')[0]] || ENGLISH;
