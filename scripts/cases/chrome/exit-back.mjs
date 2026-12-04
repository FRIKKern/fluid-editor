// scripts/cases/chrome/exit-back.mjs: closing the unsaved-changes question gives the focus back to its opener
// (exit-back.js): Exit, the Pages button for a Pages pick, the canvas for a Preview link; an opener gone gives Exit.
import { exitBack } from '../../../app/src/exit-back.js';

export default ({ errors }) => {
  const want = (args, name) => { const got = exitBack(args); if (got !== name) errors.push(`exitBack(${JSON.stringify({ via: args.via })}${args.has ? ' with the opener gone' : ''}): want ${name}, got ${got}`); };
  want({ via: 'exit' }, 'exit');
  want({ via: 'pages' }, 'pages-toggle');
  want({ via: 'preview' }, 'preview-host');
  want({ via: 'pages', has: () => false }, 'exit');
  want({ via: 'preview', has: () => false }, 'exit');
  want({ via: 'nowhere' }, 'exit');
};
