// Section templates for Add a Section's Videos, Menus, Charts, Group Events and Donations (section-templates.js lists
// them first). Ours (O2): plain layouts of blocks we already draw, placeholder words, Video and Image blocks without
// media, and the Menu, Chart and Donation stand-ins Add Block makes. Desktop areas in columns 2 to 26, phone areas in
// columns 2 to 10, stacked. No imports, so section-templates.js can read this list while it loads.
const text = (tag, words) => ({ type: 'text', html: `<${tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${words}</${tag}>` });
const H2 = (w) => text('h2', w), H3 = (w) => text('h3', w), P = (w) => text('p', w);
const IMG = () => ({ type: 'image', alt: '', empty: true, mode: 'fit' });
const VIDEO = () => ({ type: 'video' });
const BTN = (label = 'Learn more') => ({ type: 'button', label });
const MENU = () => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu' });
const CHART = () => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Chart', standin: 'chart' });
const WORDS = 'A few lines about this and why it matters. Replace these words with your own.';
const COLS = [[2, 9], [10, 18], [19, 26]];

// Group Events' list: each event a date, a title and a button in one desktop row; one after another on phones.
const threeEvents = [0, 1, 2].flatMap((i) => {
  const r = 5 + 3 * i, m = 4 + 7 * i;
  return [[P(`June ${i + 1}, 7pm`), `${r}/2/${r + 2}/8`, `${m}/2/${m + 2}/10`], [H3('Event name'), `${r}/9/${r + 2}/20`, `${m + 2}/2/${m + 4}/10`], [BTN('Sign up'), `${r}/21/${r + 2}/26`, `${m + 4}/2/${m + 6}/8`]];
});
// Donations' three amounts: a button and a line of words in each column.
const threeAmounts = ['$25', '$50', '$100'].flatMap((amount, i) => {
  const [c0, c1] = COLS[i], m = 4 + 6 * i;
  return [[BTN(amount), `5/${c0}/7/${c0 + 6}`, `${m}/2/${m + 2}/8`], [P('What this gift makes possible.'), `7/${c0}/10/${c1}`, `${m + 2}/2/${m + 5}/10`]];
});

// [key, category, name, [[block, desktop 'row/col/row/col', phone 'row/col/row/col'], ...]], as SECTION_TEMPLATES.
export const MORE_TEMPLATES = [
  ['videos-wide', 'Videos', 'Videos: Wide video and heading', [[H2('Watch'), '2/2/4/26', '1/2/3/10'], [VIDEO(), '5/2/17/26', '4/2/10/10']]],
  ['videos-two', 'Videos', 'Videos: Two with captions', [[VIDEO(), '2/2/10/13', '1/2/7/10'], [P('A caption for this video.'), '10/2/12/13', '7/2/9/10'], [VIDEO(), '2/15/10/26', '10/2/16/10'], [P('A caption for this video.'), '10/15/12/26', '16/2/18/10']]],
  ['menus-heading', 'Menus', 'Menus: Heading and menu', [[H2('Menu'), '2/5/4/23', '1/2/3/10'], [MENU(), '5/5/25/23', '4/2/24/10']]],
  ['menus-picture', 'Menus', 'Menus: Picture beside a menu', [[IMG(), '2/2/16/12', '1/2/9/10'], [MENU(), '2/14/22/26', '10/2/30/10']]],
  ['charts-words', 'Charts', 'Charts: Words beside a chart', [[H2('The numbers'), '2/2/4/12', '1/2/3/10'], [P(WORDS), '4/2/10/12', '3/2/8/10'], [CHART(), '2/14/12/26', '9/2/17/10']]],
  ['charts-two', 'Charts', 'Charts: Two side by side', [[CHART(), '2/2/12/13', '1/2/9/10'], [CHART(), '2/15/12/26', '10/2/18/10']]],
  ['events-one', 'Group Events', 'Group Events: One event', [[IMG(), '2/2/14/13', '1/2/9/10'], [H2('Event name'), '2/15/4/26', '10/2/12/10'], [P('Saturday, June 1, 7pm<br>Place name, Your City'), '4/15/8/26', '12/2/16/10'], [BTN('Sign up'), '9/15/11/21', '17/2/19/8']]],
  ['events-list', 'Group Events', 'Group Events: List of three', [[H2('Upcoming events'), '2/2/4/26', '1/2/3/10'], ...threeEvents]],
  ['donations-picture', 'Donations', 'Donations: Donate over a picture', [[H2('Support our work'), '2/5/4/23', '1/2/3/10'], [P(WORDS), '4/5/7/23', '3/2/7/10'], [BTN('Donate'), '7/11/9/17', '7/3/9/9'], [IMG(), '10/2/20/26', '10/2/17/10']]],
  ['donations-amounts', 'Donations', 'Donations: Three amounts', [[H2('Give'), '2/2/4/26', '1/2/3/10'], ...threeAmounts]],
];
