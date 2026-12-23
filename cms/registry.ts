import {
  config,
  initContentTypeRegistry,
  initDisplayTemplateRegistry,
  BlankSectionContentType,
} from '@optimizely/cms-sdk';
import { initReactComponentRegistry } from '@optimizely/cms-sdk/react/server';
import { mediaContentTypes } from '@/lib/cms/mediaTypes';
import { requireEnv } from '@/lib/env';
import { siteBlocks } from '@/site/blocks';

import BlankExperience, { BlankExperienceContentType } from './BlankExperience';
import BlankSection from './BlankSection';
import MediaPreview from './MediaPreview';
import Page, { PageContentType } from './Page';
import RichText, { RichTextContentType } from './RichText';
import { stdContentTypes, stdDisplayTemplates, stdResolver } from './stdRegistry';

/**
 * Single configuration + registration point for the Optimizely SDK.
 * Imported for side effects by app/_components/RootDocument.tsx (used by every root layout).
 *
 * Named registry.ts (not .tsx) so the optimizely.config.mjs `./cms/**\/*.tsx`
 * glob does not pick it up during `opti-cli config push` — only the files that
 * define content types should be scanned.
 *
 * The base types are registered here. A demo's own types are NOT added here: they go in
 * site/blocks/index.ts (see its header) and are merged in below, so a demo never edits this file.
 *
 * The Std* core library (cms/stdRegistry.ts: hero, CTA band, card grid, feature list, FAQ, logo strip) is registered
 * below with three spreads. Its types are in the shared CMS (pushed 22 Dec 2026). Keep that order for every
 * new Std type: a type registered here that the CMS does not have makes Graph reject every page query
 * ("Unknown type": a 500 on every page of every app that runs this code). So:
 *   1. Define it in cms/Std<Name>.tsx and run `yarn cms:push` (it reads those files, not this registry).
 *   2. Check `yarn cms:align`: the type shows as in sync (lint L4 flags it until step 3: expected).
 *   3. Only then add it to cms/stdRegistry.ts, which is spread in here.
 * tests/stdRegistry.test.ts checks the wiring.
 *
 * To add a new BASE content type (one every demo gets):
 *   1. Define it in a cms/<Name>.tsx file (export the contentType() + a default
 *      React component, plus any display template).
 *   2. Import it here and register it in the three calls below:
 *        - initContentTypeRegistry      → the contentType() definition
 *        - initDisplayTemplateRegistry  → any display template(s)
 *        - initReactComponentRegistry   → map the content type key → component
 *   3. Run `yarn cms:push` (from a site worktree) to push the type(s) to the CMS.
 */
const env = requireEnv();

config({
  apiKey: env.OPTIMIZELY_GRAPH_SINGLE_KEY,
  graphUrl: env.OPTIMIZELY_GRAPH_GATEWAY,
});

/** The content types the base defines and pushes to the CMS (a demo's own are in site/blocks). */
const coreContentTypes = [
  // BlankExperience mirrors the CMS definition (see cms/BlankExperience.tsx);
  // BlankSection is SDK-native.
  BlankExperienceContentType,
  BlankSectionContentType,
  PageContentType,
  // Blocks
  RichTextContentType,
  // The Std* core library
  ...stdContentTypes,
];

/** The base types plus this demo's own (site/blocks). */
export const registeredContentTypes = [...coreContentTypes, ...siteBlocks.contentTypes];

// The CMS's built-in media types are registered with the SDK only, never pushed (lib/cms/mediaTypes.ts).
initContentTypeRegistry([...registeredContentTypes, ...mediaContentTypes]);

initDisplayTemplateRegistry([...stdDisplayTemplates, ...siteBlocks.displayTemplates]);

initReactComponentRegistry({
  resolver: {
    // Base components. The site's own come last, so a key used by both resolves to the site's.
    BlankExperience,
    BlankSection,
    Page,
    // Blocks (resolver key === content-type key)
    RichTextBlock: RichText,
    // The Std* core library. The site's own (below) wins on a key they share.
    ...stdResolver,
    // Built-in media (previewed when an editor opens an uploaded file)
    ImageMedia: MediaPreview,
    VideoMedia: MediaPreview,
    GenericMedia: MediaPreview,
    ...siteBlocks.resolver,
  },
});
