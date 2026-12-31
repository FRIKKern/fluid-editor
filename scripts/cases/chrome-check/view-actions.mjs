// Find an action can run View commands with the popover closed. Site Styles still hides Show hidden blocks.
import { BASE } from '../../lib/base.mjs';

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add }) => {
  viewport(S, 1600, 1000);
  cleanStart(S, BASE);
  const clearHidden = () => evalJs(S, `(() => { sessionStorage.removeItem('fe-show-hidden'); return 1; })()`);
  clearHidden();
  goto(S, `${BASE}/index.html`);
  waitFor(S, '(() => !!window.fe)()', 20);
  const read = () => evalJs(S, `(() => {
    const get = (id) => document.getElementById(id);
    const action = document.querySelector('.af-box:not([hidden]) [aria-selected="true"]');
    return JSON.stringify({ viewClosed: get('view-pop').hidden, notesOpen: !get('notes-list').hidden,
      hiddenOn: get('hidden-toggle').getAttribute('aria-checked') === 'true',
      action: action?.querySelector('.af-name').textContent, disabled: action?.getAttribute('aria-disabled') === 'true' });
  })()`);
  const find = (query) => {
    browser(S, 'press', 'Meta+k');
    browser(S, 'fill', '.af-input', query);
  };

  const start = read();
  find('notes');
  browser(S, 'press', 'Enter');
  const notes = read();
  browser(S, 'press', 'Escape');
  // The Notes button is in the closed View menu and cannot take the focus back: the hidden list's own switch keeps it
  // until the next frame, and Cmd+K in a field is the Link key.
  waitFor(S, `!document.activeElement?.closest('#notes-list')`, 5);
  find('hidden');
  browser(S, 'press', 'Enter');
  const hidden = read();
  browser(S, 'click', '#site-styles-toggle');
  await pause(200);
  find('hidden');
  const styles = read();
  browser(S, 'press', 'Escape');
  clearHidden();

  add('Cmd+K with View closed: Notes opens the list and Show hidden blocks turns on, except in Site Styles',
    [start, notes, hidden, styles].every((state) => state.viewClosed) && !start.notesOpen && !start.hiddenOn
      && notes.notesOpen && !hidden.notesOpen && hidden.hiddenOn && styles.action === 'Show hidden blocks' && styles.disabled,
    JSON.stringify({ start, notes, hidden, styles }));
};
