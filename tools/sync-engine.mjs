// Copies the card engine from a checkout of readme-card-studio, so both projects draw the same cards.
//   node tools/sync-engine.mjs ../readme-card-studio          copy
//   node tools/sync-engine.mjs ../readme-card-studio --check  fail when they differ
import { cpSync, existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const [from, flag] = process.argv.slice(2), to = fileURLToPath(new URL('../skills/readme-card-studio/engine/', import.meta.url));
if (!from || !existsSync(join(from, 'card.js'))) { console.error('Give the path of a readme-card-studio checkout.'); process.exit(1); }
const list = (dir) => readdirSync(join(from, dir)).map((f) => `${dir}/${f}`);
const files = ['card.js', 'motion.js', 'space.js', 'templates.js', 'readme.js', 'LICENSE', ...list('vendor'), ...list('fonts')];
// line endings depend on the checkout, not on the content
const text = (path) => (/\.(js|txt)$|LICENSE$/.test(path) ? readFileSync(path, 'utf8').replaceAll('\r\n', '\n') : readFileSync(path).toString('base64'));

if (flag === '--check') {
  const different = files.filter((f) => !existsSync(join(to, f)) || text(join(from, f)) !== text(join(to, f)));
  if (different.length) { console.error(`Out of date: ${different.join(', ')}`); process.exit(1); }
  console.log('The engine is up to date.');
} else {
  rmSync(to, { recursive: true, force: true });
  for (const f of files) cpSync(join(from, f), join(to, f));
  writeFileSync(join(to, 'package.json'), '{ "type": "module" }\n'); // lets older Node versions read the .js files as modules
  console.log(`Copied ${files.length} files.`);
}
