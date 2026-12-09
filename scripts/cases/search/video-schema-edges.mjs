import { pageSchemaHtml } from '../../../app/src/page-schema.js';
import { pageVideos } from '../../../app/src/sitemap-videos.js';
import { isoDuration, videoItem, videoSchema } from '../../../app/src/video-schema.js';

export default ({ query }) => {
  const base = 'https://example.com';
  const video = { type: 'video', title: 'A "title" </ScRiPt> ]]>\u0000', description: 'First\n"second"\u0001',
    video: { src: 'https://EXAMPLE.com:443/clips/../last%20tour.mp4?x=1&y=2', thumb: true, thumbSrc: 'https://example.com/still.jpg' } };
  const model = { sections: [{ blocks: [video] }] };
  const html = pageSchemaHtml(model);
  const json = html.slice(html.indexOf('>') + 1, -'</script>'.length);
  const schema = JSON.parse(json)['@graph'].find((v) => v['@type'] === 'VideoObject');
  query(!/<\/script/i.test(json) && schema?.name === video.title && schema?.description === 'First "second"\u0001', 'Video JSON-LD preserves text and escapes the script terminator');
  query(schema?.contentUrl === 'https://example.com/last%20tour.mp4?x=1&y=2', 'Video JSON-LD uses the normalized media URL');
  query(videoItem({ ...video, video: { ...video.video, src: 'https://[host]/clip.mp4' } }, model, 1) === null, 'Malformed HTTPS addresses do not enter video structured data');
  query(isoDuration(Infinity) === null && isoDuration(-1) === null, 'Non-finite and negative durations are omitted');
  try {
    query(!videoItem(video, model, 1, 9e15)?.uploadDate, 'An out-of-range Save time is omitted');
  } catch { query(false, 'An out-of-range Save time is omitted'); }
  try {
    const partial = { sections: [null, { blocks: {} }, { blocks: [null, { type: 'stack', children: {} }, { ...video, description: '' }] }] };
    query(videoSchema(partial).length === 1 && pageVideos(base, partial).length === 1, 'Malformed section and block entries leave valid videos readable');
  } catch { query(false, 'Malformed section and block entries leave valid videos readable'); }
  try {
    query(videoSchema({ sections: {} }).length === 0 && pageVideos(base, { sections: {} }).length === 0 && videoItem(null, null, 1) === null, 'Missing or malformed video collections are empty');
  } catch { query(false, 'Missing or malformed video collections are empty'); }
};
