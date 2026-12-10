// Run from the repo root (npm run lint). Fails when a locale file has keys missing from, or not in, locales/en.json.
const fs = require('fs');
const path = require('path');

const dir = path.resolve('locales');
const keys = (obj, prefix = '') =>
  Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === 'object' ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
const load = (file) =>
  new Set(keys(JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'))));

const base = load('en.json');
let failed = false;
for (const file of fs
  .readdirSync(dir)
  .filter((f) => f.endsWith('.json') && f !== 'en.json')) {
  const other = load(file);
  const missing = [...base].filter((k) => !other.has(k));
  const extra = [...other].filter((k) => !base.has(k));
  if (missing.length || extra.length) {
    failed = true;
    console.error(`${file}: missing [${missing.join(', ')}] extra [${extra.join(', ')}]`);
  }
}
if (failed) process.exit(1);
console.log('locales: all keys match en.json');
