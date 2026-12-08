// A published YouTube embed with no Custom thumbnail shows the video's own still and a Play mark; a press
// loads the player (render.js, bindVideoPlayer), so a page of videos loads no player before one is played.
// Vimeo's still needs a lookup service (docs/decisions/0005): it keeps its frame. Ours, inferred.

// The still of a player address from embedVideo, or null when it is not a YouTube player.
export function stillOf(player) {
  const m = /^https:\/\/www\.youtube-nocookie\.com\/embed\/([\w-]{6,})(?:[?#]|$)/.exec(String(player || ''));
  return m && !['videoseries', 'live_stream'].includes(m[1]) ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : null;
}
