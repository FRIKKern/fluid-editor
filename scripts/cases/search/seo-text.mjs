import { seoTitleCounter, searchTitleLine } from '../../../app/src/page-seo-title.js';
import { pageDescription, pageMetaHtml } from '../../../app/src/render.js';

export default ({ query }) => {
  const letters = 'a'.repeat(58), joined = 'a'.repeat(56);
  const title = letters + 'e\u0301';
  query(seoTitleCounter(title) === '60 / 60' && searchTitleLine(title) === title, 'a title at the limit fits the preview and counter');
  query(searchTitleLine(`${title}b`) === `${letters}…`, 'the title preview keeps accented letters whole at the cutoff');
  query(searchTitleLine(`${joined}👩‍💻b`) === `${joined}…`, 'the title preview keeps joined emoji whole at the cutoff');

  const exact = 'first ' + 'a'.repeat(154);
  query(pageDescription({ description: exact }) === exact, 'a description of exactly 160 characters keeps its last word');
  query(pageDescription({ description: `${exact} next` }) === exact, 'a word ending at the description limit stays whole');
  const model = { title: 'Notes', sections: [{ blocks: [{ id: 't1', type: 'text', html: '<p>Rock &#38; roll &copy; &#x1F3B5; &amp;lt; &quot;live&quot;</p>' }] }] };
  const description = 'Rock & roll © 🎵 &lt; "live"';
  query(pageDescription(model) === description, 'automatic descriptions decode paragraph entities once');
  const meta = pageMetaHtml(model, 'https://example.com/notes');
  query(meta.includes('name="description" content="Rock &amp; roll © 🎵 &amp;lt; &quot;live&quot;"'), 'the page head escapes the decoded description');
};
