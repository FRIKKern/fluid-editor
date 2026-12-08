// The quote marks smart punctuation writes, by the page's Language (Page Settings, the canvas's <html lang>; ours, not read
// on the oracle): each set's double and single marks as [opening, closing]. French keeps a no-break space inside « ».
const EN = { double: ['“', '”'], single: ['‘', '’'] };
const LOW = { double: ['„', '“'], single: ['‚', '‘'] };
const GUILLEMETS = { double: ['«', '»'], single: ['“', '”'] };
const NORDIC = { double: ['”', '”'], single: ['’', '’'] };
const CORNERS = { double: ['「', '」'], single: ['『', '』'] };
const SWISS = { double: ['«', '»'], single: ['‹', '›'] };

export const QUOTE_SETS = {
  en: EN,
  fr: { double: ['« ', ' »'], single: ['‹ ', ' ›'] },
  de: LOW, cs: LOW, pl: LOW, 'de-ch': SWISS, 'de-li': SWISS,
  da: { double: ['»', '«'], single: ['›', '‹'] },
  uk: { double: ['«', '»'], single: ['„', '“'] },
  es: GUILLEMETS, it: GUILLEMETS, pt: GUILLEMETS, ru: { double: ['«', '»'], single: ['„', '“'] },
  no: { double: ['«', '»'], single: ['‘', '’'] },
  sv: NORDIC, fi: NORDIC,
  ja: CORNERS, zh: CORNERS,
  hu: { double: ['„', '”'], single: ['»', '«'] },
};
const ALIAS = { nb: 'no', nn: 'no' };

// The set for a language tag ('de', 'de-CH', 'nb'): the full tag first (Switzerland writes « » where Germany writes „ “),
// then its language; English for none or one without its own.
export function quotesFor(lang) {
  const tag = String(lang || '').trim().toLowerCase().replaceAll('_', '-'), base = tag.split('-')[0];
  const region = /^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2})(?:-|$)/.exec(tag)?.[1];
  const regional = region ? `${base}-${region}` : tag;
  const language = Object.hasOwn(ALIAS, base) ? ALIAS[base] : base;
  if (Object.hasOwn(QUOTE_SETS, regional)) return QUOTE_SETS[regional];
  return Object.hasOwn(QUOTE_SETS, language) ? QUOTE_SETS[language] : EN;
}
