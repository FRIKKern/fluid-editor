// One soundtrack at a time: when a Video block starts playing with sound (its Play button, Space or K, autoplay),
// every other Video block playing with sound on the page pauses. Muted videos (a muted autoplay loop) neither pause
// others nor are paused, and a section's background video is never touched. Ours, inferred: not read on the oracle.
// The page and Export HTML run it from VIDEO_SCRIPT, so it names nothing outside itself; Preview passes live, so
// the editor canvas is left alone.
export function soloVideos(document, live = () => true) {
  const block = (v) => v?.tagName === 'VIDEO' && !!v.closest('.sqs-block-video');
  document.addEventListener('play', (e) => {
    const v = e.target;
    if (!block(v) || v.muted || !live()) return;
    for (const o of document.querySelectorAll('.sqs-block-video video')) if (o !== v && !o.paused && !o.muted) o.pause();
  }, true);
}
