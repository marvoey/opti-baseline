/**
 * cms:share core: which sections of an experience page become shared blocks, their keys, folders and names, the
 * page's composition once they are shared, and the page spec afterwards. Pure functions (no network, no files), so
 * tests drive them directly. scripts/lib/share-run.mjs does the CMS calls; scripts/cms-share.ts is the command.
 *
 * What is converted: a top-level section of the page whose block is placed inline and is a core block, meaning one
 * of the Std* blocks of the base (cms/stdRegistry.ts, passed in as `coreBlocks`). A demo's own types (site/blocks,
 * keys with the SITE_PREFIX) stay inline, as do sections with rows and columns and blocks that are already shared.
 *
 * Keys are derived, so running the command again never makes a second copy:
 *   shared block   hash('shared-block', page key, composition node id)
 *   folders        "Shared blocks" below the site's asset folder (the same rule as cms:assets subfolders),
 *                  then one folder per page, keyed by the page so renaming the page does not make a new one
 *
 * Plain Node (>= 22), ESM. Tooling only: never import this from app/, cms/ or lib/.
 */

import { folderKey, hashKey } from './assets-core.mjs';
import { normKey } from './pages-core.mjs';

/** The folder below ASSET_BASE_FOLDER_ID that holds every shared block cms:share makes. */
export const SHARED_FOLDER = 'Shared blocks';

/** The keys of the "Shared blocks" folder and of the page's own folder inside it. */
export function sharedFolderKeys(assetsRoot, pageKey) {
  const root = folderKey(normKey(assetsRoot), SHARED_FOLDER);
  return { root, page: hashKey('folder', root, normKey(pageKey)) };
}

/** The key of the shared block made from one section: stable for (page, composition node). */
export const sharedBlockKey = (pageKey, nodeId) => hashKey('shared-block', normKey(pageKey), String(nodeId));

const MAX_NAME = 255;

/** "Home - Hero": the page's name and the section's name, as the CMS shows it in the assets pane. */
export function sharedBlockName(pageName, sectionName) {
  const name = `${String(pageName ?? '').trim() || 'Page'} - ${String(sectionName ?? '').trim() || 'Block'}`;
  return name.length > MAX_NAME ? name.slice(0, MAX_NAME).trimEnd() : name;
}

const refKeyOf = (component) => String(component.reference).replace(/^cms:\/\/content\//, '').toLowerCase();

/**
 * Sorts the top-level nodes of a stored composition into what is converted and what stays, with the reason.
 * @returns {{ convert: { index: number, nodeId: string, type: string, sectionName: string, key: string, name: string, properties: object }[],
 *             skipped: { index: number, name: string, reason: string }[] }}
 */
export function planShare({ nodes, coreBlocks, pageKey, pageName }) {
  const convert = [];
  const skipped = [];
  (nodes ?? []).forEach((node, index) => {
    const component = node?.component;
    const name = node?.displayName || component?.contentType || node?.nodeType || `node ${index + 1}`;
    if (node?.nodeType !== 'component') {
      skipped.push({ index, name, reason: `a ${node?.nodeType ?? 'node'} with rows and columns: blocks inside it are not converted` });
      return;
    }
    if (!component) {
      skipped.push({ index, name, reason: 'it holds no block' });
      return;
    }
    if (component.reference) {
      skipped.push({ index, name, reason: `already a shared block (${refKeyOf(component)})` });
      return;
    }
    if (!coreBlocks.has(component.contentType)) {
      skipped.push({ index, name, reason: `${component.contentType} is not a core Std block: a demo's own types stay inline` });
      return;
    }
    const nodeId = node.id ? String(node.id) : `node-${index}`;
    const sectionName = node.displayName || String(component.contentType).replace(/^Std/, '');
    convert.push({
      index,
      nodeId,
      type: component.contentType,
      sectionName,
      key: sharedBlockKey(pageKey, nodeId),
      name: sharedBlockName(pageName, sectionName),
      properties: component.properties ?? {},
    });
  });
  return { convert, skipped };
}

/**
 * The page's composition with the converted sections pointing at their shared blocks. Everything else of a node
 * (its id, name and style choices) stays as it is: the style choices belong to the place on the page, not the block.
 */
export function shareComposition(composition, convert) {
  const byIndex = new Map(convert.map((c) => [c.index, c]));
  return {
    ...composition,
    nodes: (composition?.nodes ?? []).map((node, i) =>
      byIndex.has(i) ? { ...node, component: { reference: `cms://content/${byIndex.get(i).key}` } } : node,
    ),
  };
}

/**
 * Can sharing go ahead on this page in this language? Only from a published page with no newer draft: the new
 * version is published, and that must not publish someone's unfinished edits. Returns the reason it cannot, or null.
 */
export function publishedProblem(versions, locale) {
  const latest = versions?.latest;
  const published = versions?.published;
  if (!latest) return `the page has no version in "${locale}"`;
  if (!published) return `the page is not published in "${locale}": publish it first`;
  if (String(latest.version) !== String(published.version)) {
    return `v${latest.version} (${latest.status}) is newer than the published v${published.version}: publish or delete that draft first, so sharing does not publish someone's unfinished edits`;
  }
  return null;
}

/**
 * When the page has a spec in site/pages, the spec, the CMS and .cms-state.json must agree before the spec is
 * changed, or an edit on one side would be lost. Returns the reason they do not, or null.
 */
export function specSyncProblem({ recorded, published, hash, file, route }) {
  const shown = route === '' ? '/' : route;
  if (!recorded) return `${file} describes this page, but cms:pages has no record of writing it: run yarn cms:pages --pull ${shown} first`;
  if (String(recorded.version) !== String(published.version) || recorded.lastModified !== published.lastModified) {
    return `the page changed in the CMS since the last cms:pages run (v${recorded.version} -> v${published.version}): run yarn cms:pages --pull ${shown} --force first, so ${file} has those edits`;
  }
  if (recorded.hash !== hash) return `${file} was edited since the last cms:pages run: run yarn cms:pages first, so the CMS has those edits`;
  return null;
}

/** Does the spec describe these nodes section for section (same number, same types, in order)? The reason if not. */
export function specMatchesNodes(spec, nodes) {
  const list = nodes ?? [];
  if (spec.sections.length !== list.length) return `${spec.file ?? 'the spec'} has ${spec.sections.length} section(s), the page ${list.length}`;
  for (const [i, s] of spec.sections.entries()) {
    const component = list[i]?.component;
    const type = component?.reference ? null : component?.contentType;
    if (s.shared ? !component?.reference : type !== s.type) {
      return `section ${i + 1} is ${s.shared ? `shared ${s.type}` : s.type} in ${spec.file ?? 'the spec'} but ${component?.reference ? 'a shared block' : type ?? list[i]?.nodeType} on the page`;
    }
  }
  return null;
}

/** The spec file's JSON after sharing: each converted section gets "shared": { key, name } and keeps its fields. */
export function markShared(rawSpec, convert) {
  const out = structuredClone(rawSpec);
  for (const c of convert) {
    const section = out.sections?.[c.index];
    if (section) out.sections[c.index] = { ...section, shared: { key: c.key, name: c.name } };
  }
  return out;
}
