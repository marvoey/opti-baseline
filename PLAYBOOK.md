# Playbook: rebrand and build a demo with Mark (v2)

How a demo is made from this base. Mark reads this file at the start of every session: the personal
`/site-replica` skill points here, because Mark Desktop does not load a repo's `AGENTS.md` or skills on
its own. Read `AGENTS.md` too: it has the repo rules this playbook relies on.

## How a session runs

- Mark Desktop with the demo's git worktree attached. Commands run in PowerShell on Windows, natively
  (no WSL). The shell has internet access; the Mark sandbox does not.
- It always starts with a rebrand: *"rebrand the code to match [url]"*. That step writes nothing to the
  CMS. Marvin checks the look on localhost before any content is built.
- Then a back-and-forth conversation builds out the demo: page by page, mapping each section to a core
  block, changing render code where the brand needs it, and adding a new type only when nothing fits.

## Standing rules

- **Never deploy** to verify anything, and never ask for a deploy. Verify with the local dev server, the
  CMS and Graph. A deployed site that has not caught up is "not verified on the deployed site", nothing more.
- **Commit only when Marvin says "commit"**, only the files of that change. Never push, merge, tag,
  stash or reset unless he asks. He may commit between steps: re-read `git status`, `git log -3` and the
  file itself before a step that depends on earlier work.
- **One CMS instance is shared by every demo.** Never change the CMS definition of a shared type from a
  demo: the keys, field names, field types or style choice keys of `Std*`, `Page`, `BlankExperience` or
  `RichTextBlock`. Never touch another demo's types, pages, folders or CMS application, and never change
  which application is the default.
- **Every page is a `BlankExperience`.** The shared `Page` type stays as it is.
- **If a script refuses to run** (the branch guard in `scripts/lib/cms-api.mjs`), you are in the wrong
  folder or branch. Do not work around it.
- **Ask before** anything that creates or deletes CMS objects outside the normal page build: `yarn site:new`,
  `yarn cms:push`, deleting content.
- Keep throwaway helper scripts outside the repo (for example in `%TEMP%`) and delete them when done.

## 0. Check the worktree

1. `git status`, `git log -3`. Note anything uncommitted that is not yours and leave it alone.
2. `.env` exists and has `SITE_BRANCH` (equal to the checked-out branch), `SITE_PREFIX`, `PORT`,
   `DEPLOYED_URL`, `HOME_PAGE_CONTENT_ID` (the site's start page) and `ASSET_BASE_FOLDER_ID` (its asset
   folder). If not, stop and ask: this is not a site worktree.
3. A new site is created by `yarn site:new` (`yarn site:new:local` for a site that only runs on this machine), never
   from a site worktree. Run it from a checkout of the base that has the v2 scripts: the hub once `cleanup/v2` is
   merged into `main`, until then the `cleanup/v2` worktree (the hub's copy of the script is still the old one).
   Until the merge add `--from cleanup/v2`. Run `--dry` first and ask Marvin before the real run. See README.md,
   "Spin up a new demo".

## 1. Rebrand: "rebrand the code to match [url]"

1. **Measure, don't estimate.** Run `yarn brand:scan <url> --download $env:TEMP\brand` from the worktree. It reads the
   page's HTML and all its stylesheets with Node and prints about 70 lines: the title and description; the colours (a
   suggested darkest, primary, accent and surface, the named CSS variables, the most used brand colours and neutrals);
   the body, heading and mono fonts and where each is loaded from; the logo candidates, the favicon and the og:image;
   the header and footer links; the headlines. `--download` saves the best logo, favicon and og image as
   `scan-logo.*`, `scan-favicon.*` and `scan-og.*` (outside the repo: copy what you use into `public/`). `--json`
   prints everything, with the inline svg.
   - The suggested colours are a starting point, not an answer: check them against the table. The primary has to be
     readable on white; a site that is mostly grey has no primary (the report says so: tell Marvin).
   - "The page is built in the browser" means the colours and fonts are still right but the links and headlines may be
     missing: ask Marvin for the menu and the footer. "Blocked (HTTP 403)": ask for the brand colours, the fonts and
     the logo file instead; do not try to get round it.
   - Screenshots and web-reading tools drift on colours and drop `<link>` attributes: the raw HTML and CSS win.
2. **Edit the brand files:**
   - `site/site.config.ts`: name, title, description, logo (`logoSrc`), top bar and footer links, header
     button, `brandColor`, `ogImage`. Text can be a per-language map.
   - `site/theme.css`: the `--color-blue-50` to `--color-blue-950` ramp (`blue-950` darkest, used by the
     header and footer; `blue-800` primary, used by links and buttons), named brand tokens, `--radius-button`.
     Set `brandColor` in `site.config.ts` to the primary hex.
   - `site/fonts.ts`: the closest Google font for each licensed face. Say which you substituted.
   - `public/`: the logo (and an on-dark version if the header is dark). `app/favicon.ico`: the site's favicon.
   - Social image: `yarn og:image --logo public/<logo> --bg "#ffffff" --bar "#<darkest>" --accent "#<accent>"`.
   - `site/messages/` only if the base wording does not suit the brand.
   - Header, top bar, footer or 404 *structure*: `site/overrides.ts` with components in `site/components/`.
3. **Check:** `yarn typecheck`, `yarn lint`, `yarn test` and `yarn site:check`. The last one lists every file the
   branch changed outside `site/`, `public/` and the favicon (information: be able to say why each is needed) and
   fails if the CMS definition of a shared type changed or a type of the demo's own lacks the `SITE_PREFIX`. Start
   `yarn dev` if it is not running (port from `.env`) and confirm `/` answers 200 with the new title and logo.
4. **Report and wait.** Tell Marvin what changed and what to look at. Flag logos, fonts and images as
   placeholders (licensing) before external use. Do not start step 2 until he is happy with the look.

## 2. Build the demo (a conversation)

### 2.1 Map sections to core blocks first

For each page Marvin names: list its sections in order with their copy, CTAs, images and repeating lists.
Then map each section to a core block. The core blocks cover the sections most demos need:

| Block | Use for | Fields | Style settings |
|---|---|---|---|
| `StdHero` | Page header: headline, text, CTAs, image or video | Eyebrow, Headline, HeadlineHighlight, Subtext, PrimaryCta, SecondaryCta, Image, ImageAlt, VideoUrl | background; layout (imageRight, imageLeft, textOnly, centered, fullBleed); height (standard, compact, tall) |
| `StdCtaBand` | A call-to-action strip | Eyebrow, Heading, Body, PrimaryCta, SecondaryCta | background; align |
| `StdCardGrid` | Cards with image, tag, title, text, link | Eyebrow, Heading, Intro, HeaderLink, Cards[] (Image, ImageAlt, Tag, Title, Text, Link) | background; columns; align |
| `StdFeatureList` | Features or benefits, optional icon image | Eyebrow, Heading, Intro, Items[] (Image, ImageAlt, Title, Text, Link) | background; columns; align |
| `StdFaq` | Questions and answers | Eyebrow, Heading, Intro, Items[] (Question, Answer as rich text) | background; align |
| `StdLogoStrip` | A row of customer, partner or press logos | Eyebrow, Heading, Intro, HeaderLink, Logos[] (Image, ImageAlt, Link) | background; align (default center) |

Shared choice keys: background `light`, `muted`, `brand`, `dark`; columns `col2`, `col3`, `col4`; align
`left`, `center`. Every block also has `BlockWidth`. Exact definitions: `cms/Std<Name>.tsx`; the pinned field
list: `tests/fixtures/stdFields.json`. `StdHero` and `StdCtaBand` can also sit inside a section; the others
go straight into the page outline. `HeaderLink` is a link at the right of the section heading ("View all"); it shows
only with both link text and an address. A logo strip does not recolour logos: dark logos on a light background,
white ones on `dark`.

Tell Marvin the mapping, including the sections that do not fit, before building.

### 2.2 Make the blocks look like the brand

- **Preferred:** override the look in this demo. Copy the core component into `site/blocks/`, change it, and
  list it under the same key in the `resolver` in `site/blocks/index.ts`. Same field names, so the content
  does not change.
- **Allowed:** editing the render code in `cms/Std*.tsx` directly, or other base code, when the brand needs it.
  Leave the `contentType()` and `displayTemplate()` definitions exactly as they are.
- **Quickest, for the common brand touches:** style the `std-*` class hooks in `site/theme.css`. Every core block
  carries them (`std-eyebrow`, `std-heading`, `std-btn-primary`, `std-card`, ... the list is in `cms/stdShared.ts`)
  and the base gives them no styling, so a few CSS rules restyle every block at once, without copying components.
  Add `std-on-dark` / `std-on-light` to a selector for the surface. The rules in `site/theme.css` sit outside
  Tailwind's layers, so a plain `.std-...` rule already wins over the Tailwind classes on the same element, its
  `hover:` classes included: style `:hover` yourself where the brand has one. Only element selectors need more
  weight: `app/globals.css` sets `h1, h2, h3` after the theme is imported, so write `:root h1`.
- One `h1` per page (the hero headline); every other block heading is an `h2`.

### 2.3 When no core block fits

Keep new one-off types to a minimum, and agree each one with Marvin first.

- **A missing field on a core block, or a new core block:** add it once in the base, never only in a demo.
  Fields are only ever added. This is a base change: ask first. Build it in the `cleanup/v2` worktree (later
  `main`), not in the demo's: `yarn site:check --update-snapshot` refuses on a demo branch. In this order:
  1. Code: the `contentType()` / `displayTemplate()` and render code in `cms/`, `tests/fixtures/stdFields.json`,
     the tests, and a new block in `cms/stdRegistry.ts`. Then `yarn site:check --update-snapshot` (it must list
     additions only), `yarn typecheck`, `yarn lint`, `yarn test`. Do not run the site on this code yet.
  2. `yarn cms:align` names what the CMS lacks: MISSING for a new type, DRIFT for a new field on an existing one.
  3. A new type: `yarn cms:push --dry`, ask, `yarn cms:push`. It also re-sends every display template in the
     code, the unchanged ones included.
  4. A new field on an existing type: `cms:push` cannot add it. Ask, then send one merge-patch
     `PATCH /v1/contenttypes/<key>` with only the new property (`createCms().patch` in
     `scripts/lib/cms-api.mjs`). Read the type before and after, and check nothing else changed.
  5. `yarn cms:align` again: every type in sync. Check that Graph knows the new type or field.
  6. Commit on `cleanup/v2` when Marvin says so, then `git merge --ff-only cleanup/v2` in the demo's worktree.
  Never commit, or run the site on, code that lists a type or field the CMS lacks: Graph would reject every page
  query of every app on that code.
- **A section only this brand has:** a new type in `site/blocks/` (see the header of `site/blocks/index.ts`).
  Its key starts with `SITE_PREFIX`. Rules: no `next/*` or `lucide-react` imports in the file (the CMS command
  line bundles it); a type with any array property is `sectionEnabled` only; set `mayContainTypes: []`;
  `isLocalized: true` on text, rich text and links.
- **Before the site uses a new type:** `yarn cms:align` (0 lint errors), `yarn cms:push --dry`, ask, then
  `yarn cms:push`, then `yarn cms:align` again (in sync). A type the CMS lacks makes Graph reject every page
  query. `cms:push` only adds types; changing an existing one needs a targeted update: ask first.

### 2.4 Images and pages

Both are files in `site/`, applied with a command, dry run first. One mistake anywhere means nothing is written, so a
batch is never half done.

**Images: `site/assets.json`, then `yarn cms:assets`.**

```json
{ "folder": "Home",
  "images": [
    { "id": "hero", "file": "public/hero.jpg", "name": "Hero photo" },
    { "id": "card-1", "url": "https://example.com/a.jpg", "folder": "Cards" } ] }
```

- An image is a `file` (a path in the repo) or a `url`, with a lowercase `id` such as `hero-1`. A page uses it as `"asset:hero"`.
- `yarn cms:assets --dry`, then `yarn cms:assets`. It uploads each image as `ImageMedia` into a subfolder of
  `ASSET_BASE_FOLDER_ID` and publishes it. It refuses a file that is not an image by its content (a login page saved
  as `.jpg`). An image that exists is left alone; `--replace --only <id>` uploads a new version of it. Never hotlink.
- Alt text is not on the image: it is the block's `ImageAlt`.

**Pages: `site/pages/<name>.json`, then `yarn cms:pages`.**

```json
{ "route": "pricing", "name": "Pricing", "properties": { "MetaTitle": "Pricing | Acme", "MetaDescription": "..." },
  "sections": [
    { "type": "StdHero", "settings": { "background": "dark", "layout": "centered" },
      "properties": { "Headline": "Simple pricing", "PrimaryCta": { "url": "page:contact", "text": "Talk to us" }, "Image": "asset:hero" } },
    { "type": "StdFaq", "properties": { "Heading": "Questions", "Items": [ { "Question": "Why?", "Answer": "<p>Because.</p>" } ] } } ] }
```

- `route` is the path below the start page: `"/"` is the start page itself, `"solutions/retail"` is nested (its parent
  must exist or be in the same run). `name` is the page's name in the CMS. `properties` are the page's own fields
  (`MetaTitle`, `MetaDescription`, `HideFromMenu`, ...). A section is a block (`type`) with `settings` (the style
  choices of its display template, such as `background`) and `properties` (its fields, named as in the catalog above).
  A section with `"shared": { "key": "<32 hex>", "name": "..." }` points at a shared block: the page holds only the
  reference, and `cms:pages` writes the section's `properties` to the shared block (see "Shared blocks" below).
- Values are plain: text is text, a link is `{ "url", "text", "target"? }`, a list of items is a list of objects, rich
  text is **one** HTML string with no line breaks. References: `asset:<id>`, `page:<route>` (`page:/` is the start page)
  or `cms://content/<key>`. Link to the site's own pages with `page:`: a plain `/path` resolves on the CMS's default site.
- `yarn cms:pages --dry` checks every value against the live content types and styles (an unknown field, a wrong
  shape, a style choice that does not exist, a missing image) and prints the plan for each page: create, update,
  unchanged or refused. `yarn cms:pages` then writes parents first, publishes, reads each page back and remembers the
  version in `site/pages/.cms-state.json` (commit it with the specs).
- **An editor's changes are safe.** A page changed in the CMS since the last run is refused, with the version and who
  made it. `yarn cms:pages --pull <route>` writes the CMS page into its spec file, so you continue from the editor's
  version; `--force` overwrites it on purpose. The start page, which `site:new` leaves empty, is taken over on the first run.
- Pages are only read or written below this site's start page. `--no-publish` leaves drafts. `--wait` waits once (90 s)
  after publishing and checks that Graph serves each new version.
- The start page is `{ "route": "/", "sections": [...] }`: its name and address do not change. A page whose blocks sit
  in rows and columns cannot be pulled into a spec (the command says so and leaves it alone): leave those to the editors.

**Shared blocks: `yarn cms:share <page id>`.**

- Turns the core blocks placed on an experience page into shared blocks and points the page at them. Only the `Std*`
  blocks of the base (`cms/stdRegistry.ts`): a demo's own types (`site/blocks`), sections with rows and columns, and
  blocks that are already shared stay as they are, and the command lists each with the reason. `<page id>` is the
  page's content key (32 hex characters; dashes are fine).
- `yarn cms:share <page id> --dry`, then without `--dry` (Marvin runs the real one). Each block goes into
  `Shared blocks/<page name>` below `ASSET_BASE_FOLDER_ID`, named `<page> - <section>`; the section's style choices
  stay on the page. The blocks are written and published before the page points at them, and their keys are derived,
  so running it again reuses them.
- Only from a published page with no newer draft (the new version is published). When the page has a spec, the spec
  must be in sync first (`yarn cms:pages --dry` says "unchanged"); afterwards its shared sections carry `"shared"`,
  `.cms-state.json` records the blocks, and `yarn cms:pages` writes their fields to the shared blocks (refusing, like
  a page, a block an editor changed). Without a spec, `yarn cms:pages --pull <page id>` writes one afterwards.
- One language per run: the default locale, or `--locale <code>`. The page's other languages keep their inline blocks.

### 2.5 Verify

- Wait about 90 seconds after a publish before the first check, and never poll in a loop: a lookup during
  Graph's indexing delay can pin the old version until the page is published again.
- `yarn cms:e2e --wait 120 --no-refs` against the local dev server. Check images with a Graph query.
- If a page is still stale while a fresh Graph query shows the new version, republish it once and wait.

### 2.6 Report

Page URLs, versions, counts (blocks, images), warnings, the licensing note, and anything "not verified on the
deployed site".

## CMS REST shapes (reference: `cms:assets` and `cms:pages` send these for you)

- Property values are wrapped: `{ "Prop": { "value": ... } }`. Link: `{ "value": { "url", "text", "target", "title" } }`.
  Rich text: `{ "value": { "html": "<p>...</p>" } }`, one continuous HTML string. An image: the string
  `cms://content/<key>`. Array of components: `{ "value": [ { "properties": { "Prop": { "value": ... } } } ] }`.
- A page: `POST /v1/content` with `{ key, contentType: "BlankExperience", container, initialVersion: { displayName,
  locale, routeSegment, properties, composition: { nodeType: "experience", layoutType: "outline", nodes } } }`.
  Each section node: `{ nodeType: "component", displaySettings: { displayTemplate: "<Type>Styles", settings: { ... } },
  component: { contentType, properties } }`.
- Content is created as a draft; publish with `POST /v1/content/{key}/versions/{version}:publish` (retry if the
  new version briefly 404s). Published versions are immutable: create a new version or PATCH the open draft.
  Every PATCH needs `Content-Type: application/merge-patch+json`.
- `ImageMedia` upload: multipart `POST /v1/content` with a `content` part (`key`, `contentType: "ImageMedia"`,
  `container`, `initialVersion: { displayName }`) and a `file` part with a filename that has the extension.
- Folders (`SysContentFolder`) are not localized: create them without a locale. Internal links must be
  `cms://content/<key>` (a link to `/` resolves to another site's page). The schema: `yarn schema:pull`.

## Commands

| Command | What it does |
|---|---|
| `yarn dev` | Dev server on the `.env` port |
| `yarn typecheck`, `yarn lint`, `yarn test` | Checks to run before reporting or committing |
| `yarn og:image` | Social image from the logo and brand colours |
| `yarn brand:scan <url> [--download <dir>]` | Colours, fonts, logo, links and headlines of a public page. Read only |
| `yarn site:check` | What the branch changed outside `site/`; fails if a shared CMS definition changed. Read only |
| `yarn cms:assets [--dry]` | Uploads the images of `site/assets.json` |
| `yarn cms:pages [--dry] [--pull <route>]` | Builds pages from `site/pages/*.json`; `--pull` writes a CMS page into a spec |
| `yarn cms:share <page id> [--dry]` | Turns the core blocks on an experience page into shared blocks and points the page at them |
| `yarn cms:align` | Compares the code's types with the CMS and lints them. Read only |
| `yarn cms:push [--dry]` | Adds types the CMS lacks. Never changes an existing type, but re-sends every display template |
| `yarn cms:bulk --spec <file> [--dry]` | Shared blocks in a folder from a spec (`scripts/specs/README.md`) |
| `yarn cms:e2e [--wait 120 --no-refs]` | Checks every published page of this site, rendered on the local dev server |
| `yarn messages:check` | UI text missing or misspelled for the languages enabled in the CMS |
