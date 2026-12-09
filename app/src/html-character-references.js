/* Named character references generated from https://html.spec.whatwg.org/entities.json
 * Copyright © WHATWG (Apple, Google, Mozilla, Microsoft).
 * BSD 3-Clause License
 *
 * Redistribution and use in source and binary forms, with or without
 * modification, are permitted provided that the following conditions are met:
 *
 * 1. Redistributions of source code must retain the above copyright notice, this
 *    list of conditions and the following disclaimer.
 *
 * 2. Redistributions in binary form must reproduce the above copyright notice,
 *    this list of conditions and the following disclaimer in the documentation
 *    and/or other materials provided with the distribution.
 *
 * 3. Neither the name of the copyright holder nor the names of its
 *    contributors may be used to endorse or promote products derived from
 *    this software without specific prior written permission.
 *
 * THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
 * AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
 * IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE ARE
 * DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE LIABLE
 * FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR CONSEQUENTIAL
 * DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF SUBSTITUTE GOODS OR
 * SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS INTERRUPTION) HOWEVER
 * CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN CONTRACT, STRICT LIABILITY,
 * OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE) ARISING IN ANY WAY OUT OF THE USE
 * OF THIS SOFTWARE, EVEN IF ADVISED OF THE POSSIBILITY OF SUCH DAMAGE.
 */
import { HTML_NAMED_REFERENCES as NAMED } from './html-named-references.js';

const C1 = '€\u0081‚ƒ„…†‡ˆ‰Š‹Œ\u008dŽ\u008f\u0090‘’“”•–—˜™š›œ\u009džŸ';

function decodeNumeric(code) {
  if (!code || code > 0x10ffff || (code >= 0xd800 && code <= 0xdfff)) return '\ufffd';
  return C1[code - 0x80] ?? String.fromCodePoint(code);
}

// HTML attributes normalize newlines and NULs, and restrict names without a semicolon.
export const decodeAttribute = (value = '') => value.replace(/\r\n?|\0/g, (c) => c === '\0' ? '\ufffd' : '\n').replace(
  /&(?:#(?:[xX]([0-9a-fA-F]+)|([0-9]+));?|([a-zA-Z][0-9a-zA-Z]{0,30})(;)?)/g,
  (ref, hex, decimal, name, semicolon, at, source) => {
    if (!name) return decodeNumeric(hex ? parseInt(hex, 16) : Number(decimal));
    if (!semicolon && /[0-9a-zA-Z=]/.test(source[at + ref.length] ?? '')) return ref;
    const key = semicolon ? name + semicolon : name;
    return Object.hasOwn(NAMED, key) ? NAMED[key] : ref;
  },
);

// HTML text character references, as used in WebVTT cue text.
export function decodeHtmlReferences(text) {
  // The longest name has 31 characters before its semicolon.
  return text.replace(/&(?:#(\d+|x[\da-f]+);?|([a-z0-9]{1,31};?))/gi, (match, numeric, name) => {
    if (numeric) return decodeNumeric(Number(numeric[0].toLowerCase() === 'x' ? `0${numeric}` : numeric));
    // Legacy names without a semicolon can match a prefix in HTML text.
    for (let length = name.length; length > 0; length--) {
      const key = name.slice(0, length);
      if (Object.hasOwn(NAMED, key)) return NAMED[key] + name.slice(length);
    }
    return match;
  });
}
