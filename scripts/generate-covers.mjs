import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import wawoff2 from 'wawoff2';
import { ROOT, discoverPosts, parseFlagValue } from './lib/posts.mjs';

const WIDTH = 1400;
const HEIGHT = 788;
const MARGIN = 96;
const TITLE_MAX_WIDTH = WIDTH - MARGIN * 2;
const FONT_DIR = path.join(ROOT, 'themes', 'enchanted-lowkey', 'static', 'fonts');

const ACCENTS = ['#F59E0B', '#38BDF8', '#34D399', '#A78BFA', '#FB7185', '#FB923C'];

function escapeXml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function accentFor(slug) {
  const hash = crypto.createHash('sha256').update(slug).digest();
  return ACCENTS[hash[0] % ACCENTS.length];
}

function glyphWidth(char) {
  if (char === ' ') return 0.28;
  if ("ilI.,:;!|'`".includes(char)) return 0.28;
  if ('fjrt()[]{}-/'.includes(char)) return 0.38;
  if ('mwMW'.includes(char)) return 0.86;
  if (char >= 'A' && char <= 'Z') return 0.66;
  if (char >= '0' && char <= '9') return 0.6;
  return 0.56;
}

function measure(text, size) {
  let width = 0;
  for (const char of text) width += glyphWidth(char) * size;
  return width;
}

function wrap(text, size, maxWidth) {
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (current && measure(candidate, size) > maxWidth) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function fitTitle(title) {
  for (let size = 104; size >= 52; size -= 2) {
    const lines = wrap(title, size, TITLE_MAX_WIDTH);
    if (
      lines.length <= 4 &&
      lines.every((line) => measure(line, size) <= TITLE_MAX_WIDTH)
    ) {
      return { size, lines };
    }
  }
  return { size: 52, lines: wrap(title, 52, TITLE_MAX_WIDTH) };
}

function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function truncate(value, limit) {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit - 1).trimEnd()}…`;
}

function buildSvg(post, accent) {
  const { size, lines } = fitTitle(post.title);
  const lineHeight = Math.round(size * 1.12);
  const lastBaseline = 606;
  const firstBaseline = lastBaseline - (lines.length - 1) * lineHeight;

  const titleLines = lines
    .map((line, index) => {
      const y = firstBaseline + index * lineHeight;
      return `<text x="${MARGIN}" y="${y}" font-family="Inter, sans-serif" font-weight="800" font-size="${size}" fill="#F9FAFB">${escapeXml(line)}</text>`;
    })
    .join('\n  ');

  const kicker = truncate((post.categories[0] || post.tags[0] || 'Writing').toUpperCase(), 28);
  const dateText = formatDate(post.date);
  const domain = post.baseUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}" viewBox="0 0 ${WIDTH} ${HEIGHT}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#0B1220"/>
      <stop offset="1" stop-color="#111827"/>
    </linearGradient>
    <radialGradient id="glow" cx="0.88" cy="0.1" r="0.9">
      <stop offset="0" stop-color="${accent}" stop-opacity="0.3"/>
      <stop offset="0.55" stop-color="${accent}" stop-opacity="0.07"/>
      <stop offset="1" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.2" fill="#FFFFFF" fill-opacity="0.06"/>
    </pattern>
  </defs>

  <rect width="${WIDTH}" height="${HEIGHT}" fill="#0B1220"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#bg)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#dots)"/>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#glow)"/>

  <g fill="none" stroke="${accent}" opacity="0.16">
    <circle cx="1270" cy="100" r="230" stroke-width="2"/>
    <circle cx="1270" cy="100" r="320" stroke-width="1.5"/>
    <circle cx="1270" cy="100" r="410" stroke-width="1"/>
  </g>

  <rect x="${MARGIN}" y="78" width="42" height="6" rx="3" fill="${accent}"/>
  <text x="${MARGIN}" y="128" font-family="Inter, sans-serif" font-weight="600" font-size="21" letter-spacing="3.2" fill="#E5E7EB" fill-opacity="0.8">KEVIN FOSTER</text>
  <text x="${WIDTH - MARGIN}" y="128" text-anchor="end" font-family="Inter, sans-serif" font-weight="600" font-size="20" letter-spacing="2.4" fill="${accent}">${escapeXml(kicker)}</text>

  ${titleLines}

  <line x1="${MARGIN}" y1="660" x2="${WIDTH - MARGIN}" y2="660" stroke="#F9FAFB" stroke-opacity="0.18" stroke-width="1.5"/>
  <text x="${MARGIN}" y="716" font-family="Inter, sans-serif" font-weight="500" font-size="22" fill="#E5E7EB" fill-opacity="0.72">${escapeXml(domain)}</text>
  <text x="${WIDTH - MARGIN}" y="716" text-anchor="end" font-family="Inter, sans-serif" font-weight="500" font-size="22" fill="#E5E7EB" fill-opacity="0.72">${escapeXml(dateText)}</text>
</svg>`;
}

const FONT_FILES = [
  'inter-v12-latin-regular.woff2',
  'inter-v12-latin-500.woff2',
  'inter-v12-latin-600.woff2',
  'inter-v12-latin-800.woff2',
];

async function prepareFonts() {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kf-covers-'));
  const fontFiles = [];
  for (const file of FONT_FILES) {
    const woff2 = fs.readFileSync(path.join(FONT_DIR, file));
    const ttf = await wawoff2.decompress(woff2);
    const ttfPath = path.join(tempDir, file.replace(/\.woff2$/, '.ttf'));
    fs.writeFileSync(ttfPath, Buffer.from(ttf));
    fontFiles.push(ttfPath);
  }
  return { tempDir, fontFiles };
}

function renderPng(svg, fontFiles) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: WIDTH },
    font: {
      fontFiles,
      loadSystemFonts: false,
      defaultFontFamily: 'Inter',
    },
  });
  return resvg.render().asPng();
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log(`Usage: npm run covers -- [options]

Generates a 1400x788 typographic cover at cover.png in each post bundle.

Options:
  --force              Regenerate covers that already exist
  --slug <slug>        Only process the given slug (comma-separated or repeated)
`);
    return;
  }

  const force = args.includes('--force');
  const slugFilters = parseFlagValue(args, '--slug');
  let posts = discoverPosts();

  if (slugFilters.length) {
    const known = new Set(posts.map((post) => post.slug));
    for (const slug of slugFilters) {
      if (!known.has(slug)) throw new Error(`Unknown post slug: ${slug}`);
    }
    posts = posts.filter((post) => slugFilters.includes(post.slug));
  }

  let generated = 0;
  let skipped = 0;
  const { tempDir, fontFiles } = await prepareFonts();

  try {
    for (const post of posts) {
      if (!force && fs.existsSync(post.coverPath)) {
        skipped += 1;
        continue;
      }
      const svg = buildSvg(post, accentFor(post.slug));
      const png = renderPng(svg, fontFiles);
      fs.mkdirSync(path.dirname(post.coverPath), { recursive: true });
      fs.writeFileSync(post.coverPath, png);
      console.log(`wrote ${path.relative(ROOT, post.coverPath)}`);
      generated += 1;
    }
  } finally {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }

  console.log(`\n${generated} generated, ${skipped} already existed.`);
}

main();
