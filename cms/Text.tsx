import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

export const TextContentType = contentType({
  key: 'Text',
  baseType: '_component',
  displayName: 'Text',
  description: 'Adds plain text content to your page.',
  compositionBehaviors: ['elementEnabled'],
  properties: {
    Content: {
      type: 'richText',
      displayName: 'Content',
      isLocalized: true,
      isRequired: false,
      indexingType: 'searchable',
    },
  },
});

type Props = { content: ContentProps<typeof TextContentType> };

export default function Text({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  return (
    <div {...pa(block)} className="w-full px-6 py-4">
      <div {...pa('Content')} className="prose mx-auto">
        <RichTextRenderer content={content.Content?.json} />
      </div>
    </div>
  );
}
