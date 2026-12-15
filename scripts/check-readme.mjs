// Offline checks for the README. check-docs also checks headings and the line cap.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, realpathSync, statSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(resolve(root, file), 'utf8');
execFileSync(process.execPath, ['scripts/generate-hero.mjs', '--check'], { cwd: root, stdio: 'inherit' });

function assets(markdown) {
  const forbidden = /\b(?:TODO|TBD|FIXME|Claude|ChatGPT|GPT\d*|Gemini|Astra|Opus|Fable|Neon)\b|\/Users\//i;
  assert(!forbidden.test(markdown), 'README.md contains a placeholder, model name or local path');
  const svg = new Set();
  function link(target, image = false) {
    assert(target, 'Empty README target');
    if (!image && /^(?:https?:\/\/|mailto:)/i.test(target)) return;
    const file = decodeURIComponent(target.split(/[?#]/, 1)[0]);
    if (!file && !image && target.startsWith('#')) return;
    assert(file && !/^(?:[a-z]+:|[/\\])/i.test(file), `Expected a relative path, got ${target}`);
    const path = resolve(root, file);
    assert(realpathSync(path).startsWith(root), `Link leaves the repository: ${target}`);
    if (image) assert(statSync(path).isFile(), `Expected an image file: ${file}`);
    if (/\.svg$/i.test(file)) svg.add(path.slice(root.length).split(sep).join('/'));
  }

  const body = markdown.replace(/<!--[\s\S]*?-->|```[\s\S]*?```/g, '');
  // Inline Markdown (including optional titles) and reference definitions.
  for (const [, bang, enclosed, bare] of body.matchAll(/(!?)\[[^\]\n]*\]\(\s*(?:<([^>]+)>|((?:[^\s()]|\([^)]*\))+))/g)) {
    link(enclosed || bare, !!bang);
  }
  for (const [, enclosed, bare] of body.matchAll(/^ {0,3}\[[^\]]+\]:\s*(?:<([^>]+)>|(\S+))/gm)) link(enclosed || bare);

  let picture, count = 0;
  for (const [, tag, attrs] of body.matchAll(/<(\/?picture|a|source|img)\b([^>]*)>/gi)) {
    const attr = name => {
      const m = attrs.match(new RegExp(`(?:^|\\s)${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
      return (m?.[1] ?? m?.[2] ?? m?.[3] ?? '').trim();
    };
    const type = tag.toLowerCase();
    if (type === 'picture') {
      assert(!picture, 'Nested picture');
      picture = {};
    } else if (type === '/picture') {
      assert(picture?.dark && picture.light && picture.img, 'Each picture needs dark and light sources and a fallback image');
      assert(picture.dark !== picture.light, 'Light and dark sources must differ');
      picture = null;
      count++;
    } else if (type === 'a') {
      if (/\bhref\s*=/i.test(attrs)) link(attr('href'));
    } else {
      if (type === 'source' && attr('src')) link(attr('src'), true);
      if (type === 'img') {
        assert(attr('alt'), 'An image needs alt text');
        link(attr('src'), true);
        if (picture) picture.img = true;
      }
      if (type === 'source' || attr('srcset')) {
        const sources = attr('srcset');
        for (const part of sources.split(',')) link(part.trim().split(/\s+/)[0], true);
        const mode = attr('media').match(/prefers-color-scheme\s*:\s*(dark|light)/i)?.[1];
        if (picture && mode) picture[mode.toLowerCase()] = sources;
      }
    }
  }
  assert(!picture && count && svg.size, 'Missing or unfinished README pictures');
  return svg;
}

// Use a real XML parser, including namespace and entity handling. Python 3
// ships on the CI runner and needs no packages. Reject DTDs before parsing.
function parse(files) {
  const parser = String.raw`
import json, sys, xml.etree.ElementTree as ET
def parse(name, value):
    try:
        root = ET.fromstring(value)
    except ET.ParseError as error:
        sys.exit(f'{name}: {error}')
    return [(e.tag, e.attrib, e.text or '') for e in root.iter()]
print(json.dumps({k: parse(k, v) for k, v in json.load(sys.stdin).items()}))
`;
  for (const [file, source] of Object.entries(files)) {
    assert(!/(?:https?|file):\/\//i.test(source.replace('xmlns="http://www.w3.org/2000/svg"', '')), `${file}: external URL`);
    assert.doesNotMatch(source, /<!DOCTYPE|<!ENTITY|<\?(?!xml\s)/i, `${file}: forbidden XML declaration`);
  }
  return JSON.parse(execFileSync('python3', ['-I', '-c', parser], {
    input: JSON.stringify(files), encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  }));
}

function safe(file, nodes) {
  const prefix = '{http://www.w3.org/2000/svg}';
  const [rootTag, { viewBox }] = nodes[0];
  assert.equal(rootTag, prefix + 'svg', `${file}: expected SVG root`);
  assert.match(viewBox, /^0 0 830 [1-9]\d*$/, `${file}: expected an 830 px viewBox`);
  for (const name of ['title', 'desc']) {
    assert(nodes.some(([tag, , content]) => tag === prefix + name && content.trim()), `${file}: missing ${name}`);
  }
  let css = '', styles = '';
  for (const [tag, attrs, content] of nodes) {
    const name = tag.slice(prefix.length);
    assert(tag.startsWith(prefix) && /^(svg|title|desc|style|g|defs|use|path|rect|circle|line|polygon|polyline|ellipse|text|tspan|clipPath|pattern|linearGradient|radialGradient|stop|mask)$/.test(name), `${file}: unexpected ${tag}`);
    if (name === 'style') styles += content;
    for (const [key, value] of Object.entries(attrs)) {
      const local = key.replace(/^.*}/, '');
      assert(!/^(on|src|base)/i.test(local), `${file}: unexpected ${key}`);
      if (/^href$/i.test(local)) assert.match(value, /^#[\w.-]+$/, `${file}: external href`);
      css += '\n' + value;
    }
  }
  styles = styles.replace(/\/\*[\s\S]*?\*\//g, '');
  css = (styles + css.replace(/\/\*[\s\S]*?\*\//g, ''))
    .replace(/url\(\s*(["']?)(?:#[\w.-]+|data:font\/woff2;base64,[A-Za-z0-9+/]+=*)\1\s*\)/gi, '');
  assert(!/url\s*\(|@import|image-set\s*\(|(?:https?|file|javascript):|\\|\/\//i.test(css), `${file}: external or unsupported resource`);
  assert.match(styles, /@media\s*\(\s*prefers-reduced-motion\s*:\s*reduce\s*\)\s*\{\s*\*\s*\{\s*animation\s*:\s*none\s*!important\s*;?\s*\}/i, `${file}: missing global reduced-motion still`);
  for (const [, n] of css.matchAll(/steps\s*\(\s*([^,)]+)/gi)) {
    assert.match(n.trim(), /^[1-9]\d*$/, `${file}: steps must use a positive integer`);
  }
}

const markdown = read('README.md');
const files = assets(markdown);

// Only the status table describes today's reports. Daily news is historical.
const status = markdown.split('## Where we are')[1]?.split('## ')[0]?.split('\n') ?? [];
function checkCount(link, expected) {
  const row = status.find(line => line.includes('](' + link + ')'));
  assert(row && new RegExp('\\b' + expected + '\\b').test(row), `Update “Where we are” for ${link} (expected ${expected})`);
}
for (const file of ['parity/gate-b.json', 'parity/gate-c.json']) {
  const { pass, total } = JSON.parse(read(file));
  checkCount(file, `${pass} of ${total}`);
}
const items = JSON.parse(read('parity/items.json'));
const count = state => items.filter(item => item.status === state).length;
const known = count('done-known-miss');
checkCount('docs/PARITY.md', `${count('done') + known} of ${items.length} done`);
checkCount('docs/KNOWN-MISSES.md', `${known} with known misses`);
checkCount('docs/PARITY.md', `${count('partial')} are partial`);

for (const name of ['brand/hero-light.svg', 'brand/hero-dark.svg', 'hero.svg']) {
  assert(files.has('docs/images/' + name), `README.md does not link ${name}`);
}
// Exercise both the page and asset rules on bad examples, entirely in memory.
for (const bad of ['[bad](missing.file)', '<img alt="missing" src="missing.png">', 'FIXME', 'GPT-5', '/Users/example']) {
  assert.throws(() => assets(markdown + '\n' + bad), undefined, `guard accepted ${bad}`);
}
assert.throws(() => assets(markdown.replace(/<source[^>]+>/, '')), /dark and light/);
assert.throws(() => assets(markdown.replace(/alt="[^"]+"/, 'alt=""')), /alt text/);

const parsed = parse(Object.fromEntries([...files].map(file => [file, read(file)])));
for (const [file, nodes] of Object.entries(parsed)) safe(file, nodes);

const sample = parsed['docs/images/hero.svg'];
const scoped = sample.map(([tag, attrs, content]) => [tag, attrs,
  tag.endsWith('}style') ? '@media (prefers-reduced-motion: reduce){.x{animation:none !important}}' : content]);
assert.throws(() => safe('sample', scoped), /missing global reduced-motion still/);
for (const [tag, attrs, content] of [
  ['script', {}, ''], ['foreignObject', {}, ''], ['use', { href: 'other.svg' }, ''],
  ['path', { onload: '1' }, ''], ['style', {}, '.x{fill:url(other.svg)}'], ['style', {}, '.x{animation:x 1s steps(2.5)}'],
]) {
  assert.throws(() => safe('sample', [...sample, ['{http://www.w3.org/2000/svg}' + tag, attrs, content]]));
}

console.log(`check-readme: links, themed pictures and ${files.size} SVGs OK, generated hero current`);
