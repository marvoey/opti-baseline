import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { ctaHref } from './shared';

export const NbcInstructionStepContentType = contentType({
  key: 'NbcInstructionStep',
  baseType: '_component',
  displayName: 'NBC Instruction Step',
  description:
    'A single step within an instruction sequence. Used as a repeatable item inside NBC Step Group Block so authors fill in normal fields instead of writing JSON.',
  properties: {
    stepTitle: {
      type: 'string',
      displayName: 'Step Title',
      description: "Optional short title for the step, e.g. 'Open your account settings'.",
      isRequired: false,
      isLocalized: true,
      indexingType: 'searchable',
      maxLength: 120,
      sortOrder: 10,
    },
    stepBody: {
      type: 'richText',
      displayName: 'Step Instructions',
      description: 'What the customer should do in this step. Bold the exact UI labels they need to click.',
      isRequired: true,
      isLocalized: true,
      indexingType: 'searchable',
      sortOrder: 20,
    },
    ctaLink: {
      type: 'link',
      displayName: 'Step Link (optional)',
      description: 'Optional link for this step, e.g. a deep link to the account page. Pick a page or paste a URL.',
      isRequired: false,
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

type Props = { content: ContentProps<typeof NbcInstructionStepContentType> };

export default function NbcInstructionStep({ content }: Props) {
  const link = content.ctaLink;

  return (
    <>
      {content.stepTitle && <h3 className="mt-8 text-xl font-bold">{content.stepTitle}</h3>}
      <div className="mt-3 text-[15px] leading-relaxed text-black/80">
        <RichTextRenderer content={content.stepBody?.json} />
      </div>
      {link?.url?.default && (
        <a href={ctaHref(link)} className="mt-2 inline-block text-sm font-semibold text-[#0091D6] hover:underline">
          {link.text || 'Learn more'}
        </a>
      )}
    </>
  );
}
