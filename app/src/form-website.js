// The displayed http:// prefix lets visitors enter a dotted domain with or without a scheme.
// Keep label characters disjoint from separators. Check hyphens and middle dots after IDNA mapping.
const LABEL = String.raw`[\p{L}\p{M}\p{N}\p{Default_Ignorable_Code_Point}\-\u00B7]+`;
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
  if (hostname.startsWith('[')) return true;
  if (/^\d+(?:\.\d+){3}$/.test(hostname)) {
    const inputHost = address.slice(address.indexOf('//') + 2).split(/[:/?#]/, 1)[0];
    return inputHost.replace(/[\u3002\uFF0E\uFF61]/g, '.').replace(/\.$/, '') === hostname;
  }

  // URL returns canonical ASCII but leaves the middle-dot context rule to callers.
  // Decode URL-validated A-labels. The DNS label limit bounds the cost of Punycode insertions.
  const unicodeLabel = (label) => {
    if (label.length > 63) return '';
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

  return hostname.replace(/\.$/, '').split('.').every((label) => {
    const normalized = label.startsWith('xn--') ? unicodeLabel(label) : label;
    return /^[\p{L}\p{N}]/u.test(normalized) && !normalized.endsWith('-') && !/(?<!l)·|·(?!l)/.test(normalized);
  });
}
