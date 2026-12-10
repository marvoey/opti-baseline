/**
 * Read/write content *items* (as opposed to content *types*, see
 * lib/cms/contentTypes.ts) via the Optimizely CMS SaaS Content Management API.
 *
 * Server-only, same client-credentials auth and fail-soft conventions as
 * lib/cms/contentTypes.ts (which this module reuses for the OAuth flow).
 *
 * API shape confirmed against cms-openapi.json (`npm run schema:pull`):
 *   create:  POST   {base}/v1/content                                  -> NewContentNode
 *   node:    GET    {base}/v1/content/{key}                            -> ContentNode
 *   items:   GET    {base}/v1/content/{key}/items                      -> ContentNodePage
 *   versions:GET    {base}/v1/content/{key}/versions                   -> ContentVersionPage
 *   version: POST   {base}/v1/content/{key}/versions                   -> ContentVersion
 *   update:  PATCH  {base}/v1/content/{key}/versions/{version}         (merge-patch+json)
 *   publish: POST   {base}/v1/content/{key}/versions/{version}:publish -> ContentVersion
 *
 * A published (or otherwise non-draft) version is immutable, so editing one
 * creates a new draft version instead of patching in place — see
 * saveContentItem below.
 */

import {
  apiBase,
  getAccessToken,
  MISSING_CREDENTIALS_MESSAGE,
  readCredentials,
  type CmsContentTypeProperty,
} from './contentTypes';

export type CmsContentVersionStatus =
  | 'draft'
  | 'ready'
  | 'published'
  | 'previous'
  | 'scheduled'
  | 'rejected'
  | 'inReview';

/** The CMA's `PropertyData` shape: `{ value }`, no type tag (the content
 * type's own schema determines how `value` is interpreted). */
export type CmsPropertyData = { value?: unknown };

export type CmsContentVersion = {
  key: string;
  version: string;
  locale?: string;
  contentType: string;
  displayName: string;
  status: CmsContentVersionStatus;
  lastModified?: string;
  properties?: Record<string, CmsPropertyData>;
};

export type CmsContentNode = {
  key: string;
  container?: string;
  contentType: string;
  primaryLocale?: string;
  lastModified?: string;
};

export type CmsContentListItem = {
  key: string;
  contentType: string;
  displayName: string;
  status: CmsContentVersionStatus | 'unknown';
  lastModified?: string;
};

/** The fixed system root container every top-level content item lives under —
 * the same key @optimizely/cms-cli's contentService.js uses as the default
 * parent when creating content. Used here as the list/create root for /cms. */
export const ROOT_CONTAINER_KEY = '43f936c99b234ea397b261c538ad07c9';

async function describeError(res: Response, action: string): Promise<string> {
  const body = await res.text().catch(() => '');
  return `${action} failed (${res.status})${body ? ': ' + body : ''}`;
}

async function fetchVersions(base: string, token: string, key: string): Promise<CmsContentVersion[]> {
  const url = new URL(`${base}/v1/content/${encodeURIComponent(key)}/versions`);
  url.searchParams.set('pageSize', '100');
  const res = await fetch(url, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
  if (!res.ok) throw new Error(await describeError(res, `List versions for "${key}"`));
  const page = (await res.json()) as { items?: CmsContentVersion[] };
  return page.items ?? [];
}

// Preference order when a content item has multiple versions and we need to
// pick one to show/edit by default — favor the most "in progress" version.
const STATUS_PRIORITY: CmsContentVersionStatus[] = [
  'draft',
  'ready',
  'inReview',
  'scheduled',
  'published',
  'previous',
  'rejected',
];
const EDITABLE_STATUSES: CmsContentVersionStatus[] = ['draft', 'ready', 'inReview'];

function pickPreferredVersion(versions: CmsContentVersion[]): CmsContentVersion | undefined {
  if (versions.length === 0) return undefined;
  return [...versions].sort((a, b) => {
    const byStatus = STATUS_PRIORITY.indexOf(a.status) - STATUS_PRIORITY.indexOf(b.status);
    if (byStatus !== 0) return byStatus;
    return (b.lastModified ?? '').localeCompare(a.lastModified ?? '');
  })[0];
}

export type ListContentResult =
  | { ok: true; items: CmsContentListItem[] }
  | { ok: false; reason: 'missing-credentials' | 'error'; message: string };

/** List content items directly under the root container, with each item's
 * display name/status resolved from its preferred version. */
export async function listContentItems(): Promise<ListContentResult> {
  const cred = readCredentials();
  if (!cred) {
    return { ok: false, reason: 'missing-credentials', message: MISSING_CREDENTIALS_MESSAGE };
  }

  const base = apiBase();
  try {
    const token = await getAccessToken(base, cred.clientId, cred.clientSecret);
    const url = new URL(`${base}/v1/content/${ROOT_CONTAINER_KEY}/items`);
    url.searchParams.set('pageSize', '100');
    const res = await fetch(url, { headers: { authorization: `Bearer ${token}` }, cache: 'no-store' });
    if (!res.ok) throw new Error(await describeError(res, 'List content items'));
    const page = (await res.json()) as { items?: CmsContentNode[] };
    const nodes = page.items ?? [];

    const items: CmsContentListItem[] = await Promise.all(
      nodes.map(async (node) => {
        try {
          const preferred = pickPreferredVersion(await fetchVersions(base, token, node.key));
          return {
            key: node.key,
            contentType: node.contentType,
            displayName: preferred?.displayName ?? node.key,
            status: preferred?.status ?? 'unknown',
            lastModified: node.lastModified,
          };
        } catch {
          return {
            key: node.key,
            contentType: node.contentType,
            displayName: node.key,
            status: 'unknown' as const,
            lastModified: node.lastModified,
          };
        }
      }),
    );

    return { ok: true, items };
  } catch (err) {
    return { ok: false, reason: 'error', message: err instanceof Error ? err.message : String(err) };
  }
}

export type GetContentItemResult =
  | { ok: true; node: CmsContentNode; version: CmsContentVersion }
  | { ok: false; reason: 'missing-credentials' | 'not-found' | 'error'; message: string };

/** Fetch one content item's node metadata plus its preferred version
 * (the one the /cms/[key] edit form loads and saves against). */
export async function getContentItem(key: string): Promise<GetContentItemResult> {
  const cred = readCredentials();
  if (!cred) {
    return { ok: false, reason: 'missing-credentials', message: MISSING_CREDENTIALS_MESSAGE };
  }

  const base = apiBase();
  try {
    const token = await getAccessToken(base, cred.clientId, cred.clientSecret);
    const nodeRes = await fetch(`${base}/v1/content/${encodeURIComponent(key)}`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (nodeRes.status === 404) {
      return { ok: false, reason: 'not-found', message: `No content item with key "${key}".` };
    }
    if (!nodeRes.ok) throw new Error(await describeError(nodeRes, `Load content "${key}"`));
    const node = (await nodeRes.json()) as CmsContentNode;

    const version = pickPreferredVersion(await fetchVersions(base, token, key));
    if (!version) throw new Error(`Content "${key}" has no versions.`);

    return { ok: true, node, version };
  } catch (err) {
    return { ok: false, reason: 'error', message: err instanceof Error ? err.message : String(err) };
  }
}

export type CreateContentInput = {
  contentTypeKey: string;
  displayName: string;
  locale?: string;
  properties: Record<string, CmsPropertyData>;
};

export type CreateContentResult =
  | { ok: true; key: string }
  | { ok: false; reason: 'missing-credentials' | 'error'; message: string };

export async function createContentItem(input: CreateContentInput): Promise<CreateContentResult> {
  const cred = readCredentials();
  if (!cred) {
    return { ok: false, reason: 'missing-credentials', message: MISSING_CREDENTIALS_MESSAGE };
  }

  const base = apiBase();
  try {
    const token = await getAccessToken(base, cred.clientId, cred.clientSecret);
    const res = await fetch(`${base}/v1/content`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        authorization: `Bearer ${token}`,
        prefer: 'return=representation',
      },
      body: JSON.stringify({
        contentType: input.contentTypeKey,
        container: ROOT_CONTAINER_KEY,
        initialVersion: {
          displayName: input.displayName,
          locale: input.locale || 'en',
          properties: input.properties,
        },
      }),
    });
    if (!res.ok) throw new Error(await describeError(res, 'Create content'));
    const data = (await res.json()) as { key: string };
    return { ok: true, key: data.key };
  } catch (err) {
    return { ok: false, reason: 'error', message: err instanceof Error ? err.message : String(err) };
  }
}

export type SaveContentInput = {
  displayName: string;
  properties: Record<string, CmsPropertyData>;
};

export type SaveContentResult =
  | { ok: true; version: string; status: CmsContentVersionStatus }
  | { ok: false; reason: 'missing-credentials' | 'error'; message: string };

/**
 * Save edits to a content item's current version. A draft/ready/inReview
 * version is patched in place; a published (or otherwise closed) version is
 * immutable, so a new draft version is created instead — the caller should
 * re-fetch the item afterwards to pick up the new current version.
 */
export async function saveContentItem(
  key: string,
  currentVersion: CmsContentVersion,
  input: SaveContentInput,
): Promise<SaveContentResult> {
  const cred = readCredentials();
  if (!cred) {
    return { ok: false, reason: 'missing-credentials', message: MISSING_CREDENTIALS_MESSAGE };
  }

  const base = apiBase();
  try {
    const token = await getAccessToken(base, cred.clientId, cred.clientSecret);

    if (EDITABLE_STATUSES.includes(currentVersion.status)) {
      const res = await fetch(
        `${base}/v1/content/${encodeURIComponent(key)}/versions/${encodeURIComponent(currentVersion.version)}`,
        {
          method: 'PATCH',
          headers: {
            'content-type': 'application/merge-patch+json',
            authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ displayName: input.displayName, properties: input.properties }),
        },
      );
      if (!res.ok) throw new Error(await describeError(res, 'Update content'));
      return { ok: true, version: currentVersion.version, status: currentVersion.status };
    }

    const res = await fetch(`${base}/v1/content/${encodeURIComponent(key)}/versions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${token}` },
      body: JSON.stringify({
        displayName: input.displayName,
        locale: currentVersion.locale || 'en',
        properties: input.properties,
      }),
    });
    if (!res.ok) throw new Error(await describeError(res, 'Create draft version'));
    const created = (await res.json()) as CmsContentVersion;
    return { ok: true, version: created.version, status: created.status };
  } catch (err) {
    return { ok: false, reason: 'error', message: err instanceof Error ? err.message : String(err) };
  }
}

export type PublishContentResult =
  | { ok: true; status: CmsContentVersionStatus }
  | { ok: false; reason: 'missing-credentials' | 'error'; message: string };

export async function publishContentItem(key: string, version: string): Promise<PublishContentResult> {
  const cred = readCredentials();
  if (!cred) {
    return { ok: false, reason: 'missing-credentials', message: MISSING_CREDENTIALS_MESSAGE };
  }

  const base = apiBase();
  try {
    const token = await getAccessToken(base, cred.clientId, cred.clientSecret);
    const res = await fetch(
      `${base}/v1/content/${encodeURIComponent(key)}/versions/${encodeURIComponent(version)}:publish`,
      { method: 'POST', headers: { authorization: `Bearer ${token}` } },
    );
    if (!res.ok) throw new Error(await describeError(res, 'Publish content'));
    const data = (await res.json().catch(() => ({}))) as { status?: CmsContentVersionStatus };
    return { ok: true, status: data.status ?? 'published' };
  } catch (err) {
    return { ok: false, reason: 'error', message: err instanceof Error ? err.message : String(err) };
  }
}

// --- Property schema <-> form-input helpers -------------------------------
// Only scalar property types get an editable form field in the minimal /cms
// UI; nested content/component arrays and links need pickers this UI doesn't
// have yet. `contentReference` is the one exception: when it's constrained
// to `_Image` (e.g. HeroBlock.BackgroundImage), it gets an image picker
// instead of a generic field — see isImagePickerProperty below.

const EDITABLE_PROPERTY_TYPES = [
  'string',
  'url',
  'dateTime',
  'boolean',
  'integer',
  'float',
  'json',
  'richText',
] as const;
export type EditablePropertyType = (typeof EDITABLE_PROPERTY_TYPES)[number];

/** A `contentReference` property scoped to `_Image` — the only reference
 * shape the /cms form knows how to pick a target for (a thumbnail grid). */
export function isImagePickerProperty(prop: CmsContentTypeProperty): boolean {
  return prop.type === 'contentReference' && (prop.allowedTypes?.includes('_Image') ?? false);
}

export function isEditableProperty(prop: CmsContentTypeProperty): boolean {
  return (EDITABLE_PROPERTY_TYPES as readonly string[]).includes(prop.type) || isImagePickerProperty(prop);
}

/** Render a property's current CMA value as the string a form input holds. */
export function propertyValueToInput(prop: CmsContentTypeProperty, data: CmsPropertyData | undefined): string {
  const value = data?.value;
  if (value === undefined || value === null) return '';
  if (prop.type === 'richText') {
    return typeof value === 'object' ? String((value as { html?: string }).html ?? '') : '';
  }
  if (prop.type === 'json') return JSON.stringify(value, null, 2);
  if (prop.type === 'boolean') return value ? 'true' : 'false';
  return String(value);
}

/** Parse a form input's string back into the CMA `PropertyData` `{value}}`
 * shape for the given property type. Throws on invalid `json` input — the
 * caller should catch and surface that as a validation error. */
export function inputToPropertyValue(prop: CmsContentTypeProperty, input: string): CmsPropertyData {
  switch (prop.type) {
    case 'richText':
      return { value: { html: input } };
    case 'json':
      return { value: input.trim() ? JSON.parse(input) : {} };
    case 'boolean':
      return { value: input === 'true' || input === 'on' };
    case 'integer':
      return { value: input.trim() ? parseInt(input, 10) : 0 };
    case 'float':
      return { value: input.trim() ? parseFloat(input) : 0 };
    default:
      return { value: input };
  }
}
