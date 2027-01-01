import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';

export const ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
);

const POSTS_DIR = path.join(ROOT, 'content', 'posts');
const CONTENT_DIR = path.join(ROOT, 'content');

export function readBaseUrl() {
  const configPath = path.join(ROOT, 'config', '_default', 'hugo.toml');
  const config = fs.readFileSync(configPath, 'utf8');
  const match = config.match(/^\s*baseURL\s*=\s*['"]([^'"]+)['"]/m);
  if (!match) {
    throw new Error(`Could not find baseURL in ${configPath}`);
  }
  return match[1].replace(/\/+$/, '');
}

function walkMarkdown(dir) {
  const files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkMarkdown(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.md') && entry.name !== '_index.md') {
      files.push(fullPath);
    }
  }
  return files;
}

function normaliseDate(value) {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function discoverPosts() {
  const baseUrl = readBaseUrl();
  const posts = walkMarkdown(POSTS_DIR).map((file) => {
    // Some posts have a leading blank line or BOM before the YAML front matter.
    const raw = fs
      .readFileSync(file, 'utf8')
      .replace(/^\uFEFF/, '')
      .replace(/^\s+/, '');
    const parsed = matter(raw);
    const data = parsed.data;
    const dir = path.dirname(file);
    const base = path.basename(file, '.md');
    const dirName = path.basename(dir);
    const slug = base === 'index' ? dirName : base;
    const isBundle = base === 'index' || base === dirName;
    const coverPath = isBundle
      ? path.join(dir, 'cover.png')
      : path.join(dir, `${base}.cover.png`);

    const relative = path
      .relative(CONTENT_DIR, file)
      .split(path.sep)
      .join('/')
      .replace(/\.md$/, '');
    const sitePath = `/${relative.replace(/\/index$/, '')}/`;

    return {
      file,
      dir,
      slug,
      title: data.title || slug,
      description: data.description || '',
      date: normaliseDate(data.date),
      draft: Boolean(data.draft),
      tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
      categories: Array.isArray(data.categories) ? data.categories.map(String) : [],
      content: parsed.content.trim(),
      coverPath,
      sitePath,
      canonicalUrl: `${baseUrl}${sitePath}`,
      baseUrl,
    };
  });

  return posts.sort((a, b) => {
    const at = a.date ? a.date.getTime() : 0;
    const bt = b.date ? b.date.getTime() : 0;
    return at - bt;
  });
}

export function parseFlagValue(args, name) {
  const values = [];
  for (let i = 0; i < args.length; i += 1) {
    const arg = args[i];
    if (arg === name) {
      if (!args[i + 1]) throw new Error(`${name} needs a value`);
      values.push(args[i + 1]);
      i += 1;
    } else if (arg.startsWith(`${name}=`)) {
      values.push(arg.slice(name.length + 1));
    }
  }
  return values.flatMap((value) => value.split(',')).map((v) => v.trim()).filter(Boolean);
}
