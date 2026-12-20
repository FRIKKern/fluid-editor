// U6: the two reading views of one unsaved page, including a picture the .md file would leave out.
import { readFileSync } from 'node:fs';
import { DEMO } from '../../../app/src/demo-data.js';
import { richSafe } from '../../../app/src/markdown.js';
import { decodeHtmlText, htmlAttribute } from '../../../app/src/html-attributes.js';
import { bindPreviewOutputs } from '../../../app/src/preview-output-view.js';
import { emailHtml, terminalText } from '../../../app/src/preview-outputs.js';
import { contrastOf } from '../../../app/src/theme-rows.js';

const picture = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const at = (row, col, b) => ({ ...b, layout: { desktop: { area: [row, col, row + 1, col + 1] } } });
const sample = () => ({
  title: 'Havn & fjell',
  sections: [
    { blocks: [
      at(1, 1, { type: 'text', html: '<h1>{page}</h1>' }),
      at(2, 1, { type: 'text', html: '<p>At <strong>dawn</strong> we leave.</p>' }),
      at(2, 2, { type: 'image', src: picture, alt: 'Kysten "nord" & sør' }),
      at(3, 1, { type: 'shape', standin: 'quote', quote: 'Go by sea.', source: 'Liv' }),
    ] },
    { hidden: true, blocks: [{ type: 'text', html: 'Private' }] },
    { blocks: [
      { type: 'stack', children: [
        { type: 'markdown', text: '## Evening\n\n[Map](https://example.org/map)' },
        { type: 'image', src: '/pier.jpg', alt: 'Pier' },
      ] },
      { type: 'text', html: '<ol><li><p>Cast off</p></li><li>Dock</li></ol>' },
      { type: 'text', html: 'Both hidden', layout: { desktop: { hidden: true }, mobile: { hidden: true } } },
      { type: 'text', html: 'Expired', schedule: { until: '2000-01-01' } },
      { type: 'text', html: '<p onclick="run()"><a href="javascript:run()">Look</a></p><script>run()</script>' },
    ] },
  ],
  footer: [{ blocks: [{ type: 'text', html: '<p>End of trip</p>' }] }],
});

export default ({ errors }) => {
  const check = (ok, why) => { if (!ok) errors.push(`Preview outputs: ${why}`); };
  const page = sample(), before = JSON.stringify(page);
  const email = emailHtml(page), terminal = terminalText(page);
  check(/<table [^>]*role="presentation"/.test(email) && /background(-color)?:\s*#fff/.test(email) && /max-width:\s*560px/.test(email), 'light, bounded email table');
  check(email.includes(`<img src="${picture}" alt="Kysten &quot;nord&quot; &amp; sør"`) && !email.includes('src="/pier.jpg"'), 'uploaded pictures with alt and no unbundled sources');
  check(/<h1[^>]*>Havn &amp; fjell<\/h1>/.test(email) && email.includes('<strong>dawn</strong>') && email.includes('href="https://example.org/map"'), 'email keeps headings, emphasis and links');
  check(terminal.includes('[Image: Kysten "nord" & sør]') && terminal.includes('[Image: Pier]') && !/base64|pier\.jpg|<[^>]+>/.test(terminal), 'terminal names pictures and reads text');
  check(terminal.includes('› Go by sea.') && terminal.includes('1. Cast off') && terminal.includes('2. Dock'), 'quote and list markers stay with their text');
  for (const view of [email, terminal]) {
    check(/Havn.*dawn.*Kysten.*Go by sea.*Liv.*Evening.*Pier.*Look.*End of trip/s.test(view), 'both outputs read the visible content in page order');
    check(!/Private|Expired|Both hidden|javascript:|onclick|run\(\)/.test(view), 'hidden content, scripts and handlers out');
  }
  check(JSON.stringify(page) === before, 'preview leaves the editor model alone');
  page.title = 'Unsaved';
  check([emailHtml(page), terminalText(page)].every((s) => s.includes('Unsaved') && !s.includes('Havn')), 'fresh token values on reload');

  const inline = `<p>See <img src="${picture}" alt="Islet"> and <img src="data:text/plain,bad" alt="Unavailable"></p>`;
  const extra = { sections: [{ blocks: [
    { type: 'text', html: inline },
    { type: 'code', html: 'if (ready) {\n    write("Now");\n}' },
  ] }] };
  const mail = emailHtml(extra), plain = terminalText(extra);
  check(mail.includes(`<img src="${picture}" alt="Islet"`) && !mail.includes('data:text/plain') && !richSafe(inline).includes(picture),
    'keep inline raster uploads in the email without changing normal rich text handling');
  check(plain.includes('[Image: Islet]') && plain.includes('│     write("Now");') && !plain.includes('base64'),
    'the terminal keeps code indentation and labels inline images');

  // Count cells independently for this sample. One combining accent, wide CJK and one joined emoji.
  const words = 'a'.repeat(77) + ' b'.repeat(45) + ' ' + '界'.repeat(39) + ' e\u0301 👩‍💻';
  const box = terminalText({ sections: [{ blocks: [{ type: 'text', html: `<p>${words}</p>` }] }] });
  const lines = box.split('\n');
  check(lines[0] === '┌' + '─'.repeat(78) + '┐' && lines.at(-1) === '└' + '─'.repeat(78) + '┘', 'corners meet the rules');
  check(lines.slice(1, -1).every((s) => /^│ .* │$/.test(s) && s.replaceAll('👩‍💻', 'xx').replaceAll('界', 'xx').replaceAll('\u0301', '').length === 80), 'each wrapped row occupies 80 cells');
  check(lines.slice(1, -1).join('').replace(/[│ ]/g, '') === words.normalize('NFC').replaceAll(' ', ''), 'a long word wraps without dropping text or splitting a grapheme');

  check(terminal.includes('Map (https://example.org/map)'), 'terminal keeps a Markdown link destination');
  checkReader(check);
  checkSwitcher(check);
  const css = readFileSync(new URL('../../../app/src/preview-output.css', import.meta.url), 'utf8');
  const pre = /#preview-output > pre\s*\{([^}]*)\}/.exec(css)?.[1];
  check(/(?:^|;)\s*width:\s*80ch\s*(?:;|$)/.test(pre), 'the terminal preview is exactly 80 monospace characters wide');
  check(Number(/font:\s*(\d+)px\//.exec(pre)?.[1]) >= 16, 'terminal uses at least 16px even in a narrow window');
  const ink = /\.bar-right \.tb-output\s*\{[^}]*color:\s*#([\da-f]{6})/i.exec(css)?.[1];
  const rgb = ink?.match(/../g).map((pair) => parseInt(pair, 16));
  check(rgb && [242, 255].every((c) => contrastOf({ rgb }, { rgb: [c, c, c] }, {}) >= 7),
    'the two output labels have at least 7:1 contrast on the grey switcher and white selection');
  const html = readFileSync(new URL('../../../app/index.html', import.meta.url), 'utf8');
  const group = html.split('role="radiogroup" aria-label="Device"')[1]?.split('</div>')[0] || '';
  for (const view of ['Email', 'Terminal']) {
    const button = group.match(/<button\b[^>]*>/g)?.find((tag) => htmlAttribute(tag, 'id') === 'bp-' + view.toLowerCase());
    check(button && htmlAttribute(button, 'aria-label') === view && /\btb-output\b/.test(htmlAttribute(button, 'class')),
      `${view} belongs to the device switcher and uses its output label style`);
  }
};

// The device can change automatically under a narrow preview. It must not replace a
// reading view, and closing the latter must restore the device that now fits.
function checkSwitcher(check) {
  const nodes = {}, frame = {};
  const node = () => ({
    dataset: {}, classList: { toggle(key, on) { this[key] = on; } },
    setAttribute(key, value) { this[key] = value; },
    addEventListener(key, fn) { this[key] = fn; },
    replaceChildren() { this.innerHTML = ''; },
  });
  const get = (id) => nodes[id] ??= node();
  const stage = { ...node(), ownerDocument: { getElementById: get } };
  const surface = get('preview-output'), email = get('bp-email'), terminal = get('bp-terminal');
  const selected = (name) => ['desktop', 'mobile', 'email', 'terminal'].every((view) => {
    const b = get('bp-' + view);
    return b['aria-checked'] === String(name === view) && b.classList['is-on'] === (name === view);
  });
  let device = 'desktop', model = sample();
  const views = bindPreviewOutputs({ stage, frame, read: () => model, device: () => device });
  views.preview(true);
  email.click();
  check(selected('email') && frame.inert && !surface.hidden && surface.innerHTML === emailHtml(model), 'Email takes the stage and the radio selection');
  device = 'mobile';
  views.sync();
  check(selected('email') && stage.classList['is-output'], 'automatic resize keeps Email');
  model = { ...model, title: 'New & unsaved' };
  views.refresh();
  check(surface.innerHTML.includes('New &amp; unsaved'), 'refresh reads the current model');
  terminal.click();
  const copy = decodeHtmlText(surface.innerHTML.replace(/<[^>]*>/g, ''));
  check(selected('terminal') && copy === terminalText(model), 'Terminal keeps all 80 columns and the box when copied');
  const literal = '&lt;img src=x onerror=alert(1)&gt;';
  model = { sections: [{ blocks: [{ type: 'text', html: '<p>' + literal + '</p>' }] }] };
  views.refresh();
  check(surface.innerHTML.includes(literal) && !/<img\b/i.test(surface.innerHTML),
    'Terminal writes escaped document text into the preview without creating an image');
  views.close();
  check(selected('mobile') && !frame.inert && surface.hidden && !surface.innerHTML, 'device switch restores the canvas');
  terminal.click();
  views.preview(false);
  check(selected('mobile') && !frame.inert && surface.hidden && [email, terminal].every((b) => b.disabled && b.hidden), 'leaving Preview restores the two-choice keyboard group');
}

function checkReader(check) {
  // Section four and the footer both have a different order if sorted by desktop rows.
  const demo = { sections: [DEMO.sections[3]], footer: DEMO.footer };
  const text = (html, layout) => ({ type: 'text', html, layout });
  const placed = (from, phone) => ({
    desktop: { area: [from, 2, from + 4, 10], z: 1 }, mobile: { area: [phone, 2, phone + 2, 10], z: 1 },
  });
  const onlyPhone = { desktop: { hidden: true } }, onlyDesk = { mobile: { hidden: true } };
  const page = { sections: [
    { blocks: [text('Paint first', placed(2, 4)), text('Paint last', placed(1, 1)),
      text('Small screen', onlyPhone), text('Big screen', onlyDesk)] },
    { hideDesktop: true, blocks: [
      { type: 'stack', children: [text('Compact child'), text('Wrong view', onlyDesk)] },
      { type: 'stack', layout: onlyDesk, children: [text('Invisible parent', onlyPhone)] },
      text('Compact section'),
    ] },
    { hideMobile: true, hideDesktop: true, blocks: [text('Neither view')] },
    { blocks: [
      { type: 'image', imageLayout: 'poster', src: picture, alt: 'Boat', posterTitle: 'Ashore',
        posterSubtitle: 'Photo by Liv', posterButton: 'Book crossing', posterHref: 'https://example.org/book' },
      { type: 'button', label: 'Buy tickets', href: 'https://example.org/tickets' },
      { type: 'text', design: { callout: 'note' }, html: '<p>Bring maps <img src="' + picture + '" alt="Route"></p>' },
      { type: 'markdown', text: '> [!TIP]\n> Wear boots' },
    ] },
  ] };
  for (const render of [emailHtml, terminalText]) {
    const view = render(page), original = render(demo);
    check(/When the window gets.*Learn more.*On the published page/s.test(original), 'demo section four keeps its button in reader order');
    check(/independent strategy.*Services.*Contact.*About.*Made with.*email@example.com/s.test(original), 'demo footer keeps its reader order');
    check(/Paint first.*Paint last/s.test(view), 'overlap keeps equal-z DOM order');
    check(/Small screen.*Big screen.*Compact child.*Compact section/s.test(view), 'both views contribute visible content');
    check(!/Wrong view|Invisible parent|Neither view/.test(view), 'descendants must share a visible view with all ancestors');
    check(/Boat.*Ashore.*Photo by Liv.*Book crossing.*Buy tickets/s.test(view), 'poster caption, action and standalone button');
    check(/Note.*Bring maps.*Route.*Tip.*Wear boots/s.test(view) && !/fe-callout|border-left: 4px|--fe-co-/.test(view), 'callouts keep their content without stylesheet text');
  }
  const email = emailHtml(page), terminal = terminalText(page);
  check(/<a href="https:\/\/example.org\/book"[^>]*>Book crossing<\/a>/.test(email)
    && /<a href="https:\/\/example.org\/tickets"[^>]*>Buy tickets<\/a>/.test(email), 'email links both actions to the right destination');
  check(terminal.includes('Book crossing (https://example.org/book)') && terminal.includes('Buy tickets (https://example.org/tickets)'), 'terminal prints both action destinations');
  check(email.includes('<img src="' + picture + '" alt="Route"') && terminal.includes('[Image: Route]'), 'callout picture and terminal alt');
}
