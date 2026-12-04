// scripts/cases/search/schema-stacks.mjs: the page's structured data reads what the page shows. An FAQ accordion or a
// YouTube Embed inside a Stack is drawn on the page, so it adds a FAQPage or a VideoObject, and the structured data
// holds as many videos as the video sitemap lists; a Map in a hidden section is not shown, so it adds no LocalBusiness.
import { pageSchemaHtml } from '../../../app/src/page-schema.js';
import { videoSchema } from '../../../app/src/video-schema.js';
import { pageVideos } from '../../../app/src/sitemap-videos.js';

const graph = (html) => JSON.parse(/<script type="application\/ld\+json">([\s\S]*)<\/script>/.exec(html)?.[1] || '{}')['@graph'] || [];

export default ({ query }) => {
  const faq = { type: 'accordion', id: 'a1', faq: true, items: [{ title: 'Open on Sundays?', description: 'Yes, from noon.' }] };
  const yt = { type: 'embed', id: 'e1', embedUrl: 'https://youtu.be/abc123XYZ', description: 'Tour' };
  const model = { title: 'Studio', sections: [{ id: 's1', blocks: [{ type: 'stack', id: 'k1', children: [faq, yt] }] }] };
  const nodes = graph(pageSchemaHtml(model));
  query(nodes.some((n) => n['@type'] === 'FAQPage' && n.mainEntity?.[0]?.name === 'Open on Sundays?'), 'an FAQ accordion inside a Stack gives a FAQPage');
  query(nodes.filter((n) => n['@type'] === 'VideoObject').length === 1, 'a YouTube Embed inside a Stack gives one VideoObject');
  const videos = videoSchema(model, 0), listed = pageVideos('https://example.com', model);
  query(videos.length === 1 && videos.length === listed.length, `videoSchema finds the Stack's video and matches the sitemap (${videos.length} and ${listed.length})`);
  const both = { ...model, sections: [{ ...model.sections[0], hideMobile: true, hideDesktop: true }] };
  query(videoSchema(both, 0).length === 0 && pageVideos('https://example.com', both).length === 0, 'a section hidden on mobile and desktop adds no video to either');

  const map = { type: 'map', id: 'm1', mapName: 'Corner Bakery', mapAddress: '1 Main St' };
  const shownMap = graph(pageSchemaHtml({ title: 'Studio', sections: [{ id: 's1', blocks: [map] }] }));
  query(shownMap.some((n) => n['@type'] === 'LocalBusiness'), 'a Map with a Business Name in a shown section gives a LocalBusiness');
  const hiddenMap = graph(pageSchemaHtml({ title: 'Studio', sections: [{ id: 's1', hidden: true, blocks: [map] }] }));
  query(!hiddenMap.some((n) => n['@type'] === 'LocalBusiness'), 'a Map with a Business Name in a hidden section gives no LocalBusiness');
};
