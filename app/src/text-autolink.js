// Addresses written as plain text become links on the published page (page.html, Export HTML). Ours. In Text, Quote,
// Accordion and Markdown blocks a web address (https://…, www.…) links and opens a new tab, saying so as
// new-tab-links.js does; an email address gets mailto:, a phone number of seven or more digits with a leading + or a
// separator gets tel:. Text inside a link, button, code, form or the header stays as it is; dates, prices and years do
// not link. The editor canvas and the saved page keep the plain text. Runs as page source: it imports nothing.

// The links in a run of text, in order, none overlapping: { start, end, text, href }.
export function autoLinks(text) {
  const s = String(text || ''), web = [], mail = [], phones = [];
  const add = (list, start, word, href) => list.push({ start, end: start + word.length, text: word, href });
  // Each scan finds disjoint intervals in text order. Keep the first list's intervals on overlaps.
  const merge = (first, second) => {
    const result = [];
    let i = 0;
    for (const hit of second) {
      while (i < first.length && first[i].end <= hit.start) result.push(first[i++]);
      if (i === first.length || hit.end <= first[i].start) result.push(hit);
    }
    while (i < first.length) result.push(first[i++]);
    return result;
  };
  const brackets = { ')': '(', ']': '[', '}': '{' };
  const punctuation = /[’.,;:!?…。，、；：！？]/u;
  // A right curly apostrophe can appear inside a URL or close a quote around it.
  const urlBreak = /[\s<>"'`‘“”«»‹›]/u;
  const urlEnd = (start) => {
    const open = [], extra = new Set();
    let end = start;
    for (; end < s.length; end++) {
      const c = s[end];
      if (urlBreak.test(c)) break;
      if ('([{'.includes(c)) open.push(c);
      else if (brackets[c]) {
        if (open.at(-1) === brackets[c]) open.pop();
        else if (punctuation.test(s[end + 1] ?? '')) break;
        else extra.add(end);
      }
    }
    while (end > start && (extra.has(end - 1) || punctuation.test(s[end - 1]))) end--;
    return end;
  };
  const address = /[a-z0-9][\w%+-]*(?:\.[\w%+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}/;
  const bareEmail = new RegExp('^' + address.source + '(?:$|[,;。，、；])', 'iu');
  const hostBeforeSep = /(?:[a-z0-9-]+\.)+[a-z0-9-]+\.?(?::\d+)?[,;]/iy;
  const emailAfterHost = new RegExp(address.source, 'iuy');
  const emailSep = /[,;。，、；]/u;
  const endsEmail = (start) => {
    if (emailSep.test(s[start] ?? '')) return true;
    // At this point only trailing punctuation and unmatched closing brackets can be trimmed.
    for (let i = start; i < s.length; i++) {
      const c = s[i];
      if (urlBreak.test(c) || (brackets[c] && punctuation.test(s[i + 1] ?? ''))) return true;
      if (!brackets[c] && !punctuation.test(c)) return false;
    }
    return true;
  };
  const webEnd = (start, hostStart = start) => {
    // Commas and semicolons between a host and a plain email separate the addresses. Inside a path they stay in the URL.
    // Find the split before scanning the rest of the URL so the next address starts a fresh scan.
    hostBeforeSep.lastIndex = hostStart;
    if (hostBeforeSep.test(s)) {
      const emailStart = hostBeforeSep.lastIndex;
      emailAfterHost.lastIndex = emailStart;
      if (emailAfterHost.test(s) && endsEmail(emailAfterHost.lastIndex)) return emailStart - 1;
    }
    return urlEnd(start);
  };
  const urls = /(?<![\p{L}\p{M}\p{N}_@/.\\-]|\b(?:javascript|vbscript|data):)(?:https?:\/\/|www\.)/giu;
  for (let m; (m = urls.exec(s));) {
    const bare = /^www\./i.test(m[0]);
    const end = webEnd(urls.lastIndex, bare ? m.index : urls.lastIndex);
    urls.lastIndex = end;
    const w = s.slice(m.index, end), href = bare ? `https://${w}` : w;
    if (/^https?:\/\/[^/?#]*@/i.test(href)) {
      // A plain email address can have a local part beginning with www.
      if (!bare || !bareEmail.test(w)) web.push({ start: m.index, end });
      continue;
    }
    if (!/^https?:\/\/[^/\\]/i.test(href) || w.includes('\\')) continue;
    let host;
    try { host = new URL(href).hostname; } catch { continue; }
    if (!/^[a-z0-9-]+(?:\.[a-z0-9-]+)+\.?$/i.test(host) || (bare && !/^www\.[^.]+\.[a-z]/i.test(host))) continue;
    add(web, m.index, w, href);
  }
  // Skip the address in explicit mailto: and // tokens, then resume after the trimmed span.
  const emails = new RegExp(String.raw`\/\/|\bmailto:|(?<![\p{L}\p{M}\p{N}_.%+@/-])(${address.source})(?!\.?[\p{L}\p{M}\p{N}_-])`, 'giu');
  for (let m; (m = emails.exec(s));) {
    if (m[1]) add(mail, m.index, m[1], `mailto:${m[1]}`);
    else emails.lastIndex = m[0] === '//' ? webEnd(emails.lastIndex) : urlEnd(emails.lastIndex);
  }
  for (const m of s.matchAll(/(?<![\w@./+,-])\+?\(?\d[\d (). -]{5,}\d(?![\w@])/g)) {
    const w = m[0], plus = w.startsWith('+'), digits = w.replace(/\D/g, ''), groups = w.split(/\D+/).filter(Boolean);
    if (digits.length < 7 || digits.length > 15 || (!plus && !/[ (). -]/.test(w))) continue;
    // Keep one character before the longest currency prefix for the letter boundary.
    if (/(?:[$€£¥]|(?<![a-z])(?:kr|nok|sek|dkk|usd|eur|gbp)\.?)\s?$/i.test(s.slice(Math.max(0, m.index - 6), m.index)) || /^\s?(kr|nok|sek|dkk|usd|eur|gbp|%|€|\$)/i.test(s.slice(m.index + w.length, m.index + w.length + 4))) continue; // a price
    if (!plus && groups.every((g) => /^(1[5-9]|20)\d\d$/.test(g))) continue; // a year, or a span of years
    if (!plus && groups.length === 3 && (/^\d{4}$/.test(groups[0]) ? +groups[1] <= 12 && +groups[2] <= 31 : /^\d{2,4}$/.test(groups[2]) && +groups[0] <= 31 && +groups[1] <= 31)) continue; // a date
    if (!plus && (/^\d+[.,]\d+$/.test(w) || /^\d{1,3}(\.\d{1,3}){3}$/.test(w))) continue; // a decimal, or a network address
    add(phones, m.index, w, `tel:${plus ? '+' : ''}${digits}`);
  }
  return merge(merge(web, mail), phones).filter((hit) => hit.href);
}

// Wraps each found address in the page's text blocks, and in blocks drawn again later, in an <a>.
export function bindTextAutolink(doc, find, newTabWords) {
  const win = doc.defaultView;
  if (win.__textAutolink) return;
  win.__textAutolink = true;
  const BLOCKS = '.sqs-block-html, .sqs-block-quote, .sqs-block-accordion, .sqs-block-markdown';
  const NO = 'a, button, code, pre, kbd, samp, form, input, textarea, select, [contenteditable], script, style, svg, #header, .site-header, .sqs-code-container';
  const wrap = (n) => {
    const p = n.parentElement;
    if (!p || !p.closest(BLOCKS) || p.closest(NO) || !/[@\d]|www\.|https?:/i.test(n.nodeValue)) return;
    for (const h of find(n.nodeValue).reverse()) { // last first, so the earlier offsets hold
      const hit = n.splitText(h.start);
      hit.splitText(h.end - h.start);
      const a = doc.createElement('a');
      a.setAttribute('href', h.href);
      a.setAttribute('data-fe-autolink', '');
      a.append(hit.cloneNode());
      if (/^https?:/i.test(h.href)) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener noreferrer');
        a.insertAdjacentHTML('beforeend', `<span class="fe-new-tab-arrow" aria-hidden="true"></span><span class="fe-sr"> ${newTabWords}</span>`);
      }
      hit.replaceWith(a);
    }
  };
  const linkIn = (root) => {
    if (root.nodeType === 3) { wrap(root); return; }
    if (root.nodeType !== 1 || root.closest?.(NO)) return;
    const nodes = [], walk = doc.createTreeWalker(root, 4);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) nodes.push(n);
    nodes.forEach(wrap);
  };
  // page.html draws the page again after a newer Save: the new nodes are read the next frame. Each pass drops the
  // records of its own splits and links, so a link's neighbours are not read twice.
  let queue = [];
  const mo = new win.MutationObserver((records) => {
    if (!queue.length) win.requestAnimationFrame(() => { const q = queue; queue = []; q.filter((n) => n.isConnected).forEach(linkIn); mo.takeRecords(); });
    for (const r of records) queue.push(...r.addedNodes);
  });
  linkIn(doc.body);
  mo.observe(doc.body, { childList: true, subtree: true });
}
