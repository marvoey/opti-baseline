import StdCardGrid, { StdCardGridContentType, StdCardGridStyles, StdCardItemContentType } from './StdCardGrid';
import StdCtaBand, { StdCtaBandContentType, StdCtaBandStyles } from './StdCtaBand';
import StdFaq, { StdFaqContentType, StdFaqItemContentType, StdFaqStyles } from './StdFaq';
import StdFeatureList, {
  StdFeatureItemContentType,
  StdFeatureListContentType,
  StdFeatureListStyles,
} from './StdFeatureList';
import StdHero, { StdHeroContentType, StdHeroStyles } from './StdHero';
import StdLogoStrip, { StdLogoItemContentType, StdLogoStripContentType, StdLogoStripStyles } from './StdLogoStrip';

/**
 * The shared Std* core library: the blocks every demo gets (cms/registry.ts spreads these three lists in).
 *
 * To add a Std block: define it in a flat cms/Std<Name>.tsx file (the contentType(), its display template and a
 * default React component), then list it below, one line in each export that applies. Rules: cms/stdShared.ts.
 *
 * To change how a core block LOOKS in one demo: leave this file alone and list the same key in that demo's
 * site/blocks/index.ts `resolver`, with a component written against the same property names. The site's
 * resolver is spread after this one, so it wins.
 */

/**
 * Every content type of the library, items included. Item types never render on their own (they have no
 * composition behaviour), but the SDK needs them registered to build the Graph query for their parent.
 */
export const stdContentTypes = [
  StdHeroContentType,
  StdCtaBandContentType,
  StdCardGridContentType,
  StdCardItemContentType,
  StdFeatureListContentType,
  StdFeatureItemContentType,
  StdFaqContentType,
  StdFaqItemContentType,
  StdLogoStripContentType,
  StdLogoItemContentType,
];

/** Style choices. The SDK passes the editor's choices to the component either way; registering keeps tags working. */
export const stdDisplayTemplates = [
  StdHeroStyles,
  StdCtaBandStyles,
  StdCardGridStyles,
  StdFeatureListStyles,
  StdFaqStyles,
  StdLogoStripStyles,
];

/** Default renderers, keyed by content type key. */
export const stdResolver = {
  StdHero,
  StdCtaBand,
  StdCardGrid,
  StdFeatureList,
  StdFaq,
  StdLogoStrip,
};
