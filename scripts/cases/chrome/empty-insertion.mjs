// T14. The real menu must keep both halves of the blank-section landing rule.
// A section whose only blocks are hidden on desktop (phone only) is blank there too.
import { pick } from './block-insertion.mjs';

const phoneOnly = () => ({ id: 'phone-only', type: 'text', layout: {
  desktop: { area: [1, 2, 3, 10], z: 1, hidden: true }, mobile: { area: [1, 2, 3, 10], z: 1 } } });

export default ({ errors }) => {
  const rect = (top, height) => ({ getBoundingClientRect: () => ({ top, height, bottom: top + height }) });
  for (const [what, blocks] of [['Blank section', () => []], ['Phone-only section', () => [phoneOnly()]]]) for (const above of [100, 400]) {
    const section = { id: 's', blocks: blocks(), rows: { desktop: 8, mobile: 8 } };
    const scrolls = [];
    const canvas = {
      sectionEl: () => rect(-above, 624), feEl: () => ({}), measure: () => ({ pitch: 41.1 }),
      blockEl: () => rect(153 - above, 71),
      win: { innerHeight: 945, scrollBy: ({ top }) => scrolls.push(top) },
    };
    const { added, steps, focused } = pick(section, 'Text', null, { canvas });
    const area = added.layout.desktop.area.join('/');
    if (steps.length !== 1 || focused !== 1) errors.push(`${what} needs one undo and focus on the new Text`);
    if (above === 100 && (area !== '3/2/5/10' || scrolls.length)) errors.push(`${what} should keep row 3 without scrolling, got ${area}`);
    // CAP-T14BACK, Text s1 above 400. At scroll 1068 the new Text starts at -247.
    if (above === 400 && (area !== '1/2/3/10' || scrolls.length !== 1 || 1068 + scrolls[0] !== 384))
      errors.push(`${what}: past the last row, center the first Text at frame scroll 384, got ${1068 + (scrolls[0] ?? 0)}`);
  }
};
