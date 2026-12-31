#!/usr/bin/env node
// Glob content/<collection>/**/*.md and write content/manifest.json.
//
// Usage: node scripts/build-manifest.mjs   (run from apps/learning-hub/)
//
// Contract (docs/plans/learning-hub-app-31-12-2026.md):
// - module id = <collection>/<relative path without .md>
// - files directly under the collection root form the first "overview" section;
//   each top-level subdirectory is a section (id = dir name, title from the
//   collection's meta.json sectionTitles, else prettified dir name)
// - modules sorted by file path inside a section; sections sorted by id, overview first
// - number = leading NN.M in the h1, else in the filename, else null
// - title = full h1 text; readingMinutes = ceil(words / 200), min 1

import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = join(APP_ROOT, 'content');

const toPosix = (p) => p.split(path.sep).join('/');
const byFile = (a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0);

function listMarkdown(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listMarkdown(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function prettify(name) {
  return name.replace(/^\d+-/, '').split('-').filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
}

// First h1 outside fenced code blocks.
function firstH1(content) {
  let inFence = false;
  for (const line of content.split('\n')) {
    if (/^(```|~~~)/.test(line)) { inFence = !inFence; continue; }
    if (!inFence && /^#\s/.test(line)) return line.replace(/^#\s+/, '').trim();
  }
  return null;
}

function buildModule(absFile) {
  const content = readFileSync(absFile, 'utf8');
  const file = toPosix(relative(CONTENT_DIR, absFile));
  const h1 = firstH1(content);
  const base = path.basename(file, '.md');
  const number = (h1 && /^(\d+\.\d+)/.exec(h1)?.[1]) || /^(\d+\.\d+)/.exec(base)?.[1] || null;
  const words = content.split(/\s+/).filter(Boolean).length;
  return {
    id: file.replace(/\.md$/, ''),
    title: h1 || base,
    number,
    file,
    readingMinutes: Math.max(1, Math.ceil(words / 200)),
  };
}

const collectionIds = readdirSync(CONTENT_DIR, { withFileTypes: true })
  .filter((e) => e.isDirectory() && listMarkdown(join(CONTENT_DIR, e.name)).length > 0)
  .map((e) => e.name)
  .sort();

const collections = collectionIds.map((id) => {
  const colDir = join(CONTENT_DIR, id);
  const metaPath = join(colDir, 'meta.json');
  const meta = existsSync(metaPath) ? JSON.parse(readFileSync(metaPath, 'utf8')) : {};
  const sectionTitles = meta.sectionTitles ?? {};

  const groups = new Map(); // '' = collection root, else top-level dir name
  for (const f of listMarkdown(colDir)) {
    const relToCol = toPosix(relative(colDir, f));
    const group = relToCol.includes('/') ? relToCol.split('/')[0] : '';
    if (!groups.has(group)) groups.set(group, []);
    groups.get(group).push(f);
  }

  const sections = [];
  const rootFiles = groups.get('') ?? [];
  if (rootFiles.length > 0) {
    sections.push({ id: 'overview', title: 'Overview', modules: rootFiles.map(buildModule).sort(byFile) });
  }
  const subDirs = [...groups.keys()].filter((g) => g !== '').sort();
  for (const dir of subDirs) {
    sections.push({
      id: dir,
      title: sectionTitles[dir] ?? prettify(dir),
      modules: groups.get(dir).map(buildModule).sort(byFile),
    });
  }
  return {
    id,
    title: meta.title ?? prettify(id),
    description: meta.description ?? '',
    sections,
  };
});

const manifest = { generatedAt: Date.now(), collections };
writeFileSync(join(CONTENT_DIR, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const modules = collections.flatMap((c) => c.sections.flatMap((s) => s.modules)).length;
console.log(
  `Wrote content/manifest.json: ${collections.length} collection(s), ` +
  `${collections.reduce((n, c) => n + c.sections.length, 0)} section(s), ${modules} module(s)`
);
