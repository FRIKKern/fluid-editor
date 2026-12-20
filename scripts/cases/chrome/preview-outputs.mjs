// U6: the two reading views of one unsaved page, including a picture the .md file would leave out.
import { readFileSync } from 'node:fs';
import { richSafe } from '../../../app/src/markdown.js';
import { decodeHtmlText } from '../../../app/src/html-attributes.js';
import { bindPreviewOutputs } from '../../../app/src/preview-output-view.js';
import { emailHtml, terminalText } from '../../../app/src/preview-outputs.js';

const picture = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
const at = (row, col, b) => ({ ...b, layout: { desktop: { area: [row, col, row + 1, col + 1] } } });
const sample = () => ({
  title: 'Havn & fjell',
  sections: [
    { blocks: [
      at(2, 2, { type: 'image', src: picture, alt: 'Kysten "nord" & sør' }),
      at(2, 1, { type: 'text', html: '<p>At <strong>dawn</strong> we leave.</p>' }),
      at(1, 1, { type: 'text', html: '<h1>{page}</h1>' }),
      at(3, 1, { type: 'shape', standin: 'quote', quote: 'Go by sea.', source: 'Liv' }),
    ] },
    { hidden: true, blocks: [{ type: 'text', html: 'Private' }] },
    { blocks: [
      { type: 'stack', children: [
        { type: 'markdown', text: '## Evening\n\n[Map](https://example.org/map)' },
        { type: 'image', src: '/pier.jpg', alt: 'Pier' },
      ] },
      { type: 'text', html: '<ol><li><p>Cast off</p></li><li>Dock</li></ol>' },
      { type: 'text', html: 'Desktop hidden', layout: { desktop: { hidden: true } } },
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
  check(/<table [^>]*role="presentation"/.test(email) && /background(-color)?:\s*#fff/.test(email) && /max-width:\s*600px/.test(email), 'light, bounded email table');
  check(email.includes(`src="${picture}"`) && email.includes('alt="Kysten &quot;nord&quot; &amp; sør"') && email.includes('src="/pier.jpg"'), 'uploaded and linked pictures with alt');
  check(/<h1[^>]*>Havn &amp; fjell<\/h1>/.test(email) && email.includes('<strong>dawn</strong>') && email.includes('href="https://example.org/map"'), 'email keeps headings, emphasis and links');
  check(terminal.includes('[Image: Kysten "nord" & sør]') && terminal.includes('[Image: Pier]') && !/base64|pier\.jpg|<[^>]+>/.test(terminal), 'terminal names pictures and reads text');
  check(terminal.includes('› Go by sea.') && terminal.includes('1. Cast off') && terminal.includes('2. Dock'), 'quote and list markers stay with their text');
  for (const view of [email, terminal]) {
    check(/Havn.*dawn.*Kysten.*Go by sea.*Liv.*Evening.*Pier.*Look.*End of trip/s.test(view), 'both outputs read the visible content in page order');
    check(!/Private|Expired|Desktop hidden|javascript:|onclick|run\(\)/.test(view), 'hidden content, scripts and handlers out');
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
  check(mail.includes(`src="${picture}" alt="Islet"`) && !mail.includes('data:text/plain') && !richSafe(inline).includes(picture),
    'keep inline raster uploads in the email without changing normal rich text handling');
  check(plain.includes('[Image: Islet]') && plain.includes('│     write("Now");') && !plain.includes('base64'),
    'the terminal keeps code indentation and labels inline images');

  // Count cells independently for this sample. One combining accent, wide CJK and one joined emoji.
  const words = 'a'.repeat(77) + ' b'.repeat(45) + ' ' + '界'.repeat(39) + ' e\u0301 👩‍💻';
  const box = terminalText({ sections: [{ blocks: [{ type: 'text', html: `<p>${words}</p>` }] }] });
  const lines = box.split('\n');
  check(lines[0] === '┌' + '─'.repeat(78) + '┐' && lines.at(-1) === '└' + '─'.repeat(78) + '┘', 'corners meet the rules');
  check(lines.slice(1, -1).every((s) => /^│ .* │$/.test(s) && s.replaceAll('👩‍💻', 'xx').replaceAll('界', 'xx').replaceAll('\u0301', '').length === 80), 'each wrapped row occupies 80 cells');
  check(lines.slice(1, -1).join('').replace(/[│ ]/g, '') === words.replaceAll(' ', ''), 'a long word wraps without dropping text or splitting a grapheme');

  checkSwitcher(check);
  const html = readFileSync(new URL('../../../app/index.html', import.meta.url), 'utf8');
  const group = html.split('role="radiogroup" aria-label="Device"')[1]?.split('</div>')[0] || '';
  for (const view of ['Email', 'Terminal']) {
    check(group.includes(`id="bp-${view.toLowerCase()}"`) && group.includes(`aria-label="${view}"`), `${view} belongs to the device switcher`);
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
  views.close();
  check(selected('mobile') && !frame.inert && surface.hidden && !surface.innerHTML, 'device switch restores the canvas');
  terminal.click();
  views.preview(false);
  check(selected('mobile') && !frame.inert && surface.hidden && [email, terminal].every((b) => b.disabled && b.hidden), 'leaving Preview restores the two-choice keyboard group');
}
