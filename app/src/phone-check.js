import { COUNTRIES } from './form-countries.js';

// A published Phone field's number fits its country (ours, inferred: not read on the oracle). Only digits count; spaces,
// dashes, dots and brackets are left out. Each place of the Country list has the digit count its own numbers have
// after the dial code ('8', or '9-10' where it varies); a trailing 0 marks a place that dials a leading trunk 0 at
// home, so one more digit is allowed when it is that 0. A number typed with +<its dial code> first is read without it.
// A place the table does not know, or a Phone field with no Country list, takes 6 to 15 digits.
const NANP = 'AS AI AG BS BB BM VG CA KY DM DO GD GU JM MS MP PR SX KN LC VC TT TC VI US';
const LENGTHS = `${NANP.replace(/ /g, ':10 ')}:10 AF:9:0 AX:6-12:0 AL:8-9:0 DZ:8-9:0 AD:6-9 AO:9 AR:10-11:0 AM:8:0 AW:7
AC:5 AU:9:0 AT:7-13:0 AZ:9:0 BH:8 BD:10:0 BY:9:0 BE:8-9:0 BZ:7 BJ:8-10 BT:7-8 BO:8 BA:8-9:0 BW:7-8 BR:10-11:0 IO:7
BN:7 BG:8-9:0 BF:8 BI:8 KH:8-9:0 CM:9 CV:7 BQ:7 CF:8 TD:8 CL:9 CN:10-11:0 CX:9:0 CC:9:0 CO:10 KM:7 CG:9 CD:9:0 CK:5
CR:8 CI:10 HR:8-9:0 CU:8:0 CW:7-8 CY:8 CZ:9 DK:8 DJ:8 EC:8-9:0 EG:9-10:0 SV:8 GQ:9 ER:7:0 EE:7-8 SZ:8 ET:9:0 FK:5
FO:6 FJ:7 FI:6-12:0 FR:9:0 GF:9:0 PF:8 GA:7-8 GM:7 GE:9:0 DE:6-13:0 GH:9:0 GI:8 GR:10 GL:6 GP:9:0 GT:8 GG:10:0 GN:9
GW:9 GY:7 HT:8 HN:8 HK:8 HU:8-9 IS:7 IN:10:0 ID:9-12:0 IR:10:0 IQ:10:0 IE:7-9:0 IM:10:0 IL:8-9:0 IT:6-11 JP:9-10:0
JE:10:0 JO:8-9:0 KZ:10 KE:9:0 KI:8 XK:8-9:0 KW:8 KG:9:0 LA:8-10:0 LV:8 LB:7-8:0 LS:8 LR:7-9:0 LY:9:0 LI:7 LT:8
LU:6-11 MO:8 MG:9:0 MW:9:0 MY:9-10:0 MV:7 ML:8 MT:8 MH:7 MQ:9:0 MR:8 MU:7-8 YT:9:0 MX:10 FM:7 MD:8:0 MC:8-9 MN:8:0
ME:8:0 MA:9:0 MZ:8-9 MM:8-10:0 NA:8-10:0 NR:7 NP:8-10:0 NL:9:0 NC:6 NZ:8-10:0 NI:8 NE:8 NG:8-10:0 NU:4 NF:6 KP:8-10:0
MK:8:0 NO:8 OM:8 PK:9-10:0 PW:7 PS:9:0 PA:7-8 PG:7-8 PY:9:0 PE:8-9:0 PH:9-10:0 PL:9 PT:9 QA:8 RE:9:0 RO:9:0 RU:10
RW:9:0 WS:5-7 SM:6-10 ST:7 SA:9:0 SN:9 RS:8-9:0 SC:7 SL:8:0 SG:8 SK:9:0 SI:8:0 SB:5-7 SO:7-9 ZA:9:0 KR:9-10:0 SS:9:0
ES:9 LK:9:0 BL:9:0 SH:4-5 MF:9:0 PM:6 SD:9:0 SR:6-7 SJ:8 SE:7-9:0 CH:9:0 SY:8-9:0 TW:8-9:0 TJ:9 TZ:9:0 TH:8-9:0 TL:7-8
TG:8 TK:4-7 TO:5-7 TA:4 TN:8 TR:10:0 TM:8 TV:5-6 UG:9:0 UA:9:0 AE:8-9:0 GB:9-10:0 UY:8 UZ:9 VU:5-7 VA:6-11 VE:10:0
VN:9-10:0 WF:6 EH:9:0 YE:7-9:0 ZM:9:0 ZW:9:0`.split(/\s+/).map((r) => r.split(':')).reduce((m, [c, n, z]) => ({ ...m, [c]: `${n}${z ? ':0' : ''}` }), {});

// Self-contained, so the page runs it from its source text: len is the table's row ('' for a place it does not know),
// place is 'Norway (+47)' ('' for none), dial the place's code. '' when the number fits or the field is empty.
export function phoneLengthProblem(len, place, dial, number, name) {
  const s = String(number || '').trim();
  let digits = s.replace(/[\s\-.()[\]]/g, '');
  if (!digits) return '';
  if (digits[0] === '+' && dial && digits.startsWith(`+${dial}`)) digits = digits.slice(String(dial).length + 1);
  else if (digits[0] === '+') digits = digits.slice(1);
  const [range, trunk] = (len || '6-15').split(':');
  const [lo, hi = lo] = range.split('-').map(Number);
  const fits = (n) => n >= lo && n <= hi;
  if (/^\d+$/.test(digits) && (fits(digits.length) || (trunk && digits[0] === '0' && fits(digits.length - 1)))) return '';
  return `${name || 'Phone'} should have ${lo === hi ? lo : `${lo} to ${hi}`} digits${place ? ` for ${place}` : ''}.`;
}

// The place's words, as the Phone field's list names it: 'Norway (+47)'.
export function phoneProblem(country, number, name = 'Phone') {
  const c = COUNTRIES.find((x) => x[0] === country);
  return phoneLengthProblem(c ? LENGTHS[country] : '', c ? `${c[1]} (+${c[2]})` : '', c?.[2], number, name);
}

// On the published page: each Phone field's number carries its problem as a custom validity, which form-errors.js
// words under the field; leaving the field with a number that does not fit shows the line at once. It listens on the
// window, capturing, so the validity is current before form-errors.js's own listeners read it.
export function bindPhoneCheck(doc, problem, lengths) {
  const win = doc.defaultView;
  if (win.__fePhone) return;
  win.__fePhone = true;
  const NUM = '.form-phone input[inputmode="tel"]';
  const set = (c) => {
    const item = c.closest('.form-phone'), s = item.querySelector('.field-country select'), o = s && s.selectedOptions[0];
    const t = item.querySelector(':scope > legend'), k = t && t.cloneNode(true);
    if (k) k.querySelectorAll('.req').forEach((x) => x.remove());
    const name = (k && k.textContent.trim()) || 'Phone';
    c.dataset.fePhone = '';
    c.setCustomValidity(problem(o ? lengths[o.value] || '' : '', o ? `${o.textContent.trim()} (+${o.dataset.dial})` : '', o && o.dataset.dial, c.value, name));
    return c;
  };
  const one = (e) => {
    const item = e.target.closest?.('.form-phone');
    const c = item && item.querySelector(NUM);
    if (!c) return;
    set(c);
    if (e.type === 'focusout' && e.target === c && c.validity.customError) win.__feCheckFields?.(item);
  };
  for (const k of ['focusin', 'input', 'change', 'focusout']) win.addEventListener(k, one, true);
  win.addEventListener('submit', (e) => { e.target.querySelectorAll?.(NUM).forEach(set); }, true);
}
export const PHONE_CHECK_SCRIPT = `(${bindPhoneCheck})(document, ${phoneLengthProblem}, ${JSON.stringify(LENGTHS)});`;
