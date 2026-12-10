import { BASE } from '../../lib/base.mjs';

// J14. CAP-A2TYPED leaves the placeholder in place after Add. In our editor Enter on a focused Text opens it.
export default ({ S, evalJs, goto, waitFor, mouse, browser, cleanStart, add, capture = () => {} }) => {
  const addBlock = '#section-chrome [data-sc="add-block"]';
  const press = (key) => browser(S, 'press', key);
  const focus = () => evalJs(S, `(() => {
    const frame = document.querySelector('#site-frame');
    const outer = document.activeElement;
    const active = outer === frame ? frame.contentDocument.activeElement : outer;
    return {
      tag: active?.tagName,
      control: active?.dataset.sc || active?.dataset.am,
      block: active?.closest('.fe-block')?.dataset.blockId,
      selected: fe.sel?.bid,
      writing: Boolean(active?.isContentEditable),
      text: active?.isContentEditable ? active.textContent : null,
    };
  })()`);

  for (const method of ['keyboard', 'mouse']) {
    cleanStart(S, BASE);
    goto(S, `${BASE}/index.html?replay`);
    waitFor(S, '() => !!window.fe && !!document.querySelector("#site-frame")?.contentDocument?.querySelector(".fe-block")');
    if (method === 'keyboard') {
      press('Alt+Shift+e');
      for (let n = 0; n < 20 && focus().control !== 'add-block'; n++) press('Tab');
      add('J14: Tab reaches Add Block in the section controls', focus().control === 'add-block');
      press('Enter');
    } else {
      mouse(S, 'move', 620, 420);
      waitFor(S, `() => !!document.querySelector(${JSON.stringify(addBlock)})?.offsetWidth`);
      browser(S, 'click', addBlock);
    }
    add(`J14: ${method} opens Add Block with Search focused`, focus().control === 'search');
    if (method === 'keyboard') {
      for (const key of 'text') press(key);
      press('Enter');
    } else {
      browser(S, 'click', '#add-block-menu [data-add="Text"]');
    }

    const placed = focus(), bid = placed.selected;
    add(`J14: ${method} Add Text focuses the selected block`, !!bid && placed.block === bid && !placed.writing, JSON.stringify(placed));
    capture(method, 'selected');

    press('Enter');
    const opened = focus();
    add(`J14: Enter after ${method} Add Text focuses the empty editor`, !!bid && opened.block === bid && opened.writing && opened.text === '', JSON.stringify(opened));

    const words = method === 'keyboard' ? 'keyboard note' : 'mouse note';
    const during = [];
    for (const key of words) {
      press(key);
      during.push(focus());
    }
    add(`J14: typing after ${method} Add Text stays in that block`,
      !!bid && during.every((f) => f.block === bid && f.writing && f.tag !== 'BODY') && during.at(-1).text === words, JSON.stringify(during.at(-1)));
    capture(method, 'typed');

    press('Meta+z');
    const undone = focus();
    add(`J14: Undo after ${method} Add Text clears typing and keeps editor focus`,
      !!bid && undone.block === bid && undone.writing && undone.text === '', JSON.stringify(undone));
    capture(method, 'undo');
  }
};
