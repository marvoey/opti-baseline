import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { pickVariant } from '../lib/fx/variant';

/**
 * StdPersonalized: a slot that shows ONE of several versions of a block, chosen per visitor by an Optimizely
 * Feature Experimentation flag (option A of the personalization design; option B, a whole-page CMS variation,
 * is lib/fx/pageVariation.ts).
 *
 * The editor names the flag and adds variants; each variant holds one Std block and a Variation key. The
 * visitor sees the variant whose key equals the flag's `cms-saas-content-variation` value (or variation key),
 * else the default variant (key empty, "default" or "original"), else the first. FX off, a flag that is
 * off for the visitor, or any FX error: the default. See lib/fx/variant.ts.
 *
 * In the editor (preview / Visual Builder) every variant is shown, one under the other, each under a thin
 * label with its key, so all of them can be edited; no decision is made and no event is sent.
 *
 * The decision itself is made by lib/fx/PersonalizedSlot.tsx, the renderer registered for this key: this
 * file is bundled by the CMS CLI, so it cannot import next/* or the FX SDK. It only draws what it is given.
 *
 * STATUS: field names proposed, NOT approved and NOT in the shared CMS. Until it is pushed and listed in
 * cms/stdRegistry.ts, the test "every exported contentType is listed in stdRegistry" fails on purpose.
 */

/** The blocks a variant may hold. Only ever add to this list (it is stored in the shared CMS). */
export const STD_PERSONALIZED_BLOCK_TYPES = [
  'StdHero',
  'StdCtaBand',
  'StdCardGrid',
  'StdFeatureList',
  'StdFaq',
  'StdLogoStrip',
  'RichTextBlock',
];

export const StdVariantItemContentType = contentType({
  key: 'StdVariantItem',
  baseType: '_component',
  displayName: '[STD] Personalized slot: variant',
  description: 'One version of the block in a personalized slot.',
  // Explicit on purpose (see RichText.tsx): CLI v3 otherwise defaults a `_component` to mayContainTypes ['*'].
  mayContainTypes: [],
  properties: {
    VariationKey: {
      type: 'string',
      displayName: 'Variation key',
      description:
        'Who sees this version: the value of the flag variable cms-saas-content-variation (or the variation key) in Feature Experimentation, exactly, case-sensitive. Leave empty or write "default" for the version everyone else sees.',
      sortOrder: 10,
    },
    Block: {
      type: 'content',
      displayName: 'Block',
      description: 'The block this version shows.',
      allowedTypes: STD_PERSONALIZED_BLOCK_TYPES,
      isLocalized: true,
      sortOrder: 20,
    },
  },
});

export const StdPersonalizedContentType = contentType({
  key: 'StdPersonalized',
  baseType: '_component',
  displayName: '[STD] Personalized slot',
  description: 'Shows one of several versions of a block, chosen per visitor by an Optimizely Feature Experimentation flag.',
  // An array property: section only (the CMS rejects element + array).
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    FlagKey: {
      type: 'string',
      displayName: 'Flag key',
      description: 'The key of the Feature Experimentation flag that decides which version a visitor sees.',
      sortOrder: 10,
    },
    Variants: {
      type: 'array',
      displayName: 'Versions',
      description: 'One per variation, plus a default (Variation key empty) for everyone else.',
      items: { type: 'component', contentType: StdVariantItemContentType },
      sortOrder: 20,
    },
  },
});

type Variant = { VariationKey?: string | null; Block?: { __typename?: string } | null };

type Props = {
  content: ContentProps<typeof StdPersonalizedContentType>;
  /** The variation key Feature Experimentation picked for this visitor; null or absent: the default. */
  variantKey?: string | null;
};

/** True in the CMS preview / Visual Builder (the SDK marks the content it fetched for editing). */
export function isEditing(content: unknown): boolean {
  return Boolean((content as { __context?: { edit?: boolean } } | null)?.__context?.edit);
}

export default function StdPersonalized({ content, variantKey = null }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const variants = (content.Variants ?? []) as Variant[];

  if (isEditing(content)) {
    return (
      <div {...pa(block)} className="std-personalized std-personalized-editing" data-flag={content.FlagKey ?? ''}>
        {variants.map((variant, i) => (
          <div key={i} className="std-personalized-variant border-t-2 border-dashed border-blue-300">
            <p className="std-personalized-label bg-blue-50 px-4 py-1 font-mono text-xs text-blue-900">
              {content.FlagKey || '(no flag)'} = {variant.VariationKey?.trim() || 'default'}
            </p>
            {variant.Block ? <OptimizelyComponent content={variant.Block as never} /> : null}
          </div>
        ))}
      </div>
    );
  }

  const chosen = pickVariant(variants, variantKey);
  if (!chosen?.Block) return null;
  return (
    <div {...pa(block)} className="std-personalized" data-variant={chosen.VariationKey?.trim() || 'default'}>
      <OptimizelyComponent content={chosen.Block as never} />
    </div>
  );
}
