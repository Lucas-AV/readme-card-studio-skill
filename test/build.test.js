import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FIELDS } from '../skills/readme-card-studio/engine/card.js';
import { build, keepRegions, previewPage, studioLink, toOptions } from '../skills/readme-card-studio/scripts/build.mjs';

const skill = fileURLToPath(new URL('../skills/readme-card-studio/', import.meta.url)), script = join(skill, 'scripts', 'build.mjs');
const folder = (t) => { const d = mkdtempSync(join(tmpdir(), 'rcs-')); t.after(() => rmSync(d, { recursive: true, force: true })); return d; };
const run = (...args) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
const read = (path) => readFileSync(join(skill, path), 'utf8');

test('the examples in SKILL.md build without a warning', () => {
  const examples = [...read('SKILL.md').matchAll(/```json\n([\s\S]+?)```/g)].map((m) => JSON.parse(m[1]));
  assert.equal(examples.length, 2);
  for (const spec of examples) assert.deepEqual(build(spec).warnings, []);
  assert.deepEqual(Object.keys(build(examples[0]).files), ['assets/project-api.svg', 'assets/project-api-light.svg', 'assets/project-cli.svg', 'assets/project-cli-light.svg']);
});

test('the reference explains every option, and its snippets are valid', () => {
  const text = read('references/options.md');
  for (const key of Object.keys(FIELDS)) assert.ok(text.includes(`\`${key}\``) || ['markdown'].includes(key), `${key} is not in options.md`);
  for (const [, json] of text.matchAll(/```json\n([\s\S]+?)```/g)) toOptions({ type: 'readme', ...JSON.parse(`{${json}}`) });
});

test('wrong options stop the build and say what is accepted', () => {
  for (const [spec, message] of [
    [{ titel: 'x' }, /"titel" is not an option/], [{ template: 'x' }, /"template" must be one of classic/], [{ width: 5000 }, /number from 200 to 1200/],
    [{ type: 'x' }, /"type" must be one of project/], [{ palette: 'x' }, /"palette" must be one of/], [{ colors: { dark: { title: 'red' } } }, /must look like #/],
    [{ type: 'timeline', items: [{ cargo: 'x' }] }, /"items\[0\].cargo" is not known. Use role/], [{ type: 'readme' }, /README is empty/],
    [{ cards: [{ title: 'a' }, { title: 'b' }] }, /Two cards would be saved as assets\/card.svg/], [{ cards: [{}, { align: 'x' }] }, /^cards\[1\]: "align"/], [{ image: 'a.txt' }, /must be a PNG/],
    [{ type: 'readme', sections: [{ id: 'evil', on: true }] }, /"sections" has/],
  ]) assert.throws(() => build(spec), (e) => message.test(e.message), JSON.stringify(spec));
});

test('warnings cover contrast, links and missing symbols', () => {
  const { warnings } = build({ title: 'Oi 🎉', desc: 'D', url: 'example.com', colors: { light: { title: '#eeeeee' } } });
  assert.equal(warnings.length, 3);
  assert.match(warnings.join('\n'), /no drawing for: 🎉[\s\S]*"example.com" is not a link[\s\S]*light theme.*title/);
});

test('project cards side by side are level, and empty ones are reported', () => {
  const { files, warnings } = build({ cards: [{ file: 'a', title: 'A', desc: 'palavra '.repeat(70) }, { file: 'b', title: 'B' }] });
  const height = (f) => files[`assets/${f}.svg`].match(/height="(\d+)"/)[1];
  assert.equal(height('a'), height('b'));
  assert.deepEqual(warnings, ['cards[1]: "B" has no description, so its card looks empty. Add "desc".']);
});

test('an existing README is never replaced without --force', (t) => {
  const dir = folder(t), spec = join(dir, 'readme-cards.json'), readme = join(dir, 'README.md');
  writeFileSync(spec, JSON.stringify({ type: 'readme', title: 'Ana' }));
  writeFileSync(readme, 'mine');
  assert.match(run(spec, '--out', dir).stdout, /was NOT changed/);
  assert.equal(readFileSync(readme, 'utf8'), 'mine');
  assert.ok(existsSync(join(dir, 'README.generated.md')));
  run(spec, '--out', dir, '--force');
  assert.match(readFileSync(readme, 'utf8'), /assets\/banner.svg/);
  assert.deepEqual(readdirSync(join(dir, 'assets')), ['banner-light.svg', 'banner.svg']);
  assert.doesNotMatch(run(spec, '--out', dir).stdout, /NOT changed/); // rebuilding the same thing is not a conflict
});

test('a logo and a font of your own are found next to the spec', (t) => {
  const dir = folder(t), spec = join(dir, 's.json');
  writeFileSync(join(dir, 'logo.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  writeFileSync(join(dir, 'f.ttf'), readFileSync(join(skill, 'engine/fonts/Caveat-700.ttf')));
  writeFileSync(spec, JSON.stringify({ title: 'Oi', image: 'logo.svg', fontFile: 'f.ttf' }));
  const out = run(spec, '--out', dir, '--preview', join(dir, 'p', 'preview.html'));
  assert.equal(out.status, 0, out.stderr);
  assert.match(readFileSync(join(dir, 'assets/card.svg'), 'utf8'), /data:image\/svg\+xml;base64/);
  assert.ok(existsSync(join(dir, 'p/preview.html')));
  const plain = build({ title: 'Oi', titleFont: 'Inter' }).files['assets/card.svg'], own = build({ title: 'Oi', fontFile: join(dir, 'f.ttf') }).files['assets/card.svg'];
  assert.notEqual(plain, own);
});

test('a studio link goes both ways', () => {
  const spec = { type: 'timeline', template: 'neon', title: 'Trajetória', items: [{ role: 'Dev', org: 'X', date: '2025', desc: '' }] };
  const back = JSON.parse(execFileSync(process.execPath, [script, '--from-link', studioLink(toOptions(spec))], { encoding: 'utf8' }));
  assert.deepEqual(build(back).files, build(spec).files);
  assert.equal(run('--from-link', 'https://example.com').status, 1);
});

test('the preview shows both themes and runs nothing', () => {
  const page = previewPage(build({ type: 'readme', title: 'Ana', markdown: '<script>1</script>', sections: [{ id: 'text', on: true }] }));
  assert.equal(page.match(/data:image\/svg\+xml;base64/g).length, 2);
  assert.match(page, /default-src 'none'/);
  assert.doesNotMatch(page, /src="assets/);
});

test('writing "markdown" is enough to show it, and it can still be turned off', () => {
  const readme = (extra) => build({ type: 'readme', title: 'Ana', contact: 'Oi', markdown: '## Install', ...extra }).files['README.md'];
  assert.match(readme(), /banner[\s\S]*## Install[\s\S]*contact/);
  assert.match(readme({ sections: [{ id: 'banner', on: true }] }), /## Install/);
  assert.doesNotMatch(readme({ sections: [{ id: 'text', on: false }] }), /## Install/);
});

test('blocks updated by an action survive a rebuild', (t) => {
  const block = (name, text) => `<!-- ${name}:START -->\n${text}\n<!-- ${name}:END -->`;
  assert.deepEqual(keepRegions(`a ${block('POSTS', 'old')} b`, `${block('POSTS', 'new $& $1')} ${block('WAKA', 'x')}`), { text: `a ${block('POSTS', 'new $& $1')} b`, lost: ['WAKA'] });
  const dir = folder(t), spec = join(dir, 's.json'), readme = join(dir, 'README.md');
  writeFileSync(spec, JSON.stringify({ type: 'readme', title: 'Ana', markdown: block('POSTS', 'old') }));
  writeFileSync(readme, `${block('POSTS', 'new')}\n${block('WAKA', 'x')}`);
  assert.match(run(spec, '--out', dir, '--force').stdout, /Warning: .*WAKA/);
  assert.match(readFileSync(readme, 'utf8'), /POSTS:START -->\nnew\n/);
});

test('"motion" plays the movement of the template, and single effects win over it', () => {
  const svg = (spec) => build({ title: 'Oi', desc: 'D', ...spec }).files['assets/card.svg'];
  assert.doesNotMatch(svg({ template: 'neon' }), /<style/);
  assert.match(svg({ template: 'neon', motion: true }), /prefers-reduced-motion:no-preference/);
  assert.deepEqual(['textMotion', 'cardMotion'].map((k) => toOptions({ template: 'neon', palette: 'gold', motion: true, textMotion: 'type' })[k]), ['type', 'orbit']);
  assert.throws(() => build({ title: 'Oi', motion: 'neon' }), /"motion" must be true or false/);
});

test('a file gives back the spec it was made from', (t) => {
  const dir = folder(t);
  const image = 'data:image/png;base64,AAAA', from = (name, text) => { writeFileSync(join(dir, name), text); return JSON.parse(execFileSync(process.execPath, [script, '--from-file', join(dir, name)], { encoding: 'utf8' })); };
  const card = { template: 'neon', title: 'A & <b>', desc: 'x -- y', motion: true, image }, svg = build(card).files['assets/card-light.svg'];
  assert.deepEqual(build(from('card.svg', svg)).files['assets/card-light.svg'], svg);
  const readme = { type: 'readme', title: 'Ana', about: 'oculto', markdown: '<!-- B:START -->x<!-- B:END -->', sections: [{ id: 'banner', on: true }, { id: 'about', on: false }, { id: 'text', on: true }] }, md = build(readme).files['README.md'];
  assert.ok(!md.includes('oculto'));
  assert.equal(build(from('README.md', md)).files['README.md'], md);
  assert.equal(keepRegions(md, md).text, md);
  writeFileSync(join(dir, 'other.svg'), '<svg/>');
  const { status, stderr } = run('--from-file', join(dir, 'other.svg'));
  assert.ok(status === 1 && stderr.includes('does not have the settings'));
});
