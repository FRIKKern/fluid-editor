// The displayed http:// prefix lets visitors enter a dotted domain with or without a scheme.
const IGNORABLE = String.raw`\p{Default_Ignorable_Code_Point}`;
const LABEL_CHARS = String.raw`\p{L}\p{M}\p{N}\-${IGNORABLE}`;
// Keep the Website field's middle dot rule: it belongs between letters that IDNA maps to l.
const L = '[LlˡᴸₗℒℓⅬⅼＬｌ𝐋𝐥𝐿𝑙𝑳𝒍𝓁𝓛𝓵𝔏𝔩𝕃𝕝𝕷𝖑𝖫𝗅𝗟𝗹𝘓𝘭𝙇𝙡𝙻𝚕]';
const MIDDLE_DOT = String.raw`(?<=${L}${IGNORABLE}*)\u00B7(?=${IGNORABLE}*${L})`;
const LABEL = String.raw`${IGNORABLE}*[\p{L}\p{N}](?:[${LABEL_CHARS}]|${MIDDLE_DOT})*(?<!-)`;
const DOT = String.raw`[.\u3002\uFF0E\uFF61]`;
const DOMAIN = String.raw`${LABEL}(?:${DOT}${LABEL})*${DOT}?`;
const PORT = String.raw`0*(?:[1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5])`;
export const WEBSITE_PATTERN = String.raw`(?:[Hh][Tt][Tt][Pp][Ss]?:\/\/|(?=${LABEL}${DOT}))(?:${DOMAIN}|\[[\dA-Fa-f:.]+\])(?::${PORT})?(?:[\/?#]\S*)?`;

// After the input pattern, let the platform apply IDNA mappings, Bidi and joiner rules, and IP parsing.
// An IPv4 address still needs four decimal octets as entered. URL also accepts aliases such as 127.1.
// Self-contained for the published form script.
export function websiteHostValid(value) {
  const address = /^https?:\/\//i.test(value) ? value : `http://${value}`;
  let hostname;
  try { hostname = new URL(address).hostname; } catch { return false; }
  if (!/^\d+(?:\.\d+){3}$/.test(hostname)) return true;
  const inputHost = address.slice(address.indexOf('//') + 2).split(/[:/?#]/, 1)[0];
  return inputHost.replace(/[\u3002\uFF0E\uFF61]/g, '.').replace(/\.$/, '') === hostname;
}
