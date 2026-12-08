import { TRANSCRIPT_SCRIPT, transcriptHtml, transcriptLines, transcriptMarkdown } from '../../../app/src/audio-transcript.js';

export default function audioTranscriptEdges({ is }) {
  const vtt = '\uFEFFWEBVTT\r\nKind: captions\r\n\r\nNOTE ignored\r\ncomment\r\n\r\ncue id\r\n00:01.250 --> 00:03.000 align:start\r\n<v Pat><b>A &amp; B</b></v>\r\n&lt;hello&gt;\r\n\r\n00:03.000 --> 00:05.000\r\nNext line';
  const vttLines = [{ t: 1.25, text: 'A & B <hello>' }, { t: 3, text: 'Next line' }];
  is('WebVTT uses cue starts and skips the header, note, cue id, and settings', JSON.stringify(transcriptLines(vtt)) === JSON.stringify(vttLines));

  const srt = '1\r00:00:02,500 --> 00:00:04,000\rSay <b>hello</b> & goodbye\r\r2\r00:00:01,000 --> 00:00:01,500\rEarlier cue\r\r3\r00:00:09,000 --> 00:00:08,000\rReversed cue';
  const srtLines = [{ t: 2.5, text: 'Say hello & goodbye' }, { t: 1, text: 'Earlier cue' }];
  is('SRT skips sequence numbers and reversed ranges and keeps the file order', JSON.stringify(transcriptLines(srt)) === JSON.stringify(srtLines));
  is('Ordinary transcripts keep paragraphs and minute-only times', JSON.stringify(transcriptLines('Chapter 1\n\n75:05 Words\ncontinue')) === JSON.stringify([
    { t: null, text: 'Chapter 1' }, { t: 4505, text: 'Words continue' },
  ]));

  const html = transcriptHtml({ auTranscript: vtt }, 'talk"&');
  is('Transcript HTML keeps exact cue starts and escapes text and the region id', html.includes('data-t="1.25" aria-label="Play from 0:01"') && html.includes('A &amp; B &lt;hello&gt;') && html.includes('id="talk&quot;&amp;"'));
  const markup = 'WEBVTT\n\n00:01.000 --> 00:03.000\n<em>literal</em> &amp;lt;';
  is('Unsupported cue tags remain safely escaped and entities decode once', transcriptHtml({ auTranscript: markup }).includes('&lt;em&gt;literal&lt;/em&gt; &amp;lt;'));
  is('Markdown export gets plain cue text and a whole-second clock label', transcriptMarkdown({ auTranscript: vtt }, (s) => `[${s}]`) === '0:01 [A & B <hello>]\n\n0:03 [Next line]');

  const rows = ['12', '5', '20'].map((t) => ({
    dataset: { t },
    classList: { marked: false, contains() { return this.marked; }, add() { this.marked = true; } },
    setAttribute() {},
  }));
  const transcript = { matches: () => true, querySelectorAll: (q) => q.endsWith('[data-t]') ? rows : [] };
  class Audio {
    currentTime = 14;
    closest() { return { nextElementSibling: transcript }; }
  }
  const handlers = new Map(), doc = { defaultView: { HTMLAudioElement: Audio }, addEventListener: (type, run) => handlers.set(type, run) };
  new Function('document', TRANSCRIPT_SCRIPT)(doc);
  handlers.get('timeupdate')({ target: new Audio() });
  is('The published transcript marks the closest past cue when cue times are out of order', rows[0].classList.marked && !rows[1].classList.marked);
}
