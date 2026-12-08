import { promoCodeHtml, promoCodeOf } from '../../../app/src/promo-code.js';

export default function promoCodeValidation({ errors }) {
  for (const code of ['ßale', 'ſale', 'dısCOUNT', 'SPRING 20', 'A\nB', 'A,B']) {
    if (!promoCodeOf({ code }).error) errors.push(`Promo code accepts unsupported characters in ${JSON.stringify(code)}`);
  }
  const code = 'a1-b_'.repeat(6) + 'Z9';
  if (promoCodeOf({ code: ` \t${code}\r\n` }).code !== code.toUpperCase()) errors.push('Promo code does not accept 32 ASCII characters with surrounding whitespace');
  if (promoCodeOf({ code: `${code}x` }).error !== 'Use at most 32 characters') errors.push('Promo code accepts more than 32 characters');
  if (promoCodeOf({ code: ' \n\t' }).code !== '') errors.push('A whitespace-only promo code is not treated as empty');
  if (promoCodeHtml({ code: 'ßale' })) errors.push('The pop-up shows a code that changes to different letters during uppercasing');
}
