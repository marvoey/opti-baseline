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
import LogImageText, { LogImageTextBlockContentType } from './LogImageTextBlock';
import LogCardGrid, { LogCardContentType, LogCardGridBlockContentType } from './LogCardGridBlock';
import LogIconFeatureRow, {
  LogIconFeatureContentType,
  LogIconFeatureRowBlockContentType,
} from './LogIconFeatureRowBlock';
import LogConsultationFormBlock, { LogConsultationFormBlockContentType } from './LogConsultationFormBlock';
import { LogPageBannerBlockContentType } from './LogPageBannerBlock';
import LogMediaBandBlock, { LogMediaBandBlockContentType } from './LogMediaBandBlock';
import { LogStoryHeaderBlockContentType } from './LogStoryHeaderBlock';
import { LogStoryListingBlockContentType } from './LogStoryListingBlock';
import LogTestimonialSliderBlock, {
  LogTestimonialContentType,
  LogTestimonialSliderBlockContentType,
} from './LogTestimonialSliderBlock';
// Story header and listing need next/* (breadcrumb, request path, Graph cache), so they render through wrappers.
import LogStoryHeaderWithCrumbs from '../app/_components/LogStoryHeaderWithCrumbs';
import LogStoryListingWithData from '../app/_components/LogStoryListingWithData';
// The banner is rendered through a wrapper that adds the breadcrumb (it needs next/* and the CMS
// content tree, which cms/*.tsx must not import). See app/_components/LogPageBannerWithCrumbs.tsx.
import LogPageBannerWithCrumbs from '../app/_components/LogPageBannerWithCrumbs';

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
  // Logisnext (prefix Log) blocks
  LogPageBannerBlockContentType,
  LogImageTextBlockContentType,
  LogCardContentType,
  LogCardGridBlockContentType,
  LogIconFeatureContentType,
  LogIconFeatureRowBlockContentType,
  LogConsultationFormBlockContentType,
  LogMediaBandBlockContentType,
  LogStoryHeaderBlockContentType,
  LogStoryListingBlockContentType,
  LogTestimonialContentType,
  LogTestimonialSliderBlockContentType,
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
    LogPageBannerBlock: LogPageBannerWithCrumbs,
    LogImageTextBlock: LogImageText,
    LogCardGridBlock: LogCardGrid,
    LogIconFeatureRowBlock: LogIconFeatureRow,
    LogConsultationFormBlock,
    LogMediaBandBlock,
    LogStoryHeaderBlock: LogStoryHeaderWithCrumbs,
    LogStoryListingBlock: LogStoryListingWithData,
    LogTestimonialSliderBlock,
  },
});
