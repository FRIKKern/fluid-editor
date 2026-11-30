// Where our dev server is. FLUID_PORT lets several checkouts run their checks side by side.
const raw = process.env.FLUID_PORT || '5178';
export const PORT = Number(raw);
if (!/^\d+$/.test(raw) || PORT < 1 || PORT > 65535) {
  console.error(`FLUID_PORT must be a port number (1-65535), got "${raw}"`);
  process.exit(2);
}
export const BASE = `http://127.0.0.1:${PORT}`;
