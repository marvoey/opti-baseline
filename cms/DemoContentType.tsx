import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

export const DemoContentTypeContentType = contentType({
  key: 'DemoContentType',
  baseType: '_component',
  displayName: 'Demo Content Type',
  description: 'Minimal demo component with a single string property.',
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    title: {
      type: 'string',
      displayName: 'Title',
      isRequired: false,
      isLocalized: true,
      indexingType: 'searchable',
      sortOrder: 10,
    },
  },
});

type Props = { content: ContentProps<typeof DemoContentTypeContentType> };

export default function DemoContentType({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  return (
    <div {...pa(block)} className="w-full px-6 py-6">
      <p {...pa('title')}>{content.title}</p>
    </div>
  );
}
