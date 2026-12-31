#!/usr/bin/env node
// Decompile a compiled single-page HTML markdown export back into markdown files.
//
// Usage: node scripts/import-guide-html.mjs <input.html>   (run from apps/learning-hub/)
//
// Input: an export with a cover div, a .toc div, then a sequence of
// <div class="file-section"> blocks, each starting with
// <div class="file-path">📁 <relative md path></div> followed by the rendered markdown.
//
// Output: content/sa-learning-path/<relative path> markdown files (the collection dir is
// recreated on every run, so the result is idempotent) + content/sa-learning-path/meta.json.
// Internal links to modules outside the generated set degrade to inline code spans.

import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { buildTree, extractSectionTitles, isEl, renderMarkdown, textContent, tokenize } from './lib/guide-html.mjs';

const APP_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT_DIR = join(APP_ROOT, 'content');
const COLLECTION = 'sa-learning-path';
const COLLECTION_TITLE = 'SA Learning Path';
const COLLECTION_DESCRIPTION = 'Complete Study Guide with Interview-Ready Examples';
const OUTPUT_DIR = join(CONTENT_DIR, COLLECTION);

const input = process.argv[2];
if (!input) {
  console.error('Usage: node scripts/import-guide-html.mjs <input.html>');
  process.exit(1);
}

// Normalize the source's mixed CRLF/CR/LF line endings up front.
const html = readFileSync(resolve(process.cwd(), input), 'utf8').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
const bodyOpen = html.indexOf('<body');
const bodySrc = html.slice(html.indexOf('>', bodyOpen) + 1, html.lastIndexOf('</body>'));
const body = buildTree(tokenize(bodySrc));

const sections = [];
for (const node of body.children) {
  if (node.type !== 'el') continue;
  if (node.tag === 'div' && ['cover', 'toc'].includes(node.attrs.class)) continue;
  if (!(node.tag === 'div' && node.attrs.class === 'file-section')) {
    console.warn(`Skipping unexpected <${node.tag} class="${node.attrs.class ?? ''}"> at top level`);
    continue;
  }
  const filePathNode = node.children.find((c) => isEl(c, 'div') && c.attrs.class === 'file-path');
  if (!filePathNode) throw new Error('file-section without a .file-path child');
  const relPath = textContent(filePathNode).replace(/^📁\s*/u, '').trim();
  sections.push({ relPath, blocks: node.children.filter((c) => c !== filePathNode) });
}

// The full module set is known before rendering, so dead internal links are detected
// deterministically (no reliance on previously written disk state).
const modulePaths = new Set(sections.map((s) => s.relPath.replace(/\.md$/i, '')));

const files = [];
let sectionTitles = {};
for (const section of sections) {
  const ctx = {
    collection: COLLECTION,
    fileDir: path.posix.dirname(section.relPath),
    modulePaths,
  };
  files.push({ relPath: section.relPath, md: `${renderMarkdown(section.blocks, ctx)}\n` });
  if (section.relPath === 'README.md') sectionTitles = extractSectionTitles(section.blocks, ctx);
}

rmSync(OUTPUT_DIR, { recursive: true, force: true });
mkdirSync(OUTPUT_DIR, { recursive: true });
for (const file of files) {
  const target = join(OUTPUT_DIR, ...file.relPath.split('/'));
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, file.md);
}
writeFileSync(
  join(OUTPUT_DIR, 'meta.json'),
  `${JSON.stringify({
    collection: COLLECTION,
    title: COLLECTION_TITLE,
    description: COLLECTION_DESCRIPTION,
    sectionTitles,
  }, null, 2)}\n`
);

console.log(`Wrote ${files.length} markdown files to content/${COLLECTION}/`);
console.log('sectionTitles:', JSON.stringify(sectionTitles, null, 2));
