import { pageVariations, type CmsContent } from '@/lib/cms/content';
import { reportWarning } from '@/lib/monitoring';
import { decideVariant, pageFlags } from './decide';
import { pickPageVariation } from './variant';

/**
 * Option B: show the visitor a CMS variation of the whole page. Server only.
 *
 * Nothing to configure in the app. The link between a page and Feature Experimentation is the variation
 * NAME the editor gives in the CMS:
 *   1. getPage fetches the page's CMS variations with it (one Graph query) whenever FX is on.
 *   2. A page without variations stops here: no FX call, no decision event.
 *   3. Otherwise the flags that can pick one of its variation names are found in the datafile: the page's
 *      own flag page_<page key> if there is one (the preview panel creates it), else every flag with the
 *      `cms-saas-content-variation` variable whose variations carry one of those names (pageFlagsFor).
 *   4. Each is decided for the visitor (usually there is exactly one); the first whose answer is one of
 *      this page's variations wins. No answer, or an unknown name: the original page.
 *
 * So every page can have its own flag and its own variation names. Two pages that reuse the same name
 * (say both have "Variation1") would each find both flags: keep names unique per test (e.g. OfferWinter),
 * or target each flag's rule at its page with an audience on the `path` attribute.
 */
export async function personalizePage(page: CmsContent | null): Promise<CmsContent | null> {
  if (!page) return page;
  const variations = pageVariations(page);
  if (!variations.length) return page;

  const names = variations.map((v) => v._metadata?.variation ?? '').filter(Boolean);
  const flags = await pageFlags(names, page._metadata?.key);
  for (const flag of flags) {
    const key = await decideVariant(flag);
    if (key && names.includes(key)) {
      if (flags.length > 1) {
        reportWarning('fx.pageFlags', new Error('more than one flag can pick a variation of this page'), {
          page: page._metadata?.key ?? '',
          flags: flags.join(','),
          used: flag,
        });
      }
      return pickPageVariation(page, variations, key);
    }
  }
  return page;
}
