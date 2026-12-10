# Draft resolution for referenced content during preview

> **Not an official Optimizely doc.** Unlike the numbered guides in this folder
> (mirrored from the `@optimizely/cms-sdk` reference), this is a supplementary
> writeup of real SDK behavior discovered and verified in this project — the
> official docs (see `docs/7-live-preview.md`) don't cover it. Everything below
> was confirmed by reading the installed SDK source
> (`node_modules/@optimizely/cms-sdk`), the CMS's `cms-openapi.json` spec, and
> live CMS data — not assumed.

## Summary

**Symptom:** an editor previews a page (Visual Builder edit mode). The page
itself shows the draft correctly, but a block it *references* — a shared
block, or any item inside a `content`-type array — still shows its
**published** state, even though that block has unsaved/unpublished changes.

**Root cause:** `GraphClient.getContent()`, which the app uses to resolve any
referenced item by key, always resolves published content — full stop,
regardless of any preview token passed to it. Only `GraphClient.getPreviewContent()`
can return a draft, but it needs the referenced item's **own** exact version
id, which isn't discoverable through Graph at all — only through the CMS's
separate Content Management (REST) API.

**Fix:** for each reference, look up its current draft version via the Content
Management API, then fetch it with `getPreviewContent()`. Fall back to today's
published fetch when there's no draft. See [Implementation in this repo](#implementation-in-this-repo).

## Mechanics

### Three ways a content type can point at other content

`@optimizely/cms-sdk` gives you three different property shapes for "this
holds other content," and Graph delivers each one differently:

| Property shape | Example | What Graph returns |
|---|---|---|
| `type: 'contentReference'` | `NbcHelpArticle.sharedNoticeRef` | A bare `{ key, url }` stub only — never the target's own properties. |
| `array` of `items.type: 'content'` | `NbcHelpArticle.mainContent`, `NbcStepGroupBlock.steps` | The item **fully pre-expanded** (`__typename`, all properties, `_metadata`) — no separate fetch needed to *see* it. |
| `type: 'component'` (or array of it) | — | Embedded directly in the parent's own content/version — genuinely inline, no independent identity. |

The `contentReference` case is an obvious "I need to fetch this" signal — you
get nothing but a key. The `content`-type array case is the trap: it *looks*
fully resolved, but an item inside it can be either:

- a value embedded directly in the parent's own property (no separate CMS
  content node), or
- a pointer to a genuinely separate, independently-versioned content item —
  stored in the CMS as `{ "reference": "cms://content/{key}" }` (confirmed by
  reading the raw value via the CMS Content Management API,
  `GET /v1/content/{key}` with the parent's own key).

Graph's response gives **no client-visible way to tell these two cases
apart** — both arrive as a fully-expanded object with a `__typename`. Only the
raw Content Management API representation of the parent's own property value
distinguishes them.

### `getContent()` vs. `getPreviewContent()`

This is the actual mechanism, confirmed in the installed SDK
(`node_modules/@optimizely/cms-sdk/dist/esm/graph/index.d.ts` /
`graph/index.js`):

```ts
/**
 * ...
 * **Note:** This method always returns published content. To fetch draft content,
 * use `getPreviewContent()` with a preview token instead.
 * ...
 */
getContent(reference: string | GraphReference, options?: GraphGetItemOptions): Promise<any>;
```

The implementation backs this up exactly: `options.previewToken` only changes
the request's `Authorization` header (`Bearer <token>` vs. the plain API key)
— it never adds a version or status filter to the GraphQL `where` clause. So
passing a preview token to `getContent()` can change *what you're authorized
to see*, but never *which version* Graph resolves.

`getPreviewContent(params)` is the one method that can return an unpublished
version — but it requires `params.ver`, the **exact** version id of that
**specific** content item (see `previewFilter()` in `graph/filters.js`, which
always filters by `{ key, version, locale }`). The root page's own `ver` (from
the CMS preview URL's `key`/`ver`/`loc`/`preview_token`/`ctx` params) only
identifies *that page's* version — it says nothing about any block it
references, because that block has its own, completely independent version
history.

**Conclusion:** there is no way to get a referenced item's draft through Graph
alone. You have to discover its current draft version id some other way, then
ask Graph for that exact version.

### Finding the draft version: the Content Management API

The CMS exposes this through its separate REST **Content Management API**
(the same one used elsewhere in this project for `/admin` tooling — OAuth
client-credentials via `OPTIMIZELY_CMS_CLIENT_ID`/`_SECRET`), not Graph:

```
GET /v1/content/{key}/versions?statuses=draft&locales={locale}
```

(See `cms-openapi.json` → `ContentVersion` schema for the exact fields:
`version`, `status`, `lastModified`.) Take the newest `draft`-status version's
`version` field, then call:

```ts
getClient().getPreviewContent({
  preview_token, // the current preview session's token
  key,           // the referenced item's key
  ver: draftVersion,
  loc: locale,
  ctx: 'edit',
});
```

### Identifying which key to check, for free

For the `content`-type array case, you need each item's own `key` to run the
draft check — but every content type's Graph fragment **always** includes
`_metadata.key`/`_metadata.locale`, via the SDK's base `IContentMetadata`
fragment (`fragment IContentMetadata on IContentMetadata { key locale ... }`,
included in every type's fragment through `_IContent { _id _metadata {...} }`
— see `graph/createQuery.js`'s `createFragment()` and
`util/baseTypeUtil.js`). This holds even though the SDK's own TypeScript
inference for a `content`-type property (`InferFromProperty` in `infer.d.ts`)
only types it as `{ __typename: string; __viewname: string }` — a known gap
between the SDK's conservative static types and what Graph actually returns
at runtime. So no extra fetch is needed just to find out what to check; a
cast (the same way this codebase already casts `(block as any).key`
elsewhere) is enough.

## Implementation in this repo

- **`lib/cms/contentVersions.ts`** — `fetchLatestDraftVersion(key, locale?)`:
  calls the Content Management API above and returns the newest draft
  version id, or `null` if there's no in-progress draft. Throws if
  `OPTIMIZELY_CMS_CLIENT_ID`/`_SECRET` are missing — a deliberate choice for
  this project: silently falling back to published while an editor believes
  they're looking at a draft is worse than a clear error.

- **`cms/expandRefs.ts`** — the shared logic:
  - `fetchDraftOrPublished(key, locale, ctx)` — the core "draft if it exists,
    else published" decision, reused by both functions below.
  - `expandReferences(refs, ctx)` — for `contentReference`-style `{key, url}`
    stubs (used by `NbcHelpArticle.sharedNoticeRef`).
  - `withLatestDrafts(items, ctx)` — for **already-expanded** `content`-type
    array items (used by `NbcHelpArticle.mainContent`/`faqContent` and
    `NbcStepGroupBlock.steps`): reads each item's `_metadata.key`/`.locale`,
    skips it if there's no key or the key matches the parent's own (guards
    against a synthetic/inline item echoing the parent's identity), and
    swaps in the draft only when one exists — otherwise the already-expanded
    (published) item is used as-is, with **no extra network call**.
  - Both entry points only attempt draft resolution when
    `ctx.edit && ctx.previewToken` — i.e., only in edit-mode preview. Plain
    preview and the live published site are unaffected and make zero extra
    calls.

- **Call sites**: `cms/NbcHelpArticle.tsx` (`mainContent`, `faqContent`,
  `sharedNoticeRef`) and `cms/NbcStepGroupBlock.tsx` (`steps`) all call
  `previewContextOf(content)` once to get `{ edit, previewToken, locale,
  parentKey }` off the current content object, then pass it to
  `expandReferences`/`withLatestDrafts`.

## Applying this in a new project

1. **Is this even relevant?** Only if the project has any `contentReference`
   property, or any `content`-type array property that might hold reusable
   blocks (not just page-local ones). Pure `component` properties don't need
   this — they're always embedded in the parent's own draft.
2. **Check which case you're in**, per content type/property, by inspecting
   the raw stored value via `GET /v1/content/{key}` (or an MCP/admin tool that
   wraps it) — look for `{ "reference": "cms://content/..." }` (needs this
   fix) vs. a fully inlined value (doesn't).
3. **Port `lib/cms/contentVersions.ts` and the three functions in
   `cms/expandRefs.ts` as-is** — none of it depends on this project's specific
   content types. You'll need `OPTIMIZELY_CMS_CLIENT_ID`/`_SECRET` (a CMS API
   Client with read access to content versions) in addition to the Graph
   credentials already required for rendering.
4. **Wire it into each content type's renderer**: call `previewContextOf(content)`
   once, then run `contentReference`-shaped fields through `expandReferences()`
   and already-expanded `content`-type arrays through `withLatestDrafts()`
   before rendering.
5. Decide your own policy for missing Content-Management-API credentials
   (this project chose "throw" for correctness during preview) — a
   soft-fallback-to-published policy is equally valid if silent degradation
   is acceptable for your use case.
