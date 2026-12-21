import StdHero, { StdHeroContentType } from './StdHero';

/**
 * The shared Std* core library, registered by cms/registry.ts with one spread each, so adding a type here never
 * touches registry.ts again (every demo edits that file, so changes there conflict in merges).
 *
 * To add a Std type: define it in a flat cms/Std<Name>.tsx file, then list it below (one line in each export).
 * Display templates need no registration: the SDK hands the editor's style choices straight to the component.
 */
export const stdContentTypes = [StdHeroContentType];

/**
 * Default renderers, keyed by content type key. A demo that needs an exact visual match overrides one by listing
 * the same key after `...stdResolver` in its own registry, with a component written natively for the Std fields.
 */
export const stdResolver = {
  StdHero,
};