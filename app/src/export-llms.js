// Export Site's Markdown copies (ours; the llms.txt convention for text readers and AI tools): beside each page's .html
// the zip holds a .md of the same name (about.md; about/index.md with Folders), the page's words as Export Markdown
// writes them (export-markdown.js), and each page's head names it as <link rel="alternate" type="text/markdown">. At the
// zip's root llms.txt lists the site: its title, the home page's description, then one line per page in the site's
// order, a page hidden from search engines and Page Not Found left out. With a site address its links are full addresses.
import { pageMarkdown } from './export-markdown.js';
import { pageDescription } from './render.js';

const mdName = (name) => name.replace(/\.html$/, '.md');
const attrEsc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const linkText = (s) => String(s).replace(/([\\[\]])/g, '\\$1');
const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// Each model's Markdown file: names[i] is models[i]'s exported page file (about.html, about/index.html).
export const markdownCopies = (models, names) =>
  models.map((m, i) => (names[i] && /\.html$/.test(names[i]) ? { name: mdName(names[i]), text: pageMarkdown(m) } : null)).filter(Boolean);

// llms.txt: '# Site title', the home page's description as a quote, then '## Pages', a line per shown page.
export function llmsTxt(models, names, base = '') {
  const home = models[0] || {};
  const site = oneLine(home.header?.title || home.title || 'Site');
  const about = oneLine(pageDescription(home));
  const rows = models.flatMap((m, i) => {
    const name = names[i];
    if (!m || !name || m.noindex || m.hideFromSearch || /(^|\/)404\.html$/.test(name)) return [];
    const href = base ? `${base}/${mdName(name)}` : mdName(name), d = oneLine(pageDescription(m));
    return [`- [${linkText(oneLine(m.title) || 'Page')}](${href.replace(/ /g, '%20')})${d ? `: ${d}` : ''}`];
  });
  return `# ${site}\n${about ? `\n> ${about}\n` : ''}\n## Pages\n\n${rows.join('\n')}${rows.length ? '\n' : ''}`;
}

// The page's head names its Markdown copy, by its file name in the same folder.
export function withMarkdownLink(html, name) {
  if (typeof html !== 'string' || !html.includes('</head>')) return html;
  const href = mdName(name.slice(name.lastIndexOf('/') + 1));
  return html.replace('</head>', `<link rel="alternate" type="text/markdown" href="${attrEsc(href)}">\n</head>`);
}

// The exported files with each model's page naming its copy, then the copies and llms.txt. The first models.length .html
// files are the models' pages, in order (redirect pages come after them, url-mappings.js).
export function withMarkdownCopies(files, models, base = '') {
  const pages = files.filter((f) => f.name.endsWith('.html')).slice(0, models.length), names = pages.map((f) => f.name);
  const out = files.map((f) => (pages.includes(f) ? { ...f, text: withMarkdownLink(f.text, f.name) } : f));
  return [...out, ...markdownCopies(models, names), { name: 'llms.txt', text: llmsTxt(models, names, base) }];
}
