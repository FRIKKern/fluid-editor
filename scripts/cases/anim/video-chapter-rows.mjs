// A Video's Chapters rows (video-chapter-rows.js) write Description lines that the published page reads back as chapter
// buttons with its own parser (video-chapters.js chapterTimes): every line the rows write reads back with the same time
// and name. Also the time box's forms (readTime), a row past the clip's end, and sorting that leaves other lines put.
import { readTime, chaptersFromText, setChapter, addChapter, removeChapter, sortChapters, chapterRowsHtml } from '../../../app/src/video-chapter-rows.js';
import { chapterTimes } from '../../../app/src/video-chapters.js';

export default function videoChapterRows({ is }) {
  const J = JSON.stringify;
  const pairs = (list) => list.map(({ t, name }) => ({ t, name }));
  // The published page's chapters: its named times (a bracketed time such as '(2:05)' has no name and is no chapter).
  const named = (text) => pairs(chapterTimes(text).filter((c) => c.name));
  const agree = (what, text) => {
    const rows = pairs(chaptersFromText(text)), page = named(text);
    is(`Video chapter rows: ${what}: the page reads ${J(rows)} (${J(page)})`, rows.length > 0 && J(rows) === J(page));
  };

  let text = 'Intro\n0:10 Opening\nsee (2:05) for the bridge\n1:30 - Chorus';
  agree('a mixed Description', text);
  text = setChapter(text, 0, readTime('1:5'), 'Verse');
  is(`Video chapter rows: setChapter writes '1:05 Verse' (${J(text)})`, text.split('\n')[1] === '1:05 Verse');
  agree('after setChapter', text);
  text = addChapter(text, 3725, 'Outro');
  is(`Video chapter rows: addChapter at 3725 s writes '1:02:05 Outro' (${J(text)})`, text.split('\n').at(-1) === '1:02:05 Outro');
  agree('after addChapter', text);
  text = addChapter(text, 20.7, 'Hook');
  text = sortChapters(text);
  is(`Video chapter rows: sortChapters keeps 'Intro' at line 0 and the bracket line at 2 (${J(text)})`,
    text.split('\n')[0] === 'Intro' && text.split('\n')[2] === 'see (2:05) for the bridge');
  const times = chaptersFromText(text).map((c) => c.t);
  is(`Video chapter rows: sortChapters puts the rows in time order (${J(times)})`, J(times) === J([...times].sort((a, b) => a - b)) && times.length === 4);
  agree('after sortChapters', text);
  agree('after removeChapter', removeChapter(text, 1));

  // The time box's forms.
  for (const [s, t] of [['1:5', 65], ['95', 95], ['1:35', 95], ['1:02:05', 3725], ['', null], ['1:75', null], ['abc', null]]) {
    is(`Video chapter rows: readTime(${J(s)}) is ${t} (${readTime(s)})`, readTime(s) === t);
  }
  const one = (t) => chaptersFromText(addChapter('', t, 'X'))[0]?.t;
  is(`Video chapter rows: '1:5' writes '1:05' (${J(addChapter('', readTime('1:5'), 'X'))})`, addChapter('', readTime('1:5'), 'X') === '1:05 X');
  for (const t of [0, 59, 65, 600, 3599, 3600, 3725, 35999]) {
    const line = addChapter('', t, 'X');
    is(`Video chapter rows: ${t} s writes ${J(line)} and reads back as ${t}`, one(t) === t && J(named(line)) === J([{ t, name: 'X' }]));
  }

  // A row past the clip's end.
  const html = chapterRowsHtml('0:30 A\n2:00 B', '1:00');
  const rows = html.split('data-chapter="').slice(1);
  is(`Video chapter rows: past 1:00, the 2:00 row is marked and the 0:30 row is not (${html})`,
    rows.length === 2 && !rows[0].includes('Past the end') && rows[1].includes('Past the end of the video') && rows[0].includes('aria-invalid="false"')
    && html.includes('bp-vchap-row is-past" data-chapter="1"') && !html.includes('is-past" data-chapter="0"') && rows[1].includes('aria-invalid="true"'));
}
