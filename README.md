# opti-baseline

Next.js 16 front end for **Optimizely CMS (SaaS)** demos. `main` is the clean baseline; every demo
site is its own branch, checked out in its own git worktree with its own `.env`, all talking to one
shared CMS instance.

- Content comes from Optimizely Graph through `@optimizely/cms-sdk`. It is read only in
  `lib/cms/content.ts` and rendered by the catch-all route `app/[locale]/[[...slug]]`.
- Content types are code (definition + React component). The base types and the shared `Std*` core
  blocks (hero, CTA band, card grid, feature list, FAQ, logo strip) are in `cms/`, registered in `cms/registry.ts`.
  A demo's own types go in `site/blocks/`.
- **A demo edits only `site/`**: name, logo, links and footer (`site/site.config.ts`), colours
  (`site/theme.css`), fonts, UI text and its own blocks. See [`site/README.md`](site/README.md).
  The main nav is built from the CMS content tree (`lib/navTree.ts`).
- `/admin` is a content type inspector behind HTTP Basic auth (`ADMIN_PASSWORD`).

## Spin up a new demo

Run from the **main** checkout (see [Folder layout](#folder-layout)). Its `.env` holds the shared CMS and Graph credentials and points
`HOME_PAGE_CONTENT_ID` / `ASSET_BASE_FOLDER_ID` at the SaaS content root and assets root, which
become the parents of the new site's start page and asset folder. Commit any tooling changes on
`main` first: the new branch only gets what is committed.

```bash
yarn site:new acme --prefix Acme --name "Acme Corp" --opp Acme --dry   # check the plan, changes nothing
yarn site:new acme --prefix Acme --name "Acme Corp" --opp Acme
```

| Argument | Meaning |
|---|---|
| `acme` | Branch name, lowercase with hyphens. Must not exist locally or on `origin`. |
| `--prefix Acme` | Prefix for this site's content types (`AcmeHeroBlock`, `[ACME] Hero Banner`). Any case, 2-12 letters/digits, starting with a letter. Must be unused in the CMS. |
| `--name "Acme Corp"` | Display name for the start page, CMS application and asset folder. |
| `--opp Acme` | The opportunity folder under your `Opps` root. The site is created at `Opps/Acme/opti-baseline-acme` (the folder is created if missing). Without it, a folder named like the branch is used. |
| `--host`, `--port`, `--dir`, `--from` | Optional overrides. Defaults: `<branch>.<your domain>`, lowest free port from 3035 that no other checkout under `Opps` uses, `Opps/<opp>/opti-baseline-<branch>`, `main`. `--dir <absolute path>` replaces `--opp`. |

`site:new` creates, in order:

1. a `BlankExperience` start page (draft) under the shared content root,
2. an asset folder for shared blocks under the shared assets root,
3. a CMS application with the public hostname and a `localhost:<port>` preview host (never the
   instance default),
4. publishes the start page, then confirms Graph filed it under the new hostname,
5. the git worktree on the new branch (no commit),
6. the worktree's `.env`: shared credentials copied from this checkout, site values filled in
   (`SITE_BRANCH`, `SITE_PREFIX`, `PORT`, `DEPLOYED_URL`, `HOME_PAGE_CONTENT_ID`,
   `ASSET_BASE_FOLDER_ID`) and a fresh `ADMIN_PASSWORD`,
7. `yarn install` (skip with `--no-install`).

Every step is idempotent: if a run fails part-way, fix the cause and re-run with `--resume`.
It does **not** set up DNS or hosting for the hostname, deploy, or commit.

Then, in the new worktree:

```bash
cd ~/Opps/Acme/opti-baseline-acme
yarn dev          # http://localhost:<PORT>
yarn cms:align    # baseline types in sync
```

Attach that folder in Mark Desktop. `site:new` prints the Windows path to use.

## Folder layout

The names below are the ones the colleague setup guide uses; any names work. What matters is the
position: `<Opps root>/<hub folder>/<main checkout>`, with each site in
`<Opps root>/<opportunity>/opti-baseline-<branch>`.

```
Opps/                            the Opps root
  000-0-opti-baseline/           hub folder (permanent; sorts first)
    opti-baseline-main/          the main checkout: branch main, port 3034, shared credentials
  Acme/                          one folder per opportunity
    opti-baseline-acme/          a git worktree of the hub, branch acme, its own .env and port
  H_R_block/
    opti-baseline-hrblock/       older sites may still be separate clones
```

A site is a git worktree: a second working folder that shares the hub's git history instead of
cloning it again. Each branch can be checked out in only one folder at a time.

- **The hub is permanent.** Every worktree's `.git` points back to the main checkout's `.git` folder.
  Deleting or moving the hub breaks them (`git worktree repair` fixes a move, not a delete).
- **Remove a site cleanly** with `git worktree remove <folder>` from the hub, not by deleting the folder
  (`git worktree prune` cleans up if you already did). Then delete its CMS application, start page and
  asset folder.
- **The Opps root** is the folder two levels above the hub checkout, whatever it is named. Set `OPPS_ROOT` to use another location; if the folder two levels up is unusable (the filesystem root or your home directory), `~/Opps` is used.
- **Ports** come from each site's `.env`. `site:new` avoids ports used by running servers, by CMS preview
  hosts, and by every `Opps/<opportunity>/<folder>/.env`.

## Building the replica

How a demo is rebranded and built with Mark (rebrand first, then pages from the core blocks) is in
`PLAYBOOK.md`. The scripts it relies on:

| Command | What it does |
|---|---|
| `yarn brand:scan <url>` | Reads a public page's HTML and CSS and reports its colours, fonts, logo, icons, links and headlines (`--download <dir>` saves the logo, favicon and social image). Read only. |
| `yarn site:check` | Lists what this branch changed outside `site/`, and fails if the CMS definition of a shared type changed. Read only. |
| `yarn cms:assets` | Uploads the images listed in `site/assets.json` into the site's asset folder (`--dry` first). |
| `yarn cms:pages` | Builds and publishes pages from `site/pages/*.json`, checked against the live types first (`--dry` first). Refuses to overwrite a page an editor changed; `--pull <route>` turns a CMS page into a spec. |
| `yarn cms:align` | Compares `cms/*.tsx` with the live content types and lints them. Read only. `--fix-allowed` adds your types to lists such as `Page > Content` (union only, never removes). |
| `yarn cms:push` | Pushes content types that are missing from the CMS (`--dry` first). Never updates existing ones. |
| `yarn cms:bulk --spec scripts/specs/<file>.json` | Creates, updates and publishes shared blocks from a spec (`--dry` first). See `scripts/specs/README.md`. |
| `yarn cms:e2e` | Checks every published page of this site: Graph, CMS publish state, composition tree, shared block references and rendered HTML. Read only; renders against the local dev server when it is running. |

## The `main` application

`main` has its own CMS application (`main.optimoey.com`, preview `localhost:3034`) with an empty
start page, and it is the instance **default** application. Content published outside any site's
tree is filed under the default application's host in Graph, so it lands in `main` and never in a
demo site's nav. Site applications are never the default. Graph stamps a page's host when it is
published, so re-publish a page if it was published before its application existed.

## Rules that keep the shared CMS safe

- **One site per worktree.** The scripts refuse to run when `SITE_BRANCH` in `.env` is not the
  checked-out branch, and refuse CMS writes from `main` (`cleanup/*` may only run `cms:push`, to add missing types).
- **Prefix everything.** Every type a site adds starts with its `SITE_PREFIX` (`cms:align` rule L6).
  Only the base types in `cms/` (`Page`, `BlankExperience`, `RichTextBlock` and the `Std*` core
  blocks) are unprefixed.
- **Never narrow shared lists.** `Page > Content` allows blocks from every site. A CMS list that is
  a superset of the code is expected (`CMS+` in `cms:align`), not drift.
- **Verify locally.** Deploying is not part of verification: use `yarn dev` and `yarn cms:e2e`.

## Environment

Copy `.env.example` to `.env` for a manual setup (`site:new` writes it for you). Required to run:
`OPTIMIZELY_GRAPH_SINGLE_KEY`. The scripts also need `OPTIMIZELY_CMS_CLIENT_ID` /
`OPTIMIZELY_CMS_CLIENT_SECRET`, `DEPLOYED_URL`, `HOME_PAGE_CONTENT_ID` and `ASSET_BASE_FOLDER_ID`.
`PORT` sets the dev server port (`scripts/run-next.mjs`).

**Search engines.** Demo sites are `noindex` by default: every response carries an `X-Robots-Tag`
header, `/robots.txt` stays open to crawlers (a crawler that cannot fetch a page never sees its
`noindex`) and `/sitemap.xml` is empty. Set `ALLOW_INDEXING=true` **before building** to switch that
off for a real site: the sitemap then lists the site's own pages in every enabled language, with
`hreflang` links between translations, and pages follow their own Robots Directives. `/preview` is
never indexed. See `lib/indexing.ts`.

**AI crawlers.** Off by default. Set `ALLOW_AI_CRAWLERS=true` **before building** to let AI assistants and
AI search (ChatGPT, Claude, Perplexity and others, matched by user agent) read a `noindex` demo: they skip the
`noindex` header, `/robots.txt` names each of them, and `/robots.txt` and every response carry
`Content-Signal: search=no, ai-input=yes, ai-train=no` (`search=yes` when `ALLOW_INDEXING` is on). Search engines
still get the `noindex`, and `/preview` and `/docs` stay closed to everyone. It is a courtesy signal, not access
control: any client can send a crawler's name.

**Languages.** A page that exists in more than one language carries `<link rel="alternate" hreflang>`
tags in its own `<head>` (each language, and `x-default` for the default one), the same links the
sitemap lists. They are there whether or not indexing is allowed. A page with no translation yet
(`/sv/about/` showing the English page) carries none, and its canonical tag names the English page
(`/about/`), so search engines treat the two URLs as one page. A noindex translation carries none
either. The logic is in `lib/languageUrls.ts`; `generateMetadata` in the catch-all page uses it.

## Checks

```
yarn typecheck   # TypeScript
yarn lint        # ESLint
yarn test        # unit tests (tsx --test); none of them need the CMS or a .env
yarn build       # production build
yarn messages:check   # UI and config text missing or misspelled, for the languages enabled in the CMS
```

`.github/workflows/ci.yml` runs the first four on every pull request and on `main`. It needs no secrets: the
build only gets a placeholder `OPTIMIZELY_GRAPH_SINGLE_KEY`. `yarn cms:align` is not part of it,
because it compares the code with the CMS and needs real credentials.

## Learn more

- [Optimizely CMS (SaaS) documentation](https://docs.optimizely.com/content-management-system/)
- [Next.js documentation](https://nextjs.org/docs)
