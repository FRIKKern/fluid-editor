// scripts/cases/search/page-description-order.mjs: the automatic page description (render.js pageDescription) skips a
// hidden section and takes the paragraph the page shows first (desktop row, then column), so Page Links, llms.txt and
// feed.xml never carry a hidden draft's words; an address in it is written as the guarded page reads (email-guard.js),
// and its 160-letter cut never halves an emoji.
import { pageDescription } from '../../../app/src/render.js';
import { llmsTxt } from '../../../app/src/export-llms.js';
import { feedEntries } from '../../../app/src/site-feed.js';

const lone = /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/;
const text = (id, words, row = 1, col = 1) => ({ id, type: 'text', html: `<p>${words}</p>`, layout: { desktop: { area: [row, col, row + 2, col + 6] } } });

export default ({ query }) => {
  const drafted = { title: 'Home', sections: [
    { id: 's1', hidden: true, blocks: [text('a', 'Draft secret')] },
    { id: 's2', blocks: [text('b', 'Welcome')] },
  ] };
  query(pageDescription(drafted) === 'Welcome', `a hidden section before a shown one gives the shown words, got ${JSON.stringify(pageDescription(drafted))}`);

  const placed = { title: 'Home', sections: [{ id: 's1', blocks: [text('low', 'Lower down', 8, 1), text('top', 'At the top', 1, 1)] }] };
  query(pageDescription(placed) === 'At the top', `a block at row 1 stored after one at row 8 gives the row-1 words, got ${JSON.stringify(pageDescription(placed))}`);
  const side = { title: 'Home', sections: [{ id: 's1', blocks: [text('r', 'Right', 1, 13), text('l', 'Left', 1, 1)] }] };
  query(pageDescription(side) === 'Left', `on one row the left column comes first, got ${JSON.stringify(pageDescription(side))}`);

  const llms = llmsTxt([drafted], ['index.html']);
  query(!llms.includes('Draft secret') && llms.includes('Welcome'), `llms.txt holds no hidden section's words, got ${JSON.stringify(llms)}`);
  const feed = feedEntries([{ name: 'index.html', text: '<html></html>' }], [drafted], 'https://example.com');
  query(feed.length === 1 && !JSON.stringify(feed).includes('Draft secret') && feed[0].summary === 'Welcome', `the feed holds no hidden section's words, got ${JSON.stringify(feed)}`);

  const mail = pageDescription({ title: 'Home', sections: [{ id: 's1', blocks: [text('m', 'Mail <a href="mailto:ada@x.io">ada@x.io</a>')] }] });
  query(mail === 'Mail ada [at] x [dot] io', `an address in the description is written as the guarded page reads, got ${JSON.stringify(mail)}`);

  const emoji = pageDescription({ title: 'Home', sections: [{ id: 's1', blocks: [text('e', '😀'.repeat(100))] }] });
  query(!lone.test(emoji) && [...emoji].length === 100, `100 emoji stay whole (${[...emoji].length} characters, no lone half)`);
  const long = pageDescription({ title: 'Home', sections: [{ id: 's1', blocks: [text('e', '😀'.repeat(200))] }] });
  query(!lone.test(long) && [...long].length === 159, `200 emoji are cut to 159 whole ones, got ${[...long].length}`);
  const words = pageDescription({ title: 'Home', sections: [{ id: 's1', blocks: [text('w', 'word '.repeat(50))] }] });
  query(words.length < 160 && words.endsWith('word'), `plain words are still cut at a word under 160, got ${words.length}`);

  const intro = { title: 'Start', description: 'word '.repeat(50) };
  const story = { title: 'Story', sections: [{ id: 's1', blocks: [text('story', 'word '.repeat(50))] }] };
  const contact = { title: 'Contact', sections: [{ id: 's1', blocks: [text('contact', '<em>ada@x.io</em><br />(555) 555-5555')] }] };
  const index = llmsTxt([intro, story, contact], ['index.html', 'story.html', 'contact.html']);
  const clipped = `${'word '.repeat(32).trimEnd()}…`;
  query(index.includes(`\n> ${clipped}\n`) && index.includes(`[Story](story.md): ${clipped}\n`),
    'llms.txt marks both authored and automatic descriptions cut at a word');
  query(index.includes('[Contact](contact.md): ada \\[at\\] x \\[dot\\] io; (555) 555-5555\n') && !index.includes('<em>'),
    `llms.txt ends a line of authored text with '; ', with the email guarded and the short description intact, got ${JSON.stringify(index)}`);
  const hours = pageDescription({ title: 'Hours', sections: [{ id: 's1', blocks: [text('h', 'Opening hours<br>Mon–Fri 9–17<br/>Saturday 10–14.')] }] });
  query(hours === 'Opening hours; Mon–Fri 9–17; Saturday 10–14.', `each line break ends a phrase with '; ', got ${JSON.stringify(hours)}`);
  const said = pageDescription({ title: 'Said', sections: [{ id: 's1', blocks: [text('p', 'Visit us:<br>Main St 1.<br> <br>Call first!<br>Bring tea,<br>please')] }] });
  query(said === 'Visit us: Main St 1. Call first! Bring tea, please', `a line already ending in punctuation, and an empty line, add no '; ', got ${JSON.stringify(said)}`);
  const emojiIndex = llmsTxt([{ title: 'Emoji', description: '😀'.repeat(161) }], ['index.html']);
  query(emojiIndex.includes(`\n> ${'😀'.repeat(159)}…\n`) && !lone.test(emojiIndex),
    'llms.txt fits the ellipsis within the budget and keeps the last emoji whole');
};
