// The displayed http:// prefix lets visitors enter a dotted domain with or without a scheme.
// Include IDNA punctuation, its mapped variants, and the non-letter PVALID exceptions.
// Keep label characters disjoint from separators.
const LABEL = String.raw`[\p{L}\p{M}\p{N}\p{Default_Ignorable_Code_Point}\-\u00B7\u0375\u0387\u05F3\u05F4\u06FD\u06FE\u0F0B\u0F0C\u30FB\uFF65]+`;
const DOT = String.raw`[.\u3002\uFF0E\uFF61]`;
const DOMAIN = String.raw`${LABEL}(?:${DOT}${LABEL})*${DOT}?`;
const PORT = String.raw`0*(?:[1-9]\d{0,3}|[1-5]\d{4}|6[0-4]\d{3}|65[0-4]\d{2}|655[0-2]\d|6553[0-5])`;
export const WEBSITE_PATTERN = String.raw`(?:[Hh][Tt][Tt][Pp][Ss]?:\/\/|(?=${LABEL}${DOT}))(?:${DOMAIN}|\[[\dA-Fa-f:.]+\])(?::${PORT})?(?:[\/?#]\S*)?`;

// After the input pattern, let the platform apply IDNA mappings, Bidi and joiner rules, and IP parsing.
// An IPv4 address still needs four decimal octets as entered. URL also accepts aliases such as 127.1.
// Self-contained for the published form script.
export function websiteHostValid(value) {
  const scheme = /^https?:\/\//i.exec(value)?.[0] ?? '';
  const authority = value.slice(scheme.length);
  const inputHost = /^(?:\[[\dA-Fa-f:.]{1,45}\](?=[:/?#]|$)|[^:/?#]+)/.exec(authority)?.[0];
  if (!inputHost) return false;
  let host = inputHost;
  if (!host.startsWith('[')) {
    // These are discarded by the URL host parser's UTS #46 mapping. Join controls and
    // disallowed format characters must reach IDNA validation unchanged.
    host = host.replace(/[\u00AD\u034F\u180B-\u180D\u180F\u200B\u2060\u2064\uFE00-\uFE0F\uFEFF\u{1BCA0}-\u{1BCA3}\u{E0100}-\u{E01EF}]/gu, '')
      .replace(/[\u3002\uFF0E\uFF61]/g, '.');
    // A canonical code point can compose from at most four input code points.
    // Bound each label before URL can reorder combining marks or encode Punycode.
    const labelSyntax = /^[\p{L}\p{M}\p{N}\p{Default_Ignorable_Code_Point}\-\u00B7\u0375\u0387\u05F3\u05F4\u06FD\u06FE\u0F0B\u0F0C\u30FB\uFF65]{1,252}$/u;
    const asciiWidth = /^[a-z0-9\uFF10-\uFF19\uFF21-\uFF3A\uFF41-\uFF5A-]+$/i;
    for (const label of host.replace(/\.$/, '').split('.')) {
      if (!labelSyntax.test(label) || (label.length > 63 && asciiWidth.test(label))) return false;
    }
  } else if (!/^\[[\dA-Fa-f:.]{1,45}\]$/.test(host)) return false;

  let hostname;
  try { hostname = new URL((scheme || 'http://') + host + authority.slice(inputHost.length)).hostname; } catch { return false; }
  if (hostname.startsWith('[')) return true;
  if (/^\d+(?:\.\d+){3}$/.test(hostname)) {
    return inputHost.replace(/[\u3002\uFF0E\uFF61]/g, '.').replace(/\.$/, '') === hostname;
  }

  const domain = hostname.replace(/\.$/, '');
  if (domain.length > 253) return false;

  // URL returns canonical ASCII but leaves IDNA ContextO checks to callers.
  // Decode URL-validated A-labels. The DNS label limit bounds the cost of Punycode insertions.
  const unicodeLabel = (label) => {
    const delimiter = label.lastIndexOf('-');
    const points = Array.from(label.slice(4, delimiter), (char) => char.charCodeAt(0));
    let codePoint = 128, offset = 0, bias = 72;
    for (let index = delimiter + 1; index < label.length;) {
      const previous = offset;
      // Read one generalized variable-length integer (RFC 3492).
      for (let k = 36, weight = 1; ; k += 36) {
        if (index === label.length) return '';
        const char = label.charCodeAt(index++);
        const digit = char < 97 ? char - 22 : char - 97;
        const threshold = Math.max(1, Math.min(26, k - bias));
        offset += digit * weight;
        if (digit < threshold) break;
        weight *= 36 - threshold;
      }
      const length = points.length + 1;
      let delta = Math.floor((offset - previous) / (previous === 0 ? 700 : 2));
      delta += Math.floor(delta / length);
      bias = 0;
      while (delta > 455) {
        delta = Math.floor(delta / 35);
        bias += 36;
      }
      bias += Math.floor(36 * delta / (delta + 38));
      codePoint += Math.floor(offset / length);
      offset %= length;
      points.splice(offset++, 0, codePoint);
    }
    return String.fromCodePoint(...points);
  };

  return domain.split('.').every((label) => {
    if (label.length > 63) return false;
    const normalized = label.startsWith('xn--') ? unicodeLabel(label) : label;
    if (!/^[\p{L}\p{N}\u0375\u06FD\u06FE\u0F0B\u30FB]/u.test(normalized) || normalized.endsWith('-')) return false;

    // RFC 5892 Appendix A defines these contexts on the mapped Unicode label.
    if (/(?<!l)·|·(?!l)/.test(normalized)) return false;
    if (/\u0375(?!\p{Script=Greek})|(?<!\p{Script=Hebrew})[\u05F3\u05F4]/u.test(normalized)) return false;
    if (normalized.includes('\u30FB') && !/[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u.test(normalized)) return false;
    return !(/[\u0660-\u0669]/.test(normalized) && /[\u06F0-\u06F9]/.test(normalized));
  });
}
