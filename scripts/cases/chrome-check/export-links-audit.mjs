import { BASE } from '../../lib/base.mjs';

// A saved page's route stays put after a title edit. Use the exported HTML and the same preflight
// the editor calls, with synthetic page models so no imported content affects the fragment IDs.
export default ({ S, evalJs, goto, add }) => {
  goto(S, BASE + '/src/site.css');
  const result = evalJs(S, `(async () => {
    const { exportHtml } = await import('/src/render.js');
    const { exportFiles } = await import('/src/export-pictures.js');
    const { exportProblems } = await import('/src/export-check.js');
    const { HEADING_LINKS_SCRIPT } = await import('/src/heading-links.js');
    const { keyFor } = await import('/src/model-key.js');
    const layout = { desktop: { area: [1, 2, 3, 8] }, mobile: { area: [1, 2, 3, 8] } };
    const page = (title, blocks) => ({ title, sections: [{
      id: 'audit-section', height: 'small', gap: 11, rowGap: 11, rows: { desktop: 8, mobile: 8 },
      blocks: blocks.map((block) => ({ ...block, layout })),
    }] });
    const services = page('Services', [
      { id: 'dispatch', type: 'text', html: '<h2>Dispatch Hours</h2><h2>— Our Team —</h2><h2>Our Team</h2>' },
      { id: 'hours-copy', type: 'markdown', text: '## Dispatch Hours' },
    ]);
    const source = page('Start', [
      { id: 'page-links', type: 'text', html: '<p><a href="/about">About</a> <a href="/contact?view=all#details">Contact</a></p>' },
      { id: 'dispatch-link', type: 'button', label: 'Dispatch Hours', href: '/services#dispatch-hours' },
      { id: 'duplicate-link', type: 'button', label: 'More hours', href: '/services#dispatch-hours-2' },
      { id: 'legacy-link', type: 'button', label: 'Team', href: '/services#-our-team-' },
      { id: 'missing-link', type: 'button', label: 'Missing', href: '/services#missing' },
    ]);
    const about = page('Contact', []), contact = page('Contact', []);
    const aboutKey = keyFor('about'), before = localStorage.getItem(aboutKey);
    const frame = document.createElement('iframe');
    document.body.append(frame);
    try {
      localStorage.setItem(aboutKey, JSON.stringify(about));
      const aboutFile = exportFiles(about, '', 'about')[0].name;
      const contactFile = exportFiles(contact, '', 'contact')[0].name;
      const parse = (html) => new DOMParser().parseFromString(html, 'text/html');
      const links = [...parse(exportHtml(source, '', null)).querySelectorAll('#block-page-links a')]
        .map((link) => link.getAttribute('href'));

      const doc = frame.contentDocument;
      doc.body.append(parse(exportHtml(services, '', 'services')).querySelector('main'));
      const scrolled = [];
      frame.contentWindow.HTMLElement.prototype.scrollIntoView = function () { scrolled.push(this.textContent); };
      frame.contentWindow.location.hash = '-our-team-';
      new Function('document', HEADING_LINKS_SCRIPT)(doc);
      const legacy = doc.getElementById('-our-team-')?.closest('h2')?.textContent ?? null;
      const plain = doc.getElementById('our-team')?.textContent ?? null;
      const headings = [...doc.querySelectorAll('h2')].map((heading) => heading.id);
      const preflightSource = page(source.title, source.sections[0].blocks.slice(1));
      const problems = await exportProblems([
        { name: null, title: source.title, model: preflightSource },
        { name: 'services', title: services.title, model: services },
      ], async () => { throw new Error('The fixture has no media'); }, [null]);
      return JSON.stringify({ aboutFile, contactFile, links, legacy, plain, scrolled, headings, problems: problems.map((row) => row.bid) });
    } finally {
      frame.remove();
      if (before === null) localStorage.removeItem(aboutKey); else localStorage.setItem(aboutKey, before);
    }
  })()`);
  const detail = JSON.stringify(result);
  add('Export headings: a published legacy fragment still opens the original heading',
    result.legacy === '— Our Team —' && result.plain === 'Our Team' && result.scrolled.includes('— Our Team —'), detail);
  add('Export HTML: links to pages with the same title open their distinct download files',
    result.aboutFile !== result.contactFile && result.links[0] === result.aboutFile
    && result.links[1] === result.contactFile + '?view=all#details', detail);
  add('Export preflight: generated Text, Markdown and legacy fragments work while a missing fragment is reported',
    result.headings.includes('dispatch-hours') && result.headings.includes('dispatch-hours-2')
    && JSON.stringify(result.problems) === '["missing-link"]', detail);
};
