# Fetch drafts for content-reference fields during preview

## Context

`cms/NbcHelpArticle.tsx`'s `sharedNoticeRef` is a `contentReference` property — Graph
delivers it as a bare `{ key, url }` stub, never the target's own properties, because
a reference points at an *independent* content item with its own version history
(separate from the page referencing it). `cms/expandRefs.ts`'s `expandReferences()`
re-fetches the real item by key so it can render.

Verified directly against the installed `@optimizely/cms-sdk` source (not assumed):
`GraphClient.getContent()` — the method `expandReferences()` calls — is documented and
implemented to **always resolve published content**, regardless of whether a
`previewToken` option is passed (the token only swaps the request's `Authorization`
header; it does not unlock draft resolution). Only `getPreviewContent()` can return an
unpublished version, and it requires an explicit version id (`ver`) for that *exact*
content item. `expandRefs.ts`'s own doc comment currently claims it already "fetches
the latest DRAFT ... using the preview token" — that claim is not true given the SDK's
documented contract, so today, editing a page in Visual Builder always shows the
**published** version of any referenced shared block, even if that block has newer
unpublished draft changes.

The user wants this fixed: draft content should be visible for referenced blocks
during edit-mode preview, matching what's already true for inline component arrays
(`mainContent`, `faqContent`), which Graph always delivers pre-expanded from the
parent's own draft snapshot.

Decisions already confirmed with the user:
- Preview-mode scope: **keep the existing `ctx.edit && ctx.previewToken` gate as-is**
  (only fix the draft-fetch mechanism itself, don't broaden which preview modes
  trigger it).
- Missing CMS Management API credentials during preview: **should error clearly**,
  not silently fall back to published — editors previewing a draft page must not be
  shown a misleadingly "complete" published-only render without knowing why.

## The mechanism

A referenced item's current draft version number isn't discoverable through Graph at
all (Graph needs a version id, not just a key, to resolve a draft). The CMS Content
Management API exposes it: `GET /v1/content/{key}/versions?statuses=draft&locales={locale}`
(confirmed in `cms-openapi.json` → `ContentVersion` schema: `version`, `status`,
`lastModified` fields). This is the same OAuth client-credentials API
(`OPTIMIZELY_CMS_CLIENT_ID`/`_SECRET`) already used — today only for optional
`/admin` tooling — by `lib/cms/contentTypes.ts` and `lib/cms/propertyFormats.ts`.

Flow for a referenced key, in edit-mode preview:
1. Look up its current draft version via the Management API.
2. If found, call `getClient().getPreviewContent({ preview_token, key, ver: <draft version>, loc, ctx: 'edit' })` — the real draft-fetch path, reusing the exact mechanism `app/preview/page.tsx` already uses for the root content.
3. If no draft exists for that key (nothing in progress), fall back to today's `getContent()` published fetch — correct, since there's nothing unpublished to show.
4. If the Management API call fails specifically because credentials are missing/misconfigured, throw a clear error (propagates up through `NbcHelpArticle` to the `/preview` route) rather than silently degrading.

## Changes

### 1. New file: `lib/cms/contentVersions.ts`

Mirrors the existing auth pattern in `lib/cms/contentTypes.ts` (`readCredentials`,
`apiBase`, `getAccessToken` — reuse the same shape, don't re-abstract across files).
Differs from that file's fail-soft `{ok, ...}` result convention: since credentials
are now *required* for this lookup, throw a clear `Error` (reusing the existing
`MISSING_CREDENTIALS_MESSAGE` wording style) when `OPTIMIZELY_CMS_CLIENT_ID`/`_SECRET`
aren't set, instead of returning a soft failure result.

```ts
export async function fetchLatestDraftVersion(key: string, locale?: string): Promise<string | null>
```
- Throws if credentials are missing or the token request fails.
- Calls `GET {base}/v1/content/{key}/versions?statuses=draft&pageSize=5` (+ `locales=<locale>` when given).
- Returns the returned item with the newest `lastModified` (`items` sorted desc), or `null` if `items` is empty (no active draft for that key/locale — not an error).
- Network/API errors *other than* missing credentials (e.g. a 404 for a deleted key) should return `null` rather than throw — only the credentials case is a hard failure per the user's decision.

### 2. `cms/expandRefs.ts`

Update `expandReferences()`'s `fetchOne`:
- Keep the `usePreview = !!(ctx?.edit && ctx.previewToken)` gate exactly as-is.
- When `usePreview` is true: call `fetchLatestDraftVersion(key, locale)` first.
  - If it returns a version id, fetch via `getClient().getPreviewContent({ preview_token: ctx!.previewToken!, key, ver: <version>, loc: locale ?? '', ctx: 'edit' })` instead of `getContent()`.
  - If it returns `null`, fall through to the existing `getContent({key, locale}, {previewToken})` call (published fallback, unchanged).
  - Preserve the existing "retry without locale" fallback for untranslated blocks, applied to whichever path was taken.
  - Do **not** swallow the credentials error in the surrounding `.catch(() => null)` — only per-key "not found"/no-draft conditions should resolve to `null`; a missing-credentials `Error` must propagate.
- Update the file's doc comment (currently inaccurate — see Context above) to describe the real mechanism and the required-credentials behavior in edit mode.

### No changes needed
- `app/preview/page.tsx` — the root content fetch already correctly uses `getPreviewContent()` with the real URL params; untouched.
- `cms/NbcHelpArticle.tsx` — already calls `previewContextOf()`/`expandReferences()` correctly; a thrown error from the new credentials check will naturally surface through its existing `await expandReferences(...)` call.
- `cms/registry.ts` — no new content types involved.

## Verification

1. `npx tsc --noEmit` after the changes.
2. Sanity-check `fetchLatestDraftVersion` against the live CMS directly (credentials are already present in `.env`, confirmed working earlier this session) using the same ad hoc `node --env-file=.env` + `npx tsx` approach used earlier to query `/v1/propertyformats` — point it at a content key known to have an in-progress draft and confirm it returns that draft's `version` id.
3. Temporarily unset `OPTIMIZELY_CMS_CLIENT_ID`/`_SECRET` and confirm an edit-mode `/preview` render of an article with a `sharedNoticeRef` now errors clearly instead of silently falling back to published.
4. If a real CMS edit-mode preview URL (`key`/`ver`/`loc`/`preview_token`/`ctx=edit`) is available for an `NbcHelpArticle` whose `sharedNoticeRef` block has unpublished draft edits, load `/preview?...` and confirm the draft text now renders (previously it would have shown the published text).
