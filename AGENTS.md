# AGENTS.md

## Writing style

Site content must not contain LLM giveaways such as em dashes (`—`) or en dashes (`–`). Use natural punctuation instead (commas, colons, parentheses, full stops, or words like "to" in date ranges).

This applies to all source content, templates, and config: `content/`, `layouts/`, `config/`, `archetypes/`, and `data/`.

Before finishing any change, check for them with:

```bash
rg -n '[—–]' content layouts config archetypes data
```

## Building the site

`docs/` is the published Hugo output and is committed to the repo. After changing source content, templates, or config, rebuild it with:

```bash
hugo
```

Do not use `--minify`, as the committed output is not minified.
