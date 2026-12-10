// Section templates for Add a Section's Images, Portfolio, Testimonials and Services (section-templates.js lists them
// after Introduce's). Ours (O2): plain layouts of blocks we already draw, placeholder words, Image blocks without
// pictures and Quote blocks. Desktop areas in columns 2 to 26, phone areas in columns 2 to 10, stacked. No imports, so
// section-templates.js can read this list while it loads.
const text = (tag, words) => ({ type: 'text', html: `<${tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${words}</${tag}>` });
const H2 = (w) => text('h2', w), H3 = (w) => text('h3', w), P = (w) => text('p', w);
const IMG = () => ({ type: 'image', alt: '', empty: true, mode: 'fit' });
const BTN = (label = 'Learn more') => ({ type: 'button', label });
const QUOTE = (source = 'Customer name', quote = 'A few words from someone you worked with, about what it was like.') => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Quote', standin: 'quote', quote, source });
const WORDS = 'A few lines about this project and what went into it. Replace these words with your own.';

// The three-up layouts split the 24 desktop columns into exact thirds, 8 columns each, starting at lines 2, 10 and 18:
// the 8-column rhythm of the oracle's own three-up layouts (parity/findings/CAP-VIEWLAYOUTS.json, h1p2i3b2: pictures
// 2/10, 10/18 and 18/26, words and buttons 7 of each 8, phone buttons 2/10). Every column is as wide as the others, the
// gaps are equal, and each column's blocks share its left edge.
const THIRDS = [2, 10, 18];
// Portfolio's six pictures with titles: two rows of three on desktop, each picture filling its third, so the gaps are the
// section's column gap and the grid spans the content width; each title 7 of the 8 columns, so two never touch. One
// picture and its title after another on phones.
const sixWorks = [0, 1, 2, 3, 4, 5].flatMap((i) => {
  const c = THIRDS[i % 3], r = i < 3 ? 5 : 14, m = 4 + 8 * i;
  return [[IMG(), `${r}/${c}/${r + 6}/${c + 8}`, `${m}/2/${m + 6}/10`], [P('Project title'), `${r + 6}/${c}/${r + 8}/${c + 7}`, `${m + 6}/2/${m + 8}/10`]];
});
// Services' three columns: heading, words and a button each, the words 7 of the third's 8 columns and the button 6, so one
// column of air stays between columns. On phones each service is stacked, its button 7 of the 8 columns (the label fits
// on one line down to a 320 px window), and three empty rows part one service from the next, more than within one.
const threeServices = THIRDS.flatMap((c, i) => {
  const m = 1 + 9 * i;
  return [[H3('Service name'), `2/${c}/4/${c + 7}`, `${m}/2/${m + 2}/10`], [P('What this service is and who it is for.'), `4/${c}/7/${c + 7}`, `${m + 2}/2/${m + 4}/10`], [BTN(), `7/${c}/9/${c + 6}`, `${m + 4}/2/${m + 6}/9`]];
});

// [key, category, name, [[block, desktop 'row/col/row/col', phone 'row/col/row/col'], ...]], as SECTION_TEMPLATES.
export const SHOWCASE_TEMPLATES = [
  ['images-three', 'Images', 'Images: Three in a row', [[IMG(), '2/2/10/9', '1/2/7/10'], [IMG(), '2/10/10/18', '7/2/13/10'], [IMG(), '2/19/10/26', '13/2/19/10']]],
  ['images-wide-caption', 'Images', 'Images: Wide picture and caption', [[IMG(), '2/2/14/26', '1/2/7/10'], [P('A caption for this picture.'), '14/2/16/18', '7/2/9/10']]],
  ['images-grid', 'Images', 'Images: Two by two', [[IMG(), '2/2/9/13', '1/2/7/10'], [IMG(), '2/15/9/26', '7/2/13/10'], [IMG(), '10/2/17/13', '13/2/19/10'], [IMG(), '10/15/17/26', '19/2/25/10']]],
  ['portfolio-grid', 'Portfolio', 'Portfolio: Six projects', [[H2('Our work'), '2/2/4/26', '1/2/3/10'], ...sixWorks]],
  ['portfolio-project', 'Portfolio', 'Portfolio: Picture beside a project', [[IMG(), '2/2/14/15', '1/2/9/10'], [H2('Project name'), '2/17/4/26', '9/2/11/10'], [P(WORDS), '4/17/10/26', '11/2/16/10'], [BTN('View project'), '10/17/12/23', '16/2/18/8']]],
  ['testimonials-three', 'Testimonials', 'Testimonials: Three quotes', [[H2('What people say'), '2/2/4/26', '1/2/3/10'], [QUOTE(), '5/2/12/9', '4/2/10/10'], [QUOTE(), '5/10/12/18', '10/2/16/10'], [QUOTE(), '5/19/12/26', '16/2/22/10']]],
  ['testimonials-large', 'Testimonials', 'Testimonials: One large quote', [[QUOTE(), '2/5/12/23', '1/2/9/10']]],
  ['testimonials-picture', 'Testimonials', 'Testimonials: Quotes beside a picture', [[IMG(), '2/2/14/12', '1/2/9/10'], [QUOTE(), '2/14/8/26', '9/2/15/10'], [QUOTE(), '8/14/14/26', '15/2/21/10']]],
  ['services-columns', 'Services', 'Services: Three columns', threeServices],
  ['services-prices', 'Services', 'Services: List with prices', [[H2('Services'), '2/5/4/23', '1/2/3/10'], [P('Service one, $40<br>Service two, $60<br>Service three, $80<br>Service four, $100'), '5/5/12/23', '4/2/11/10'], [BTN('Book now'), '12/5/14/11', '12/2/14/8']]],
  ['services-picture', 'Services', 'Services: Picture beside a list', [[IMG(), '2/2/14/12', '1/2/9/10'], [H2('What we offer'), '2/14/4/26', '9/2/11/10'], [P('First service<br>Second service<br>Third service<br>Fourth service'), '4/14/10/26', '11/2/17/10'], [BTN('Book now'), '10/14/12/20', '17/2/19/7']]],
];
