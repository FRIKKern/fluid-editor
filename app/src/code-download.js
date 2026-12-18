// Code shown as source on the published page (a Code block's pre.source-code, a Markdown block's <pre><code>) gets a
// Download button beside its Copy button (code-copy.js). Ours, inferred: not read on the oracle. A press saves the code,
// as shown and ending in one newline, as a file: a fence's info string names it when it is a file name (```js app.js
// gives app.js), else the language gives the ending (code.py, code.txt when unknown). The button reads Downloaded for
// two seconds. Code blocks showing live HTML get none; the editor canvas shows none; Preview and Export HTML run it.

// A language or Mode and the file ending its code gets; unknown ones get txt.
export function extOfMode(mode) {
  const ENDS = {
    html: 'html', htm: 'html', xml: 'xml', svg: 'svg', css: 'css', scss: 'scss', less: 'less',
    javascript: 'js', js: 'js', mjs: 'mjs', jsx: 'jsx', typescript: 'ts', ts: 'ts', tsx: 'tsx', json: 'json',
    python: 'py', py: 'py', ruby: 'rb', rb: 'rb', php: 'php', java: 'java', c: 'c', cpp: 'cpp', 'c++': 'cpp',
    csharp: 'cs', cs: 'cs', go: 'go', rust: 'rs', rs: 'rs', swift: 'swift', kotlin: 'kt', sql: 'sql',
    shell: 'sh', sh: 'sh', bash: 'sh', zsh: 'sh', yaml: 'yml', yml: 'yml', toml: 'toml', markdown: 'md', md: 'md',
    plain: 'txt', text: 'txt', txt: 'txt',
  };
  return ENDS[String(mode || '').toLowerCase()] || 'txt';
}

// The file a code's download is named: { lang, file } from the fence's info string (or the Code block's Mode). ends is
// extOfMode, always handed in: on the page this function runs as source (CODE_DOWNLOAD_SCRIPT), with no module scope, so
// it names nothing of its module, not even as a default (check-names reads it there). A writer's name is kept only when it
// is a safe file to hand a reader: a code ending extOfMode gives (so no setup.exe or run.bat), 80 letters at most, not
// starting with a dot or a dash, and no reserved device stem (con.js, nul.txt, com1.py); else code.<ending> as before.
export function codeFileName({ lang, file } = {}, ends) {
  const safe = (name) => {
    const m = /^[A-Za-z0-9_][\w.-]*\.([A-Za-z0-9]+)$/.exec(name);
    return !!m && name.length <= 80 && ends(m[1]) === m[1].toLowerCase()
      && !/^(?:con|prn|aux|nul|com\d|lpt\d)$/i.test(name.split('.')[0]);
  };
  if (safe(String(file || ''))) return file;
  if (safe(String(lang || ''))) return lang;
  return `code.${ends(lang)}`;
}

export function bindCodeDownload(doc, extOfMode, codeFileName) {
  const win = doc.defaultView;
  if (win.__codeDownload) return;
  win.__codeDownload = true;
  // Live HTML in a Code block may hold its own <pre><code>; only source text and Markdown's code take a Download.
  const SEL = '.sqs-code-container pre.source-code, .sqs-block-markdown pre > code';
  const save = (text, name) => {
    const a = doc.createElement('a');
    a.href = win.URL.createObjectURL(new win.Blob([text], { type: 'text/plain' }));
    a.download = name;
    doc.body.append(a); a.click(); a.remove();
    win.setTimeout(() => win.URL.revokeObjectURL(a.href), 1000);
  };
  const upgrade = () => {
    for (const hit of doc.querySelectorAll(SEL)) {
      const pre = hit.closest('pre'), wrap = pre.parentElement;
      if (!wrap.classList.contains('code-copy') || wrap.querySelector(':scope > .code-tools')) continue;
      const copy = wrap.querySelector(':scope > .code-copy-button');
      const code = pre.querySelector(':scope > code');
      // A Code block's Mode rides on the block (render.js); a fence's language on its <code> (markdown.js).
      const lang = (pre.classList.contains('source-code') && pre.closest('[data-code-mode]')?.dataset.codeMode)
        || /(?:^|\s)language-(\S+)/.exec(code?.className || '')?.[1] || '';
      const name = codeFileName({ lang, file: code?.dataset.file }, extOfMode);
      const tools = doc.createElement('span');
      tools.className = 'code-tools';
      const btn = doc.createElement('button');
      btn.type = 'button';
      btn.className = 'code-download-button';
      btn.textContent = 'Download';
      btn.setAttribute('aria-label', `Download ${name}`);
      let timer = 0;
      btn.addEventListener('click', () => {
        // The last line breaks are cut by a walk back from the end: /\n+$/ was retried by V8 from every line break of a
        // run that does not end the code, so 40,000 blank lines then a line took about 0.7 s, growing with the square.
        const text = pre.textContent;
        let end = text.length;
        while (end && text[end - 1] === '\n') end--;
        save(`${text.slice(0, end)}\n`, name);
        btn.textContent = 'Downloaded';
        win.clearTimeout(timer);
        timer = win.setTimeout(() => { btn.textContent = 'Download'; }, 2000);
      });
      tools.append(btn);
      if (copy) tools.append(copy);
      wrap.append(tools);
    }
  };
  upgrade();
  new win.MutationObserver(upgrade).observe(doc.body, { childList: true, subtree: true });
}
// Runs as source after code-copy.js's own script (CODE_COPY_SCRIPT), so the Copy buttons are there to sit beside.
export const CODE_DOWNLOAD_SCRIPT = `(${bindCodeDownload})(document, ${extOfMode}, ${codeFileName});`;
