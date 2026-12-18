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

// K. Hovnanian (Kho) site blocks.
import KhoHeroBlock, { KhoHeroBlockContentType } from './KhoHeroBlock';
import KhoIntroBlock, { KhoIntroBlockContentType } from './KhoIntroBlock';
import KhoStateMapBlock, { KhoMapStateContentType, KhoStateMapBlockContentType } from './KhoStateMapBlock';
import KhoImageBandBlock, { KhoImageBandBlockContentType } from './KhoImageBandBlock';
import KhoImageTextRowBlock, { KhoImageTextRowBlockContentType } from './KhoImageTextRowBlock';
import KhoCarouselBlock, { KhoCarouselBlockContentType, KhoCarouselSlideContentType } from './KhoCarouselBlock';
import KhoReviewsBlock, { KhoReviewsBlockContentType, KhoReviewStatContentType } from './KhoReviewsBlock';
import KhoCommunityListBlock, { KhoCommunityContentType, KhoCommunityListBlockContentType } from './KhoCommunityListBlock';
import KhoCityDirectoryBlock, { KhoCityDirectoryBlockContentType, KhoCityGroupContentType } from './KhoCityDirectoryBlock';
import KhoTileGridBlock, { KhoTileContentType, KhoTileGridBlockContentType } from './KhoTileGridBlock';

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
 * The content types this app defines and pushes to the CMS. Exported so other
 * surfaces (e.g. the /admin inspector) can read the same source of truth that's
 * registered with the SDK below.
 */
export const registeredContentTypes = [
  // BlankExperience mirrors the CMS definition (see cms/BlankExperience.tsx);
  // BlankSection is SDK-native.
  BlankExperienceContentType,
  BlankSectionContentType,
  PageContentType,
  // Blocks
  RichTextContentType,
  // K. Hovnanian blocks
  KhoHeroBlockContentType,
  KhoIntroBlockContentType,
  KhoStateMapBlockContentType,
  KhoImageBandBlockContentType,
  KhoImageTextRowBlockContentType,
  KhoCarouselBlockContentType,
  KhoReviewsBlockContentType,
  KhoCommunityListBlockContentType,
  KhoCityDirectoryBlockContentType,
  KhoTileGridBlockContentType,
  // K. Hovnanian item types (rendered by their parent block)
  KhoMapStateContentType,
  KhoCarouselSlideContentType,
  KhoReviewStatContentType,
  KhoCommunityContentType,
  KhoCityGroupContentType,
  KhoTileContentType,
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
    KhoHeroBlock,
    KhoIntroBlock,
    KhoStateMapBlock,
    KhoImageBandBlock,
    KhoImageTextRowBlock,
    KhoCarouselBlock,
    KhoReviewsBlock,
    KhoCommunityListBlock,
    KhoCityDirectoryBlock,
    KhoTileGridBlock,
  },
});
