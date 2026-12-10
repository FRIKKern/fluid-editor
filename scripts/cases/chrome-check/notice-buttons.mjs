import { BASE } from '../../lib/base.mjs';

export default ({ S, evalJs, goto, waitFor, viewport, cleanStart, add }) => {
  const url = `${BASE}/index.html?replay`;
  const actions = (selector) => evalJs(S, `Array.from(document.querySelectorAll('${selector} button'), (button) => ({
    label: button.textContent,
    styled: button.classList.contains('btn'),
    primary: button.classList.contains('btn-primary'),
  }))`);
  const check = (name, selector, primary, secondary) => {
    const buttons = actions(selector);
    add(name, buttons.length === 2
      && buttons[0].label === primary && buttons[0].styled && buttons[0].primary
      && buttons[1].label === secondary && buttons[1].styled && !buttons[1].primary, JSON.stringify(buttons));
  };

  viewport(S, 1440, 900);
  cleanStart(S, BASE);
  evalJs(S, `(() => {
    const model = { ...fe.model, title: 'Unsaved draft' };
    localStorage.setItem('fluid-editor:model:v2:draft', JSON.stringify({ model, at: Date.now() }));
    return true;
  })()`);
  goto(S, url);
  waitFor(S, '!!document.querySelector(".draft-bar")', 20);
  check('Draft recovery styles Restore as primary and Discard as secondary', '.draft-bar', 'Restore', 'Discard');
  evalJs(S, 'document.querySelector(".draft-bar button:last-child").click(); true');

  cleanStart(S, BASE);
  goto(S, url);
  waitFor(S, '!!window.fe', 20);
  evalJs(S, `(() => {
    document.getElementById('preview').click();
    document.getElementById('site-frame').contentDocument.querySelector('#header a[href="/about"]').click();
    return true;
  })()`);
  waitFor(S, '!!document.querySelector(".preview-link-note")', 20);
  check('Preview page link styles Open as primary and Stay as secondary', '.preview-link-note', 'Open', 'Stay');
  viewport(S, 1600, 1000);
};
