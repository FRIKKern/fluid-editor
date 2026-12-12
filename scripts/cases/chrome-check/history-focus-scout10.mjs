// Real keys on Redo and on a pasted section's controls, at desktop and both phone widths.
import { BASE } from '../../lib/base.mjs';
import { STUB_JS } from '../../lib/clip-guard.mjs';

const STATE = `(() => {
  const f = document.getElementById('site-frame'), a = document.activeElement;
  const b = a === f && f.contentDocument.activeElement.closest('.fe-block')?.dataset.blockId;
  return { focus: b || (a === f ? 'canvas' : a.dataset.sc || a.id || a.tagName), block: b || null,
    selected: fe.sel?.bid || null, sections: fe.model.sections.length, undo: fe.undoDepth, redoDisabled: document.getElementById('redo').disabled };
})()`;

export default async ({ S, evalJs, goto, waitFor, viewport, pause, browser, cleanStart, add, capture = () => {} }) => {
  const read = (js) => evalJs(S, js);
  const press = (key) => browser(S, 'press', key);
  const state = () => read(STATE);
  const start = async () => {
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, `!!window.fe && !!document.getElementById('site-frame').contentDocument.querySelector('.fe-block')`, 15);
    await pause(250);
  };
  const block = (selected) => read(`(() => {
    const f = document.getElementById('site-frame'), el = f.contentDocument.querySelector('.fe-block[tabindex="0"]');
    const sid = el.closest('section').dataset.sectionId;
    fe.select(${selected} ? sid : null, el.dataset.blockId);
    el.focus({ preventScroll: true });
    return el.dataset.blockId;
  })()`);

  for (const [w, h] of [[1440, 900], [390, 844], [320, 640]]) {
    viewport(S, w, h);
    await start();
    const original = block(true);
    press('Meta+d');
    const duplicated = state();
    read("document.getElementById('undo').focus()");
    press('Enter');
    await pause(150);
    const undone = state();
    read("document.getElementById('redo').focus()");
    const beforeRedo = state();
    press('Enter');
    await pause(150);
    const redone = state();
    add(`scout10 history ${w}: Enter on the last Redo gives focus to the selected block`,
      duplicated.undo === 1 && duplicated.selected && duplicated.selected !== original && undone.undo === 0 &&
        beforeRedo.focus === 'redo' && redone.redoDisabled && redone.undo === 1 && redone.block === duplicated.selected && redone.block === redone.selected,
      JSON.stringify({ original, duplicated, undone, beforeRedo, redone }));
    capture(`last-redo-${w}`);

    await start();
    read(STUB_JS);
    block(false);
    press('Alt+Shift+e');
    const beforePaste = state();
    press('Meta+c');
    press('Meta+v');
    await pause(180);
    const pasted = state();
    capture(`before-paste-undo-${w}`);
    press('Meta+z');
    await pause(180);
    const afterUndo = state();
    add(`scout10 history ${w}: Undo of a pasted section returns focus to the canvas`,
      beforePaste.focus === 'edit' && pasted.sections === beforePaste.sections + 1 && pasted.focus === 'edit' &&
        afterUndo.sections === beforePaste.sections && afterUndo.focus === 'canvas',
      JSON.stringify({ beforePaste, pasted, afterUndo }));
    capture(`after-paste-undo-${w}`);
  }
  viewport(S, 1600, 1000);
};
