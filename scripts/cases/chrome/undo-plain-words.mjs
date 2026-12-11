// scripts/cases/chrome/undo-plain-words.mjs: Undo and Redo name every kind of step in the author's words (step-words.js,
// step-where.js): no block or section id, no Site Styles key, a section by its name, first words or place, one 'in …' at most.
import { stepWords } from '../../../app/src/step-words.js';
import { stepSections, placeWords } from '../../../app/src/step-where.js';
import { demoModel } from '../../../app/src/demo.js';

const lay = { desktop: { area: [1, 1, 3, 3] } };
const page = { sections: [
  { id: 'sec-story', name: 'Our story', blocks: [{ id: 'blk-t', type: 'text', html: '<p>Hello there friends</p>', layout: lay }, { id: 'blk-i', type: 'image', layout: lay }] },
  { id: 'sec-empty', blocks: [{ id: 'blk-img', type: 'image', layout: lay }, { id: 'blk-btn', type: 'button', layout: lay }] },
  { id: 'sec-plans', blocks: [{ id: 'blk-p', type: 'text', html: '<p>Plans and prices</p>', layout: lay }] },
] };
// As the editor shows it (editor.js showStepsAs): the words, then where, with the third section in view.
const shown = (label) => `${stepWords(label, page)}${placeWords(stepSections(label, page), page, 'sec-plans')}`;

export default ({ errors }) => {
  for (const [label, want] of [
    // Blocks: moved, resized, placed, by keyboard, layered, pinned, split, joined, hidden.
    ['Moved blk-img to 1/1/3/3', 'Moved the Image in the second section'],
    ['Keyboard resized blk-t to 1/1/3/4', 'Resized the Text "Hello there friends" in Our story'],
    ['Keyboard moved 2 blocks to 1/1/3/3', 'Moved 2 blocks'],
    ['Placed blk-btn at 2/2/4/4', 'Placed the Button in the second section'],
    ['Placed 2 blocks at 2/2/4/4', 'Placed 2 blocks'],
    ['Moved blk-p by keyboard', 'Moved the Text "Plans and prices"'],
    ['Moved 3 blocks by keyboard', 'Moved 3 blocks'],
    ['Moved blk-img to another section', 'Moved the Image to another section'],
    ['Moved blk-i into a stack', 'Moved the Image into a stack in Our story'],
    ['Resized blk-img in its stack', 'Resized the Image in its stack'],
    ['Moved blk-btn forward', 'Moved the Button forward in the second section'],
    ['Moved blk-btn front', 'Brought the Button to the front in the second section'],
    ['Moved blk-btn back', 'Sent the Button to the back in the second section'],
    ['Edited text in blk-p', 'Edited the Text "Plans and prices"'],
    ['Pinned blk-i', 'Pinned the Image in Our story'],
    ['Split blk-t into blk-new', 'Split the Text "Hello there friends" into two texts in Our story'],
    ['Joined 2 texts into blk-t', 'Joined 2 texts into the Text "Hello there friends" in Our story'],
    ['Hid blk-img on mobile', 'Hid the Image on mobile in the second section'],
    ['Showed blk-img on desktop', 'Showed the Image on desktop in the second section'],
    ['Gap set on blk-btn', 'Changed the gap of the Button in the second section'],
    ['padding on blk-btn', 'Padding on the Button in the second section'],
    ['focal point on blk-i', 'Focal point on the Image in Our story'],
    // Adding to a section: its name, else its first words, else its place; never its id, one 'in …' at most.
    ['Added Text to sec-story', 'Added Text to the section "Our story"'],
    ['Added Image to sec-empty', 'Added Image to the second section'],
    ['Added Button to sec-plans', 'Added Button to the section "Plans and prices"'],
    // Sections.
    ['Moved section sec-empty', 'Moved the second section'],
    ['Move Section Up sec-story', 'Moved the section "Our story" up'],
    ['Renamed section sec-story', 'Named the section "Our story"'],
    ['Cut section sec-gone', 'Cut a section'],
    ['Pasted section sec-empty', 'Pasted the second section'],
    ['Duplicate Section sec-plans', 'Duplicated the section "Plans and prices"'],
    ['Remove Section sec-gone', 'Removed a section'],
    ['Reverted sec-story to the last Save', 'Reverted the section "Our story" to the last Save'],
    ['Rows of sec-empty: 14', 'Set the rows of the second section to 14'],
    ['Rows of sec-empty:', 'Changed the rows of the second section'],
    ['Moved sec-gone to another page', 'Moved a section to another page'],
    ['Showed every block of sec-story on mobile', 'Showed every block of the section "Our story" on mobile'],
    ['Section sec-story hidden set to true', 'Hid the section "Our story"'],
    ['Section sec-empty customHeight set to 40', 'Changed the section\'s height in the second section'],
    ['Section sec-story color changed', 'Changed the section\'s color in Our story'],
    ['Section sec-story background image set', 'Changed the section\'s background in Our story'],
    ['Section sec-story anchor set to about', 'Changed the section\'s anchor in Our story'],
    // Site Styles: a key by the row that sets it.
    ['Site Styles: darkMode.follow Follow visitor', 'Turned on Follow visitor for Dark Mode'],
    ['Site Styles: darkMode.follow Off', 'Turned off Dark Mode'],
    ['Site Styles: darkMode.map.Light 1 Dark 2', 'Set the dark theme for Light 1 to Dark 2'],
    ['Site Styles: type.h.lh 1.4', 'Set Headings Line Height to 1.4'],
    ['Site Styles: focus.color #ff0000', 'Set Focus Ring Color to #ff0000'],
    ['Site Styles: space.margin 4', 'Set Spacing Site Margin to 4'],
    ['Site Styles: h font Inter', 'Set the Heading Font to Inter'],
    ['Site Styles: Base Size', 'Site Styles: Base Size'],
  ]) {
    const got = shown(label);
    if (got !== want) errors.push(`undo words ${JSON.stringify(label)}: want ${JSON.stringify(want)}, got ${JSON.stringify(got)}`);
    if (/\b(?:sec|blk)-\w+|\b[a-z]+[A-Z]?\w*\.[a-z]\w*\b/.test(got)) errors.push(`undo words ${JSON.stringify(label)} show an id or key: ${got}`);
    if ((got.match(/ in /g) || []).length > 1) errors.push(`undo words ${JSON.stringify(label)} say 'in' twice: ${got}`);
  }
  // A section by its first block's words, as the Sections list names it (section-outline.js), never run on into the next
  // block: the demo's first section is 'How Fluid Engine works' in Undo too, not 'How Fluid Engine works Each'.
  const demo = demoModel(), other = demo.sections[1].id;
  for (const [i, want] of [[0, 'How Fluid Engine works'], [3, 'Text pushes rows down'], [5, 'Move and resize'], [6, 'A separate phone layout']]) {
    const s = demo.sections[i], got = `${stepWords(`Section ${s.id} color changed`, demo)}${placeWords([s.id], demo, other)}`;
    if (got !== `Changed the section's color in ${want}`) errors.push(`undo words, the demo's section ${i + 1}: want "in ${want}", got ${JSON.stringify(got)}`);
  }
  const two = { sections: [
    { id: 'sec-a', blocks: [{ id: 'blk-h', type: 'text', html: '<h2>Our team</h2>', layout: lay }, { id: 'blk-b', type: 'text', html: '<p>Each of us</p>', layout: lay }] },
    { id: 'sec-b', blocks: [{ id: 'blk-c', type: 'text', html: '<p>Contact</p>', layout: lay }] },
  ] };
  const got = `${stepWords('Moved blk-b to 1/1/3/3', two)}${placeWords(stepSections('Moved blk-b to 1/1/3/3', two), two, 'sec-b')}`;
  if (got !== 'Moved the Text "Each of us" in Our team') errors.push(`undo words, a heading over a paragraph: want "in Our team", got ${JSON.stringify(got)}`);
};
