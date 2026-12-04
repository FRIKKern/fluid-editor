// Export Site's video sitemap (sitemap-videos.js): each page's videos in sitemap.xml, with title, thumbnail and length.
import { pageVideos, videoTags } from '../../../app/src/sitemap-videos.js';
import { sitemapXml } from '../../../app/src/export-sitemap.js';

export default function ({ is }) {
  const tour = { title: 'Tour', sections: [{ blocks: [{ type: 'video', url: 'https://youtu.be/abc123', title: 'Walk' }] }] };
  const tags = videoTags(pageVideos('https://example.com', tour));
  is('sitemap videos: a Video block with a YouTube link gives its title', tags.includes('<video:title>Walk</video:title>'));
  is("sitemap videos: and YouTube's still as its thumbnail", tags.includes('img.youtube.com/vi/abc123'));
  is('sitemap videos: a page with no videos gives none', videoTags(pageVideos('https://example.com', { title: 'Plain', sections: [{ blocks: [{ type: 'text', html: '<p>Hi</p>' }] }] })) === '');
  const clip = { title: 'Clips', description: 'Our <best> clips', sections: [{ blocks: [{ type: 'video', video: { src: 'videos/a.mp4', thumb: true, thumbSrc: 'images/a.jpg', length: '1:05' } }] }] };
  const own = videoTags(pageVideos('https://example.com', clip));
  is('sitemap videos: a file and its thumbnail as site addresses, the length in seconds, the page title and description escaped',
    own.includes('<video:content_loc>https://example.com/videos/a.mp4</video:content_loc>') && own.includes('<video:thumbnail_loc>https://example.com/images/a.jpg</video:thumbnail_loc>')
    && own.includes('<video:duration>65</video:duration>') && own.includes('<video:title>Clips</video:title>') && own.includes('Our &lt;best&gt; clips'));
  is('sitemap videos: a video with no thumbnail, or in a hidden section, is left out',
    videoTags(pageVideos('https://example.com', { title: 'A', sections: [{ blocks: [{ type: 'video', video: { src: 'https://cdn.test/a.mp4' } }] }] })) === ''
    && videoTags(pageVideos('https://example.com', { ...tour, sections: [{ ...tour.sections[0], hidden: true }] })) === '');
  is('sitemap videos: a page hidden from search lists none', videoTags(pageVideos('https://example.com', { ...tour, hideFromSearch: true })) === '');
  const files = [{ name: 'index.html', text: '<p>tour</p>' }, { name: 'about.html', text: '<p>about</p>' }];
  const withOne = sitemapXml('https://example.com', files, [tour, { title: 'About', sections: [] }]);
  is('sitemap videos: sitemapXml of a page with one declares xmlns:video and lists it under its <url>',
    withOne.includes('xmlns:video="http://www.google.com/schemas/sitemap-video/1.1"') && /<loc>https:\/\/example\.com\/<\/loc><video:video>/.test(withOne));
  is('sitemap videos: sitemapXml of pages without one does not', !sitemapXml('https://example.com', files, [{ title: 'Home', sections: [] }]).includes('xmlns:video'));
}
