#!/usr/bin/env node
// Turns a JSON spec into dark and light SVG cards, or into a whole README. No dependencies, no network.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import opentype from '../engine/vendor/opentype.module.js';
import { FAMILIES, FIELDS, PALETTES, SECTIONS, TEXT_ROLES, THEMES, TYPES, cardPath, changes, contrast, defaults, isLink, readSettings, readmeCode, renderCard, sanitize } from '../engine/card.js';
import { TEMPLATES, animate, applyTemplate } from '../engine/templates.js';
import { readmeFiles, readmeParts, readmePieces } from '../engine/readme.js';

const STUDIO = 'https://lucas-av.github.io/readme-card-studio/';
const HELP = `Usage:
  node build.mjs <spec.json> [--out <repository>] [--preview <file.html>] [--force]
      Write the cards. For a README, also write README.md (--force replaces an existing one).
  node build.mjs --from-link "<studio link>"
      Print the spec of a card made in ${STUDIO}
  node build.mjs --from-file <card.svg or README.md>
      Print the spec a file was made from. Files made before December 2026 do not have it.
  node build.mjs --options
      Print every template, palette, font and option.`;

// spec -----------------------------------------------------------------------
const EXTRA = ['template', 'palette', 'fontFile', 'image', 'colors', 'type', 'motion'];
const show = (v) => { const s = JSON.stringify(v); return s.length > 60 ? `${s.slice(0, 60)}…` : s; };
const describe = (f) => ({
  text: () => `text, up to ${f.max} characters`,
  num: () => `number from ${f.min} to ${f.max}`,
  enum: () => `one of ${f.options.join(', ')}`,
  bool: () => 'true or false',
  list: () => `list of up to ${f.max} { ${Object.keys(f.fields).join(', ')} }`,
  sections: () => `list of { id, on }, where id is one of ${SECTIONS.join(', ')}`,
})[f.kind]();

/** sanitize() quietly drops what it does not accept; here every dropped thing is an error the author can fix. */
function check(spec, type) {
  const errors = [];
  for (const [key, value] of Object.entries(spec)) {
    const f = FIELDS[key];
    if (EXTRA.includes(key)) continue;
    if (!f) { errors.push(`"${key}" is not an option. Run with --options to see them.`); continue; }
    if (f.kind === 'list' && Array.isArray(value)) {
      if (value.length > f.max) errors.push(`"${key}" has ${value.length} entries; the limit is ${f.max}.`);
      for (const [i, row] of value.entries()) {
        if (!row || typeof row !== 'object') { errors.push(`"${key}[${i}]" must be { ${Object.keys(f.fields).join(', ')} }.`); continue; }
        for (const [k, v] of Object.entries(row)) {
          if (!f.fields[k]) errors.push(`"${key}[${i}].${k}" is not known. Use ${Object.keys(f.fields).join(', ')}.`);
          else if (typeof v !== 'string' || v.length > f.fields[k].max) errors.push(`"${key}[${i}].${k}" must be ${describe(f.fields[k])}.`);
        }
      }
    } else if (f.kind === 'sections' && Array.isArray(value)) {
      for (const s of value) if (!SECTIONS.includes(s?.id) || typeof s.on !== 'boolean') errors.push(`"sections" has ${show(s)}; use ${describe(f)}.`);
    } else if (JSON.stringify(sanitize({ type, [key]: value })[key]) !== JSON.stringify(value)) {
      errors.push(`"${key}": ${show(value)} is not accepted; use ${describe(f)}.`);
    }
  }
  if (spec.palette !== undefined && !PALETTES[spec.palette]) errors.push(`"palette" must be one of ${Object.keys(PALETTES).join(', ')}.`);
  if (spec.template !== undefined && !TEMPLATES.some((t) => t.id === spec.template)) errors.push(`"template" must be one of ${TEMPLATES.map((t) => t.id).join(', ')}.`);
  if (spec.motion !== undefined && typeof spec.motion !== 'boolean') errors.push('"motion" must be true or false. To pick the effects, use "textMotion" and "cardMotion".');
  for (const [theme, roles] of Object.entries(spec.colors ?? {})) {
    if (!THEMES.includes(theme)) { errors.push(`"colors.${theme}" is not known. Use dark and light.`); continue; }
    for (const [role, color] of Object.entries(roles ?? {})) {
      if (!PALETTES.ember.dark[role]) errors.push(`"colors.${theme}.${role}" is not known. Use ${Object.keys(PALETTES.ember.dark).join(', ')}.`);
      else if (!/^#[0-9a-f]{6}$/i.test(color)) errors.push(`"colors.${theme}.${role}" must look like #1f2328.`);
    }
  }
  return errors;
}

const IMAGE_TYPES = { '.png': 'png', '.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.gif': 'gif', '.svg': 'svg+xml' };
function embedImage(path, base) {
  if (path.startsWith('data:')) return path;
  const kind = IMAGE_TYPES[extname(path).toLowerCase()], bytes = kind && readFileSync(resolve(base, path));
  if (!kind) throw new Error(`"image": ${path} must be a PNG, JPG, WebP, GIF or SVG file.`);
  if (bytes.length > 500 * 1024) throw new Error(`"image": ${path} is over 500 KB. Make it smaller.`);
  return `data:image/${kind};base64,${bytes.toString('base64')}`;
}

/** One entry of the spec => the full options the engine takes. */
export function toOptions(spec, base = '.') {
  const type = spec.type ?? 'project';
  if (!TYPES.includes(type)) throw new Error(`"type" must be one of ${TYPES.join(', ')}.`);
  const errors = check(spec, type);
  if (errors.length) throw new Error(errors.join('\n'));
  const { template, palette, colors = {}, image, fontFile, motion, ...options } = spec;
  let o = defaults(type);
  if (template) o = applyTemplate(o, TEMPLATES.find((t) => t.id === template));
  if (motion) o = animate(o); // the movement made for the template; textMotion and cardMotion still win over it
  if (palette) o.colors = structuredClone(PALETTES[palette]);
  for (const t of THEMES) Object.assign(o.colors[t], colors[t]);
  if (fontFile && !options.titleFont) options.titleFont = 'custom';
  const full = sanitize({ ...o, ...options, ...(image ? { image: embedImage(image, base) } : {}) });
  // the engine starts with "text" off; whoever wrote "markdown" wants to see it, unless they say otherwise
  if (full.markdown.trim() && !options.sections?.some((s) => s.id === 'text')) full.sections.find((s) => s.id === 'text').on = true;
  return full;
}

// fonts ----------------------------------------------------------------------
const parse = (path) => { const b = readFileSync(path); return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
export function fontLoader(custom) {
  const cache = new Map(), own = custom && parse(custom);
  return (family, weight) => {
    if (family === 'custom') { if (own) return own; family = 'Inter'; }
    const key = `${family}-${weight}`;
    if (!cache.has(key)) cache.set(key, parse(fileURLToPath(new URL(`../engine/fonts/${key}.ttf`, import.meta.url))));
    return cache.get(key);
  };
}

// build ----------------------------------------------------------------------
/** Things that still work but that the author most likely wants to fix. */
function review(o, missing, links) {
  const out = [];
  if (missing.size) out.push(`The fonts have no drawing for: ${[...missing].join(' ')}. Remove it, or put a symbol in as an image.`);
  for (const l of links) out.push(`${show(l)} is not a link a README can use. Start with https:// or mailto:.`);
  const projects = o.type === 'readme' ? o.projects : o.type === 'project' ? [o] : [];
  for (const p of projects) if (p.title.trim() && !p.desc.trim()) out.push(`${show(p.title)} has no description, so its card looks empty. Add "desc".`);
  for (const t of THEMES) {
    const c = o.colors[t], backs = { solid: [c.bg], gradient: [c.bg, c.bg2], none: [t === 'dark' ? '#0d1117' : '#ffffff'] }[o.fill];
    const weak = TEXT_ROLES[o.type].filter((r) => backs.some((b) => contrast(c[r], b) < 4.5));
    if (weak.length) out.push(`Hard to read in the ${t} theme (contrast under 4.5): ${weak.join(', ')}.`);
  }
  return out;
}

/** The same settings, open in the page, for changes by hand. */
export function studioLink(o) {
  return `${STUDIO}#c=${encodeURIComponent(JSON.stringify(changes(o)))}`;
}

/**
 * @param spec one card or README, or { ...shared options, cards: [...] }
 * @returns {{ files: Record<string, string>, code: string, warnings: string[], links: string[] }} files: path => text
 */
export function build(spec, base = '.') {
  const { cards, ...shared } = spec;
  if (cards !== undefined && !Array.isArray(cards)) throw new Error('"cards" must be a list.');
  const files = {}, code = [], warnings = [], links = [];
  const add = (path, text) => { if (path in files) throw new Error(`Two cards would be saved as ${path}. Give each one its own "file".`); files[path] = text; };
  const list = (cards ?? [{}]).map((c, i) => {
    const one = { ...shared, ...c }, where = cards ? `cards[${i}]: ` : '';
    try { return { o: toOptions(one, base), getFont: fontLoader(one.fontFile && resolve(base, one.fontFile)), where }; } catch (e) { throw new Error(`${where}${e.message}`); }
  });
  // project cards of the same width sit side by side, so they all get the height of the tallest
  const projects = list.filter(({ o }) => o.type === 'project');
  for (const width of new Set(projects.map(({ o }) => o.width))) {
    const row = projects.filter(({ o }) => o.width === width), height = Math.max(...row.map(({ o, getFont }) => renderCard(o, 'dark', getFont).height));
    for (const { o } of row) o.height = Math.min(height, FIELDS.height.max);
  }
  for (const { o, getFont, where } of list) {
    const missing = new Set(), bad = [];
    if (o.type === 'readme') {
      if (cards) throw new Error(`${where}a README cannot be one of several cards. Put it in its own spec.`);
      const parts = readmeParts(o, getFont), pieces = readmePieces(parts);
      if (!pieces.length && !parts.length) throw new Error('This README is empty. Fill in at least one section, such as "title" or "projects".');
      for (const [path, text] of Object.entries(readmeFiles(parts, getFont, o))) add(path, text);
      for (const p of pieces) {
        for (const ch of renderCard(p.o, 'dark', getFont).missing) missing.add(ch);
        if ((p.o.url.trim() || p.field('url').startsWith('links.')) && !isLink(p.o.url)) bad.push(p.o.url);
      }
      code.push(files['README.md']);
    } else {
      for (const t of THEMES) {
        const card = renderCard(o, t, getFont);
        card.missing.forEach((ch) => missing.add(ch));
        add(`${cardPath(o)}${t === 'light' ? '-light' : ''}.svg`, card.svg);
      }
      if (o.url.trim() && !isLink(o.url)) bad.push(o.url);
      code.push(readmeCode(o));
    }
    warnings.push(...review(o, missing, bad).map((w) => where + w));
    links.push(studioLink(o));
  }
  return { files, code: cards ? `<p align="center">\n${code.join('\n')}\n</p>\n` : `${code[0].trimEnd()}\n`, warnings, links };
}

/** A page with the result on both GitHub backgrounds, pictures included, to look at before committing. */
export function previewPage({ files, code }) {
  const picture = (theme) => code.replace(/<picture>\s*<source[^>]*srcset="([^"]+)">\s*<img src="([^"]+)"/g, (_, light, dark) =>
    `<picture><img src="data:image/svg+xml;base64,${Buffer.from(files[theme === 'light' ? light : dark]).toString('base64')}"`);
  const side = (theme, bg, ink) => `<section style="background:${bg};color:${ink}"><h2>${theme}</h2>${picture(theme)}</section>`;
  // free Markdown in a README could hold a script; the policy keeps this page inert
  return `<!doctype html><html lang="en"><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data: https:; style-src 'unsafe-inline'"><title>README preview</title>
<style>body{margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,600px),1fr));font:16px/1.5 system-ui}section{padding:24px}section>*{max-width:840px;margin:0 auto 16px}h2{font-size:14px}img{max-width:100%}</style>
${side('dark', '#0d1117', '#f0f6fc')}${side('light', '#ffffff', '#1f2328')}</html>`;
}

const REGION = /<!--\s*([\w:-]+):START\s*-->[\s\S]*?<!--\s*\1:END\s*-->/g;
/** Blocks between NAME:START and NAME:END comments belong to an action (latest posts, stats): what is in the README now beats the copy in the spec. */
export function keepRegions(next, current) {
  const now = new Map([...current.matchAll(REGION)].map((m) => [m[1], m[0]])), found = new Set();
  const text = next.replace(REGION, (block, name) => { found.add(name); return now.get(name) ?? block; });
  return { text, lost: [...now.keys()].filter((name) => !found.has(name)) };
}

// command line ---------------------------------------------------------------
function printOptions() {
  console.log(`Templates (look only, never the text): ${TEMPLATES.map((t) => `${t.id} (${t.mood})`).join(', ')}`);
  console.log(`Movement of each template, with "motion": true, as text + card: ${TEMPLATES.map((t) => `${t.id} ${t.motion.join(' + ')}`).join(', ')}`);
  console.log(`Palettes: ${Object.keys(PALETTES).join(', ')}`);
  console.log(`Color roles, for dark and light: ${Object.keys(PALETTES.ember.dark).join(', ')}`);
  console.log(`Fonts: ${Object.keys(FAMILIES).join(', ')}\n`);
  const start = defaults();
  for (const [k, f] of Object.entries(FIELDS)) console.log(`${k}: ${describe(f)}${['num', 'enum', 'bool'].includes(f.kind) ? ` (starts at ${start[k]})` : ''}`);
}

function fromLink(link) {
  const at = link.indexOf('#c=');
  if (at < 0) throw new Error(`That is not a studio link. It should look like ${STUDIO}#c=…`);
  return changes(sanitize(JSON.parse(decodeURIComponent(link.slice(at + 3)))));
}

function fromFile(path) {
  const o = readSettings(readFileSync(path, 'utf8'));
  if (!o) throw new Error(`${path} does not have the settings of a card. Only an SVG or README.md made by this script or by ${STUDIO}, since December 2026, has them.`);
  return { ...changes(o), ...(o.image ? { image: o.image } : {}) };
}

function main() {
  const { values: v, positionals } = parseArgs({ allowPositionals: true, options: { out: { type: 'string', default: '.' }, preview: { type: 'string' }, force: { type: 'boolean' }, options: { type: 'boolean' }, 'from-link': { type: 'string' }, 'from-file': { type: 'string' }, help: { type: 'boolean' } } });
  if (v.options) return printOptions();
  if (v['from-link']) return console.log(JSON.stringify(fromLink(v['from-link']), null, 2));
  if (v['from-file']) return console.log(JSON.stringify(fromFile(v['from-file']), null, 2));
  if (v.help || positionals.length !== 1) { console.log(HELP); process.exitCode = v.help ? 0 : 1; return; }

  const specPath = resolve(positionals[0]), spec = JSON.parse(readFileSync(specPath, 'utf8').replace(/^﻿/, ''));
  const result = build(spec, dirname(specPath)), out = resolve(v.out), readme = join(out, 'README.md');
  const current = 'README.md' in result.files && existsSync(readme) ? readFileSync(readme, 'utf8') : null;
  if (current !== null) {
    const { text, lost } = keepRegions(result.files['README.md'], current);
    result.files['README.md'] = text;
    for (const name of lost) result.warnings.push(`The current README has a block that is updated automatically, ${name}, and the new one does not. Copy it into "markdown", comments included.`);
  }
  const keep = current !== null && !v.force && current !== result.files['README.md'];
  for (const [path, text] of Object.entries(result.files)) {
    const to = join(out, path === 'README.md' && keep ? 'README.generated.md' : path);
    mkdirSync(dirname(to), { recursive: true });
    writeFileSync(to, text);
  }
  if (v.preview) { mkdirSync(dirname(resolve(v.preview)), { recursive: true }); writeFileSync(v.preview, previewPage(result)); }

  console.log(`Wrote ${Object.keys(result.files).length} files to ${out}`);
  if (keep) console.log('README.md already exists and was NOT changed. The new one is README.generated.md. Use --force to replace it.');
  if (v.preview) console.log(`Preview: ${resolve(v.preview)}`);
  for (const w of result.warnings) console.log(`Warning: ${w}`);
  if (!('README.md' in result.files)) console.log(`\nPaste into the README:\n\n${result.code}`);
  for (const l of result.links) console.log(`\nAdjust by hand (uploaded image and font not included): ${l}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { main(); } catch (e) { console.error(e.message); process.exitCode = 1; }
}
