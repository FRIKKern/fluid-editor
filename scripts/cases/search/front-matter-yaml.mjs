// scripts/cases/search/front-matter-yaml.mjs: Export Markdown's front matter quotes what YAML 1.1 reads as a yes/no,
// a date or a number: the Norwegian language code no, and titles like 2025-12-04, 1e3, 0x1F, 1_000 and y.
import { frontMatter } from '../../../app/src/md-export-blocks.js';

export default ({ query }) => {
  const no = frontMatter({ title: 'Om oss', lang: 'no' });
  query(no.includes('\nlang: "no"\n') && no.includes('\ntitle: Om oss\n'), `a Norwegian page's front matter holds lang: "no", got ${JSON.stringify(no)}`);
  for (const t of ['2025-12-04', '1e3', '0x1F', '1_000', '12', '1.5', 'y', 'N', 'off']) {
    const fm = frontMatter({ title: t, lang: 'en' });
    query(fm.includes(`\ntitle: ${JSON.stringify(t)}\n`), `title ${t} is quoted, got ${JSON.stringify(fm)}`);
  }
  for (const t of ['About us', '2025 recap', 'Yes please']) {
    const fm = frontMatter({ title: t, lang: 'en' });
    query(fm.includes(`\ntitle: ${t}\n`) && fm.includes('\nlang: en\n'), `title ${t} and lang en stay bare, got ${JSON.stringify(fm)}`);
  }
};
