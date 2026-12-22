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
 * The Std* core library (cms/stdRegistry.ts: hero, CTA band, card grid, feature list, FAQ) is built and tested
 * but NOT registered here yet. Do not add it until its types exist in the shared CMS: a type registered here
 * that the CMS does not have makes Graph reject every page query ("Unknown type", so a 500 on every page of
 * every app that runs this code). The order:
 *   1. yarn cms:push (it adds the missing types; it reads the cms/*.tsx files, not this registry).
 *   2. Then, here: spread stdContentTypes into coreContentTypes, stdDisplayTemplates into the display
 *      template registry call and stdResolver into the resolver, before the site's own.
 * tests/stdRegistry.test.ts checks the wiring by itself once those spreads are in.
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
];

/** The base types plus this demo's own (site/blocks). */
export const registeredContentTypes = [...coreContentTypes, ...siteBlocks.contentTypes];

// The CMS's built-in media types are registered with the SDK only, never pushed (lib/cms/mediaTypes.ts).
initContentTypeRegistry([...registeredContentTypes, ...mediaContentTypes]);

initDisplayTemplateRegistry([...siteBlocks.displayTemplates]);

initReactComponentRegistry({
  resolver: {
    // Base components. The site's own come last, so a key used by both resolves to the site's.
    BlankExperience,
    BlankSection,
    Page,
    // Blocks (resolver key === content-type key)
    RichTextBlock: RichText,
    // Built-in media (previewed when an editor opens an uploaded file)
    ImageMedia: MediaPreview,
    VideoMedia: MediaPreview,
    GenericMedia: MediaPreview,
    ...siteBlocks.resolver,
  },
});
