import { folderFiles, folderNames } from '../../../app/src/export-folders.js';

export default ({ query }) => {
  const name = 'café & "tea" #1%.html';
  const path = 'caf%C3%A9%20%26%20%22tea%22%20%231%25';
  const script = '<script>const markup = `<a href="/about">About</a>`;</script>';
  const comment = '<!-- <a href="/about">About</a> -->';
  const text = `${script}${comment}<a title='a href="/about"' href='/${path}.html?x=1&amp;y=2#menu'>Tea</a><a href=/about>About</a>`;
  const files = folderFiles([{ name: 'site.css' }, { name: 'home.html', text }, { name, text: '<a href="/">Home</a><link href="site.css">' }, { name: 'about.html' }]);
  const home = files[1].text, tea = files[2].text;
  query(home.includes(script) && home.includes(comment) && home.includes('title=\'a href="/about"\''), 'Folder export leaves scripts, comments and unrelated attributes intact');
  query(files[2].name === name.replace('.html', '/index.html') && home.includes(`href="${path}/?x=1&amp;y=2#menu"`), 'Folder export resolves and encodes a special filename while keeping query and fragment');
  query(home.includes('href="about/"') && tea.includes('href="../"') && tea.includes('href="../site.css"'), 'Folder export handles unquoted links and finds home with an asset first');
  query(folderNames([]).length === 0 && folderNames(['404.html'])[0] === '404.html', 'Folder export accepts an empty list and keeps a lone 404 at the root');
  for (const input of [[null], [''], ['/about.html'], ['../about.html'], ['x/../about.html'], ['x\\about.html'], ['.html', '...html'],
    ['home.html', 'about.html', 'about.html'], ['home.html', 'about.html', 'about']]) {
    let rejected = false;
    try { folderNames(input); } catch { rejected = true; }
    query(rejected, `Folder export rejects invalid or conflicting names ${JSON.stringify(input)}`);
  }
};
