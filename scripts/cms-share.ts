/**
 * cms:share: turn the core blocks placed on an experience page into shared blocks, and point the page at them.
 *
 *   yarn cms:share <page id> --dry          say what would be shared and what stays, write nothing (do this first)
 *   yarn cms:share <page id>                share them and publish
 *   yarn cms:share <page id> --locale sv    the page's Swedish version (default: OPTIMIZELY_DEFAULT_LOCALE)
 *
 * The page id is the page's content key: 32 hex characters, with or without dashes.
 *
 * Only core blocks are shared: the Std* blocks of the base (cms/stdRegistry.ts, read below). A demo's own types,
 * sections with rows and columns, and blocks that are already shared stay as they are and are listed with the reason.
 * Each shared block goes into "Shared blocks/<page name>" below the site's asset folder, named "<page> - <section>";
 * the section's style choices stay on the page. When the page has a spec in site/pages, the spec gets "shared" on those
 * sections and .cms-state.json records the blocks, so yarn cms:pages keeps building the page and writes the sections'
 * fields to the shared blocks.
 *
 * Safeguards
 *  - Writes only from a site worktree (the CMS guard refuses main and cleanup/*), and only this site's pages and asset
 *    folder.
 *  - Only a published page with no newer draft: the new version is published, and must not publish unfinished edits.
 *  - With a spec, the spec, the CMS and .cms-state.json must agree first (yarn cms:pages --dry says "unchanged").
 *  - The shared blocks are written and published before the page points at them. Keys are derived, so running the
 *    command again reuses them and never makes a second copy.
 *
 * TypeScript only to read the core block list from the code; the work is in scripts/lib/share-run.mjs.
 */

import { stdResolver } from '@/cms/stdRegistry';
import { runShare } from './lib/share-run.mjs';

runShare({ coreBlocks: new Set(Object.keys(stdResolver)) });
