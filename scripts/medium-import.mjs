import fs from 'node:fs';
import path from 'node:path';
import { ROOT, discoverPosts, parseFlagValue } from './lib/posts.mjs';

const STATE_PATH = path.join(ROOT, '.medium-import-state.json');

function loadState() {
  if (!fs.existsSync(STATE_PATH)) return { username: '', posts: {} };
  const state = JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
  return { username: state.username || '', posts: state.posts || {} };
}

function saveState(state) {
  fs.writeFileSync(STATE_PATH, `${JSON.stringify(state, null, 2)}\n`);
}

function printHelp() {
  console.log(`Usage: npm run medium:import -- [options]

Tracks posts you have imported into Medium using Medium's Import a story tool.
The import tool needs no API token and sets the canonical URL automatically.

Options:
  --sync [username]   Read your public Medium RSS feed and mark matching posts
                      as imported (remembers the username for next time)
  --all               Include posts already marked as imported
  --mark <slug>       Mark one or more slugs as imported (comma-separated or repeated)
  --unmark <slug>     Remove one or more slugs from the imported list
  --help              Show this help

How to import a post manually:
  1. Open https://medium.com/me/stories and click "Import a story".
  2. Paste the post's URL printed below and click Import.
  3. Open the imported draft, attach its cover.png as the cover image, then Publish.
  4. Run --mark <slug> so it drops off this list.

Sync caveats: Medium's RSS feed only shows the latest 10 public stories and
never includes drafts or private posts. Matching is by post title, so edited
titles may need marking with --mark.
`);
}

function decodeXml(value) {
  return value
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, num) => String.fromCodePoint(Number.parseInt(num, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .trim();
}

function parseRssItems(xml) {
  const items = [];
  const itemPattern = /<item>([\s\S]*?)<\/item>/g;
  for (const match of xml.matchAll(itemPattern)) {
    const block = match[1];
    const title = decodeXml(block.match(/<title>([\s\S]*?)<\/title>/)?.[1] || '');
    const link = decodeXml(block.match(/<link>([\s\S]*?)<\/link>/)?.[1] || '');
    const pubDate = decodeXml(block.match(/<pubDate>([\s\S]*?)<\/pubDate>/)?.[1] || '');
    if (title) items.push({ title, link, pubDate });
  }
  return items;
}

function normaliseTitle(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function normaliseUsername(value) {
  return value
    .trim()
    .replace(/^https?:\/\/(?:www\.)?medium\.com\/@?/i, '')
    .replace(/^@/, '')
    .replace(/\/.*$/, '')
    .trim();
}

async function syncFromMedium(username, state, posts) {
  const cleanUsername = normaliseUsername(username);
  if (!cleanUsername) throw new Error('Provide your Medium username, e.g. --sync myhandle');

  const feedUrl = `https://medium.com/feed/@${encodeURIComponent(cleanUsername)}`;
  const response = await fetch(feedUrl, {
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml',
      'User-Agent': 'Mozilla/5.0 (compatible; kevfoster.co.uk medium-import helper)',
    },
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    throw new Error(`Could not read Medium feed ${feedUrl} (HTTP ${response.status})`);
  }
  const items = parseRssItems(await response.text());

  const byTitle = new Map();
  for (const post of posts) {
    if (!post.draft) byTitle.set(normaliseTitle(post.title), post);
  }

  const marked = [];
  const already = [];
  let matched = 0;
  let unmatched = 0;

  for (const item of items) {
    const post = byTitle.get(normaliseTitle(item.title));
    if (!post) {
      unmatched += 1;
      continue;
    }
    matched += 1;
    if (state.posts[post.slug]) {
      if (!state.posts[post.slug].mediumUrl && item.link) {
        state.posts[post.slug].mediumUrl = item.link;
      }
      already.push(post.slug);
      continue;
    }
    state.posts[post.slug] = {
      title: post.title,
      canonicalUrl: post.canonicalUrl,
      cover: path.relative(ROOT, post.coverPath),
      mediumUrl: item.link,
      source: 'medium-rss',
      importedAt: new Date().toISOString(),
    };
    marked.push(post.slug);
  }

  state.username = cleanUsername;
  saveState(state);

  console.log(`Medium feed @${cleanUsername}: ${items.length} recent public story(ies), ${matched} matched this site, ${unmatched} other.`);
  if (marked.length) console.log(`Marked as imported: ${marked.join(', ')}`);
  if (already.length) console.log(`Already marked: ${already.join(', ')}`);
  if (matched === 0) {
    console.log('No matches found. Check the username, or import the posts first.');
  }
  console.log('Note: Medium RSS only returns the latest 10 public stories and omits drafts.');
  console.log();
}

function sitePageExists(post) {
  const pagePath = path.join(ROOT, 'docs', post.sitePath.replace(/^\/|\/$/g, ''), 'index.html');
  return fs.existsSync(pagePath);
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    printHelp();
    return;
  }

  const posts = discoverPosts();
  const all = args.includes('--all');
  const markSlugs = parseFlagValue(args, '--mark');
  const unmarkSlugs = parseFlagValue(args, '--unmark');
  const state = loadState();

  const syncArg = args.find((arg) => arg === '--sync' || arg.startsWith('--sync='));
  if (syncArg) {
    let username = process.env.MEDIUM_USERNAME || state.username || '';
    if (syncArg.startsWith('--sync=')) {
      username = syncArg.slice('--sync='.length);
    } else {
      const index = args.indexOf(syncArg);
      const next = args[index + 1];
      if (next && !next.startsWith('--')) username = next;
    }
    await syncFromMedium(username, state, posts);
  }

  if (markSlugs.length || unmarkSlugs.length) {
    const bySlug = new Map(posts.map((post) => [post.slug, post]));
    for (const slug of [...markSlugs, ...unmarkSlugs]) {
      if (!bySlug.has(slug)) throw new Error(`Unknown post slug: ${slug}`);
    }
    for (const slug of markSlugs) {
      const post = bySlug.get(slug);
      state.posts[slug] = {
        title: post.title,
        canonicalUrl: post.canonicalUrl,
        cover: path.relative(ROOT, post.coverPath),
        importedAt: new Date().toISOString(),
      };
    }
    for (const slug of unmarkSlugs) {
      delete state.posts[slug];
    }
    saveState(state);
    if (markSlugs.length) console.log(`Marked as imported: ${markSlugs.join(', ')}`);
    if (unmarkSlugs.length) console.log(`Removed from imported list: ${unmarkSlugs.join(', ')}`);
    console.log();
  }

  const visiblePosts = posts.filter((post) => {
    if (post.draft) return false;
    if (!all && state.posts[post.slug]) return false;
    return true;
  });

  if (!visiblePosts.length) {
    console.log('All published posts have been marked as imported.');
    return;
  }

  const pendingCount = posts.filter((post) => !post.draft && !state.posts[post.slug]).length;
  console.log(
    all
      ? `${posts.length} post(s):`
      : `Pending Medium imports: ${pendingCount} of ${posts.filter((post) => !post.draft).length}\n`,
  );

  const missingCovers = [];
  const missingPages = [];

  for (const post of visiblePosts) {
    const imported = state.posts[post.slug];
    const cover = path.relative(ROOT, post.coverPath);
    const hasCover = fs.existsSync(post.coverPath);
    const hasPage = sitePageExists(post);
    if (!hasCover) missingCovers.push(post.slug);
    if (!hasPage) missingPages.push(post.slug);

    console.log(`${imported ? '[done]' : '[todo]'} ${post.slug}`);
    console.log(`  title: ${post.title}`);
    console.log(`  import URL: ${post.canonicalUrl}`);
    console.log(`  cover: ${hasCover ? cover : `${cover} (missing, run npm run covers)`}`);
    if (!hasPage) console.log('  warning: not found in docs/, run hugo and deploy before importing');
    if (imported) console.log(`  imported: ${imported.importedAt}`);
    console.log();
  }

  if (!all) {
    console.log('Next: Medium > Stories > Import a story, paste a URL, attach the cover, publish.');
    console.log('Then mark it done: npm run medium:import -- --mark <slug>');
  }
  if (missingCovers.length) {
    console.log(`\nMissing covers for: ${missingCovers.join(', ')}. Run npm run covers.`);
  }
  if (missingPages.length) {
    console.log(`\nMissing published pages for: ${missingPages.join(', ')}. Run hugo first.`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
