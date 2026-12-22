# site/: everything that makes this demo its own

The base (`app/`, `lib/`, `cms/`, `scripts/`) is shared by every demo and updated from the baseline
branch. **This folder is the only place a demo changes.** Keep it that way and a baseline update
merges without conflicts.

| File | What it controls |
|---|---|
| `site.config.ts` | Name, title, description, logo, top-bar links, header button, footer text and links, the words on the 404 and error pages, the brand colour for the last-resort error page |
| `theme.css` | Colours (the `blue-*` ramp plus named tokens), button shape, dark mode. Add your own CSS here |
| `fonts.ts` | Typefaces |
| `overrides.ts` | Replace the header, the top bar, the footer or the 404 message with your own component (keep them in `components/`) |
| `blocks/` | This demo's own content types and their React components |

Images go in `public/` (logo, `og-default.jpg`); the favicon is `app/favicon.ico`.

## Setting up a new demo

1. **`site.config.ts`**: set `name`. The title, logo alt text, social image alt text and copyright line
   follow it. Then the description, links and footer. Leave out anything you do not need: the defaults
   in `lib/siteConfig.ts` are blank, so nothing of another brand shows up.
2. **`public/`**: add the logo and a social image (`node scripts/make-og-image.mjs` builds one), then
   set `logoSrc` and `ogImage`. With no `logoSrc` the header shows the name as text.
3. **`theme.css`**: set `--color-blue-950` (darkest, footer and header) through `--color-blue-50`.
   `blue-800` is the primary colour: links and buttons. Also set `brandColor` in `site.config.ts` to the
   same hex. `--radius-button` changes the shape of the buttons (9999px is a pill).
4. **`fonts.ts`**: swap the two fonts; keep the `--font-display` and `--font-body` variable names.
5. **`overrides.ts`**: only when a part needs a different structure, not just different words or colours.
6. **`blocks/`**: your own content types. See the header of `blocks/index.ts`.

## Rules

- Edit only `site/**`, `public/**` and `.env`. If something cannot be changed from here, change the base
  once, in a separate commit on the baseline branch, so every demo gets it.
- `site.config.ts` is plain data (client components read it): no components, no imports except types.
- `overrides.ts` and `blocks/` are server-side: client components must not import them (a test checks).
- Files in `blocks/*.tsx` are bundled by the CMS command line tool together with what they import, so
  they cannot use `next/*` or `lucide-react`. Use a plain `<a>` and `<img>`. `yarn cms:align` checks this.
- Push a new block to the CMS (`yarn cms:push`, from a site worktree, never from `main`) **before** you
  run the site, or Graph rejects the page queries with "Unknown type".
- The app reads this folder in five places only, listed in `tests/siteBoundary.test.ts`.
