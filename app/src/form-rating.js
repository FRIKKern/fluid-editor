// A form's Rating field (ours, not on the oracle's Add Field): a row of 3 to 10 stars, 5 to start. It is a radio
// group named by its legend, as the Radio field is, so the arrow keys move along it and a screen reader reads each
// star as '3 of 5 stars'; the value sent is the star's number. The stars up to the picked one fill in the form's
// Field Border colour, and a hover previews the fill (site.css). The editor canvas draws them empty and still
// (editor-frame.css).
export const RATING_KEY = 'stars';
export const STARS_MIN = 3, STARS_MAX = 10, STARS_START = 5;
export const newRating = () => ({ label: 'Rating', stars: STARS_START });
export const starsOf = (f) => Math.min(STARS_MAX, Math.max(STARS_MIN, Math.round(Number(f.stars)) || STARS_START));

export const STAR_ICON = '<path d="M12 2.5l2.9 6.1 6.6.7-4.9 4.5 1.4 6.5L12 17l-6 3.3 1.4-6.5-4.9-4.5 6.6-.7z"/>';
const STAR = `<svg viewBox="0 0 24 24" width="28" height="28" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true">${STAR_ICON}</svg>`;

// The field on the page. legend and description come from the form's own makers; group names the radios together.
export function ratingHtml(f, { legend, db, rq, group }) {
  const n = starsOf(f);
  const stars = Array.from({ length: n }, (_, i) => `<label class="rating-star"><input type="radio" name="${group}" value="${i + 1}" aria-label="${i + 1} of ${n} stars"${rq}>${STAR}</label>`).join('');
  return `<fieldset class="form-item form-rating" role="radiogroup"${db}>${legend}<div class="rating-stars">${stars}</div></fieldset>`;
}

// The view's own row, between Description and Required: how many stars, 3 to 10.
export const ratingRowsHtml = (f, line) => line(`Stars (${STARS_MIN} to ${STARS_MAX})`, RATING_KEY, String(STARS_START), String(starsOf(f)));

// A typed number of stars. Out of 3 to 10, or not a whole number, is refused (false), so the box shows the old one again.
export function writeStars(f, v) {
  const n = Number(String(v).trim());
  if (!Number.isInteger(n) || n < STARS_MIN || n > STARS_MAX) return false;
  f.stars = n;
}
