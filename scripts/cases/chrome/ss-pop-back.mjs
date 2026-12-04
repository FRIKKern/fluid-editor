// scripts/cases/chrome/ss-pop-back.mjs: Escape from a Site Styles popover (font list, row color) gives the focus back to
// its row (ss-pop-back.js): from inside the popover or the page body; not from elsewhere; not to an opener that is gone.
import { popBack } from '../../../app/src/ss-pop-back.js';

export default ({ errors }) => {
  const node = (name) => ({ name, isConnected: true, focused: 0, focus() { this.focused++; } });
  const body = node('body'), inside = node('a font option'), elsewhere = node('the canvas');
  const pop = { contains: (n) => n === inside };
  const want = (what, args, moved) => {
    const opener = args.opener;
    const got = popBack({ pop, body, ...args });
    if (got !== moved || (opener && opener.focused !== (moved ? 1 : 0))) errors.push(`popBack ${what}: want ${moved ? 'the focus on the row' : 'the focus left alone'}, got ${got}, row focused ${opener?.focused ?? 0} times`);
  };
  want('from inside the popover', { active: inside, opener: node('Headings font row') }, true);
  want('from the page body', { active: body, opener: node('Headings font row') }, true);
  want('from elsewhere', { active: elsewhere, opener: node('Headings font row') }, false);
  want('with no focus at all', { active: null, opener: node('Headings font row') }, false);
  want('with the opener gone from the page', { active: inside, opener: { ...node('old row'), isConnected: false } }, false);
  want('with no opener', { active: inside, opener: null }, false);
};
