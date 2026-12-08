import { htmlToMarkdown, mdPasteRich } from '../../../app/src/md-html-paste.js';
import { markdownHtml } from '../../../app/src/markdown.js';
import { mdToText } from '../../../app/src/paste-md.js';

export default ({ query }) => {
  const rich = mdPasteRich('', 0, 0, '<b>&amp;lt; &lt; ~~words~~</b>');
  query(markdownHtml(rich.value).includes('<strong>&amp;lt; &lt; ~~words~~</strong>'), 'rich paste keeps literal entities and tildes as text');
  query(htmlToMarkdown('<p>&#0000000065; &#xD800; &#0; &#1114112; &#128;</p>') === 'A � � � €', 'rich paste reads numeric references as HTML characters');
  const link = htmlToMarkdown('<a href="/first" HREF="/second">Read</a> <a href=/next\'>Next</a>');
  query(link === "[Read](/first) [Next](/next')", 'rich paste keeps the first attribute and preserves an unquoted apostrophe');
  const openQuote = htmlToMarkdown("<a href='unclosed>Next</a>");
  query(openQuote === "[Next]('unclosed)", 'rich paste keeps the whole link address after an unclosed quote');
  const attrs = markdownHtml(htmlToMarkdown('<a href="/notes?literal=&amp;quot;">Read</a> <img src="/cover.png" alt="A [B] &amp;lt;">'));
  query(attrs.includes('href="/notes?literal=&amp;quot;"'), 'rich paste preserves a literal entity in a link address');
  query(attrs.includes('alt="A [B] &amp;lt;"'), 'rich paste preserves image alt text with brackets and a literal entity');
  query(mdToText('**Read** [notes](/docs?name=&constructor;)').includes('href="/docs?name=&amp;constructor;"'), 'Markdown paste preserves an unrecognized entity name in a link');
};
