// Where the focus goes when the unsaved-changes question closes without leaving (Escape, a press on the overlay,
// Save): back to what opened it. Exit opens it from the bar, a Pages menu pick from the Pages button, a link pressed
// in Preview from the canvas that holds it. An opener that is gone (has(name) false) gives the focus to Exit.
const OPENERS = { exit: 'exit', pages: 'pages-toggle', preview: 'preview-host' };

export function exitBack({ via = 'exit', has = () => true } = {}) {
  const name = OPENERS[via];
  return name && has(name) ? name : 'exit';
}
