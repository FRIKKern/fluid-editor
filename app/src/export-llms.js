// Export Site's Markdown copies (ours; the llms.txt convention for text readers and AI tools): beside each page's .html
// the zip holds a .md of the same name (about.md; about/index.md with Folders), the page's words as Export Markdown
// writes them (export-markdown.js), and each page's head names it as <link rel="alternate" type="text/markdown">. At the
// zip's root llms.txt lists the site: its title, the home page's description, then one line per page in the site's
// order, a page hidden from search engines and Page Not Found left out. With a site address its links are full addresses.
import { pageMarkdown } from './export-markdown.js';
import { escapeHtml, pageDescription } from './render.js';
import { encodeFilePath, exportHead, isExportPath } from './export-folders.js';
import { siteRootPath } from './export-paths.js';

const mdName = (name) => name.replace(/\.html$/, '.md');
const hasCopy = (model, name) => !!model && isExportPath(name) && name.endsWith('.html');
// Escape a URL's prefix as well as Markdown syntax so readers render it as prose.
const inlineText = (s) => s.replace(/[\\`*_[\]<>~&#]/g, '\\$&')
  .replace(/https?:\/\/|www\.|@(?=[\w-]+\.[\w-])/gi, (part) => part.replace(/[.:@]/, '\\$&'));
const destination = (s) => s.replace(/[\\()]/g, '\\$&').replace(/&(?=(?:#\w+|[a-z][a-z\d]+);)/gi, '\\&');
const oneLine = (s) => String(s || '').replace(/\s+/g, ' ').trim();

// Each model's Markdown file: names[i] is models[i]'s exported page file (about.html, about/index.html).
export const markdownCopies = (models, names) =>
  models.flatMap((m, i) => hasCopy(m, names[i]) ? [{ name: mdName(names[i]), text: pageMarkdown(m) }] : []);

// llms.txt: '# Site title', the home page's description as a quote, then '## Pages', a line per shown page.
export function llmsTxt(models, names, base = '') {
  const home = models[names.indexOf('index.html')] || models[0] || {};
  const site = oneLine(home.header?.title || home.title || 'Site');
  const description = (m) => oneLine(pageDescription(m, { ellipsis: true }));
  const about = description(home);
  const rows = models.flatMap((m, i) => {
    const name = names[i];
    if (!hasCopy(m, name) || m.noindex || m.hideFromSearch || /(^|\/)404\.html$/.test(name)) return [];
    const path = encodeFilePath(mdName(name)), href = base ? `${base}/${path}` : path, d = description(m);
    return [`- [${inlineText(oneLine(m.title) || 'Page')}](${destination(href)})${d ? `: ${inlineText(d)}` : ''}`];
  });
  return `# ${inlineText(site)}\n${about ? `\n> ${inlineText(about)}\n` : ''}\n## Pages\n\n${rows.join('\n')}${rows.length ? '\n' : ''}`;
}

// The page's head names its Markdown copy, by its file name in the same folder.
export function withMarkdownLink(html, name, base = '') {
  const head = typeof html === 'string' ? exportHead(html) : null;
  if (head?.end == null) return html;
  const prefix = base && name === '404.html' ? siteRootPath(base) : '';
  const href = prefix + encodeFilePath(mdName(name.slice(name.lastIndexOf('/') + 1)));
  const link = `<link rel="alternate" type="text/markdown" href="${escapeHtml(href)}">\n`;
  return html.slice(0, head.end) + link + html.slice(head.end);
}

// The exported files with each model's page naming its copy, then the copies and llms.txt. The first models.length .html
// files are the models' pages, in order (redirect pages come after them, url-mappings.js).
export function withMarkdownCopies(files, models, base = '') {
  const pages = files.filter((f) => f.name.endsWith('.html')).slice(0, models.length), names = pages.map((f) => f.name);
  const links = new Set(pages.filter((f, i) => hasCopy(models[i], f.name)));
  const out = files.map((f) => (links.has(f) ? { ...f, text: withMarkdownLink(f.text, f.name, base) } : f));
  return [...out, ...markdownCopies(models, names), { name: 'llms.txt', text: llmsTxt(models, names, base) }];
}
