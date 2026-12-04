// scripts/cases/search/search-index-hidden-attr.mjs: Export Site's search index (export-search-index.js; ours, not read)
// skips a tag only for a real hidden attribute or a search-block class, never for those words inside a quoted value.
import { pageWords } from '../../../app/src/export-search-index.js';

export default ({ query }) => {
  const keeps = (html, word) => {
    const got = pageWords(html);
    query(got.includes(word), `pageWords(${JSON.stringify(html)}) holds ${JSON.stringify(word)}, got ${JSON.stringify(got)}`);
  };
  const drops = (html) => {
    const got = pageWords(html);
    query(JSON.stringify(got) === '["after"]', `pageWords(${JSON.stringify(html)}) drops the hidden text, got ${JSON.stringify(got)}`);
  };
  keeps('<p title="a hidden b">Gems</p>', 'Gems');
  keeps('<a href="gems.html" title="Show hidden gems">Gems</a>', 'Gems');
  keeps('<span aria-label="hidden tea">Tea</span>', 'Tea');
  keeps("<p class='a hidden b'>Cups</p>", 'Cups');
  keeps('<div data-x="class=search-block">Hi</div>', 'Hi');
  keeps('<div class="search-blocks">Near</div>', 'Near');
  drops('<div hidden><p>gone</p></div><p>after</p>');
  drops('<div hidden=""><p>gone</p></div><p>after</p>');
  drops('<div HIDDEN><p>gone</p></div><p>after</p>');
  drops('<div title="x" hidden><p>gone</p></div><p>after</p>');
  drops('<div class="color-dark search-block"><p>gone</p></div><p>after</p>');
  drops('<div CLASS=search-block><p>gone</p></div><p>after</p>');
};
