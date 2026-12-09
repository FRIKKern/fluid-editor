import { INDEX_FILE, pageWords, siteSearchIndex, withSearchIndex } from '../../../app/src/export-search-index.js';

export default ({ query }) => {
  const words = pageWords('<script>const text = "</scripture>secret";</script><div hidden/>Hidden</div><p>Caf&#233; &amp;amp; &#0;</p>');
  query(JSON.stringify(words) === '["Café &amp; �"]', 'Search index reads numeric references once and skips raw and hidden HTML');
  const escaped = pageWords('<script>var text = "<!--<script></script><b>Hidden</b>-->";</script><p>Visible</p>');
  query(JSON.stringify(escaped) === '["Visible"]', 'Search index skips text after a double-escaped script end tag');

  const name = 'café & "tea" #1%.html';
  const home = { title: 'Home', sections: [] }, tea = { title: 'Tea & "cake"', sections: [] };
  const fake = [{ name: 'home.html', text: '<script>const markup = `<div class="search-block">`;</script>' }];
  query(withSearchIndex(fake, [home], ['home.html']) === fake, 'Text inside a script cannot make the export add a search index');
  const inert = [{ name: 'home.html', text: '<body><template><template></template><div class="search-block"></div></template></body>' }];
  query(withSearchIndex(inert, [home], ['home.html']) === inert, 'An inert template cannot add a search index or cross-page search markup');
  const cdata = [{ name: 'home.html', text: '<body><template><svg data-path=x/><![CDATA[</template>]]></svg><div class="search-block"></div></template></body>' }];
  query(withSearchIndex(cdata, [home], ['home.html']) === cdata, 'SVG CDATA cannot expose a Search Field inside a template');
  const integration = [{ name: 'home.html', text: '<body><svg><foreignObject><template><div class="search-block"></div></template></foreignObject></svg></body>' }];
  query(withSearchIndex(integration, [home], ['home.html']) === integration, 'An HTML template inside a foreignObject still hides its Search Field');
  const visible = [{ name: 'home.html', text: '<body><svg/><![CDATA[ bogus ><div class="search-block"></div></body>' }];
  query(withSearchIndex(visible, [home], ['home.html']).some((f) => f.name === INDEX_FILE), 'An HTML bogus comment after a self-closing SVG ends at the first greater-than sign');
  const files = withSearchIndex([
    { name: 'home.html', text: '<body><div CLASS=\'other search-block\'></div></body>' },
    { name, text: '<body></body>' },
  ], [home, tea], ['home.html', name]);
  query(files.some((f) => f.name === INDEX_FILE) && files[0].text.includes('href="caf%C3%A9%20%26%20%22tea%22%20%231%25.html" data-page="café &amp; &quot;tea&quot; #1%.html">Tea &amp; &quot;cake&quot;'),
    'The search template encodes the URL and keeps the raw lookup key and label as escaped HTML');
  let indexed;
  try { indexed = Object.keys(siteSearchIndex([{}, tea, tea], [undefined, 'about/404.html', name]).pages); } catch {}
  query(JSON.stringify(indexed) === JSON.stringify([name]), 'Search index ignores absent filenames and a folder 404 page');
};
