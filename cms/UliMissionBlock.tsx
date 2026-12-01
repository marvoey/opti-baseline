import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

/** [ULI] Mission Statement: one large, thin mission statement in a wide band (Home and About). */
export const UliMissionBlockContentType = contentType({
  key: 'UliMissionBlock',
  baseType: '_component',
  displayName: '[ULI] Mission Statement',
  description: 'Wide band with one large, thin mission statement.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    Statement: {
      type: 'string',
      displayName: 'Statement',
      description: 'The mission statement, rendered as an H2.',
      isLocalized: true,
      sortOrder: 10,
    },
  },
});

type Props = { content: ContentProps<typeof UliMissionBlockContentType> };

export default function UliMission({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  return (
    <section {...pa(block)} className="px-4 pb-8 pt-12 lg:pb-10 lg:pt-16">
      <h2 {...pa('Statement')} className="uli-type-md mx-auto max-w-5xl text-center text-uli-slate">
        {content.Statement}
      </h2>
    </section>
  );
}
