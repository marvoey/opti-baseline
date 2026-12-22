import type { SiteBlocks } from '@/lib/siteTypes';

/**
 * This demo's own content types, added to the base ones by cms/registry.ts. Empty in the base.
 *
 * To add a block:
 *   1. Create site/blocks/AcmeHero.tsx. Export the contentType() (key prefixed with SITE_PREFIX, for
 *      example `AcmeHeroBlock`) and a default React component. Same rules as cms/*.tsx: this file is
 *      bundled by the CMS CLI together with everything it imports, so neither it nor those files may
 *      import next/* or lucide-react (cms:align flags it in the block files). Use a plain <a> and <img>.
 *   2. Register it below:
 *        import AcmeHero, { AcmeHeroContentType } from './AcmeHero';
 *        export const siteBlocks: SiteBlocks = {
 *          contentTypes: [AcmeHeroContentType],
 *          displayTemplates: [],
 *          resolver: { AcmeHeroBlock: AcmeHero },
 *        };
 *   3. `yarn cms:align` to check it against the CMS, then `yarn cms:push` from a site worktree
 *      (never from main; cleanup/* may run cms:push). Push BEFORE you run the site: a type registered here that the CMS
 *      does not have yet makes Graph reject the page queries ("Unknown type"), so pages fail with a 500.
 *
 * A `resolver` key that the base also uses (such as `RichTextBlock`) replaces the base component.
 */
export const siteBlocks: SiteBlocks = {
  contentTypes: [],
  displayTemplates: [],
  resolver: {},
};
