import { BlankSectionContentType } from '@optimizely/cms-sdk';
import { BlankExperienceContentType } from '@/cms/BlankExperience';
import { PageContentType } from '@/cms/Page';
import { RichTextContentType } from '@/cms/RichText';
import { stdContentTypes, stdDisplayTemplates } from '@/cms/stdRegistry';
import { buildFingerprint } from './site-check-core.mjs';

/**
 * The content types and display templates every demo shares through the one CMS instance: the base's own
 * (a demo's types, in site/blocks, are not here). `yarn site:check` compares their CMS definitions with the
 * base the demo was cut from, and tests/sharedTypes.test.ts keeps tests/fixtures/sharedTypes.json equal to
 * them. Add a new base type here when you add it to cms/registry.ts.
 */
export const sharedContentTypes = [
  BlankExperienceContentType,
  BlankSectionContentType,
  PageContentType,
  RichTextContentType,
  ...stdContentTypes,
] as unknown as { key: string }[];

export const sharedDisplayTemplates = [...stdDisplayTemplates] as unknown as { key: string }[];

/** The fingerprint of the shared definitions as the code has them now. */
export const currentFingerprint = () => buildFingerprint({ contentTypes: sharedContentTypes, displayTemplates: sharedDisplayTemplates });

export const SNAPSHOT_PATH = 'tests/fixtures/sharedTypes.json';
