import {
  config,
  initContentTypeRegistry,
  initDisplayTemplateRegistry,
  BlankExperienceContentType,
  BlankSectionContentType,
} from '@optimizely/cms-sdk';
import { initReactComponentRegistry } from '@optimizely/cms-sdk/react/server';
import { requireEnv } from '@/lib/env';

import BlankExperience from './BlankExperience';
import BlankSection from './BlankSection';
import Page, { PageContentType } from './Page';
import RichText, { RichTextContentType } from './RichText';

// New Relic ([NER]) blocks.
import NerHeroBanner, { NerHeroBannerContentType } from './NerHeroBanner';
import NerFeatureCardGrid, {
  NerFeatureCard,
  NerFeatureCardContentType,
  NerFeatureCardGridContentType,
} from './NerFeatureCardGrid';
import NerImageTextRow, { NerImageTextRowContentType } from './NerImageTextRow';
import NerIntroVideo, { NerIntroVideoContentType } from './NerIntroVideo';
import NerCtaBand, { NerCtaBandContentType } from './NerCtaBand';
import NerFaqAccordion, { NerFaqItem, NerFaqItemContentType, NerFaqAccordionContentType } from './NerFaqAccordion';
import NerLogoStrip, { NerLogo, NerLogoContentType, NerLogoStripContentType } from './NerLogoStrip';
import NerTabbedShowcase, {
  NerShowcaseTab,
  NerShowcaseTabContentType,
  NerTabbedShowcaseContentType,
} from './NerTabbedShowcase';
import NerComparisonToggle, { NerComparisonToggleContentType } from './NerComparisonToggle';
import NerTestimonial, { NerQuote, NerQuoteContentType, NerTestimonialContentType } from './NerTestimonial';
import NerStatsBand, { NerStat, NerStatContentType, NerStatsBandContentType } from './NerStatsBand';
import NerPricingTiers, { NerPricingTier, NerPricingTierContentType, NerPricingTiersContentType } from './NerPricingTiers';
import NerComparisonTable, {
  NerTableRow,
  NerTableRowContentType,
  NerComparisonTableContentType,
} from './NerComparisonTable';
import NerFormEmbed, { NerFormField, NerFormFieldContentType, NerFormEmbedContentType } from './NerFormEmbed';
import NerMegaMenu, {
  NerMenuGroup,
  NerMenuGroupContentType,
  NerMenuLink,
  NerMenuLinkContentType,
  NerMegaMenuContentType,
} from './NerMegaMenu';
import NerCustomerStory, { NerCustomerStoryContentType } from './NerCustomerStory';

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
  // SDK-native types the CMS can send (e.g. during preview).
  BlankExperienceContentType,
  BlankSectionContentType,
  PageContentType,
  // Blocks
  RichTextContentType,
  // New Relic ([NER]) blocks
  NerHeroBannerContentType,
  NerFeatureCardGridContentType,
  NerImageTextRowContentType,
  NerIntroVideoContentType,
  NerCtaBandContentType,
  NerFaqAccordionContentType,
  NerLogoStripContentType,
  NerTabbedShowcaseContentType,
  NerComparisonToggleContentType,
  NerTestimonialContentType,
  NerStatsBandContentType,
  NerPricingTiersContentType,
  NerComparisonTableContentType,
  NerFormEmbedContentType,
  NerMegaMenuContentType,
  // New Relic ([NER]) page types
  NerCustomerStoryContentType,
  // New Relic ([NER]) list items, used inside the blocks above
  NerFeatureCardContentType,
  NerFaqItemContentType,
  NerLogoContentType,
  NerShowcaseTabContentType,
  NerQuoteContentType,
  NerStatContentType,
  NerPricingTierContentType,
  NerTableRowContentType,
  NerFormFieldContentType,
  NerMenuGroupContentType,
  NerMenuLinkContentType,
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
    // New Relic ([NER]) blocks
    NerHeroBanner,
    NerFeatureCardGrid,
    NerImageTextRow,
    NerIntroVideo,
    NerCtaBand,
    NerFaqAccordion,
    NerLogoStrip,
    NerTabbedShowcase,
    NerComparisonToggle,
    NerTestimonial,
    NerStatsBand,
    NerPricingTiers,
    NerComparisonTable,
    NerFormEmbed,
    NerMegaMenu,
    // New Relic ([NER]) page types
    NerCustomerStory,
    // New Relic ([NER]) list items
    NerFeatureCard,
    NerFaqItem,
    NerLogo,
    NerShowcaseTab,
    NerQuote,
    NerStat,
    NerPricingTier,
    NerTableRow,
    NerFormField,
    NerMenuGroup,
    NerMenuLink,
  },
});
