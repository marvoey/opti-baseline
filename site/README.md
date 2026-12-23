# site/: everything that makes this demo its own

The base (`app/`, `lib/`, `cms/`, `scripts/`) is shared by every demo and updated from the baseline
branch. **This folder is the only place a demo changes.** Keep it that way and a baseline update
merges without conflicts.

| File | What it controls |
|---|---|
| `site.config.ts` | Name, title, description, logo, top-bar links, header button, footer text and links (each can be written per language), the brand colour for the last-resort error page |
| `messages/` | UI text in each language: change the base wording (menu labels, the 404, error and "coming soon" pages) or add the demo's own strings. See `messages/index.ts` |
| `theme.css` | Colours (the `blue-*` ramp plus named tokens), button shape, dark mode. Add your own CSS here |
| `fonts.ts` | Typefaces |
| `overrides.ts` | Replace the header, the top bar, the footer or the 404 message with your own component (keep them in `components/`) |
| `blocks/` | This demo's own content types and their React components |
| `assets.json` | The demo's images, each a file in the repo or a URL, used in pages as `asset:<id>`. `yarn cms:assets` uploads them |
| `pages/` | The demo's pages as JSON specs (`yarn cms:pages`), and `.cms-state.json`, what the last run stored (commit it). Formats: `PLAYBOOK.md`, step 2.4 |

Images go in `public/` (logo, `og-default.jpg`); the favicon is `app/favicon.ico`.

## Setting up a new demo

1. **`site.config.ts`**: set `name`. The title, logo alt text, social image alt text and copyright line
   follow it. To translate a label, write a map instead of a string:
   `{ en: 'Log in', es: 'Iniciar sesión' }`. It works for the title, description, every link label and
   link address, the header button, the footer tagline, headings and copyright line. Then the description, links and footer. Leave out anything you do not need: the defaults
   in `lib/siteConfig.ts` are blank, so nothing of another brand shows up.
2. **`public/`**: add the logo and a social image (`yarn og:image` builds one), then
   set `logoSrc` and `ogImage`. With no `logoSrc` the header shows the name as text.
3. **`theme.css`**: set `--color-blue-950` (darkest, footer and header) through `--color-blue-50`.
   `blue-800` is the primary colour: links and buttons. Also set `brandColor` in `site.config.ts` to the
   same hex. `--radius-button` changes the shape of the buttons (9999px is a pill).
4. **`fonts.ts`**: swap the two fonts; keep the `--font-display` and `--font-body` variable names.
5. **`messages/`**: only if the base wording does not suit the brand, or a block of yours shows text.
   The base already has the UI text in English, Spanish, Swedish, French and German; any other CMS
   language shows English until you add `messages/<code>.json`. `yarn messages:check` lists what is
   missing for the languages enabled in the CMS, and errors such as a misspelled key.
6. **`overrides.ts`**: only when a part needs a different structure, not just different words or colours.
7. **`blocks/`**: your own content types. See the header of `blocks/index.ts`.
8. **`assets.json` and `pages/`**: the content. Map each section of a page to a core block, write the page as a
   spec, `yarn cms:assets --dry`, `yarn cms:pages --dry`, then without `--dry`. `yarn site:check` says what the
   branch changed outside this folder.

## Rules

- Change `site/**`, `public/**` and `.env` first. A demo may change base code when the brand needs it, but
  never a shared type's CMS definition (keys, field names and types, style choice keys in `cms/`). Something
  every demo should get goes into the base once, in a separate commit on the baseline branch.
- `site.config.ts` and `messages/` are plain data (client components read them): no components, no
  imports except types.
- Text in `site.config.ts` is the same in every language when it is a string, and follows the page's
  language when it is a map (`{ en: ..., es: ... }`). A language the map leaves out shows the default
  language's text; `yarn messages:check` lists what is missing and any language code that matches no
  enabled language (a typo). The words the base itself puts on the page (menu labels, the 404, error and
  "coming soon" pages) are not in `site.config.ts`: they go in `messages/`.
- Your own `overrides.ts` components receive the page's `locale` (TopNav, MainNav and Footer). To read
  `site.config.ts` in that language, call `siteConfigFor(locale.key)` from `lib/siteConfig.ts`; for
  `messages/` text, `t(locale.key, 'your.key')` on the server or `useT()` in a client component.
- `overrides.ts` and `blocks/` are server-side: client components must not import them (a test checks).
- A core block (`Std*`, in `cms/`) can be restyled for this demo by listing the same key in `blocks/index.ts`
  `resolver`, with a component written against the same property names. The site's entry wins.
- Files in `blocks/*.tsx` are bundled by the CMS command line tool together with what they import, so
  they cannot use `next/*` or `lucide-react`. Use a plain `<a>` and `<img>`. `yarn cms:align` checks this.
- Push a new block to the CMS (`yarn cms:push`, from a site worktree, never from `main`) **before** you
  run the site, or Graph rejects the page queries with "Unknown type".
- The app reads this folder in seven places only (six code imports and the theme import in
  `app/globals.css`), listed in `tests/siteBoundary.test.ts`.
