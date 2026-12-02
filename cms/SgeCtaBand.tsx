import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { SgeButtons, sgeBackground, sgeButtonsField, sgeTone } from './sgeUi';

/**
 * [SGE] Call-to-Action Band: a centred strip with a heading, one short paragraph and
 * optional buttons ("Jazzy's Place", "Start Playing!", a plain message band). Section block.
 */
export const SgeCtaBandContentType = contentType({
  key: 'SgeCtaBand',
  baseType: '_component',
  displayName: '[SGE] Call-to-Action Band',
  description: 'A centred strip with a heading, a short line of text and optional buttons.',
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'The strip title.',
      isLocalized: true,
      sortOrder: 10,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'One short paragraph under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    ...sgeButtonsField(30, 2),
    ...sgeBackground(40, 'mist'),
  },
});

type Props = { content: ContentProps<typeof SgeCtaBandContentType> };

export default function SgeCtaBand({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = sgeTone(content.Background, 'mist');

  return (
    <section {...pa(block)} className={`w-full px-4 py-12 md:px-6 md:py-16 ${tone.section}`}>
      <div className="mx-auto max-w-3xl text-center">
        {content.Heading ? (
          <h2 {...pa('Heading')} className="text-4xl md:text-5xl">
            {content.Heading}
          </h2>
        ) : null}
        {content.Text ? (
          <p {...pa('Text')} className="mt-4 text-lg md:text-xl">
            {content.Text}
          </p>
        ) : null}
        <div {...pa('Buttons')}>
          <SgeButtons
            links={content.Buttons}
            tone={content.Background}
            fallback="mist"
            className="mt-6 justify-center"
          />
        </div>
      </div>
    </section>
  );
}
