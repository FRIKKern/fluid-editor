// Section templates for Add a Section's Videos, Menus, Charts, Group Events and Donations (section-templates.js lists
// them first). Ours (O2): plain layouts of blocks we already draw, placeholder words, Video and Image blocks without
// media, and Menu and Chart stand-ins. Desktop areas in columns 2 to 26, phone areas in columns 2 to 10, stacked. No
// imports, so section-templates.js can read this list while it loads.
const text = (tag, words) => ({ type: 'text', html: `<${tag} style="white-space:pre-wrap;" data-rte-preserve-empty="true">${words}</${tag}>` });
const H2 = (w) => text('h2', w), H3 = (w) => text('h3', w), P = (w) => text('p', w);
const IMG = () => ({ type: 'image', alt: '', empty: true, mode: 'fit' });
const BTN = (label = 'Learn more') => ({ type: 'button', label });
const VIDEO = () => ({ type: 'video' });
// As Add Block's stand-ins: a Menu draws its own phone height (render.js reads it by label; 980.7 at 8 phone columns),
// and a Chart's content follows its width, a Bar Chart until its dialog says otherwise.
const MENU = () => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Menu', phoneHeight: 980.7 });
const CHART = () => ({ type: 'shape', fill: '#d9d4ca', radius: '0', label: 'Chart', standin: 'chart' });
const WORDS = 'A few lines about this and why it matters. Replace these words with your own.';

const COLS = [[2, 9], [10, 18], [19, 26]];
// Group Events' list: three rows of a date, a title and a button; on phones one event after another.
const threeEvents = [0, 1, 2].flatMap((i) => {
  const r = 5 + 3 * i, m = 4 + 7 * i;
  return [[P('Saturday, 1 June, 7 pm'), `${r}/2/${r + 2}/9`, `${m}/2/${m + 2}/10`], [H3('Event name'), `${r}/10/${r + 2}/19`, `${m + 2}/2/${m + 4}/10`], [BTN('Sign up'), `${r}/20/${r + 2}/26`, `${m + 4}/2/${m + 6}/7`]];
});
// Donations' three amounts: a button and a line of words in each column.
const threeAmounts = [['$25', 'Buys supplies for a week.'], ['$50', 'Keeps the doors open for a day.'], ['$100', 'Funds a whole project.']].flatMap(([amount, line], i) => {
  const [c0, c1] = COLS[i], m = 4 + 5 * i;
  return [[BTN(amount), `5/${c0}/7/${c0 + 6}`, `${m}/2/${m + 2}/7`], [P(line), `7/${c0}/9/${c1}`, `${m + 2}/2/${m + 4}/10`]];
});

// [key, category, name, [[block, desktop 'row/col/row/col', phone 'row/col/row/col'], ...]], as SECTION_TEMPLATES.
export const MORE_TEMPLATES = [
  ['videos-wide', 'Videos', 'Videos: Wide video and heading', [[H2('Watch'), '2/2/4/26', '1/2/3/10'], [VIDEO(), '5/2/17/26', '4/2/10/10']]],
  ['videos-two', 'Videos', 'Videos: Two side by side', [[VIDEO(), '2/2/10/13', '1/2/7/10'], [P('A caption for this video.'), '10/2/12/13', '7/2/9/10'], [VIDEO(), '2/15/10/26', '10/2/16/10'], [P('A caption for this video.'), '10/15/12/26', '16/2/18/10']]],
  ['menus-heading', 'Menus', 'Menus: Heading and menu', [[H2('Our menu'), '2/2/4/26', '1/2/3/10'], [MENU(), '5/2/33/26', '4/2/40/10']]],
  ['menus-picture', 'Menus', 'Menus: Picture beside menu', [[IMG(), '2/2/14/12', '1/2/9/10'], [MENU(), '2/14/30/26', '10/2/46/10']]],
  ['charts-words', 'Charts', 'Charts: Words beside a chart', [[H2('Our numbers'), '2/2/4/12', '1/2/3/10'], [P(WORDS), '4/2/9/12', '3/2/7/10'], [CHART(), '2/14/14/26', '8/2/16/10']]],
  ['charts-two', 'Charts', 'Charts: Two side by side', [[CHART(), '2/2/12/13', '1/2/9/10'], [CHART(), '2/15/12/26', '10/2/18/10']]],
  ['events-one', 'Group Events', 'Group Events: One event', [[H2('Event name'), '2/2/4/13', '1/2/3/10'], [P('Saturday, 1 June, 7 pm<br>The Hall, 123 Main Street'), '4/2/7/13', '3/2/6/10'], [P(WORDS), '7/2/10/13', '6/2/9/10'], [BTN('Sign up'), '10/2/12/8', '9/2/11/7'], [IMG(), '2/15/13/26', '12/2/20/10']]],
  ['events-list', 'Group Events', 'Group Events: Three events', [[H2('Upcoming events'), '2/2/4/26', '1/2/3/10'], ...threeEvents]],
  ['donations-picture', 'Donations', 'Donations: Words over a picture', [[H2('Support our work'), '2/5/4/23', '1/2/3/10'], [P(WORDS), '4/5/7/23', '3/2/6/10'], [BTN('Donate'), '7/11/9/17', '6/2/8/7'], [IMG(), '10/2/20/26', '9/2/16/10']]],
  ['donations-amounts', 'Donations', 'Donations: Three amounts', [[H2('Give'), '2/2/4/26', '1/2/3/10'], ...threeAmounts]],
];
