// The failure line at the canvas's foot (ours, not read on the oracle): when Save or a file the author picked fails, the
// words that went only to the inspector's Activity log ('That file is not a picture') show on screen too, in plain words
// with what to do: "Couldn't use that file: it is not a picture. Pick a picture file, such as a JPEG or PNG."
// It sits where the Removed note sits (undo-toast.js) and is drawn like it, one line at a time; a [role=alert] line, so a
// screen reader says it at once, and it never takes the focus. It stays until its Dismiss, or until the author's next
// action succeeds: the next note after a press or a key (the editor's own steps, Saved, Undo), not a note in the same
// action (a slideshow taking 3 of 4 files says the 4th and keeps saying it).

// The inspector's words (note()) → the words on screen. A text not listed is shown as it is.
const WORDS = [
  [/^This browser's storage is full/, "Couldn't save: this browser's storage is full. Download the page file in Export to keep your work."],
  [/^Save failed: storage is blocked$/, "Couldn't save: this browser blocks page storage. Download the page file in Export to keep your work."],
  [/^Save failed: this browser could not lock page storage$/, "Couldn't save: this browser could not lock page storage. Close other tabs of the editor and press Save again."],
  [/^That file is not a picture$/, "Couldn't use that file: it is not a picture. Pick a picture file, such as a JPEG or PNG."],
  [/^That picture is over 20 MB$/, "Couldn't use that picture: it is over 20 MB. Pick a smaller picture."],
  [/^That file is not a video$/, "Couldn't use that file: it is not a video. Pick a video file, such as an MP4."],
  [/^That video cannot be played here$/, "Couldn't use that video: this browser can't play it. Pick an MP4 or WebM video."],
  [/^That video is over 1 minute$/, "Couldn't use that video: a background video is 1 minute at most. Pick a shorter video."],
  [/^Could not read a frame$/, "Couldn't take a frame from the video. Pick another frame, or upload a thumbnail picture."],
  [/^That picture could not be read$/, "Couldn't download the picture: it could not be read. Upload the picture again."],
  [/^This browser has no room to save the sections?$/, "Couldn't save the section: this browser's storage is full. Remove saved sections you no longer need, then try again."],
  [/^This file is larger than 5 MB$/, "Couldn't open that file: it is larger than 5 MB. Pick a saved sections file under 5 MB."],
  [/^This file holds no saved sections$/, "Couldn't add saved sections: that file holds none. Pick a saved sections file."],
  [/^Distribute \w+: needs three or more blocks$/, "Couldn't distribute: it needs three or more blocks. Select three or more and try again."],
  [/^Distribute \w+: the blocks overlap$/, "Couldn't distribute: the blocks overlap. Move them apart first."],
  [/^Distribute \w+: (.+)$/, (m) => `Couldn't distribute: ${m[1]}.`],
  [/^(.+) sits in row (\d+)$/, (m) => `Couldn't remove row ${m[2]}: ${m[1]} sits in it. Move that block first.`],
  [/^No readable palette fits the locked colours$/, "Couldn't shuffle: no readable palette fits the locked colours. Unlock a colour and try again."],
  [/^Could not (move|copy) to (.+)$/, (m) => `Couldn't ${m[1]} the section to ${m[2]}: this browser could not store that page. This page is unchanged; free some browser storage and try again.`],
  [/^A slideshow holds (\d+) pictures at most$/, (m) => `Some pictures were left out: a slideshow holds ${m[1]} at most.`],
  [/^Nothing added, (.+)$/, (m) => `Nothing added: ${m[1]}.`],
  [/^(\d+) added, (.+)$/, (m) => `${m[1]} added; left out: ${m[2]}.`],
];
export const failWords = (text) => {
  for (const [re, to] of WORDS) { const m = re.exec(text); if (m) return typeof to === 'function' ? to(m) : to; }
  return /[.!?]$/.test(text) ? text : `${text}.`;
};

// host: where the line sits (the stage, first, so the Dismiss is the first Tab stop after the top bar). The editor's presses
// and keys count as the author's next action, and those in each document given to watch() (the canvas frame).
export function failLine({ host }) {
  let el = null, armed = false, from = null;
  const hide = () => {
    armed = false;
    if (!el || el.hidden) return;
    const had = el.contains(document.activeElement);
    el.hidden = true;
    el.querySelector('.fail-line-text').textContent = '';
    if (had) { if (from?.isConnected) from.focus({ preventScroll: true }); else document.activeElement.blur(); }
    from = null;
  };
  const make = () => {
    el = document.createElement('div');
    el.className = 'fail-line';
    el.setAttribute('role', 'alert');
    el.hidden = true;
    el.innerHTML = '<span class="fail-line-text"></span><button type="button" class="fail-line-btn">Dismiss</button>';
    el.querySelector('button').addEventListener('click', hide);
    el.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); hide(); } });
    el.addEventListener('focusin', (e) => { if (!el.contains(e.relatedTarget)) from = e.relatedTarget; });
    host.prepend(el);
  };
  // A press or key after the line showed: the next note is the author's next action.
  const arm = (e) => { if (el && !el.hidden && !el.contains(e.target)) armed = true; };
  const watch = (d) => { d.addEventListener('pointerdown', arm, true); d.addEventListener('keydown', arm, true); };
  watch(document);
  return {
    show(text) {
      if (!el) make();
      armed = false;
      el.querySelector('.fail-line-text').textContent = failWords(text);
      el.hidden = false;
    },
    // Each note(): a note after the author's next action hides the line (that action went through).
    noted() { if (armed) hide(); },
    hide,
    watch,
    get el() { return el; },
  };
}
