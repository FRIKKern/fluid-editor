import { pageImages } from '../../../app/src/sitemap-images.js';

const tableTags = ['td', 'th', 'tr', 'thead', 'tbody', 'tfoot', 'caption', 'colgroup', 'col'];
const visible = '<img src=visible.png>';
const excluded = '<img src=excluded.png>';
const foreignStyle = `<style>${visible}</style>`;

export const cases = [
  ...['td', 'th'].flatMap(cell => tableTags.map(tag => [
    `An opening ${tag} closes a ${cell} and its hidden section`,
    `<table><tr><${cell}><section hidden><${tag}>${visible}</table>`,
  ])),
  ...['caption', 'tbody', 'thead', 'tfoot', 'tr'].map(tag => [
    `A new row or cell clears the hidden section from ${tag} mode`,
    `<table><${tag}><section hidden>${excluded}<td>${visible}</table>`,
  ]),
  ...['td', 'tr', 'tbody', 'table'].map(tag => [
    `A closing ${tag} clears its hidden cell contents`,
    `<table><td><section hidden>${excluded}</${tag}>${visible}`,
  ]),
  ['A nested table outside a cell or caption closes the previous table',
    `<table><tbody><tr><section hidden><table>${visible}</table>`],
  ...['td', 'caption'].map(tag => [
    `A nested table in a ${tag} leaves its outer section hidden`,
    `<table><${tag}><section hidden><table><td>${excluded}</table>${excluded}</section>${visible}</table>`,
  ]),
  ['An implied colgroup closes before the next non-column tag',
    `<table><col><section hidden>${excluded}<tr><td>${visible}</table>`],
  ['A column end tag is ignored while a colgroup is open',
    `<table><colgroup></col><col><section hidden>${excluded}<tbody><td>${visible}</table>`],
  ['Fostered images retain an enclosing hidden section outside the table',
    `<section hidden><table><tr>${excluded}<td>${excluded}</table></section>${visible}`],
  ['An unmatched cell or row-group end tag leaves the cell open',
    `<table><tbody><tr><td><section hidden></th></thead>${excluded}</td>${visible}</table>`],
  ['An unmatched row-group end tag leaves the row open',
    `<table><tbody><tr><section hidden></thead>${excluded}<td>${visible}</table>`],
  ['Table closure inside a template stops at the template boundary',
    `<table><td><section hidden><template><table><td></table></table></template>${excluded}<td>${visible}</table>`],
  ['An outer table end tag cannot escape an open template cell',
    `<table><td><template><td></table>${excluded}</template>${visible}`],
  ['An outer table cannot close for a new table across a template row',
    `<table><colgroup><template><tr><table>${excluded}</template>${visible}`],
  ['A template colgroup mode with no colgroup ignores a plaintext start tag',
    `<template><col><plaintext></template>${visible}`],
  ['A table-mode form never blocks a foreign integration point from closing',
    `<table><svg><foreignObject><form></foreignObject>${foreignStyle}</svg></table>`],
  ['An HTML table start tag in an SVG integration point clears fostered content',
    `<table><svg><foreignObject><section hidden><tr><td>${visible}</table>`],
  ['An implied cell close leaves its SVG integration point able to end',
    `<svg><foreignObject><table><td><section hidden><td></table></foreignObject>${foreignStyle}</svg>`],
  ['A standards-mode table closes a paragraph before opening the table',
    `<!doctype html><svg><foreignObject><p><table></table></foreignObject>${foreignStyle}</svg>`],
  ['A quirks-mode table leaves the paragraph open',
    `<svg><foreignObject><p><table></table></foreignObject><style>${excluded}</style></p></foreignObject>${foreignStyle}</svg>`],
  ...[['li', 'li'], ['dd', 'dd'], ['dt', 'dd'], ['dd', 'dt'], ['dt', 'dt']].flatMap(([first, next]) => [
    [`An opening ${next} closes a ${first} through an open div`,
      `<${first}><div><${next}></${next}><section hidden></${first}>${excluded}</section>${visible}`],
    [`An implied ${first} close leaves foreignObject able to end`,
      `<svg><foreignObject><${first}><${next}></${next}></foreignObject>${foreignStyle}</svg>`],
  ]),
  ['An intervening special element prevents an implicit list-item close',
    `<li><section hidden><li>${excluded}</li></section>${visible}`],
  ['An SVG integration point prevents a list item from closing an outer item',
    `<li><svg><foreignObject><li></li></foreignObject></svg><section hidden></li>${visible}`],
  ['A nested list leaves the outer li open',
    `<li><ul><li></li></ul><section hidden></li>${visible}`],
  ['A removed form no longer blocks an implied list-item close',
    `<svg><foreignObject><li><form><span></form><li></li></foreignObject>${foreignStyle}</svg>`],
  ['A nested button closes the open button and its hidden section',
    `<button><section hidden><button>${visible}</button>`],
  ['A nested button closes the old button at an SVG integration point',
    `<svg><foreignObject><button><span><button></button></foreignObject>${foreignStyle}</svg>`],
  ['An object keeps the outer button out of scope',
    `<button><section hidden><object><button>${excluded}</button></object></section>${visible}`],
  ['A block start tag closes the paragraph before the integration point ends',
    `<svg><foreignObject><p><div></div></foreignObject>${foreignStyle}</svg>`],
  ['The current button bounds paragraph scope',
    `<svg><foreignObject><p><button><div></div></button></foreignObject><style>${excluded}</style></p></foreignObject>${foreignStyle}</svg>`],
  ...['h1', 'h2', 'h3', 'h4', 'h5', 'h6'].map(tag => [
    `An opening ${tag} replaces the current HTML heading`,
    `<math><mtext><h1><${tag}></${tag}></mtext>${foreignStyle}</math>`,
  ]),
  ['A heading start tag leaves a noncurrent outer heading open',
    `<svg><foreignObject><h1><span><h2></h2></span></foreignObject><style>${excluded}</style></h1></foreignObject>${foreignStyle}</svg>`],
  ['A heading end tag closes the in-scope heading regardless of its level',
    `<h2><section hidden></h3>${visible}`],
  ...['option', 'optgroup'].map(tag => [
    `An opening ${tag} closes a current option outside select`,
    `<svg><foreignObject><option><${tag}></${tag}></foreignObject>${foreignStyle}</svg>`,
  ]),
  ['An optgroup start outside select leaves a previous optgroup open',
    `<svg><foreignObject><optgroup><optgroup></optgroup></foreignObject><style>${excluded}</style></optgroup></foreignObject>${foreignStyle}</svg>`],
  ...['option', 'optgroup', 'hr'].map(tag => [
    `An opening ${tag} generates implied ends inside a customizable select`,
    `<select><li><${tag}>${tag === 'hr' ? '' : `</${tag}>`}<section hidden></li>${excluded}</section></select>${visible}`,
  ]),
  ['A nested select closes the old select at a foreign integration point',
    `<math><mtext><select><optgroup><option><select></mtext>${foreignStyle}</math>`],
  ['A hidden input in table mode leaves the customizable select open',
    `<table><select><input type=HIDDEN><section hidden></select>${visible}</table>`],
  ...['rb', 'rp', 'rt', 'rtc'].map(tag => [
    `An opening ${tag} generates implied ends inside ruby`,
    `<ruby><li><${tag}></${tag}><section hidden></li>${excluded}</section></ruby>${visible}`,
  ]),
  ['A ruby annotation start tag preserves the open rtc inside foreignObject',
    `<svg><foreignObject><ruby><rtc><rt><rp></rp><svg></rtc><style>${excluded}</style></ruby></foreignObject>${foreignStyle}</svg>`],
  ['CDATA stays foreign after the implied list-item close and explicit foreignObject close',
    `<svg><foreignObject><li><li></li></foreignObject><![CDATA[>${excluded}]]>${foreignStyle}</svg>`],
];

export default ({ query }) => {
  const base = 'https://example.com';
  for (const [label, html] of cases) {
    const actual = pageImages(base, 'index.html', html);
    query(actual.length === 1 && actual[0] === `${base}/visible.png`, label);
  }
};
