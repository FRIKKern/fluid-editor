// Edit Form Fields: text with line breaks pasted into an option box (data-ff-opt) sets that option to its first line
// and adds the other non-empty lines, trimmed, right after it; the focus goes to the last one added.
// Text with no line break pastes as typing does.
export const pastedLines = (text) => text.split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);

// write(i, lines) stores the change as one undo step and redraws the panel; false when nothing is open to take it.
export function bindOptionPaste(panel, write) {
  panel.addEventListener('paste', (e) => {
    const box = e.target.closest?.('input[data-ff-opt]'), text = e.clipboardData?.getData('text/plain') ?? '';
    if (!box || !/[\r\n]/.test(text)) return;
    const lines = pastedLines(text), i = Number(box.dataset.ffOpt);
    if (!lines.length || !write(i, lines)) return;
    e.preventDefault();
    (panel.querySelector(`input[data-ff-opt="${i + lines.length - 1}"]`) || panel.querySelector(`input[data-ff-opt="${i}"]`))?.focus();
  });
}
