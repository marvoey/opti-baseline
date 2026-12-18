import {
  config,
  initContentTypeRegistry,
  initDisplayTemplateRegistry,
  BlankSectionContentType,
} from '@optimizely/cms-sdk';
import { initForms, initReactComponentRegistry } from '@optimizely/cms-sdk/react/server';
import { requireEnv } from '@/lib/env';
import { uliFormHandlers } from '@/app/_components/forms';

import BlankExperience, { BlankExperienceContentType } from './BlankExperience';
import BlankSection from './BlankSection';
import Page, { PageContentType } from './Page';
import RichText, { RichTextContentType } from './RichText';
import UliLinkItem, { UliLinkItemContentType } from './UliLinkItem';
import UliHero, { UliHeroBlockContentType, UliHeroSlideContentType } from './UliHeroBlock';
import UliBanner, { UliBannerBlockContentType } from './UliBannerBlock';
import UliMission, { UliMissionBlockContentType } from './UliMissionBlock';
import UliStats, { UliStatsBlockContentType, UliStatItemContentType } from './UliStatsBlock';
import UliJoinCta, { UliJoinCtaBlockContentType } from './UliJoinCtaBlock';
import UliStoryCarouselBlock, { UliStoryCarouselBlockContentType, UliStorySlideContentType } from './UliStoryCarouselBlock';
import UliIntro, { UliIntroBlockContentType } from './UliIntroBlock';
import UliCommitments, { UliCommitmentsBlockContentType, UliCommitmentContentType } from './UliCommitmentsBlock';
import UliLinkList, { UliLinkListBlockContentType } from './UliLinkListBlock';
import UliEventsExplorerBlock, { UliEventsExplorerBlockContentType, UliEventContentType, UliEventPreview } from './UliEventsExplorerBlock';
import UliPerson, { UliPersonContentType } from './UliPerson';
import UliOrganization, { UliOrganizationContentType } from './UliOrganization';
import UliResearchReport, { UliResearchReportContentType } from './UliResearchReport';
import UliReportList, { UliReportListBlockContentType } from './UliReportListBlock';
import UliRedirect, { UliRedirectContentType } from './UliRedirect';
import UliChildPageList, { UliChildPageListBlockContentType } from './UliChildPageListBlock';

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
  // Urban Land Institute: embedded item types, then blocks
  UliLinkItemContentType,
  UliHeroSlideContentType,
  UliStatItemContentType,
  UliStorySlideContentType,
  UliCommitmentContentType,
  UliEventContentType,
  UliHeroBlockContentType,
  UliBannerBlockContentType,
  UliMissionBlockContentType,
  UliStatsBlockContentType,
  UliJoinCtaBlockContentType,
  UliStoryCarouselBlockContentType,
  UliIntroBlockContentType,
  UliCommitmentsBlockContentType,
  UliLinkListBlockContentType,
  UliEventsExplorerBlockContentType,
  // Urban Land Institute research library: shared people and organizations, the report page, the list block
  UliPersonContentType,
  UliOrganizationContentType,
  UliResearchReportContentType,
  UliReportListBlockContentType,
  // Retired-page redirects (shared items read by proxy.ts)
  UliRedirectContentType,
  // Lists the published child pages of the page it sits on (chapter Past Programs)
  UliChildPageListBlockContentType,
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
    // Urban Land Institute (embedded item types render inside their parent block)
    UliLinkItem,
    UliHeroBlock: UliHero,
    UliBannerBlock: UliBanner,
    UliMissionBlock: UliMission,
    UliStatsBlock: UliStats,
    UliJoinCtaBlock: UliJoinCta,
    UliStoryCarouselBlock,
    UliIntroBlock: UliIntro,
    UliCommitmentsBlock: UliCommitments,
    UliLinkListBlock: UliLinkList,
    UliEventsExplorerBlock,
    UliEvent: UliEventPreview,
    UliPerson,
    UliOrganization,
    UliResearchReport,
    UliReportListBlock: UliReportList,
    UliRedirect,
    UliChildPageListBlock: UliChildPageList,
  },
});


// Optimizely Forms: editors build a form in the CMS (a Form Container shared block placed in an
// experience as a section); these handlers render every form, so there is no code per form. This
// also registers the OptiForms content types with the SDK so the form fragments are queried.
initForms(uliFormHandlers);
