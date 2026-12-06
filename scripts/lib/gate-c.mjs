// Gate C's inputs, so a stored parity/gate-c.json can be checked against the traces it claims (scripts/check-gate-c.mjs).
// tracesSha: sha256 over every trace file in traces/ (name and text with LF line ends, sorted by name); retired/ and README are not traces.
// replay.mjs replays traceFiles(), so the two can't list different traces.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';

export const TRACES = new URL('../../traces/', import.meta.url);
export const traceFiles = (dir = TRACES) => readdirSync(dir).filter((f) => f.endsWith('.json')).sort();
export function tracesSha(dir = TRACES) {
  const h = createHash('sha256');
  // Line endings are taken out, so a checkout that writes CRLF hashes the same traces the same.
  for (const f of traceFiles(dir)) h.update(`${f}\n`).update(readFileSync(new URL(f, dir), 'utf8').replace(/\r\n/g, '\n')).update('\n');
  return h.digest('hex');
}
