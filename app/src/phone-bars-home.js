// Home bar rings (ours, not read on the oracle): with Show phone bars on, a block whose box reaches into the home bar at
// the first screen's foot is ringed amber, and one a visitor taps (a Button, a form's Send, a linked Image) is named as
// hard to tap there. Pure, so check-chrome reads it in Node; phone-bars.js draws the rings. Widths without a home bar
// (360, 375) ring nothing.
import { PHONE_BARS } from './phone-bars.js';

const TAP_KINDS = new Set(['button', 'form', 'image-link']);

// blocks: [{ id, top, bottom, kind }] in phone px from the page's top; screen: the first screen's height at width.
export function underHome(blocks, width, screen) {
  const bar = (PHONE_BARS[width] || PHONE_BARS[390]).bottom;
  if (!bar || !screen) return [];
  return (blocks || []).filter((b) => b.top < screen && b.bottom > screen - bar).map((b) => ({ id: b.id, tap: TAP_KINDS.has(b.kind) }));
}

export const homeRingText = (tap) => (tap ? 'Hard to tap: under the home bar' : 'Under the home bar on phones');

// The kind underHome reads, from a block's element on the canvas.
export const blockKind = (el) => (el.querySelector('.button-block') ? 'button'
  : el.querySelector('.form-block') ? 'form'
    : el.querySelector('.image-block a.sqs-block-image-link[href]') ? 'image-link' : 'other');
