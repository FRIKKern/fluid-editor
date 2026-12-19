// A printed published page ends with a QR code of its address (ours), so a printed menu or flyer leads back to the page.
// Printing page.html or an exported page (or saving it as a PDF) adds, after everything else on the last sheet, a 2.5 cm
// code in black on white and the address written out: 'Scan to open this page: https://example.com/menu'. On screen the
// block never shows (its own print-only <style>). The address is the page's canonical link when Export Site wrote one,
// else its own address with only page= kept (no ?saved, find= or section=, no #part). A page opened from a file (file:)
// prints no code, as its address leads nowhere. The code is drawn here as an SVG, with no outside service: byte mode,
// level M, the smallest version from 3 (29 by 29) to 10 that holds the address. Print Site's pages run no scripts, so
// they print none. page-a11y.js appends PRINT_QR_SCRIPT to the script page.html and exportPage already run.

// The QR code of text as rows of booleans (true is dark), or null when it is too long for version 10.
// Self-contained: it is written into the page's script as text.
export function qrMatrix(text) {
  const bytes = [...new TextEncoder().encode(String(text))];
  // Level M: [error-correction codewords per block, short blocks, data codewords in a short block, long blocks (one more)].
  const M = { 3: [26, 1, 44, 0], 4: [18, 2, 32, 0], 5: [24, 2, 43, 0], 6: [16, 4, 27, 0], 7: [18, 4, 31, 0], 8: [22, 2, 38, 2], 9: [22, 3, 36, 2], 10: [26, 4, 43, 1] };
  const ALIGN = { 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38], 8: [6, 24, 42], 9: [6, 26, 46], 10: [6, 28, 50] };
  const dataWords = (v) => M[v][1] * M[v][2] + M[v][3] * (M[v][2] + 1);
  let v = 3;
  while (v <= 10 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > dataWords(v) * 8) v++;
  if (v > 10) return null;
  const bits = [];
  const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
  put(4, 4);
  put(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) put(b, 8);
  const cap = dataWords(v) * 8;
  put(0, Math.min(4, cap - bits.length));
  put(0, (8 - (bits.length % 8)) % 8);
  for (let pad = 0xec; bits.length < cap; pad ^= 0xec ^ 0x11) put(pad, 8);
  const data = [];
  for (let i = 0; i < bits.length; i += 8) data.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  // Reed-Solomon over GF(256), polynomial 0x11d.
  const EXP = [], LOG = [];
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x = (x << 1) ^ (x & 0x80 ? 0x11d : 0); }
  const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
  const [ec, nShort, len, nLong] = M[v];
  let gen = [1];
  for (let i = 0; i < ec; i++) {
    const next = new Array(gen.length + 1).fill(0);
    gen.forEach((g, j) => { next[j] ^= g; next[j + 1] ^= mul(g, EXP[i]); });
    gen = next;
  }
  const rest = (block) => {
    const r = new Array(ec).fill(0);
    for (const b of block) { const f = b ^ r.shift(); r.push(0); for (let i = 0; i < ec; i++) r[i] ^= mul(gen[i + 1], f); }
    return r;
  };
  const blocks = [];
  for (let i = 0, at = 0; i < nShort + nLong; i++) {
    const b = data.slice(at, at += len + (i < nShort ? 0 : 1));
    blocks.push([b, rest(b)]);
  }
  const words = [];
  for (let i = 0; i <= len; i++) for (const [b] of blocks) if (i < b.length) words.push(b[i]);
  for (let i = 0; i < ec; i++) for (const [, e] of blocks) words.push(e[i]);
  // The grid: finders with their light edge, alignment patterns, timing lines, the dark module, version info from 7.
  const size = 17 + 4 * v;
  const m = Array.from({ length: size }, () => new Array(size).fill(false));
  const fixed = Array.from({ length: size }, () => new Array(size).fill(false));
  const set = (r, c, on) => { m[r][c] = on; fixed[r][c] = true; };
  for (const [fr, fc] of [[0, 0], [0, size - 7], [size - 7, 0]]) {
    for (let r = -1; r <= 7; r++) for (let c = -1; c <= 7; c++) {
      if (fr + r < 0 || fr + r >= size || fc + c < 0 || fc + c >= size) continue;
      const ring = Math.max(Math.abs(r - 3), Math.abs(c - 3));
      set(fr + r, fc + c, ring !== 2 && ring !== 4);
    }
  }
  for (const r of ALIGN[v]) for (const c of ALIGN[v]) {
    if (fixed[r][c]) continue; // the three under a finder
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) set(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
  }
  for (let i = 8; i < size - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  for (let i = 0; i < 9; i++) { fixed[8][i] = true; fixed[i][8] = true; }
  for (let i = 0; i < 8; i++) { fixed[8][size - 1 - i] = true; fixed[size - 1 - i][8] = true; }
  set(size - 8, 8, true);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const vb = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const on = ((vb >>> i) & 1) === 1, a = size - 11 + (i % 3), b = Math.floor(i / 3);
      set(b, a, on);
      set(a, b, on);
    }
  }
  // The codewords in two-column zigzags from the bottom right, skipping the timing column.
  let k = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const up = ((right + 1) & 2) === 0;
    for (let n = 0; n < size; n++) for (let j = 0; j < 2; j++) {
      const c = right - j, r = up ? size - 1 - n : n;
      if (!fixed[r][c] && k < words.length * 8) { m[r][c] = ((words[k >>> 3] >>> (7 - (k & 7))) & 1) === 1; k++; }
    }
  }
  const MASKS = [
    (r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
    (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
    (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
  ];
  const drawFormat = (g, mask) => {
    let r = mask; // level M is 00
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
    const f = ((mask << 10) | r) ^ 0x5412;
    const bit = (i) => ((f >>> i) & 1) === 1;
    for (let i = 0; i <= 5; i++) g[i][8] = bit(i);
    g[7][8] = bit(6); g[8][8] = bit(7); g[8][7] = bit(8);
    for (let i = 9; i < 15; i++) g[8][14 - i] = bit(i);
    for (let i = 0; i < 8; i++) g[8][size - 1 - i] = bit(i);
    for (let i = 8; i < 15; i++) g[size - 15 + i][8] = bit(i);
  };
  // The usual penalty: long runs, 2 by 2 squares, finder look-alikes, and dark share away from half.
  const penalty = (g) => {
    const line = (l) => {
      let p = 0, run = 1;
      for (let i = 1; i <= size; i++) {
        if (i < size && l[i] === l[i - 1]) run++;
        else { if (run >= 5) p += run - 2; run = 1; }
      }
      const s = l.map((x) => (x ? 1 : 0)).join('');
      for (const pat of ['10111010000', '00001011101']) for (let i = s.indexOf(pat); i >= 0; i = s.indexOf(pat, i + 1)) p += 40;
      return p;
    };
    let p = 0, dark = 0;
    for (let i = 0; i < size; i++) p += line(g[i]) + line(g.map((row) => row[i]));
    for (let r = 0; r < size - 1; r++) for (let c = 0; c < size - 1; c++) {
      const x = g[r][c];
      if (x === g[r][c + 1] && x === g[r + 1][c] && x === g[r + 1][c + 1]) p += 3;
    }
    for (const row of g) for (const x of row) if (x) dark++;
    return p + 10 * Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size));
  };
  let best = null, least = Infinity;
  for (let mask = 0; mask < 8; mask++) {
    const g = m.map((row, r) => row.map((x, c) => (fixed[r][c] ? x : x !== MASKS[mask](r, c))));
    drawFormat(g, mask);
    const p = penalty(g);
    if (p < least) { least = p; best = g; }
  }
  return best;
}

// The matrix as one SVG path, black on white, with the 4-module light edge a reader needs; size is its CSS width.
export function qrSvg(matrix, size) {
  const n = matrix.length + 8;
  let d = '';
  matrix.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (!row[c]) continue;
      let e = c;
      while (e + 1 < row.length && row[e + 1]) e++;
      d += `M${c + 4} ${r + 4}h${e - c + 1}v1h-${e - c + 1}z`;
      c = e;
    }
  });
  const dimension = String(size).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" width="${dimension}" height="${dimension}" shape-rendering="crispEdges" aria-hidden="true">`
    + `<rect width="${n}" height="${n}" fill="#fff"/><path fill="#000" d="${d}"/></svg>`;
}

// The address a printed page's code leads to: its canonical link (http or https), else its own address with only page=
// kept and no #part; null for a page that is not on the web (file:). route: the page Export Site's single file shows
// (export-onefile.js, 'about' for #/about): its own address keeps #/about, and a canonical link names about.html instead.
export function printAddress(href, canonical, route, own) {
  const web = (s, base) => { try { const u = new URL(s, base); return /^https?:$/.test(u.protocol) ? u : null; } catch { return null; } };
  const ownUrl = own ? web(own) || web(own, href) : null;
  const c = ownUrl || (canonical ? web(canonical) || web(canonical, href) : null);
  const name = route ? encodeURIComponent(String(route).toWellFormed()) : '';
  if (c) {
    c.hash = '';
    // The last part of the path goes, from its last /: /[^/]*$/ tried each start in a long last part up to its end, so a
    // canonical link of a long name ending in / took time that grew with the square of its length.
    if (!ownUrl && name) { const p = c.pathname; c.pathname = `${p.slice(0, p.lastIndexOf('/') + 1)}${name}.html`; }
    return c.href;
  }
  const u = href ? web(href) : null;
  if (!u) return null;
  const page = u.searchParams.get('page');
  u.search = page ? `?page=${encodeURIComponent(page)}` : '';
  u.hash = name ? `/${name}` : '';
  return u.href;
}

// Writes the print-only block at the end of the body, and again before each print, so the single file's code leads to the
// page shown (its main's own data-canonical, else the head's canonical moved to its file). q holds the three functions
// above: the page's script is text, so it passes them in (PRINT_QR_SCRIPT).
export function bindPrintQr(doc, q = { qrMatrix, qrSvg, printAddress }) {
  const win = doc.defaultView;
  if (win.__printQr || !doc.body) return;
  win.__printQr = true;
  const st = doc.createElement('style');
  st.textContent = '.fe-print-qr { display: none; }\n@media print { .fe-print-qr { display: flex; align-items: center; gap: 12px; '
    + 'margin: 24px 4%; padding: 0; background: #fff; color: #000; break-inside: avoid; } .fe-print-qr svg { width: 2.5cm; height: 2.5cm; flex: none; } '
    + '.fe-print-qr p { margin: 0; font: 10pt/1.4 sans-serif; color: #000; overflow-wrap: anywhere; } }';
  doc.head.append(st);
  let box = null;
  const draw = () => {
    const main = doc.querySelector('main[data-page]:not([hidden])');
    const canonical = doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
    const href = q.printAddress(win.location.href, canonical, main?.dataset.page, main?.getAttribute('data-canonical'));
    box?.remove();
    box = null;
    if (!href) return;
    const matrix = q.qrMatrix(href);
    box = doc.createElement('div');
    box.className = 'fe-print-qr';
    if (matrix) box.innerHTML = q.qrSvg(matrix, '2.5cm');
    const p = doc.createElement('p');
    p.textContent = matrix ? `Scan to open this page: ${href}` : href;
    box.append(p);
    doc.body.append(box);
  };
  draw();
  win.addEventListener('beforeprint', draw);
}

export const PRINT_QR_SCRIPT = `(${bindPrintQr})(document, { qrMatrix: ${qrMatrix}, qrSvg: ${qrSvg}, printAddress: ${printAddress} });`;
