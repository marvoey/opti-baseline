# Project rules

This repo is the base for Optimizely CMS (SaaS) demo sites: Next.js 16, Optimizely Graph, Tailwind 4.
Each demo is a branch cut from it. The rules below keep a baseline update mergeable into every demo.
How a demo is rebranded and built with Mark, step by step: `PLAYBOOK.md`.

## A demo changes `site/**` first

| To change | Edit |
|---|---|
| Name, logo, links, footer (text can be a per-language map: `{ en: 'Log in', es: 'Iniciar sesión' }`) | `site/site.config.ts` |
| UI text per language (menu labels, 404, error and "coming soon" pages, the demo's own strings) | `site/messages/` (see its `index.ts`) |
| Colours, button shape, your own CSS | `site/theme.css` |
| Fonts | `site/fonts.ts` |
| The structure of the header, top bar, footer or 404 | `site/overrides.ts` + `site/components/` |
| The demo's own content types | `site/blocks/` (see its `index.ts`) |

Images go in `public/`, secrets and ids in `.env`. Everything else (`app/`, `lib/`, `cms/`, `scripts/`,
`proxy.ts`, `next.config.ts`) is the shared base. Prefer `site/`: restyle a core block by overriding it in
`site/blocks/index.ts` rather than editing `cms/`. A demo may still change base code when the brand needs it
(a block's render code, the chrome), but never a shared type's CMS definition (see CMS safety). Something
every demo should get goes into the base once, in its own commit on the baseline branch. The app reads `site/`
in seven places only (six code imports and the theme import in `app/globals.css`);
`tests/siteBoundary.test.ts` enforces that. More in `site/README.md`.

## Core blocks (`cms/Std*.tsx`)

Hero, CTA band, card grid, feature list, FAQ and logo strip are shared by every demo. Their rules, checked by
`tests/stdBlocks.test.ts`: keys start with `Std` and are permanent; fields are only ever added, never renamed
or removed (`tests/fixtures/stdFields.json` pins them); a block with an array property is section-only; no
UI text inside a block (everything shown is the editor's content); `cms/*.tsx` imports no `next/*` and no `@/`
alias. To change how one looks in a demo, list the same key in `site/blocks/index.ts` `resolver`: that
component replaces the core one, or style their stable `std-*` class hooks (list in `cms/stdShared.ts`) in
`site/theme.css`. Pages are `BlankExperience`s: these blocks go in the outline as sections, so
the shared `Page` type is not involved.

They are registered in `cms/registry.ts` only once their types exist in the shared CMS (its header has the
steps). A type registered there that the CMS lacks makes Graph reject every page query: a 500 on every page.

## CMS safety (one CMS instance is shared by every demo)

- Never run `yarn cms:push`, `cms:bulk` or `cms:align --fix-allowed` from `main`. From `cleanup/*` only
  `yarn cms:push` is allowed (it adds missing types and never changes an existing one), and not with `--all`.
  `cms:bulk`, `cms:pages`, `cms:assets`, `cms:share` and `cms:align --fix-allowed` are refused on both (`--dry`, and
  `cms:pages --pull`, only read, so they run anywhere). The scripts refuse; do not work around that.
- Never change the CMS definition of a shared type from a demo: the keys, field names, field types or style
  choice keys of `Std*`, `Page`, `BlankExperience` and `RichTextBlock` (`contentType()` and
  `displayTemplate()` in `cms/`). Render code may change; definitions may not. The definitions are pinned in
  `tests/fixtures/sharedTypes.json`: `yarn site:check` compares a demo with the copy its base had when it was cut
  and fails on any difference. A deliberate, additive change in the base: `yarn site:check --update-snapshot` (on `main` or `cleanup/*` only).
- Prefix a demo's content type keys with `SITE_PREFIX` (from `.env`). Never narrow a shared type's
  allowed-types list: other demos depend on it.
- Run `yarn cms:align` (read-only) before `cms:push`. Push a new block **before** running the site,
  or Graph answers "Unknown type" and pages fail.

## Commands

`yarn dev` (Turbopack), `yarn build`, `yarn test`, `npx tsc --noEmit`, `npx eslint .`,
`yarn cms:align`, `yarn cms:push --dry`. Run the checks before you commit. For a demo: `yarn site:check` (files
changed outside `site/`, shared definitions intact), `yarn brand:scan <url>` (a public page's colours, fonts, logo),
`yarn cms:assets` and `yarn cms:pages` (images from `site/assets.json`, pages from `site/pages/*.json`; `--dry` first),
`yarn cms:share <page id>` (a page's core blocks into shared blocks).
PLAYBOOK.md has the formats.

## Content and routing, in one paragraph

Graph is read only through `lib/cms/content.ts`. `proxy.ts` rewrites clean URLs to `/[locale]/...`;
URLs end with a slash (`trailingSlash`). `/preview` is the CMS editor route and is always `noindex`.
Demo sites are `noindex` unless `ALLOW_INDEXING=true` is set before building (`lib/indexing.ts`). `ALLOW_AI_CRAWLERS=true` (also build time) lets AI crawlers read the site anyway and adds a `Content-Signal`.
<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
