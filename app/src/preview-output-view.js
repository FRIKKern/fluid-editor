// Email and Terminal are reading views. Keep the device canvas mounted at its own width
// and scroll position so closing Preview can give back the edit and its selection.
import { emailHtml, terminalText } from './preview-outputs.js';
import { loadedPictures } from './mail-pictures.js';
import { escapeHtml } from './render.js';

// Box characters travel with copied text. One continuous border on screen bridges the
// gaps a font's line spacing would otherwise leave between vertical strokes.
const edge = (s) => `<span aria-hidden="true">${s}</span>`;
function terminalHtml(model) {
  const side = edge('│');
  const lines = terminalText(model).split('\n').map((line) => line.startsWith('│')
    ? side + escapeHtml(line.slice(1, -1)) + side : edge(line));
  return `<pre>${lines.join('\n')}</pre>`;
}

export function bindPreviewOutputs({ stage, frame, read, device }) {
  const get = (id) => stage.ownerDocument.getElementById(id);
  const surface = get('preview-output');
  const choices = ['email', 'terminal'];
  let active = null;
  const sync = () => {
    for (const name of ['desktop', 'mobile', ...choices]) {
      const button = get(`bp-${name}`), on = name === (active || device());
      button.classList.toggle('is-on', on);
      button.setAttribute('aria-checked', String(on));
    }
  };
  const refresh = () => {
    if (active) surface.innerHTML = active === 'email' ? emailHtml(read(), loadedPictures(frame.contentDocument)) : terminalHtml(read());
  };
  const show = (next) => {
    if (next === active) return;
    active = next;
    frame.inert = !!active;
    stage.classList.toggle('is-output', !!active);
    surface.hidden = !active;
    if (active) {
      surface.dataset.view = active;
      surface.setAttribute('aria-label', active === 'email' ? 'Email preview' : 'Terminal preview');
      refresh();
      surface.scrollTop = surface.scrollLeft = 0;
    } else surface.replaceChildren();
    sync();
  };
  for (const name of choices) get(`bp-${name}`).addEventListener('click', () => show(name));
  const close = () => show(null);
  get('sections-toggle').addEventListener('click', close);
  return {
    close, refresh, sync,
    preview(on) {
      if (!on) close();
      // choiceArrows skips disabled radios. A single Tab stop follows the selected view.
      for (const name of choices) {
        const button = get(`bp-${name}`);
        button.hidden = button.disabled = !on;
      }
      sync();
    },
  };
}
