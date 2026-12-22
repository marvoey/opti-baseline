# proxy.ts — Locale clean-URL routing

`proxy.ts` is the Next.js 16 **Proxy** (the replacement for Middleware). It handles
locale clean-URLs for the Optimizely CMS routes. It does **routing only** — no data
fetching (the Next.js docs explicitly discourage fetching here).

## Why it exists

Public URLs are **clean** for the default language (`/vb-demo/`) and carry a route segment for
the other languages (`/fr/vb-demo/`). Every CMS page is served by one route,
`app/[locale]/[[...slug]]`, which needs the `[locale]` param. The proxy fills it in: it rewrites
a clean URL into the default locale and redirects a visible default prefix away.

The proxy does **not** decide how a page is looked up in Optimizely Graph. That is `findPage` in
`lib/cms/content.ts`. For the default language it tries the clean path first (`/vb-demo/`: Graph
files pages under a site's start page without a prefix) and the prefixed path (`/en/vb-demo/`,
for pages elsewhere in the content tree) only as a fallback, always scoped to the site's host.
Other languages are looked up by their prefixed path, then as a translation of the
default-language page, then as that page itself (not translated yet).

CMS-first routing: every path flows to the CMS catch-all, so adding a new CMS page
needs no change here.

## Configuration

- `DEFAULT_LOCALE` — `process.env.OPTIMIZELY_DEFAULT_LOCALE`, defaulting to `en`. The
  default locale serves **clean URLs** (no visible prefix).
- `KNOWN_LOCALE_SEGMENTS` — the route segments of the **non-default** locales enabled
  in the CMS, sourced from `lib/locales.generated.ts` (refreshed by `yarn dev` / `yarn build`, or `yarn gen:locales`).
  The default locale has no segment here because it has no visible prefix.

## Decision flow

Given a request, the proxy inspects the **first path segment** (`pathname.split('/')[1]`)
and takes exactly one of three branches:

### 1. First segment **is** the default locale → **redirect** to the clean path

```
/en/some-slug  →  redirect (308)  →  /some-slug
```

The visible default-locale prefix is non-canonical, so it's redirected away for
SEO/canonical reasons. The strip uses the regex `^/en(?=/|$)`; the `(?=/|$)` lookahead
ensures only a real segment boundary is stripped (so `/enterprise` is **not** affected).
Query strings are preserved via `search`. A bare `/en` becomes `/`. The redirect is permanent
(308, like Next's own trailing-slash redirect), so search engines transfer the old URL to the clean
one instead of keeping both.

The resulting clean request then re-enters the proxy and is handled by branch 3.

### 2. First segment is a **known non-default locale** → **pass through**

```
/sv/some-slug  →  NextResponse.next()  →  served as-is
```

The `[locale]` param is already populated by the visible prefix, so nothing changes.

### 3. Clean path with **no locale** → **rewrite** into the default locale

```
/some-slug   →  rewrite (invisible)  →  /en/some-slug
/enterprise  →  rewrite (invisible)  →  /en/enterprise
```

The URL bar keeps the clean path; internally `[locale]` is set to the default locale so
the CMS catch-all and Graph queries resolve. This is a **rewrite**, not a redirect — the
browser never sees `/en/...`.

## Worked examples (default locale = `en`)

| Incoming path   | First segment | Branch | Action                        | Result the browser sees |
| --------------- | ------------- | ------ | ----------------------------- | ----------------------- |
| `/en/some-slug` | `en`          | 1      | Redirect to `/some-slug`      | `/some-slug`            |
| `/en`           | `en`          | 1      | Redirect to `/`               | `/`                     |
| `/sv/some-slug` | `sv`          | 2      | Pass through                  | `/sv/some-slug`         |
| `/some-slug`    | `some-slug`   | 3      | Rewrite to `/en/some-slug`    | `/some-slug`            |
| `/enterprise`   | `enterprise`  | 3      | Rewrite to `/en/enterprise`   | `/enterprise`           |

> `/enterprise` does **not** match the default-locale branch: segment comparison is exact
> (`"enterprise" !== "en"`), and even the strip regex's `(?=/|$)` lookahead would refuse to
> chop `en` out of the middle of the word.

## Trailing slashes

`next.config.ts` sets `trailingSlash: true`, so every page URL ends with a slash, as in Graph
(`/vb-demo/`). Next.js redirects a URL without one (`/vb-demo` -> `/vb-demo/`) **before** the
proxy runs, so the proxy only ever sees the slash form. The examples above leave the slash out
for readability; an old-style `/en/vb-demo` takes two redirects (`/en/vb-demo/`, then `/vb-demo/`).

## Matcher

```js
matcher: [
  '/admin/:path*',
  '/((?!api|_next/static|_next/image|preview|admin|docs(?:/|$)|favicon.ico|.*\\..*).*)',
]
```

The second entry runs the locale logic on everything **except** API routes, Next.js
internals (`_next/static`, `_next/image`), `/preview`, `/admin`, `/docs`, `favicon.ico`, and any
path containing a dot (static assets like `/logo.svg`). The first entry sends `/admin` and
`/admin/*` to the HTTP Basic password gate (`ADMIN_PASSWORD`) and nothing else.

The exclusions are **prefix** matches: a CMS page whose path starts with `api`, `preview`
or `admin` (for example `/preview-2` or `/administration`) is skipped by the proxy too.
`/docs` is matched as a whole segment (`docs(?:/|$)`), so a CMS page such as `/docs-and-guides`
still goes through the proxy.
