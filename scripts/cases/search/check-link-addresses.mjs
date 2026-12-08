import { anchorsOf, linkIssues } from '../../../app/src/check-links.js';

export default ({ query }) => {
  const anchors = anchorsOf({ sections: [{ blocks: [{ html: `<h2 id='Caf&#233; &quot;Tea&quot;'>Tea</h2>
    <h2 title=" id='not-a-heading'" id=hours>Hours</h2><!-- <h2 id="comment">No</h2> -->` }] }] });
  for (const [href, expected] of [
    ['#Caf%C3%A9%20%22Tea%22', null], ['#hours', null],
    ['#not-a-heading', 'Link to #not-a-heading, which is not on this page'],
    ['#comment', 'Link to #comment, which is not on this page'],
    ['mailto:?to=ada%40example.com&subject=Hi', null],
    ['mailto:#ada@example.com', 'Email link with no address'],
    ['tel:?ext=123', 'Phone link with no number'],
    ['tel:1;ext=234', 'Phone link with no number'],
    ['tel:%31%32', 'Phone link with no number'],
    ['tel:%31%32%33;ext=4', null],
    ['sms:?body=123', 'Phone link with no number'],
    ['sms:+4712345678?body=Hello', null],
  ]) {
    const got = linkIssues(href, { anchors });
    query(got === expected, `linkIssues(${JSON.stringify(href)}): got ${JSON.stringify(got)}, want ${JSON.stringify(expected)}`);
  }
};
