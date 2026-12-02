// The quote marks smart punctuation writes, by the page's Language (Page Settings, the canvas's <html lang>; ours, not read
// on the oracle): each set's double and single marks as [opening, closing]. French keeps a no-break space inside « ».
const EN = { double: ['“', '”'], single: ['‘', '’'] };
const LOW = { double: ['„', '“'], single: ['‚', '‘'] };
const GUILLEMETS = { double: ['«', '»'], single: ['“', '”'] };
const NORDIC = { double: ['”', '”'], single: ['’', '’'] };
const CORNERS = { double: ['「', '」'], single: ['『', '』'] };

export const QUOTE_SETS = {
  en: EN,
  fr: { double: ['« ', ' »'], single: ['‹ ', ' ›'] },
  de: LOW, cs: LOW, pl: LOW,
  es: GUILLEMETS, it: GUILLEMETS, pt: GUILLEMETS, ru: { double: ['«', '»'], single: ['„', '“'] },
  no: { double: ['«', '»'], single: ['‘', '’'] },
  sv: NORDIC, fi: NORDIC,
  ja: CORNERS, zh: CORNERS,
  hu: { double: ['„', '”'], single: ['»', '«'] },
};
const ALIAS = { nb: 'no', nn: 'no' };

// The set for a language tag ('de', 'de-AT', 'nb'); English for none or one without its own.
export function quotesFor(lang) {
  const base = String(lang || '').toLowerCase().split(/[-_]/)[0];
  return QUOTE_SETS[ALIAS[base] ?? base] ?? EN;
}
