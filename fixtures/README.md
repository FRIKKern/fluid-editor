# Fixtures

| What | Where | Written by |
|---|---|---|
| One captured Fluid Engine section `<style>` per file, CSS only | `css/<host>--<sectionId>.css` | `scripts/extract-fixtures.mjs`, `scripts/oracle-import.mjs` |
| Source URL, section id, capture date and sha256 for each file | `index.json` | `scripts/extract-fixtures.mjs`, `scripts/oracle-import.mjs` |
| Raw pages, with other people's content; never committed: the home page, and inner pages with the path's slashes and other marks turned to `-` | `raw/<host>.html`, `raw/<host>--<path>.html` | `scripts/capture.mjs` (`npm run capture`), or saved by hand |
| Source URL and capture date for each raw page, read by `scripts/extract-fixtures.mjs` | `raw/<name>.json`, beside `raw/<name>.html` | `scripts/capture.mjs` (`npm run capture`), or by hand |
| Block design rules from the raw pages, read by `check-design` | `design.json` | `scripts/extract-design.mjs` (`npm run extract-design`) |
| Public Fluid Engine sites to capture, one URL per line, read by `scripts/capture.mjs` | `sites.txt` | by hand |
| The imported oracle pages: sections, blocks, styles | `oracle/<page>.json` | `scripts/oracle-import.mjs` |

Add a site: put its URL in `sites.txt` and run `npm run capture`, or save the page by hand; then run `node scripts/extract-fixtures.mjs`. A page saved by hand with no `.json` beside it is read as `https://<host>/` with today's date, so save only a home page that way, as `raw/<host>.html`. An inner page saved by hand needs `raw/<host>--<path>.html` plus `raw/<host>--<path>.json` holding `{ "url": "<its URL>", "capturedAt": "YYYY-MM-DD" }`; without the `.json`, its host is read as `<host>--<path>`. Gate A fails on a file whose sha256 does not match `index.json` (QUALITY.md, O3).
