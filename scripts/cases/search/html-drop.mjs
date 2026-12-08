// scripts/cases/search/html-drop.mjs: a dropped .html file's article for a Text block (html-drop.js; ours, not read).
import { isHtmlFile, htmlFileBody } from '../../../app/src/html-drop.js';

export default ({ query }) => {
  const page = '<html><head><title>T</title><script>x()</script></head><body><nav>Menu</nav><main><h2>Hi</h2><p onclick="x()">One <b>two</b></p></main></body></html>';
  const got = htmlFileBody(null, page);
  const say = (what) => `htmlFileBody: ${what}, got ${JSON.stringify(got)}`;
  query(/<h2>Hi<\/h2>/.test(got), say("holds the h2's words"));
  query(/<(b|strong)>two<\/\1>/.test(got), say("holds 'two' bold"));
  for (const no of ['Menu', '<script', 'onclick', 'T']) query(!got.includes(no), say(`holds no ${JSON.stringify(no)}`));
  const art = htmlFileBody(null, '<body><header>Site</header><article><p>Story</p></article><footer>Foot</footer></body>');
  query(art === '<p>Story</p>', `htmlFileBody: an article without a main is taken, got ${JSON.stringify(art)}`);
  const body = htmlFileBody(null, '<body><p>A</p><form><input name="q"><label>Find</label></form><style>p{}</style><iframe src="x">f</iframe></body>');
  query(body === '<p>A</p>', `htmlFileBody: forms, styles and frames left out, got ${JSON.stringify(body)}`);
  const quoted = htmlFileBody(null, '<body><main title="1 > 0"><p title="A > B" onclick="">Story</p></main></body>');
  query(quoted === '<p title="A > B">Story</p>', 'htmlFileBody: a quoted greater-than sign stays inside its attribute');
  const nested = htmlFileBody(null, '<main><template><template>Inner</template>Outer</template><p>Story</p></main>');
  query(nested === '<p>Story</p>', 'htmlFileBody: a nested template and its contents are left out');
  const articles = htmlFileBody(null, '<body><article><p>First</p></article><nav>Menu</nav><article><p>Second</p></article></body>');
  query(articles === '<p>First</p>\n<p>Second</p>', 'htmlFileBody: separate articles leave out the navigation between them');
  const similar = htmlFileBody(null, '<body><main-menu>Menu</main-menu><article><p>Story</p></article></body>');
  query(similar === '<p>Story</p>', 'htmlFileBody: only a main element takes precedence over an article');
  const raw = htmlFileBody(null, '<main><style>p::after { content: "</style-note>" }</style><p>Story</p></main>');
  query(raw === '<p>Story</p>', 'htmlFileBody: a raw-text closing tag must match the whole tag name');
  const openHead = htmlFileBody(null, '<html><head><title>Page</title><body><p>Story</p></body></html>');
  query(openHead === '<p>Story</p>', 'htmlFileBody: the body may follow an implicit head close');
  query(htmlFileBody(null, '<html><head><title>Only</title></head><body> </body></html>') === '', 'htmlFileBody: a page with no words is empty');
  query(isHtmlFile({ name: 'page.HTM' }) === true, "isHtmlFile({ name: 'page.HTM' }) is true");
  query(isHtmlFile({ name: 'a.txt' }) === false, "isHtmlFile({ name: 'a.txt' }) is false");
};
