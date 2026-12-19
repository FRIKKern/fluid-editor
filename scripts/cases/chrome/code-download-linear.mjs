// scripts/cases/chrome/code-download-linear.mjs: a published code's Download (code-download.js) saves code with a long
// run of blank lines in linear time. It cut the code's last line breaks with /\n+$/, which V8 retries at every line break
// of a run that does not end the code: 40,000 blank lines then a line took about 0.7 s, 80,000 about 2.6 s, and time grew
// with the square of the run. The last line breaks are now cut by a walk back; the file holds what it held before.
import { bindCodeDownload, extOfMode, codeFileName } from '../../../app/src/code-download.js';

export default ({ errors }) => {
  const say = (what) => errors.push(`code download linear: ${what}`);
  const short = (s) => JSON.stringify(s.length > 40 ? `${s.slice(0, 12)}… (${s.length})` : s);

  // The page as far as bindCodeDownload reads it: one Code block's pre.source-code beside its Copy button. Pressing
  // Download hands back the text of the file it saves and the file's name.
  const download = (code) => {
    let file = null, name = null, tools = null;
    const el = () => ({
      dataset: {}, children: [], setAttribute() {}, click() {}, remove() {},
      addEventListener(type, fn) { this.press = fn; },
      append(...kids) { this.children.push(...kids); },
      set download(v) { name = v; },
    });
    const wrap = { classList: { contains: (c) => c === 'code-copy' }, querySelector: () => null, append(t) { tools = t; } };
    const pre = {
      textContent: code, parentElement: wrap,
      classList: { contains: (c) => c === 'source-code' },
      closest: (sel) => (sel === 'pre' ? pre : null),
      querySelector: () => null,
    };
    const win = {
      URL: { createObjectURL: (blob) => { file = blob.text; return 'blob:code'; }, revokeObjectURL() {} },
      Blob: class { constructor(parts) { this.text = parts.join(''); } },
      setTimeout: () => 0, clearTimeout() {},
      MutationObserver: class { observe() {} },
    };
    const doc = { defaultView: win, body: { append() {} }, createElement: el, querySelectorAll: () => [pre] };
    bindCodeDownload(doc, extOfMode, codeFileName);
    const btn = tools?.children[0];
    if (!btn?.press) { say('no Download button was drawn'); return {}; }
    btn.press();
    return { file, name };
  };

  const fast = (what, code, want) => {
    const t = performance.now();
    const { file, name } = download(code);
    const ms = performance.now() - t;
    if (ms > 1000) say(`${what} took ${Math.round(ms)} ms`);
    if (file !== want) say(`${what}: saved ${short(String(file))}, want ${short(want)}`);
    if (name !== 'code.txt') say(`${what}: named ${JSON.stringify(name)}, want "code.txt"`);
  };
  const run = '\n'.repeat(100000);

  // Long runs of blank lines, inside the code and at its end: one pass each.
  fast('a line, 100,000 line breaks, a line', `a${run}b`, `a${run}b\n`);
  fast('100,000 line breaks then a line', `${run}x`, `${run}x\n`);
  fast('a line, 100,000 line breaks, a return', `a${run}\r`, `a${run}\r\n`);
  fast('a line then 100,000 line breaks', `a${run}`, 'a\n');
  fast('a line, 50,000 line breaks, a line, 50,000 line breaks', `a${run.slice(50000)}b${run.slice(50000)}`, `a${run.slice(50000)}b\n`);
  fast('100,000 line breaks only', run, '\n');

  // Short code: the last line breaks, and only those, are cut, and the file ends in one.
  for (const [code, want] of [
    ['', '\n'],
    ['x = 1', 'x = 1\n'],
    ['x = 1\n', 'x = 1\n'],
    ['x = 1\n\n\n', 'x = 1\n'],
    ['x\n\ny\n', 'x\n\ny\n'],
    ['x\r\n', 'x\r\n'],
    ['x\n\r', 'x\n\r\n'],
    ['x \n', 'x \n'],
    ['x\n ', 'x\n \n'],
  ]) {
    const { file } = download(code);
    if (file !== want) say(`${JSON.stringify(code)} saved ${JSON.stringify(file)}, want ${JSON.stringify(want)}`);
  }

  // Every code of up to 6 characters from line breaks, returns, spaces and a letter saves as the old /\n+$/ cut did.
  const parts = ['\n', '\r', ' ', 'a'];
  let codes = [''];
  for (let len = 1; len <= 6; len++) {
    codes = codes.flatMap((c) => parts.map((p) => c + p));
    for (const c of codes) {
      const { file } = download(c);
      const want = `${c.replace(/\n+$/, '')}\n`;
      if (file !== want) { say(`${JSON.stringify(c)} saved ${JSON.stringify(file)}, want ${JSON.stringify(want)}`); return; }
    }
  }
};
