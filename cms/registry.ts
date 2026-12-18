import {
  config,
  initContentTypeRegistry,
  initDisplayTemplateRegistry,
  BlankSectionContentType,
} from '@optimizely/cms-sdk';
import { initReactComponentRegistry } from '@optimizely/cms-sdk/react/server';
import { requireEnv } from '@/lib/env';

import BlankExperience, { BlankExperienceContentType } from './BlankExperience';
import BlankSection from './BlankSection';
import Page, { PageContentType } from './Page';
import RichText, { RichTextContentType } from './RichText';
import { corelContentTypes, corelResolver } from './corel';

/**
 * Single configuration + registration point for the Optimizely SDK.
 * Imported for side effects by app/layout.tsx.
 *
 * Named registry.ts (not .tsx) so the optimizely.config.mjs `./cms/**\/*.tsx`
 * glob does not pick it up during `opti-cli config push` — only the files that
 * define content types should be scanned.
 *
 * To add a new content type:
 *   1. Define it in a cms/<Name>.tsx file (export the contentType() + a default
 *      React component, plus any display template).
 *   2. Import it here and register it in the three calls below:
 *        - initContentTypeRegistry      → the contentType() definition
 *        - initDisplayTemplateRegistry  → any display template(s)
 *        - initReactComponentRegistry   → map the content type key → component
 *   3. Run `npm run config:push` to push the type(s) to the CMS.
 */
const env = requireEnv();

config({
  apiKey: env.OPTIMIZELY_GRAPH_SINGLE_KEY,
  graphUrl: env.OPTIMIZELY_GRAPH_GATEWAY,
});

/**
 * The SDK's built-in BlankExperience declares no properties, so the SDK never asks Graph
 * for them — `generateMetadata` in the catch-all then can't see `MetaTitle` and falls back
 * to the page's display name (the Corel home page, a BlankExperience, showed "corel |
 * CorelDRAW" in the tab). The CMS already defines these fields on BlankExperience, so
 * declaring them here only makes the app request them.
 *
 * Runtime registry only: this file is `.ts`, so it is not scanned by `cms:push` and the
 * CMS definition of BlankExperience is left untouched.
 */
const BlankExperienceWithSeo = {
  ...BlankExperienceContentType,
  properties: {
    MetaTitle: { type: 'string' as const, displayName: 'Meta Title', isLocalized: true },
    MetaDescription: { type: 'string' as const, displayName: 'Meta Description', isLocalized: true },
  },
};

/**
 * The content types this app defines and pushes to the CMS. Exported so other
 * surfaces (e.g. the /admin inspector) can read the same source of truth that's
 * registered with the SDK below.
 */
export const registeredContentTypes = [
  // SDK-native types the CMS can send (e.g. during preview).
  BlankExperienceWithSeo,
  BlankSectionContentType,
  PageContentType,
  // Blocks
  RichTextContentType,
  // Corel (cms/corel) — every key is prefixed `Corel` so it is distinguishable
  // from other demos' types in the shared CMS.
  ...corelContentTypes,
];

initContentTypeRegistry(registeredContentTypes);

initDisplayTemplateRegistry([]);

initReactComponentRegistry({
  resolver: {
    BlankExperience,
    BlankSection,
    Page,
    // Blocks (resolver key === content-type key)
    RichTextBlock: RichText,
    // Corel pages + blocks
    ...corelResolver,
  },
});
