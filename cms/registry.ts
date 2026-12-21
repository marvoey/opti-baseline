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
import GtaHero, { GtaHeroContentType } from './GtaHero';
import GtaPromoBanner, { GtaPromoBannerContentType } from './GtaPromoBanner';
import GtaCarousel, { GtaCarouselContentType, GtaCarouselSlideContentType } from './GtaCarousel';
import GtaUpdateShowcase, { GtaUpdateShowcaseContentType, GtaUpdateCardContentType } from './GtaUpdateShowcase';
import GtaFeatureGrid, { GtaFeatureGridContentType, GtaFeatureItemContentType } from './GtaFeatureGrid';
import GtaCareerGrid, { GtaCareerGridContentType, GtaCareerCardContentType } from './GtaCareerGrid';
import GtaBuyPanel, { GtaBuyPanelContentType } from './GtaBuyPanel';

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
  GtaHeroContentType,
  GtaPromoBannerContentType,
  GtaCarouselContentType,
  GtaUpdateShowcaseContentType,
  GtaFeatureGridContentType,
  GtaCareerGridContentType,
  GtaBuyPanelContentType,
  // Embedded items (used as array properties inside the blocks above).
  // They must be registered too: the Graph query builder resolves them by key.
  GtaCarouselSlideContentType,
  GtaUpdateCardContentType,
  GtaFeatureItemContentType,
  GtaCareerCardContentType,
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
    GtaHeroBlock: GtaHero,
    GtaPromoBannerBlock: GtaPromoBanner,
    GtaCarouselBlock: GtaCarousel,
    GtaUpdateShowcaseBlock: GtaUpdateShowcase,
    GtaFeatureGridBlock: GtaFeatureGrid,
    GtaCareerGridBlock: GtaCareerGrid,
    GtaBuyPanelBlock: GtaBuyPanel,
  },
});
