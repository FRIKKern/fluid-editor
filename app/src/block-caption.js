// A Video or Embed block's Description (Content tab, stored as description) drawn under its player as a
// caption: Paragraph 3 text, line breaks kept, links not made. The player's wrapper names it with
// aria-describedby, so a screen reader reads it with the video. Ours: the oracle's caption look was not read.
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const captionId = (b) => `caption-${b.id}`;
const hasCaption = (b) => typeof b.description === 'string' && b.description.trim() !== '';

// The attributes for the player's wrapper: none without a Description.
export const captionAttrs = (b) => (hasCaption(b) ? ` role="figure" aria-describedby="${esc(captionId(b))}"` : '');

// The caption itself, after the player; an empty Description draws nothing.
export const captionHtml = (b) => (hasCaption(b) ? `<p class="fe-block-caption sqsrte-small" id="${esc(captionId(b))}">${esc(b.description)}</p>` : '');
