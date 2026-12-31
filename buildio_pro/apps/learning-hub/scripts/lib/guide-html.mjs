// HTML → markdown engine for compiled single-page guide exports.
// Handles the machine-generated subset used by scripts/import-guide-html.mjs:
// h1-h6, p, nested ul/ol, multi-paragraph blockquotes, tables in div.table-wrap,
// fenced pre>code blocks, hr, and structural divs. Internal `.md` links are rewritten
// to `/<collection>/<module-id>` routes; links to modules missing from the generated
// set (ctx.modulePaths) degrade to inline code spans instead of 404-ing routes.

import path from 'node:path';

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', mdash: '—', ndash: '–',
  hellip: '…', rarr: '→', larr: '←', uarr: '↑', darr: '↓', harr: '↔', times: '×',
  middot: '·', bull: '•', deg: '°', plusmn: '±', laquo: '«', raquo: '»',
  lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”',
};

export function decodeEntities(input) {
  return input.replace(/&(#[xX][0-9a-fA-F]+|#[0-9]+|[a-zA-Z][a-zA-Z0-9]*);/g, (full, body) => {
    if (body.startsWith('#')) {
      const code = body[1] === 'x' || body[1] === 'X'
        ? Number.parseInt(body.slice(2), 16)
        : Number.parseInt(body.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : full;
    }
    return body in NAMED_ENTITIES ? NAMED_ENTITIES[body] : full;
  });
}

// ---------- tokenizer / tree ----------

const VOID_TAGS = new Set(['br', 'hr', 'img', 'input', 'meta', 'link', 'source', 'col', 'base', 'embed', 'track', 'wbr']);
const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/g;
const ATTR_RE = /([a-zA-Z][a-zA-Z0-9-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

export function tokenize(src) {
  const nodes = [];
  let last = 0;
  for (const m of src.matchAll(TAG_RE)) {
    if (m.index > last) nodes.push({ type: 'text', value: src.slice(last, m.index) });
    last = m.index + m[0].length;
    const attrs = {};
    for (const a of (m[3] || '').matchAll(ATTR_RE)) {
      if (a[1]) attrs[a[1].toLowerCase()] = a[2] ?? a[3] ?? a[4] ?? '';
    }
    nodes.push({ type: m[1] ? 'close' : 'open', tag: m[2].toLowerCase(), attrs });
  }
  if (last < src.length) nodes.push({ type: 'text', value: src.slice(last) });
  return nodes;
}

export function buildTree(nodes) {
  const root = { type: 'el', tag: '#root', attrs: {}, children: [] };
  const stack = [root];
  for (const n of nodes) {
    const top = stack[stack.length - 1];
    if (n.type === 'text') top.children.push({ type: 'text', value: n.value });
    else if (n.type === 'open') {
      const el = { type: 'el', tag: n.tag, attrs: n.attrs, children: [] };
      top.children.push(el);
      if (!VOID_TAGS.has(n.tag)) stack.push(el);
    } else {
      const idx = stack.map((s) => s.tag).lastIndexOf(n.tag);
      if (idx > 0) stack.length = idx; // close matching open (and unclosed inner tags)
    }
  }
  return root;
}

// ---------- inline rendering ----------

const isEl = (n, tag) => n.type === 'el' && (!tag || n.tag === tag);
const textContent = (node) => (node.type === 'text' ? node.value : node.children.map(textContent).join(''));

// Collapse whitespace (incl. line-ending noise) in flow text; code paths decode without this.
const decodeText = (value) => decodeEntities(value).replace(/[ \t\n]+/g, ' ');
const oneLine = (s) => s.replace(/\s*\n\s*/g, ' ').replace(/\s{2,}/g, ' ').trim();
const escapeInline = (text) => text.replace(/<(?=[a-zA-Z/!?])/g, '\\<');

function resolveModulePath(href, ctx) {
  // `.md` hrefs resolve relative to the file's own directory, without the extension.
  return path.posix.normalize(path.posix.join(ctx.fileDir, href)).replace(/\.md$/i, '');
}

const asCodeSpan = (text) => (text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``);

function renderLink(node, ctx) {
  const href = (node.attrs.href || '').trim();
  const label = oneLine(inlineText(node.children, ctx));
  if (!href) return label;
  if (/\.md$/i.test(href) && !/^[a-z][a-z0-9+.-]*:/i.test(href)) {
    const modulePath = resolveModulePath(href, ctx);
    // Internal link to a module that is not part of the generated set: emit the
    // text as a code span instead of a link to a route that would 404.
    if (ctx.modulePaths && !ctx.modulePaths.has(modulePath)) return asCodeSpan(label);
    return `[${label}](/${ctx.collection}/${modulePath})`;
  }
  return `[${label}](${href})`;
}

function codeSpan(node) {
  const raw = decodeEntities(textContent(node)).replace(/\s+/g, ' ').trim();
  return raw ? asCodeSpan(raw) : '';
}

function inlineText(nodes, ctx) {
  let out = '';
  for (const n of nodes) {
    if (n.type === 'text') { out += escapeInline(decodeText(n.value)); continue; }
    const inner = () => inlineText(n.children, ctx);
    if (n.tag === 'strong' || n.tag === 'b') out += `**${inner().trim()}**`;
    else if (n.tag === 'em' || n.tag === 'i') out += `*${inner().trim()}*`;
    else if (n.tag === 'code') out += codeSpan(n);
    else if (n.tag === 'a') out += renderLink(n, ctx);
    else if (n.tag === 'br') out += '\n';
    else out += inner();
  }
  return out;
}

// br → hard break ("  \n") inside paragraphs, real lines inside blockquotes.
const hardBreak = (text) => text.split('\n').map((l) => l.replace(/[ \t]+$/, '')).join('  \n').trim();

// ---------- block rendering ----------

function renderList(node, ctx, indent) {
  const ordered = node.tag === 'ol';
  const pad = ordered ? '   ' : '  ';
  const lines = [];
  let index = 1;
  for (const li of node.children.filter((c) => isEl(c, 'li'))) {
    const inlineNodes = [];
    const subLists = [];
    for (const c of li.children) (isEl(c, 'ul') || isEl(c, 'ol') ? subLists : inlineNodes).push(c);
    const text = hardBreak(inlineText(inlineNodes, ctx));
    lines.push(`${indent}${ordered ? `${index}. ` : '- '}${text}`.trimEnd());
    index += 1;
    for (const sub of subLists) lines.push(...renderList(sub, ctx, indent + pad));
  }
  return lines;
}

function renderTable(node, ctx) {
  const grid = node.children.filter((c) => isEl(c, 'tr')).map((tr) =>
    tr.children.filter((c) => isEl(c, 'td') || isEl(c, 'th')).map((cell) =>
      oneLine(inlineText(cell.children, ctx)).replace(/\|/g, '\\|')
    )
  );
  if (grid.length === 0) return [];
  const cols = Math.max(...grid.map((r) => r.length));
  const rows = grid.map((r) => { while (r.length < cols) r.push(''); return r; });
  const sep = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`;
  return [`| ${rows[0].join(' | ')} |`, sep, ...rows.slice(1).map((r) => `| ${r.join(' | ')} |`)];
}

function renderPre(node) {
  const code = node.children.find((c) => isEl(c, 'code'));
  const lines = decodeEntities(textContent(code || node)).split('\n').map((l) => l.replace(/[ \t]+$/, ''));
  while (lines.length && lines[0].trim() === '') lines.shift();
  while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
  const lang = /language-([^\s]+)/.exec(code?.attrs.class || '')?.[1] || '';
  const fence = lines.some((l) => l.includes('```')) ? '````' : '```';
  return [fence + lang, ...lines, fence];
}

const BLOCK_TAGS = new Set(['h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'ul', 'ol', 'blockquote', 'table', 'pre', 'hr', 'div']);

function renderBlocks(nodes, ctx) {
  const blocks = [];
  let run = [];
  const flushRun = () => {
    if (run.length) {
      const text = hardBreak(inlineText(run, ctx));
      if (text) blocks.push([text]);
      run = [];
    }
  };
  for (const n of nodes) {
    if (n.type === 'text' || !BLOCK_TAGS.has(n.tag)) { run.push(n); continue; }
    flushRun();
    switch (n.tag) {
      case 'h1': case 'h2': case 'h3': case 'h4': case 'h5': case 'h6': {
        const text = oneLine(inlineText(n.children, ctx));
        if (text) blocks.push([`${'#'.repeat(Number(n.tag[1]))} ${text}`]);
        break;
      }
      case 'p': {
        const text = hardBreak(inlineText(n.children, ctx));
        if (text) blocks.push([text]);
        break;
      }
      case 'ul': case 'ol':
        blocks.push(renderList(n, ctx, ''));
        break;
      case 'blockquote': {
        const inner = renderBlocks(n.children, ctx);
        if (inner.some((l) => l !== '')) {
          blocks.push(inner.map((l) => (l === '' ? '>' : (`> ${l}`).replace(/\n/g, '\n> '))));
        }
        break;
      }
      case 'table':
        blocks.push(renderTable(n, ctx));
        break;
      case 'pre':
        blocks.push(renderPre(n));
        break;
      case 'hr':
        blocks.push(['---']);
        break;
      case 'div': {
        const table = n.attrs.class === 'table-wrap' ? n.children.find((c) => isEl(c, 'table')) : null;
        blocks.push(table ? renderTable(table, ctx) : renderBlocks(n.children, ctx));
        break;
      }
      default:
        blocks.push(...renderBlocks(n.children, ctx));
    }
  }
  flushRun();
  const out = [];
  for (const lines of blocks) out.push(...lines, '');
  while (out.length && out[0] === '') out.shift();
  while (out.length && out[out.length - 1] === '') out.pop();
  return out;
}

// ---------- meta.json helper (section titles from the README modules tables) ----------

function collectLinks(node, out = []) {
  if (node.type === 'el') {
    if (node.tag === 'a' && /\.md$/i.test(node.attrs.href || '')) out.push(node);
    for (const c of node.children) collectLinks(c, out);
  }
  return out;
}

// Map `<subdir> → <h3 title>` for every modules table that follows an h3.
export function extractSectionTitles(blocks, ctx) {
  const titles = {};
  let current = null;
  const visit = (nodes) => {
    for (const n of nodes) {
      if (n.type !== 'el') continue;
      if (/^h[1-6]$/.test(n.tag)) current = n.tag === 'h3' ? oneLine(inlineText(n.children, ctx)) : null;
      else if (n.tag === 'table') {
        for (const a of collectLinks(n)) {
          const modulePath = resolveModulePath(a.attrs.href.trim(), ctx);
          const dir = modulePath.split('/')[0];
          if (dir && !(dir in titles)) titles[dir] = current;
        }
      }
      if (n.tag !== 'table') visit(n.children);
    }
  };
  visit(blocks);
  return titles;
}

// Entry: render a list of block nodes to markdown lines (blank string = separator).
export function renderMarkdown(blocks, ctx) {
  return renderBlocks(blocks, ctx).join('\n');
}

export { isEl, textContent };
