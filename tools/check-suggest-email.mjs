/* Fails when the email typo rule in klar-embed.js drifts from the shared case
   table (tools/suggest-email-cases.json, a byte for byte copy of Klar's
   packages/db/src/suggest-email-cases.json). Typos must give the fix; real
   addresses must give null. Run: npm test */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const source = readFileSync(join(root, 'klar-embed.js'), 'utf8');
const cases = JSON.parse(readFileSync(join(root, 'tools', 'suggest-email-cases.json'), 'utf8'));

const start = source.indexOf('// klar:suggest-email:start');
const end = source.indexOf('// klar:suggest-email:end');
if (start < 0 || end < start) {
  console.error('FAIL: the klar:suggest-email start/end markers are missing from klar-embed.js');
  process.exit(1);
}
const klarSuggestEmail = new Function(
  source.slice(start, end) + '\nreturn klarSuggestEmail;'
)();

let miss = 0;
for (const [typed, want] of cases.typos) {
  const got = klarSuggestEmail(typed);
  if (got !== want) {
    miss++;
    console.error('MISS typo ' + JSON.stringify(typed) + ': wanted ' + JSON.stringify(want) + ', got ' + JSON.stringify(got));
  }
}
for (const typed of cases.valid) {
  const got = klarSuggestEmail(typed);
  if (got !== null) {
    miss++;
    console.error('MISS valid ' + JSON.stringify(typed) + ': wanted null, got ' + JSON.stringify(got));
  }
}
const total = cases.typos.length + cases.valid.length;
if (miss) {
  console.error('FAIL: ' + miss + ' of ' + total + ' cases wrong');
  process.exit(1);
}
console.log('ok: ' + total + ' cases (' + cases.typos.length + ' typos, ' + cases.valid.length + ' valid)');
