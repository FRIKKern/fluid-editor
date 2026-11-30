# Fixtures

| What | Where | Written by |
|---|---|---|
| One captured Fluid Engine section `<style>` per file, CSS only | `css/<host>--<sectionId>.css` | `scripts/extract-fixtures.mjs`, `scripts/oracle-import.mjs` |
| Source URL, section id, capture date and sha256 for each file | `index.json` | `scripts/extract-fixtures.mjs`, `scripts/oracle-import.mjs` |
| Raw pages, with other people's content; never committed | `raw/<host>.html` | `scripts/capture.mjs` (`npm run capture`), or saved by hand |
| Block design rules from the raw pages, read by `check-design` | `design.json` | `scripts/extract-design.mjs` (`npm run extract-design`) |
| Public Fluid Engine sites to capture, one URL per line, read by `scripts/capture.mjs` | `sites.txt` | by hand |
| The imported oracle pages: sections, blocks, styles | `oracle/<page>.json` | `scripts/oracle-import.mjs` |

Add a site: put its URL in `sites.txt` and run `npm run capture`, or save the page as `raw/<host>.html`; then run `node scripts/extract-fixtures.mjs`. Gate A fails on a file whose sha256 does not match `index.json` (QUALITY.md, O3).
