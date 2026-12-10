import { folderFiles } from '../../../app/src/export-folders.js';
import { htmlFixtures } from './export-page-links.mjs';

export default ({ query }) => {
  for (const { name, html, after } of htmlFixtures) {
    const [home] = folderFiles([{ name: 'home.html', text: html }, { name: 'contact.html' }]);
    query(home.text === after('contact/index.html'), `folder export rewrites active links around ${name} (got ${home.text})`);
  }
};
