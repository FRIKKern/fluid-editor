import { shareTagsHtml } from '../../../app/src/share-tags.js';

export default ({ query }) => {
  const links = [
    { url: '//github.com/example?q=1&other="two"' },
    { url: ' https://EXAMPLE.social:443/a/../@example ' },
    { url: 'https://x.com/example' },
    { url: 'https://github.com/hidden', hidden: true },
    { url: 'data:text/html,ignored' },
  ];
  const model = { title: 'A "quote"\n& <title>\u0000', socialLinks: links };
  const html = shareTagsHtml(model, 'https://example.com/site/');
  query(html.includes('<link rel="me" href="https://github.com/example?q=1&amp;other=%22two%22">'), 'A protocol-relative social profile uses the page protocol and escapes its query');
  query(html.includes('<link rel="me" href="https://example.social/@example">'), 'A social profile address is normalized');
  query(html.includes('content="@example"') && !html.includes('github.com/hidden') && !html.includes('data:text'), 'Hidden and non-web social links do not appear in share tags');
  query(html.includes('content="A &quot;quote&quot; &amp; &lt;title&gt;"') && !html.includes('\u0000'), 'Share attributes escape quotes and markup and omit null characters');
  try {
    const partial = { socialLinks: [null, {}, links[2]], sections: [null, { blocks: null }] };
    query(shareTagsHtml(null).includes('content="summary"') && shareTagsHtml(partial).includes('content="@example"'), 'Share tags tolerate missing models and keep valid social links alongside incomplete entries');
  } catch { query(false, 'Share tags tolerate missing models and keep valid social links alongside incomplete entries'); }
};
