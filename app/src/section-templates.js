// Section templates for Add a Section's Videos, Menus, Charts, Group Events and Donations from section-templates-more.js,
// Introduce's group (Intro, About, Contact, Team, FAQs), then Images, Portfolio, Testimonials and Services from
// section-showcase.js. Ours: the oracle's
// templates are its own content (O2), so these are plain layouts of blocks we already draw, with placeholder
// words and Image blocks without pictures. Each block has a desktop area (columns 2 to 26) and a phone area
// (columns 2 to 10); the section's rows are the last row its blocks reach.
import { savedMapSvg } from './add-section.js';
import { SHOWCASE_TEMPLATES } from './section-showcase.js';
import { MORE_TEMPLATES } from './section-templates-more.js';

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const text = (tag, words) => ({ type: 'text', html: `<${tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${words}</${tag}>` });
const H1 = (w) => text('h1', w), H2 = (w) => text('h2', w), P = (w) => text('p', w);
const IMG = () => ({ type: 'image', alt: '', empty: true, mode: 'fit' });
const BTN = (label = 'Learn more') => ({ type: 'button', label });
const FORM = () => ({ type: 'form', button: 'Submit', formName: 'Contact Form', fields: [{ kind: 'name', label: 'Name', parts: ['First Name(required)', 'Last Name(required)'] }, { kind: 'email', label: 'Email(required)', signup: 'Sign up for news and updates' }, { kind: 'text', label: 'Subject(required)' }, { kind: 'textarea', label: 'Message(required)' }] });
const ACC = () => ({ type: 'accordion', items: ['First question', 'Second question', 'Third question'].map((title) => ({ title, description: 'Your answer goes here' })) });
const MAP = () => ({ type: 'map' });
const SOCIAL = () => ({ type: 'social', align: 'left' });
const ADDRESS = () => P('123 Main Street<br>Your City, 10001<br>hello@example.com');
const WORDS = 'A few lines about you and what you do. Replace these words with your own.';

// [key, category, name, [[block, desktop 'row/col/row/col', phone 'row/col/row/col'], ...]]
export const SECTION_TEMPLATES = [
  ...MORE_TEMPLATES,
  ['intro-heading-picture', 'Intro', 'Intro: Heading and picture', [[H1('Your heading here'), '3/2/6/13', '1/2/3/10'], [P(WORDS), '6/2/9/13', '3/2/6/10'], [BTN(), '9/2/11/8', '6/2/8/7'], [IMG(), '2/15/12/26', '9/2/17/10']]],
  ['intro-centered', 'Intro', 'Intro: Centered heading', [[H1('Your heading here'), '2/5/5/23', '1/2/4/10'], [P(WORDS), '5/7/7/21', '4/2/7/10'], [BTN(), '7/11/9/17', '7/3/9/9']]],
  ['intro-picture-above', 'Intro', 'Intro: Picture above heading', [[IMG(), '1/2/9/26', '1/2/7/10'], [H1('Your heading here'), '9/2/11/18', '7/2/9/10'], [P(WORDS), '11/2/13/18', '9/2/12/10']]],
  ['about-picture-text', 'About', 'About: Picture beside words', [[IMG(), '2/2/12/12', '1/2/9/10'], [H2('About us'), '2/14/4/25', '10/2/12/10'], [P(WORDS), '4/14/9/25', '12/2/17/10'], [BTN(), '9/14/11/20', '17/2/19/7']]],
  ['about-text-picture', 'About', 'About: Words beside picture', [[H2('About us'), '2/2/4/13', '1/2/3/10'], [P(WORDS), '4/2/9/13', '3/2/8/10'], [BTN(), '9/2/11/8', '8/2/10/7'], [IMG(), '2/15/12/26', '11/2/19/10']]],
  ['about-two-columns', 'About', 'About: Heading and two columns', [[H2('About us'), '2/2/4/26', '1/2/3/10'], [P(WORDS), '5/2/10/13', '4/2/9/10'], [P(WORDS), '5/15/10/26', '10/2/15/10']]],
  ['contact-form', 'Contact', 'Contact: Form beside address', [[H2('Contact us'), '2/2/4/12', '1/2/3/10'], [ADDRESS(), '4/2/8/12', '3/2/7/10'], [SOCIAL(), '8/2/10/8', '7/2/9/7'], [FORM(), '2/14/18/26', '10/2/26/10']]],
  ['contact-map', 'Contact', 'Contact: Map and address', [[MAP(), '2/2/14/15', '7/2/17/10'], [H2('Visit us'), '2/17/4/26', '1/2/3/10'], [ADDRESS(), '4/17/8/26', '3/2/7/10'], [BTN('Get directions'), '9/17/11/23', '18/2/20/8']]],
  ['contact-form-alone', 'Contact', 'Contact: Form alone', [[H2('Get in touch'), '2/7/4/21', '1/2/3/10'], [P('Send us a message and we will write back soon.'), '4/7/6/21', '3/2/5/10'], [FORM(), '6/7/22/21', '6/2/22/10']]],
  ['team-three', 'Team', 'Team: Three people', [[H2('Our team'), '2/2/4/26', '1/2/3/10'], [IMG(), '5/2/12/9', '4/2/10/10'], [P('Name, role'), '12/2/14/9', '10/2/12/10'], [IMG(), '5/10/12/18', '13/2/19/10'], [P('Name, role'), '12/10/14/18', '19/2/21/10'], [IMG(), '5/19/12/26', '22/2/28/10'], [P('Name, role'), '12/19/14/26', '28/2/30/10']]],
  ['team-two', 'Team', 'Team: Two people with words', [[IMG(), '2/2/10/8', '1/2/7/10'], [P(`Name, role. ${WORDS}`), '2/9/10/13', '7/2/11/10'], [IMG(), '2/15/10/21', '12/2/18/10'], [P(`Name, role. ${WORDS}`), '2/22/10/26', '18/2/22/10']]],
  ['team-list', 'Team', 'Team: Heading and list', [[H2('Our team'), '2/2/4/10', '1/2/3/10'], [P('Name, role<br>Name, role<br>Name, role<br>Name, role'), '2/12/8/26', '4/2/10/10']]],
  ['faqs-accordion', 'FAQs', 'FAQs: Accordion', [[H2('Questions'), '2/5/4/23', '1/2/3/10'], [ACC(), '5/5/13/23', '4/2/12/10']]],
  ['faqs-side', 'FAQs', 'FAQs: Heading beside accordion', [[H2('Questions'), '2/2/4/10', '1/2/3/10'], [P('Answers to what people ask us most.'), '4/2/7/10', '3/2/6/10'], [ACC(), '2/12/12/26', '7/2/15/10']]],
  ['faqs-button', 'FAQs', 'FAQs: Accordion and a button', [[H2('Questions'), '2/2/4/26', '1/2/3/10'], [ACC(), '5/2/13/26', '4/2/12/10'], [P('Still have a question?'), '14/2/16/14', '13/2/15/10'], [BTN('Contact us'), '14/20/16/26', '16/2/18/8']]],
  ...SHOWCASE_TEMPLATES,
];
const find = (key) => SECTION_TEMPLATES.find((t) => t[0] === key);
export const templateName = (key) => find(key)?.[2] ?? null;
export const hasTemplates = (cat) => SECTION_TEMPLATES.some((t) => t[1] === cat);

// The template as a new section: new ids from newId for it and each block, rows to its last block in each view. Null for an unknown key.
export function templateSection(key, newId) {
  const t = find(key);
  if (!t) return null;
  const area = (s) => s.split('/').map(Number);
  const blocks = t[3].map(([body, d, m], n) => {
    const at = body.type === 'image' ? 'center' : 'flex-start';
    return { id: `yui_tpl_${newId()}`, ...JSON.parse(JSON.stringify(body)), layout: {
      desktop: { area: area(d), z: n + 1, justify: at, align: at },
      mobile: { area: area(m), z: n + 1, justify: at, align: at },
    } };
  });
  const rows = (v) => Math.max(...blocks.map((b) => b.layout[v].area[2])) - 1;
  return { id: newId(), theme: '', height: 'medium', valign: 'middle', contentWidth: 'wide', halign: 'center', gap: 11, rows: { mobile: rows('mobile'), desktop: rows('desktop') }, blocks };
}

// A template's tile: its block map and its name; a press or Enter adds it. Also Add a Section's search hits (addsec-search.js).
export function templateTileHtml(key, name) {
  let n = 0;
  return `<button type="button" class="as-tile as-tile-wide as-tpl" data-as-template="${esc(key)}" aria-label="Add ${esc(name)}">${savedMapSvg(templateSection(key, () => `map-${n++}`))}<strong>${esc(name)}</strong></button>`;
}
// A category's tiles.
export function templateTilesHtml(cat, size) {
  const tiles = SECTION_TEMPLATES.filter((t) => t[1] === cat).map(([key, , name]) => templateTileHtml(key, name)).join('');
  return `<div class="as-templates"><div class="as-grid is-${size}">${tiles}</div></div>`;
}
