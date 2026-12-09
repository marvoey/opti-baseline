import { getClient } from '@optimizely/cms-sdk';
import { SHARED_DRAFT_FIELD, sharedDraftOf, type SharedDraftInfo } from './sharedDraftInfo';

export type { SharedDraftInfo } from './sharedDraftInfo';

/**
 * Draft versions of shared blocks, for the CMS preview only (server side).
 *
 * Why this exists: when a page references a shared block (a UliEvent in the events list,
 * a UliPerson on a report, a shared block dropped into a Visual Builder composition),
 * Graph inlines the referenced block's fields, but always from its PUBLISHED version,
 * even when the page itself is fetched as a draft with a preview token. An editor who
 * changed a shared block and opened the preview therefore saw the old, published text.
 *
 * What this does: after the SDK has loaded the previewed content, find every shared block
 * in the tree, ask Graph (with the same preview token, which can read drafts) for the
 * newest version of each in one batched query, and swap in the full draft wherever it is
 * newer than what was inlined. Swapped items carry a `__sharedDraft` marker
 * (lib/cms/sharedDraftInfo.ts) so blocks can show a "Draft" label, and the list of
 * swapped blocks goes to the preview toolbar.
 *
 * Never used on the published site: it needs a preview token.
 */

type Meta = {
  key?: string | null;
  version?: string | null;
  status?: string | null;
  locale?: string | null;
  displayName?: string | null;
  types?: string[] | null;
};
type Node = Record<string, unknown> & { _metadata?: Meta; __typename?: string };
export type LatestVersion = { version: string; status: string };

const isObj = (x: unknown): x is Node => !!x && typeof x === 'object' && !Array.isArray(x);

/** A shared block: a component with a content key of its own (inline components have key null). */
function isSharedBlock(x: Node, rootKey: string | undefined): boolean {
  const meta = x._metadata;
  if (!meta?.key || meta.key === rootKey) return false;
  return Array.isArray(meta.types) && meta.types.includes('_Component');
}

// `notEq: "Previous"` drops superseded versions; ordering by lastModified puts the newest
// version of each key first. Sent uncached and without stored queries: drafts change.
const latestQuery = (withLocale: boolean) => `
query SharedBlockLatest($keys: [String]${withLocale ? ', $loc: String' : ''}) {
  _Content(
    where: { _metadata: { key: { in: $keys }${withLocale ? ', locale: { eq: $loc }' : ''}, status: { notEq: "Previous" } } }
    orderBy: { _metadata: { lastModified: DESC } }
    limit: 100
  ) {
    items { _metadata { key version status } }
  }
}`;
const KEYS_PER_QUERY = 25;

/**
 * Newest version (and its status) of each key, read with the preview token.
 * `locale` narrows to one language branch; null asks across all of them.
 * Keys Graph does not return are missing from the map.
 */
export async function latestVersions(
  keys: string[],
  locale: string | null,
  previewToken: string,
): Promise<Map<string, LatestVersion>> {
  const out = new Map<string, LatestVersion>();
  const unique = [...new Set(keys)];
  const client = getClient();
  for (let i = 0; i < unique.length; i += KEYS_PER_QUERY) {
    const chunk = unique.slice(i, i + KEYS_PER_QUERY);
    const variables = locale ? { keys: chunk, loc: locale } : { keys: chunk };
    const data = await client
      .request(latestQuery(!!locale), variables, previewToken, false, undefined, false)
      .catch((err: unknown) => {
        console.warn('[preview] could not look up shared block versions:', err instanceof Error ? err.message : err);
        return null;
      });
    const items = (data?._Content?.items ?? []) as { _metadata?: Meta }[];
    for (const it of items) {
      const m = it._metadata;
      if (m?.key && m.version && !out.has(m.key)) out.set(m.key, { version: String(m.version), status: m.status ?? 'Draft' });
    }
  }
  return out;
}

/** One exact version of a shared block, loaded the way the SDK loads any item, or null. */
export async function fetchSharedVersion(key: string, version: string, previewToken: string): Promise<Node | null> {
  return getClient()
    .getContent({ key, version }, { previewToken, resolveTaxonomy: true })
    .catch((err: unknown) => {
      console.warn(`[preview] could not load v${version} of shared block ${key}:`, err instanceof Error ? err.message : err);
      return null;
    });
}

/** Copy the root's preview context onto every typed object, as the SDK does for the root's tree. */
function withContext<T>(obj: T, context: unknown): T {
  if (context === undefined) return obj;
  if (Array.isArray(obj)) {
    obj.forEach((e) => withContext(e, context));
  } else if (isObj(obj)) {
    for (const k of Object.keys(obj)) if (k !== SHARED_DRAFT_FIELD) withContext(obj[k], context);
    if ('__typename' in obj) (obj as Record<string, unknown>).__context = { ...(context as object) };
  }
  return obj;
}

type Slot = { parent: Node | unknown[]; at: string | number; item: Node };

/**
 * Swap in the newest unpublished version of every shared block in a previewed content tree.
 * Mutates `content` in place and returns the blocks it swapped (empty when nothing changed).
 */
export async function applySharedDrafts(content: unknown, previewToken: string | undefined): Promise<SharedDraftInfo[]> {
  if (!previewToken || !isObj(content)) return [];
  const rootKey = content._metadata?.key ?? undefined;
  const context = content.__context;
  const swapped: SharedDraftInfo[] = [];

  // A draft can reference further shared blocks: follow them a few levels, no further.
  let roots: unknown[] = [content];
  for (let depth = 0; depth < 3 && roots.length; depth++) {
    const slots: Slot[] = [];
    const seen = new Set<unknown>();
    const walk = (x: unknown, parent: Node | unknown[] | null, at: string | number | null) => {
      if (!x || typeof x !== 'object' || seen.has(x)) return;
      seen.add(x);
      if (Array.isArray(x)) return x.forEach((e, i) => walk(e, x, i));
      const node = x as Node;
      if (parent && at !== null && isSharedBlock(node, rootKey) && !sharedDraftOf(node)) slots.push({ parent, at, item: node });
      for (const [k, v] of Object.entries(node)) if (k !== '__context' && k !== SHARED_DRAFT_FIELD) walk(v, node, k);
    };
    roots.forEach((r) => walk(r, null, null));
    if (!slots.length) break;

    // One lookup per language branch.
    const byLocale = new Map<string, string[]>();
    for (const s of slots) {
      const loc = s.item._metadata?.locale || '';
      byLocale.set(loc, [...(byLocale.get(loc) ?? []), s.item._metadata!.key!]);
    }
    const latest = new Map<string, LatestVersion>();
    for (const [loc, keys] of byLocale) {
      for (const [k, v] of await latestVersions(keys, loc || null, previewToken)) latest.set(`${loc}|${k}`, v);
    }
    const latestOf = (m: Meta) => latest.get(`${m.locale || ''}|${m.key}`);

    // Fetch each newer version once, then put it in every place the block appears.
    const wanted = new Map<string, Promise<Node | null>>();
    for (const s of slots) {
      const m = s.item._metadata!;
      const l = latestOf(m);
      if (!l || l.status === 'Published' || l.version === String(m.version ?? '')) continue;
      const id = `${m.key}@${l.version}`;
      if (!wanted.has(id)) wanted.set(id, fetchSharedVersion(m.key!, l.version, previewToken));
    }
    if (!wanted.size) break;
    const fetched = new Map<string, Node | null>();
    await Promise.all([...wanted].map(async ([id, p]) => fetched.set(id, await p)));

    const next: unknown[] = [];
    for (const s of slots) {
      const m = s.item._metadata!;
      const l = latestOf(m);
      const draft = l ? fetched.get(`${m.key}@${l.version}`) : null;
      if (!l || !draft) continue;
      const info: SharedDraftInfo = {
        key: m.key!,
        version: l.version,
        status: l.status,
        publishedVersion: m.status === 'Published' && m.version ? String(m.version) : null,
        name: draft._metadata?.displayName ?? m.displayName ?? null,
        type: draft.__typename ?? m.types?.[0] ?? null,
      };
      // A copy per place, so a block shown twice can carry its own render-time fields.
      const replacement = withContext(structuredClone(draft), context);
      replacement[SHARED_DRAFT_FIELD] = info;
      if (Array.isArray(s.parent)) s.parent[s.at as number] = replacement;
      else s.parent[s.at as string] = replacement;
      if (!swapped.some((d) => d.key === info.key && d.version === info.version)) swapped.push(info);
      next.push(replacement);
    }
    roots = next;
  }
  return swapped;
}
