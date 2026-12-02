// Section templates for Add a Section's Videos, Menus, Charts, Group Events and Donations (section-templates.js lists them
// first). Ours (O2): plain layouts of blocks we already draw, placeholder words, Video and Image blocks without media,
// and the Menu and Chart stand-ins Add Block makes. Desktop areas in columns 2 to 26, phone areas in columns 2 to 10,
// stacked. No imports, so section-templates.js can read this list while it loads.
const text = (tag, words) => ({ type: 'text', html: `<${tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${words}</${tag}>` });
const H2 = (w) => text('h2', w), H3 = (w) => text('h3', w), P = (w) => text('p', w);
const IMG = () => ({ type: 'image', alt: '', empty: true, mode: 'fit' });
const VIDEO = () => ({ type: 'video' });
const BTN = (label = 'Learn more') => ({ type: 'button', label });
const STANDIN = (label, more = {}) => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label, ...more });
const MENU = () => STANDIN('Menu');
const CHART = () => STANDIN('Chart', { standin: 'chart' }); // a Bar Chart until its dialog says otherwise
const WORDS = 'A few lines about this. Replace these words with your own.';
const COLS = [[2, 9], [10, 18], [19, 26]];

// Group Events' list: three rows of a date, a title and a button; on phones one event after another.
const threeEvents = ['June 6', 'June 13', 'June 20'].flatMap((date, i) => {
  const r = 5 + 3 * i, m = 4 + 7 * i;
  return [[P(date), `${r}/2/${r + 2}/7`, `${m}/2/${m + 2}/10`], [H3('Event name'), `${r}/8/${r + 2}/19`, `${m + 2}/2/${m + 4}/10`], [BTN('Sign up'), `${r}/20/${r + 2}/26`, `${m + 4}/2/${m + 6}/7`]];
});
// Donations' three amounts: a button and a line of words in each column.
const threeAmounts = ['$25', '$50', '$100'].flatMap((amount, i) => {
  const [c0, c1] = COLS[i], m = 4 + 6 * i;
  return [[BTN(amount), `5/${c0}/7/${c0 + 6}`, `${m}/2/${m + 2}/7`], [P('What this gift makes possible.'), `7/${c0}/10/${c1}`, `${m + 2}/2/${m + 5}/10`]];
});

// [key, category, name, [[block, desktop 'row/col/row/col', phone 'row/col/row/col'], ...]], as SECTION_TEMPLATES.
export const MORE_TEMPLATES = [
  ['videos-wide', 'Videos', 'Videos: One wide video', [[H2('Watch'), '2/2/4/26', '1/2/3/10'], [VIDEO(), '5/2/17/26', '4/2/10/10']]],
  ['videos-two', 'Videos', 'Videos: Two side by side', [[VIDEO(), '2/2/10/13', '1/2/6/10'], [P('A caption for this video.'), '10/2/12/13', '6/2/8/10'], [VIDEO(), '2/15/10/26', '9/2/14/10'], [P('A caption for this video.'), '10/15/12/26', '14/2/16/10']]],
  ['menus-heading', 'Menus', 'Menus: Heading and menu', [[H2('Our menu'), '2/5/4/23', '1/2/3/10'], [MENU(), '5/5/33/23', '4/2/32/10']]],
  ['menus-picture', 'Menus', 'Menus: Picture beside a menu', [[IMG(), '2/2/16/12', '1/2/9/10'], [MENU(), '2/14/30/26', '10/2/38/10']]],
  ['charts-words', 'Charts', 'Charts: Words beside a chart', [[H2('Our numbers'), '2/2/4/12', '1/2/3/10'], [P(WORDS), '4/2/9/12', '3/2/8/10'], [CHART(), '2/14/12/26', '9/2/17/10']]],
  ['charts-two', 'Charts', 'Charts: Two side by side', [[H2('Our numbers'), '2/2/4/26', '1/2/3/10'], [CHART(), '5/2/15/13', '4/2/12/10'], [CHART(), '5/15/15/26', '13/2/21/10']]],
  ['events-one', 'Group Events', 'Group Events: One event', [[IMG(), '2/2/14/13', '1/2/9/10'], [H2('Event name'), '2/15/4/26', '10/2/12/10'], [P('Saturday, June 6, 7 pm<br>Community Hall, 123 Main Street'), '4/15/8/26', '12/2/16/10'], [BTN('Sign up'), '9/15/11/21', '17/2/19/7']]],
  ['events-list', 'Group Events', 'Group Events: List of three', [[H2('Upcoming events'), '2/2/4/26', '1/2/3/10'], ...threeEvents]],
  ['donations-picture', 'Donations', 'Donations: Donate over a picture', [[H2('Support our work'), '2/5/4/23', '1/2/3/10'], [P(WORDS), '4/5/7/23', '3/2/6/10'], [BTN('Donate'), '7/11/9/17', '6/2/8/7'], [IMG(), '10/2/20/26', '9/2/15/10']]],
  ['donations-amounts', 'Donations', 'Donations: Three amounts', [[H2('Give'), '2/2/4/26', '1/2/3/10'], ...threeAmounts]],
];
