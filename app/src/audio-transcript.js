// An Audio block's transcript (ours, for podcasts and WCAG 1.2.1): the Content tab's Transcript box (b.sp.auTranscript,
// plain text, 50,000 characters at most) draws under the published player as a Transcript button that opens and closes
// the text. Blank lines part its paragraphs; a line that starts with a time (1:30 or 1:02:05) starts one of its own, and
// the time is a button that seeks the player there and plays. The line being heard is marked as the sound plays. The words
// are on the page (closed, hidden), so the Search Field finds them (search-find.js opens the transcript) and print shows
// it open (site.css). An empty box draws nothing.
import { decodeHtmlReferences } from './html-character-references.js';

export const TRANSCRIPT_MAX = 50000;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const TIME = /^(?:(\d{1,2}):)?(\d{1,3}):([0-5]\d)(?=\s|$)\s*/;
const clock = (t) => { t = Math.floor(t); const h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = String(t % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2, '0')}:${s}` : `${m}:${s}`; };

const STAMP_CLOCK = String.raw`(?:\d{2,}:)?\d{2}:\d{2}`;
const STAMP = String.raw`${STAMP_CLOCK}[.,]\d{3}`;
const TIMING = new RegExp(String.raw`^(${STAMP})[ \t]+-->[ \t]+(${STAMP})(?:[ \t].*)?$`);
// Wider fields can start with a digit or contain short letter runs mixed into the damage.
const CLOCK_DELIMITERS = String.raw`\s:.,<>`;
// Consume attached combining marks with their base character and count the pair as one slot.
const CLOCK_MARKS = String.raw`\p{M}*(?!\p{M})`;
const DAMAGED_DIGIT = String.raw`(?:[^\p{M}${CLOCK_DELIMITERS}]${CLOCK_MARKS})`;
const CLOCK_NUMBER = String.raw`[^\p{L}\p{M}${CLOCK_DELIMITERS}]${CLOCK_MARKS}`;
const CLOCK_LETTER = String.raw`(?:\p{L}${CLOCK_MARKS})`;
const WIDER_CLOCK_FIELD = String.raw`(?:\d${CLOCK_MARKS}${DAMAGED_DIGIT}*|(?:${CLOCK_NUMBER}|${CLOCK_LETTER}{1,2}(?!\p{L}))+)`;
const damagedField = (width) => String.raw`(?:${DAMAGED_DIGIT}{${width}}|(?=${DAMAGED_DIGIT}{${width + 1}})${WIDER_CLOCK_FIELD})`;
const DAMAGED_CLOCK = damagedField(2);
const DAMAGED_STAMP = new RegExp(String.raw`^(?=\S*\d)(?:${DAMAGED_CLOCK}:)?${DAMAGED_CLOCK}:${DAMAGED_CLOCK}([.,]${damagedField(3)})(?=[ \t]|$)`, 'u');
// Three clock fields or a comma fraction give stronger evidence of SRT.
const SHORT_CLOCK_FIELD = String.raw`(?:[ \t]*(?:[\dx?][a-z\d?]*|[a-z?]{1,2}))?`;
const SRT_FIELD = String.raw`(?:[ \t]*[a-z\d?]+)?`;
const SRT_HOURS = String.raw`(?:[a-z?]{0,2}\d[a-z\d?]*|[a-z?]{1,2})`;
const LONG_CLOCK = String.raw`${SRT_HOURS}[ \t]*:${SRT_FIELD}[ \t]*:${SRT_FIELD}`;
const SHORT_CLOCK = String.raw`[\dx?]+[ \t]*:${SHORT_CLOCK_FIELD}`;
const SRT_CLOCK = new RegExp(String.raw`^(?:${LONG_CLOCK}|${SHORT_CLOCK})([ \t]*[.,]${SRT_FIELD})?(?=[ \t]|$)`, 'i');
// In a two-field dotted stamp, a letter-led second field can be a version label.
const SRT_VERSION_LABEL = /^\d+[ \t]*:[ \t]*\p{L}[\p{L}\p{M}\d-]*[ \t]*\./u;
const srtClock = (stamp) => SRT_VERSION_LABEL.test(stamp) ? null : DAMAGED_STAMP.exec(stamp) || SRT_CLOCK.exec(stamp);
const SRT_COMMA_STAMP = new RegExp(String.raw`^${STAMP_CLOCK},\d{3}$`);
const SRT_INDEX = /^\d+$/;
// Try each run of spaces and dashes once, even when its closing angle bracket is missing.
const SRT_ARROW = /(?<![- \t])[ \t]*-[- \t]*>/;
// A hex escape consumes its digits and optional whitespace once, including inside strings and URLs.
const CSS_HEX = String.raw`(?:[a-f\d]{6}|[a-f\d]{1,5}(?![a-f\d]))`;
const CSS_NAME_ESCAPE = String.raw`\\(?:${CSS_HEX}(?:[ \t\n\f]|(?![ \t\n\f]))|[^a-f\d\n\f]|$)`;
const CSS_NAME = String.raw`(?:[-\w\u0080-\uFFFF]|${CSS_NAME_ESCAPE})+`;
const CSS_STRING = String.raw`(["'])(?:(?!\1)[^\\\n\f]|${CSS_NAME_ESCAPE}|\\[\n\f])*(?:(\1)|(?=[\n\f]|$))`;
const CSS_STYLE_TOKEN = new RegExp(String.raw`/\*[\s\S]*?(?:\*/|$)|${CSS_STRING}|[#@]?${CSS_NAME}`, 'gi');
const CSS_NAME_ESCAPES = new RegExp(CSS_NAME_ESCAPE, 'gi');
const CSS_QUOTED_URL = /[ \t\n\f]*["']/y;
const CSS_URL_BODY = new RegExp(String.raw`(?:[^)\\]|${CSS_NAME_ESCAPE}|\\(?=[\n\f]))*(\))?`, 'iy');
const PERCENT = String.raw`\d+(?:\.\d+)?%`;
const WEBVTT_REGION_SETTING = new RegExp(String.raw`^(?:id:\S+|width:${PERCENT}|lines:\d+|(?:region|viewport)anchor:${PERCENT},${PERCENT}|scroll:up)$`);

function srtArrowKind(line) {
  const arrow = SRT_ARROW.exec(line);
  if (!arrow) return null;
  const start = line.slice(0, arrow.index).trimEnd();
  const end = line.slice(arrow.index + arrow[0].length).trimStart();
  const startClock = srtClock(start);
  const endClock = srtClock(end);
  // A fractional end can also be followed by cue settings.
  const startIsClock = startClock?.[0] === start;
  const endIsClock = endClock?.[0] === end || Boolean(endClock?.[1]);
  if ((startIsClock && !end) || (!start && endIsClock)) return 'malformed';
  // A pair of whole-second clocks can appear in prose. Look for a fractional field.
  if (startIsClock && endIsClock && (startClock[1] || endClock[1])) return 'malformed';
  // An intact SRT comma stamp and separator can carry a single corrupt end field.
  if (arrow[0].trimStart() === '-->' && SRT_COMMA_STAMP.test(start) && /^[a-z\d?]+$/i.test(end)) return 'malformed';
  // Keep fractional prose alongside cues, including version labels.
  if (startClock?.[1] || (/^\d+[ \t]*:/.test(start) && /[.,]/.test(start))) return 'prose';
  return 'ambiguous';
}

function cssNameEscape(token) {
  const hex = Number.parseInt(token.slice(1), 16);
  const char = Number.isNaN(hex) ? token[1] : hex < 128 ? String.fromCharCode(hex) : '';
  // Only these ASCII characters can contribute to a cue selector or url name.
  return char && /^[a-z-]$/i.test(char) ? char : '_';
}

function maskWebvttStyle(css) {
  const parts = [];
  let at = 0;
  CSS_STYLE_TOKEN.lastIndex = 0;
  for (let match; (match = CSS_STYLE_TOKEN.exec(css));) {
    const [token] = match;
    let masked;
    if (token.startsWith('/*')) masked = '/**/';
    else if (token[0] === '"' || token[0] === "'") masked = match[2] ? '"' : '""';
    else {
      masked = token.replace(CSS_NAME_ESCAPES, cssNameEscape);
      const open = CSS_STYLE_TOKEN.lastIndex;
      if (css[open] === '(' && /^url$/i.test(masked)) {
        CSS_QUOTED_URL.lastIndex = open + 1;
        if (!CSS_QUOTED_URL.test(css)) {
          // An unquoted URL consumes through its unescaped closing parenthesis or EOF, including /*.
          CSS_URL_BODY.lastIndex = open + 1;
          const url = CSS_URL_BODY.exec(css);
          CSS_STYLE_TOKEN.lastIndex = CSS_URL_BODY.lastIndex;
          masked = url[1] ? 'url(")' : '""';
        }
      }
    }
    if (masked === token) continue;
    parts.push(css.slice(at, match.index), masked);
    at = CSS_STYLE_TOKEN.lastIndex;
  }
  parts.push(css.slice(at));
  return parts.join('');
}

const CSS_BLOCK_END = { '{': '}', '(': ')', '[': ']' };
const CSS_IDENT = String.raw`(?:--|-?[_a-z\u0080-\uFFFF])[-\w\u0080-\uFFFF]*`;
const CSS_COMMENT = String.raw`(?:\/\*\*\/)`;
const CSS_TOKEN_SPACE = String.raw`(?:[ \t\n\f]|${CSS_COMMENT})`;
const CSS_TRIVIA = `${CSS_TOKEN_SPACE}*`;
const CSS_GAP = `${CSS_TOKEN_SPACE}+`;
const CSS_PROPERTY = new RegExp(String.raw`(${CSS_IDENT})${CSS_TRIVIA}:`, 'iy');
const CSS_AT_RULE = new RegExp(String.raw`@(${CSS_IDENT})`, 'iy');
const CSS_LAYER_NAME = String.raw`${CSS_IDENT}(?:${CSS_COMMENT}*\.${CSS_COMMENT}*${CSS_IDENT})*`;
const CSS_LAYER_STATEMENT = new RegExp(String.raw`^${CSS_LAYER_NAME}(?:${CSS_TRIVIA},${CSS_TRIVIA}${CSS_LAYER_NAME})*${CSS_TRIVIA}$`, 'i');
// Strings and URL contents are masked before these statements are examined.
const CSS_STATEMENT_SOURCE = String.raw`(?:"|url\(${CSS_TRIVIA}"${CSS_TRIVIA}\))`;
const CSS_NAMESPACE_STATEMENT = new RegExp(String.raw`^(?:${CSS_IDENT}${CSS_GAP})?${CSS_STATEMENT_SOURCE}${CSS_TRIVIA}$`, 'i');
const CSS_CHARSET_STATEMENT = new RegExp(`^"${CSS_TRIVIA}$`);
const CSS_IMPORT_SOURCE = new RegExp(String.raw`^${CSS_STATEMENT_SOURCE}`, 'i');
const CSS_MEDIA_CONDITION = String.raw`\(\)(?: ?(?:and|or) ?\(\))*`;
const CSS_MEDIA_QUERY = String.raw`(?:(?:(?:not|only) )?${CSS_IDENT}(?: and ?${CSS_MEDIA_CONDITION})?|(?:not ?)?${CSS_MEDIA_CONDITION})`;
const CSS_IMPORT_TAIL = new RegExp(String.raw`^(?:layer(?:\(\) ?| |$))?(?:supports\(\) ?)?(?:${CSS_MEDIA_QUERY}(?: ?, ?${CSS_MEDIA_QUERY})*)?$`, 'i');
const CSS_TYPE = String.raw`(?:${CSS_IDENT}|\*)`;
const CSS_TYPE_SELECTOR = new RegExp(String.raw`(?:(?:${CSS_TYPE})?\|)?${CSS_TYPE}`, 'iy');
const CSS_SELECTOR_SUFFIX = new RegExp(String.raw`[.#]${CSS_IDENT}|:(?:\/\*\*\/)*(?:(:)(?:\/\*\*\/)*)?(${CSS_IDENT})`, 'iy');
// A bare descendant chain needs familiar element names throughout.
const HTML_TYPES = new Set((
  'a abbr acronym address area article aside audio b base bdi bdo big blockquote body br button canvas caption center cite code ' +
  'col colgroup data datalist dd del details dfn dialog div dl dt em embed fieldset figcaption figure font footer form frame ' +
  'frameset h1 h2 h3 h4 h5 h6 head header hgroup hr html i iframe img input ins kbd label legend li link main map mark math ' +
  'menu meta meter nav nobr noembed noframes noscript object ol optgroup option output p param picture plaintext pre progress ' +
  'q rp rt ruby s samp script search section select slot small source span strike strong style sub summary sup svg table tbody ' +
  'td template textarea tfoot th thead time title tr track tt u ul var video wbr xmp'
).split(' '));
const CSS_CUSTOM_ELEMENT = /^[a-z][-\w\u0080-\uFFFF]*-/;
const CSS_SPACE = /[ \t\n\f]/;

function skipCssTrivia(css, at) {
  while (at < css.length) {
    if (CSS_SPACE.test(css[at])) at++;
    else if (css.startsWith('/**/', at)) at += 4;
    else break;
  }
  return at;
}

function hasCssSpace(css, start, end) {
  for (let at = start; at < end; at++) {
    if (CSS_SPACE.test(css[at])) return true;
  }
  return false;
}

function skipCssGroup(css, open) {
  const closing = [CSS_BLOCK_END[css[open]]];
  for (let at = open + 1; at < css.length; at++) {
    const token = css[at], end = CSS_BLOCK_END[token];
    if (end) closing.push(end);
    else if (token === closing[closing.length - 1]) {
      closing.pop();
      if (!closing.length) return at + 1;
    }
  }
  return css.length;
}

function readCssStatement(css, start, context = 'rule') {
  let codeTicks = 0, hasInlineCode = false;
  let at = start;
  while (at < css.length) {
    const token = css[at];
    if (context === 'style' && token === '`') {
      // Markdown examples can contain whole rules. Backticks inside CSS blocks are literal.
      let end = at + 1;
      while (css[end] === '`') end++;
      const width = end - at;
      hasInlineCode = true;
      if (!codeTicks) codeTicks = width;
      else if (codeTicks === width) codeTicks = 0;
      at = end;
    } else if (codeTicks) at++;
    else if (token === '(' || token === '[' || (context === 'value' && token === '{')) at = skipCssGroup(css, at);
    else if (token === '{' || token === ';' || token === '}') break;
    else at++;
  }
  return { end: at, hasInlineCode };
}

function hasCssImportTail(css, start) {
  // Parenthesized functions and media conditions were balanced by readCssStatement.
  const parts = [];
  let at = start;
  for (let open; (open = css.indexOf('(', at)) !== -1;) {
    parts.push(css.slice(at, open), '()');
    at = skipCssGroup(css, open);
  }
  parts.push(css.slice(at));
  return CSS_IMPORT_TAIL.test(parts.join('').replace(/(?:[ \t\n\f]|\/\*\*\/)+/g, ' ').trim());
}

function isCssStatementAtRule(css, start, end) {
  CSS_AT_RULE.lastIndex = start;
  const name = CSS_AT_RULE.exec(css)?.[1].toLowerCase();
  if (!name) return false;
  const afterName = CSS_AT_RULE.lastIndex;
  const at = skipCssTrivia(css, afterName);
  if (at === afterName && css[at] !== '"') return false;
  const prelude = css.slice(at, end);
  if (name === 'layer') return CSS_LAYER_STATEMENT.test(prelude);
  if (name === 'charset') return CSS_CHARSET_STATEMENT.test(prelude);
  if (name === 'namespace') return CSS_NAMESPACE_STATEMENT.test(prelude);
  if (name === 'import') {
    const source = CSS_IMPORT_SOURCE.exec(prelude)?.[0];
    return Boolean(source && hasCssImportTail(prelude, source.length));
  }
  return false;
}

function readCssCompound(css, start, nested) {
  CSS_TYPE_SELECTOR.lastIndex = start;
  const type = CSS_TYPE_SELECTOR.exec(css)?.[0];
  let at = start + (type?.length ?? Number(nested && css[start] === '&'));
  let hasSuffix = false, hasAttribute = false, cue = false, bareCue = false;
  while (at < css.length) {
    let next = at;
    while (css.startsWith('/**/', next)) next += 4;
    const token = css[next];
    CSS_SELECTOR_SUFFIX.lastIndex = next;
    const suffix = CSS_SELECTOR_SUFFIX.exec(css);
    if (!suffix && token !== '[') break;
    at = next;
    const cueSuffix = Boolean(suffix?.[1] && /^cue(?:-region)?$/i.test(suffix[2]));
    bareCue = at === start && cueSuffix;
    cue ||= cueSuffix;
    if (suffix) {
      at = CSS_SELECTOR_SUFFIX.lastIndex;
    }
    if (token === '[' || (token === ':' && css[at] === '(')) {
      const end = skipCssGroup(css, at);
      if (/[{}]/.test(css.slice(at, end))) return null;
      at = end;
    }
    hasSuffix = true;
    hasAttribute ||= token === '[';
  }
  if (!hasSuffix && at === start) return null;
  const bareType = type && !hasSuffix && type !== '*' && !type.includes('|') ? type : '';
  const lowerType = bareType.toLowerCase();
  const capitalized = bareType !== lowerType;
  const htmlType = HTML_TYPES.has(lowerType);
  const tagAnchor = htmlType && (!capitalized || bareType === bareType.toUpperCase());
  const bracketedWord = css[start] === '[' && /^\[\w+\]$/.test(css.slice(start, at).replace(/\/\*\*\//g, ''));
  const explicitSyntax = (!bareType && !bracketedWord) || CSS_CUSTOM_ELEMENT.test(bareType);
  return { end: at, cue, bareCue, bareType, capitalized, htmlType, tagAnchor, explicitSyntax, bracketedWord, hasAttribute };
}

const cssCombinatorWidth = (css, at) => css.startsWith('||', at) ? 2 : '>+~'.includes(css[at]) ? 1 : 0;

function cssRulePrelude(css, start, end, nested = false) {
  if (start === end) return null;
  CSS_AT_RULE.lastIndex = start;
  if (CSS_AT_RULE.test(css) && css[CSS_AT_RULE.lastIndex] !== ':') return { kind: 'at-rule' };
  let listHasCue = false, listHasOther = false, bareCueList = true, needsBody = false, hasAttributeChain = false;
  let at = start;
  while (at < end) {
    let combinator = nested ? cssCombinatorWidth(css, at) : 0;
    let compoundCount = 0, bareCount = 0, loneBare, allTagsOrAttributes = true;
    let cue = false, bareCue = false, explicitSyntax = false;
    let hasBracketedWord = false, hasTagAnchor = false, hasUnfamiliarBareType = false, hasAttribute = false;
    while (true) {
      if (combinator) at = skipCssTrivia(css, at + combinator);
      const compound = readCssCompound(css, at, nested);
      if (!compound) return null;
      cue ||= compound.cue;
      bareCue = !compoundCount && !combinator && compound.bareCue;
      explicitSyntax ||= Boolean(combinator) || compound.explicitSyntax;
      hasBracketedWord ||= compound.bracketedWord;
      hasTagAnchor ||= compound.tagAnchor;
      hasAttribute ||= compound.hasAttribute;
      if (compound.bareType) {
        bareCount++;
        loneBare = compound;
        hasUnfamiliarBareType ||= !compound.htmlType;
      }
      compoundCount++;
      allTagsOrAttributes &&= compound.tagAnchor || compound.bracketedWord;
      const gapStart = compound.end;
      at = skipCssTrivia(css, gapStart);
      if (at === end || css[at] === ',') break;
      combinator = cssCombinatorWidth(css, at);
      if (!combinator && !hasCssSpace(css, gapStart, at)) return null;
    }
    // In a mixed-case chain, a bracketed word needs a recognizable tag and no unfamiliar bare words.
    explicitSyntax ||= hasBracketedWord && hasTagAnchor && !hasUnfamiliarBareType;
    if (!explicitSyntax && bareCount > 1 && !allTagsOrAttributes) return null;
    if (!explicitSyntax && bareCount === 1 && loneBare.capitalized) {
      const { bareType } = loneBare;
      if (bareType !== bareType.toUpperCase() && !loneBare.htmlType) return null;
      // A lone capitalized word needs its own CSS body.
      needsBody = true;
    }
    hasAttributeChain ||= compoundCount > 1 && hasAttribute;
    listHasCue ||= cue;
    listHasOther ||= !cue;
    bareCueList &&= bareCue;
    if (at === end) break;
    at = skipCssTrivia(css, at + 1);
    if (at === end) return null;
  }
  if (!listHasCue) return { kind: 'selector', needsBody, hasAttributeChain };
  if (needsBody) return null;
  if (bareCueList) return { kind: 'bare-cue' };
  return { kind: listHasOther ? 'mixed-cue' : 'cue' };
}

function readCssBlock(css, open) {
  const stack = [];
  let empty = true, hasDeclaration = false, hasRule = false;
  for (let at = open + 1; at < css.length;) {
    at = skipCssTrivia(css, at);
    if (css[at] === '}') {
      if (!stack.length) return { end: at + 1, closed: true, empty, hasDeclaration, hasRule };
      const parent = stack.pop();
      hasRule = parent.hasRule || hasDeclaration || hasRule || (empty && !parent.prelude.needsBody);
      hasDeclaration = parent.hasDeclaration;
      empty = false;
      at++;
      continue;
    }
    if (at === css.length) break;
    empty = false;
    const { end } = readCssStatement(css, at);
    CSS_PROPERTY.lastIndex = at;
    const property = CSS_PROPERTY.exec(css)?.[1];
    if (css[end] === '{') {
      if (property?.startsWith('--')) {
        // Braces in a custom property are part of the value.
        hasDeclaration = true;
        at = readCssStatement(css, end, 'value').end;
      } else {
        const prelude = cssRulePrelude(css, at, end, true);
        if (prelude) {
          stack.push({ hasDeclaration, hasRule, prelude });
          empty = true;
          hasDeclaration = hasRule = false;
          at = end + 1;
        } else at = skipCssGroup(css, end);
      }
    } else {
      hasDeclaration ||= Boolean(property);
      if (css[end] === ';') hasRule ||= isCssStatementAtRule(css, at, end);
      at = css[end] === ';' ? end + 1 : end;
    }
  }
  const root = stack[0] ?? { hasDeclaration, hasRule };
  return { end: css.length, closed: false, empty: !stack.length && empty, ...root };
}

function hasWebvttStyle(css) {
  const masked = maskWebvttStyle(css);
  let boundary = true, hasAttributeRule = false;
  for (let at = skipCssTrivia(masked, 0); at < masked.length; at = skipCssTrivia(masked, at)) {
    const { end, hasInlineCode } = readCssStatement(masked, at, 'style');
    if (masked[end] === '{') {
      const prelude = boundary && !hasInlineCode && cssRulePrelude(masked, at, end);
      if (prelude) {
        const block = readCssBlock(masked, end);
        const { closed, empty, hasDeclaration, hasRule } = block;
        const hasCssBody = hasDeclaration || hasRule;
        boundary = closed && (hasCssBody || (empty && !prelude.needsBody));
        // A standalone cue selector can confirm STYLE even if the source ends at the opening brace.
        if (prelude.kind === 'bare-cue' && (empty || hasCssBody)) return true;
        if (prelude.kind === 'cue' && (boundary || hasCssBody)) return true;
        // A mixed list needs direct declarations to distinguish it from prose with placeholders.
        if (prelude.kind === 'mixed-cue' && (hasDeclaration || (closed && empty))) return true;
        // Without a cue selector, an attribute chain needs a complete rule and no trailing prose.
        if (prelude.hasAttributeChain && closed && hasCssBody) hasAttributeRule = true;
        at = block.end;
      } else {
        boundary = false;
        at = skipCssGroup(masked, end);
      }
    } else {
      boundary &&= masked[end] === ';' && (at === end || (!hasInlineCode && isCssStatementAtRule(masked, at, end)));
      at = end + 1;
    }
  }
  return boundary && hasAttributeRule;
}

function hasWebvttMetadata([heading, ...body], block) {
  // A bare NOTE can be a prose heading. An inline note can confirm a header with trailing text.
  if (/^NOTE[ \t]/.test(heading)) return true;
  if (heading === 'STYLE') return body.length > 0 && hasWebvttStyle(block.slice(block.indexOf('\n') + 1));
  return heading === 'REGION' && body.some((line) => line.split(/[ \t]+/).some((setting) => WEBVTT_REGION_SETTING.test(setting)));
}

function cueTextRuns(text) {
  const tag = /<(?:\/?(?:[biucv]|ruby|rt|lang)(?:\.[^\t\n\f\r .&<>]+)*(?:[ \t\f]|>)|(?:\d{2,}:)?[0-5]\d:[0-5]\d\.\d{3}>)/g;
  const parts = [];
  let start = 0;
  for (let match; (match = tag.exec(text));) {
    let end = tag.lastIndex;
    if (text[end - 1] !== '>') {
      // An annotation can contain '<'. Consume through the first '>' or keep the unclosed tail as text.
      const close = text.indexOf('>', end);
      if (close < 0) break;
      end = close + 1;
    }
    parts.push(text.slice(start, match.index));
    start = tag.lastIndex = end;
  }
  parts.push(text.slice(start));
  return parts;
}

const cueSeconds = (stamp) => {
  const parts = stamp.replace(',', '.').split(':').map(Number);
  const seconds = parts.pop(), minutes = parts.pop(), t = (parts[0] ?? 0) * 3600 + minutes * 60 + seconds;
  return seconds < 60 && minutes < 60 && Number.isSafeInteger(Math.floor(t)) ? t : NaN;
};

function subtitleLines(source) {
  const webvtt = /^WEBVTT(?:[ \t\n]|$)/.test(source);
  // Only spaces and tabs count as blank-line padding in WebVTT.
  const blocks = source.trim().split(webvtt ? /\n(?:[ \t]*\n)+/ : /\n(?:[^\S\n]*\n)+/);
  if (webvtt) blocks.shift();

  // A header with trailing text can also be prose. Cue or metadata blocks confirm the format.
  let hasSubtitleSyntax = /^WEBVTT[ \t]*(?:\n|$)/.test(source);
  let hasNumberedCue = false, hasAmbiguousArrow = false, hasPlainProse = false, hasProse = false, hasMalformedCue = false;
  let timedCueCount = 0;
  const out = [];
  for (const block of blocks) {
    const lines = block.split('\n').map((line) => line.trim());
    const numbered = SRT_INDEX.test(lines[0]);
    const second = lines[1] ?? '';
    const first = TIMING.exec(lines[0]);
    // A timing line on line two makes STYLE, REGION, or NOTE a cue identifier.
    const hasIdentifier = numbered || (webvtt && !lines[0].includes('-->'));
    const match = first || (hasIdentifier && TIMING.exec(second));
    if (!match) {
      if (webvtt) {
        hasSubtitleSyntax ||= hasWebvttMetadata(lines, block);
        continue;
      }
      // An isolated run of numbers needs surrounding prose to distinguish it from cue indices.
      if (lines.every((line) => !line || SRT_INDEX.test(line))) {
        if (lines.some(Boolean)) out.push({ numericBlock: lines });
        continue;
      }
      const timingAt = numbered ? 1 : 0;
      const kind = srtArrowKind(lines[timingAt] ?? '');
      if (kind === 'malformed') {
        hasMalformedCue = true;
        continue;
      }
      // Outside the timing position, an arrow is prose even if its line looks like a cue.
      if (!kind && !lines.slice(timingAt + 1).some((line) => SRT_ARROW.test(line))) hasPlainProse = true;
      else hasAmbiguousArrow ||= !numbered || kind !== 'prose';
      hasProse = true;
      out.push(...paragraphLines(lines));
      continue;
    }
    hasSubtitleSyntax = true;
    hasNumberedCue ||= numbered && !first;
    const t = cueSeconds(match[1]), end = cueSeconds(match[2]);
    if (!(end > t)) {
      if ((numbered && !first) || match[1].includes(',') || match[2].includes(',')) hasMalformedCue = true;
      // Keep ambiguous dotted examples available when an SRT cue forces the mixed-prose result.
      else if (!webvtt) out.push({ dottedExample: lines });
      continue;
    }
    timedCueCount++;
    // Decode each run of text separately so references cannot span stripped tags.
    const payload = lines.slice(first ? 1 : 2).filter(Boolean).join(' ');
    const text = cueTextRuns(payload).map(decodeHtmlReferences).join('').trim();
    if (text) out.push({ t, end, text });
  }
  // A numbered cue or multiple timed cues distinguish SRT from prose with a lone cue-like example.
  if (hasMalformedCue || (!hasPlainProse && hasSubtitleSyntax && (!hasAmbiguousArrow || hasNumberedCue || timedCueCount > 1))) {
    return out.flatMap((entry) => {
      const deferred = entry.dottedExample ?? entry.numericBlock;
      if (!deferred) return [entry];
      return hasProse ? paragraphLines(deferred) : [];
    });
  }
  return null;
}

function paragraphLines(lines) {
  const out = [];
  let cur = null;
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { cur = null; continue; }
    const m = line.match(TIME);
    if (m) { cur = { t: Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]), text: line.slice(m[0].length) }; out.push(cur); continue; }
    if (cur) cur.text = cur.text ? `${cur.text} ${line}` : line;
    else { cur = { t: null, text: line }; out.push(cur); }
  }
  return out;
}

// Paragraphs have a start in seconds (t, null for untimed text). Subtitle cues also have an end.
export function transcriptLines(text) {
  const source = String(text ?? '').slice(0, TRANSCRIPT_MAX);
  const subtitles = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
  return subtitleLines(subtitles) ?? paragraphLines(source.split(/\r?\n/));
}

// The button and the closed text, after the player (audio-block.js audioHtml). id, when given, ties the button to the text.
export function transcriptHtml(v, id = '') {
  const lines = transcriptLines(v?.auTranscript);
  if (!lines.length) return '';
  const ps = lines.map(({ t, end, text }) => (t === null ? `<p class="audio-tr-line">${esc(text)}</p>`
    : `<p class="audio-tr-line" data-t="${t}"${end === undefined ? '' : ` data-end="${end}"`}><button type="button" class="audio-tr-at" data-t="${t}" aria-label="Play from ${clock(t)}">${clock(t)}</button> ${esc(text)}</p>`)).join('');
  const ctl = id ? ` aria-controls="${esc(id)}"` : '', tid = id ? ` id="${esc(id)}"` : '';
  return `<div class="audio-transcript"><button type="button" class="audio-tr-toggle" aria-expanded="false"${ctl}>Transcript</button><div class="audio-tr-text" role="region" aria-label="Transcript"${tid} hidden>${ps}</div></div>`;
}

// The button opens and closes the text; a time seeks its player and plays; the line being heard gets is-now. off(): the
// editor's canvas outside Preview, where nothing moves. Bound on the document once; TRANSCRIPT_SCRIPT runs it alone, so it
// names nothing outside itself.
export function bindTranscripts(doc, off = () => false) {
  const win = doc.defaultView;
  if (win.__audioTranscripts) return;
  win.__audioTranscripts = true;
  const playerOf = (tr) => { const p = tr && tr.previousElementSibling; return p && p.matches('.audio-player') ? p.querySelector('audio') : null; };
  doc.addEventListener('click', (e) => {
    const t = e.target.closest ? e.target : null, tr = t && t.closest('.audio-transcript');
    if (!tr || off()) return;
    const tog = t.closest('.audio-tr-toggle'), at = t.closest('.audio-tr-at');
    if (tog) {
      const text = tr.querySelector('.audio-tr-text'), open = text.hidden;
      text.hidden = !open;
      tog.setAttribute('aria-expanded', String(open));
    } else if (at) {
      const a = playerOf(tr);
      if (!a) return;
      a.currentTime = Number(at.dataset.t) || 0;
      a.play().catch(() => {});
    }
  });
  const mark = (a) => {
    const box = a.closest('.audio-player'), tr = box && box.nextElementSibling;
    if (!tr || !tr.matches('.audio-transcript')) return;
    const now = a.currentTime || 0;
    let hit = null, latest = -Infinity;
    for (const p of tr.querySelectorAll('.audio-tr-line[data-t]')) {
      const t = Number(p.dataset.t);
      const active = p.dataset.end === undefined ? t <= now + 0.05 : t <= now && now < Number(p.dataset.end);
      if (active && t >= latest) { hit = p; latest = t; }
    }
    if (a.paused && !now) hit = null;
    for (const p of tr.querySelectorAll('.audio-tr-line.is-now')) if (p !== hit) { p.classList.remove('is-now'); p.removeAttribute('aria-current'); }
    if (hit && !hit.classList.contains('is-now')) { hit.classList.add('is-now'); hit.setAttribute('aria-current', 'true'); }
  };
  for (const type of ['timeupdate', 'seeked', 'play', 'ended']) {
    doc.addEventListener(type, (e) => { if (e.target instanceof win.HTMLAudioElement) mark(e.target); }, true);
  }
}
export const TRANSCRIPT_SCRIPT = `(${bindTranscripts})(document);`;

// Export Markdown: the paragraphs under the track, each timed one led by its time. md: the Markdown escape.
export const transcriptMarkdown = (v, md) => transcriptLines(v?.auTranscript).map(({ t, text }) => (t === null ? md(text) : `${clock(t)} ${md(text)}`)).join('\n\n');
