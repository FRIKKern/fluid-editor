// Focus view (focus-view.js, ours): Cmd+. or Ctrl+. without Shift, Alt or a held repeat toggles it; Cmd+Shift+. stays
// Show Hidden Blocks. Its CSS hides the top bar and never the canvas.
import { isFocusKey, focusCss, frameFocusCss } from '../../../app/src/focus-view.js';
import { isHiddenKey } from '../../../app/src/hidden-show.js';

export default function focusView({ is }) {
  is('Focus view: Cmd+. is the key', isFocusKey({ metaKey: true, code: 'Period' }) === true);
  is('Focus view: Ctrl+. is the key', isFocusKey({ ctrlKey: true, code: 'Period' }) === true);
  is('Focus view: Cmd+Shift+. is not (Show Hidden keeps it)', isFocusKey({ metaKey: true, shiftKey: true, code: 'Period' }) === false);
  is('Focus view: Cmd+Shift+. is still Show Hidden Blocks', isHiddenKey({ metaKey: true, shiftKey: true, code: 'Period' }) === true);
  is('Focus view: a held Ctrl+. repeat is not', isFocusKey({ ctrlKey: true, code: 'Period', repeat: true }) === false);
  is('Focus view: Cmd+Alt+. is not', isFocusKey({ metaKey: true, altKey: true, code: 'Period' }) === false);
  is('Focus view: a plain . is not', isFocusKey({ code: 'Period' }) === false);
  const css = focusCss();
  is('Focus view: focusCss() holds body.is-focus-view #top-bar', css.includes('body.is-focus-view #top-bar'));
  is('Focus view: focusCss() never hides #site-frame', !css.includes('#site-frame') && !frameFocusCss().includes('#site-frame'));
  is('Focus view: the canvas keeps the pick\'s inner ring (only ::after hidden)', frameFocusCss().includes('.fe-indicator::after') && !frameFocusCss().includes('.fe-indicator::before'));
}
