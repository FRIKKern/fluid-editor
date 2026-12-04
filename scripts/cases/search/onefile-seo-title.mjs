// scripts/cases/search/onefile-seo-title.mjs: Export Site's One file titles the tab with each page's SEO Title, as that
// page's own export does (page-seo-title.js), so moving to About reads 'About — Bakery', not 'About'.
import { oneFileHtml } from '../../../app/src/export-onefile.js';

export default ({ query }) => {
  const header = { title: 'Bakery', nav: [], actions: [] };
  const models = [
    { version: 1, title: 'Home', header, sections: [] },
    { version: 1, title: 'About', file: 'about.html', header, sections: [] },
    { version: 1, title: 'Contact', file: 'contact.html', seoTitle: 'Find us', header, sections: [] },
  ];
  const html = oneFileHtml(models, '', 'home');
  query(html.includes('data-title="Home — Bakery"'), "the first page's main holds data-title=\"Home — Bakery\"");
  query(html.includes('data-title="About — Bakery"'), 'About\'s main holds data-title="About — Bakery"');
  query(html.includes('data-title="Find us"'), 'Contact\'s main holds its own SEO Title, data-title="Find us"');
  query(!html.includes('data-title="About"') && !html.includes('data-title="Contact"'), 'no main holds a bare data-title="About" or "Contact"');
};
