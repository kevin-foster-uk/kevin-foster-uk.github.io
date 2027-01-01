# Publishing to Medium

Medium no longer issues API tokens, so the workflow uses Medium's built-in
story importer. It pulls the post from your live site, backdates it, and sets
the canonical URL back to your site automatically.

## Cover images

Every post gets a typographic 1400x788 cover at `cover.png` inside its post
folder (for example `content/posts/slop-factory/cover.png`).

```bash
npm run covers
```

This only generates covers that are missing. To regenerate existing ones, or
target specific posts:

```bash
npm run covers -- --force
npm run covers -- --slug slop-factory,php-paradox
```

The generator uses the title, category, date and site URL from the post front
matter, plus the Inter fonts already in the theme. Commit the PNG files with the
post so they stay available.

### Typography over your own image

To put the typography over a background image, save it in the post folder as
`background.png`, `background.jpg`, `background.jpeg` or `background.webp`, then
regenerate that post's cover:

```bash
npm run covers -- --slug slop-factory
```

If the background image is newer than the existing `cover.png`, the script
regenerates automatically. Add `--force` if needed. You can also point at an
image elsewhere:

```bash
npm run covers -- --slug slop-factory --background path/to/image.jpg --force
```

The image is cropped to fill 1400x788, and a dark gradient scrim is placed over
the left and bottom so the title stays readable. Supported inputs are PNG, JPEG
and WebP.

## Importing posts

See which posts still need importing:

```bash
npm run medium:import
```

Each entry prints the post's live URL and its `cover.png` path. To import one:

1. Open `https://medium.com/me/stories` and click **Import a story**.
2. Paste the post's `import URL` and click **Import**.
3. Open the imported draft, upload its `cover.png` as the cover image, and
   publish.
4. Mark it done locally:

```bash
npm run medium:import -- --mark slop-factory
```

Use `--mark` with several slugs (comma-separated or repeated) to mark more than
one at a time. Other options:

```bash
npm run medium:import -- --all
npm run medium:import -- --unmark slop-factory
```

## Syncing what is already on Medium

The script can read your public Medium RSS feed and mark posts whose titles
appear there:

```bash
npm run medium:import -- --sync @yourhandle
```

The username is remembered in the state file, so later runs can just use
`npm run medium:import -- --sync`. You can also set `MEDIUM_USERNAME` in the
environment.

Caveats: Medium RSS only exposes the latest 10 public stories, and never
includes drafts or private posts. Matching is by post title, so a post edited
to a different title on Medium needs marking with `--mark`.

The imported list is stored in `.medium-import-state.json`, which is gitignored.

## New post workflow

```bash
# write content/posts/<slug>/index.md
npm run covers
hugo
# deploy, then import the live URL in Medium and attach cover.png
npm run medium:import
npm run medium:import -- --mark <slug>
```
