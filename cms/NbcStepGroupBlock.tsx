import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent } from '@optimizely/cms-sdk/react/server';
import { NbcInstructionStepContentType } from './NbcInstructionStep';
import { previewContextOf, withLatestDrafts } from './expandRefs';

/**
 * Shape of each entry in the deprecated `stepsJson` fallback. The SDK infers
 * `json` properties as `any` (no generic/schema param on the property
 * builder), so this type is asserted at the call site rather than by the SDK.
 * `stepBody` may contain simple inline HTML (e.g. `<strong>`) since the
 * field isn't a `richText` property.
 */
export type InstructionItem = {
  stepNumber: number;
  stepTitle?: string;
  stepBody: string;
  ctaUrl?: string;
};

export const NbcStepGroupBlockContentType = contentType({
  key: 'NbcStepGroupBlock',
  baseType: '_component',
  displayName: 'NBC Step Group Block',
  description: 'Ordered sequence of numbered instructions.',
  properties: {
    groupHeading: {
      type: 'string',
      displayName: 'Group Heading',
      isRequired: false,
      isLocalized: true,
      indexingType: 'searchable',
      sortOrder: 10,
    },
    layoutStyle: {
      type: 'string',
      format: 'selectOne',
      displayName: 'Layout Style',
      description: 'Choose the display style.',
      isRequired: true,
      isLocalized: false,
      indexingType: 'queryable',
      sortOrder: 20,
      enum: [
        { value: 'numbered_list', displayName: 'Numbered List' },
        { value: 'tabbed_subviews', displayName: 'Tabbed Subviews' },
      ],
    },
    stepsJson: {
      type: 'json',
      displayName: 'Legacy Steps JSON (deprecated — use Steps)',
      description:
        'Deprecated. Do not edit. Retained temporarily for migration; will be removed once all content uses the Steps field.',
      isRequired: false,
      isLocalized: true,
      sortOrder: 30,
    },
    steps: {
      type: 'array',
      displayName: 'Steps',
      description:
        'Add one NBC Instruction Step per step. Steps are numbered automatically in the order listed here — drag to reorder.',
      isRequired: false,
      isLocalized: true,
      maxItems: 15,
      sortOrder: 40,
      items: {
        type: 'content',
        allowedTypes: [NbcInstructionStepContentType],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NbcStepGroupBlockContentType> };

/**
 * Renders as a numbered `<ol>` for `layoutStyle: 'numbered_list'`, or as a
 * sequence of subsections (no numbering) for `layoutStyle: 'tabbed_subviews'`.
 *
 * `steps` items are delivered fully expanded with their own `__typename` by
 * Graph (same as NbcHelpArticle's `mainContent`/`faqContent`), so each one
 * dispatches straight through `OptimizelyComponent` against the registry in
 * cms/registry.ts. Falls back to the deprecated `stepsJson` blob for content
 * not yet migrated to `steps`.
 *
 * A step can itself be a genuinely shared/reused `NbcInstructionStep` (Graph
 * resolves a `content`-type array item like a `contentReference` — whatever's
 * linked to the parent's current version, with no draft-awareness of its
 * own), so `steps` is run through `withLatestDrafts()` (cms/expandRefs.ts) to
 * swap in each step's current draft in edit-mode preview when one exists —
 * same treatment as NbcHelpArticle's `mainContent`/`faqContent`.
 */
export default async function NbcStepGroupBlock({ content }: Props) {
  const steps = await withLatestDrafts(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (content.steps ?? []).filter((step) => !!(step as any)?.__typename),
    previewContextOf(content),
  );
  const legacySteps = steps.length === 0 ? ((content.stepsJson ?? []) as InstructionItem[]) : [];

  if (content.layoutStyle === 'tabbed_subviews') {
    return (
      <>
        {steps.length > 0
          ? steps.map((step, index) => (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              <div key={(step as any).key ?? index}>
                <OptimizelyComponent content={step} />
              </div>
            ))
          : legacySteps.map((step) => (
              <div key={step.stepNumber}>
                {step.stepTitle && <h3 className="mt-8 text-xl font-bold">{step.stepTitle}</h3>}
                <p
                  className="mt-3 text-[15px] leading-relaxed text-black/80"
                  dangerouslySetInnerHTML={{ __html: step.stepBody }}
                />
              </div>
            ))}
      </>
    );
  }

  return (
    <>
      {content.groupHeading && <h3 className="mt-8 text-xl font-bold">{content.groupHeading}</h3>}
      <ol className="mt-6 list-decimal space-y-3 pl-5 text-[15px] leading-relaxed text-black/80 marker:font-bold marker:text-black">
        {steps.length > 0
          ? steps.map((step, index) => (
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              <li key={(step as any).key ?? index}>
                <OptimizelyComponent content={step} />
              </li>
            ))
          : legacySteps.map((step) => (
              <li key={step.stepNumber} dangerouslySetInnerHTML={{ __html: step.stepBody }} />
            ))}
      </ol>
    </>
  );
}
