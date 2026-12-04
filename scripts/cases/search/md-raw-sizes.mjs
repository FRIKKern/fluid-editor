// scripts/cases/search/md-raw-sizes.mjs: a raw HTML width or height in Markdown cannot make a picture or table wider
// than its block (markdown.js KEPT_ATTR width and height; ours). A percent goes above 100 and pixels above 2000 go,
// and site.css keeps a kept raw img or table no wider than its block.
import { readFileSync } from 'node:fs';
import { markdownHtml } from '../../../app/src/markdown.js';

const css = new URL('../../../app/src/site.css', import.meta.url);

export default ({ query }) => {
  const has = (md, attr) => new RegExp(`\\s${attr}=`).test(markdownHtml(md));
  const keeps = (md, attr, v) => markdownHtml(md).includes(` ${attr}="${v}"`);
  query(!has('<img src="a.png" width="9999">', 'width'), 'raw <img width="9999"> loses its width');
  query(keeps('<img src="a.png" width="640">', 'width', '640'), 'raw <img width="640"> keeps it');
  query(keeps('<img src="a.png" width="2000">', 'width', '2000'), 'raw <img width="2000"> keeps it (the cap)');
  query(!has('<img src="a.png" width="2001">', 'width'), 'raw <img width="2001"> loses its width');
  query(!has('<img src="a.png" width="150%">', 'width'), 'raw <img width="150%"> loses its width');
  query(keeps('<img src="a.png" width="80%">', 'width', '80%'), 'raw <img width="80%"> keeps it');
  query(keeps('<img src="a.png" width="100%">', 'width', '100%'), 'raw <img width="100%"> keeps it');
  query(!has('<table width="5000%"><tr><td>t</td></tr></table>', 'width'), 'raw <table width="5000%"> loses its width');
  query(!has('<table height="9999"><tr><td>t</td></tr></table>', 'height'), 'raw <table height="9999"> loses its height');
  query(keeps('<table height="640"><tr><td>t</td></tr></table>', 'height', '640'), 'raw <table height="640"> keeps it');
  query(!has('<table height="150%"><tr><td>t</td></tr></table>', 'height'), 'raw <table height="150%"> loses its height');
  query(keeps('<table height="80%"><tr><td>t</td></tr></table>', 'height', '80%'), 'raw <table height="80%"> keeps it');
  query(/<img data-preserve-html-node="true" src="a.png">/.test(markdownHtml('<img src="a.png" width="9999">')), 'a dropped width keeps the picture');
  const rule = /img\[data-preserve-html-node\], table\[data-preserve-html-node\] \{ max-width: 100%; \}/;
  query(rule.test(readFileSync(css, 'utf8')), 'site.css keeps a raw img and table no wider than its block (max-width: 100%)');
};
