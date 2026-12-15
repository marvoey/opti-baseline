import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { blockWidth, widthClass } from './blockWidth';
import { HEADING, TONES, buttonClass, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Call-to-Action Band — a bold, centred band with a heading, an optional line of
 * text and up to two buttons. Covers "30+ capabilities. One platform. One price." and the
 * closing "Get started today for free" band; only the Background differs between them.
 *
 * The one-line text field is called `Text` (a plain string), not `Body`: other blocks use
 * `Body` for rich text, and one field name with two different types can break a Graph query
 * that fetches several block types at once.
 */
export const NerCtaBandContentType = contentType({
  key: 'NerCtaBand',
  baseType: '_component',
  displayName: '[NER] Call-to-Action Band',
  description: 'Bold centred band with a heading, optional text and up to two buttons.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'The call to action, e.g. "Get started today for free".',
      isLocalized: true,
      sortOrder: 10,
    },
    Text: {
      type: 'string',
      displayName: 'Text',
      description: 'Optional sentence under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    PrimaryButton: {
      type: 'link',
      displayName: 'Main button',
      description: 'Main button. The link text is the button label. Leave empty to hide it.',
      isLocalized: true,
      sortOrder: 30,
    },
    SecondaryButton: {
      type: 'link',
      displayName: 'Second button',
      description: 'Optional outlined button next to the main one.',
      isLocalized: true,
      sortOrder: 40,
    },
  },
});

type Props = { content: ContentProps<typeof NerCtaBandContentType> };

export default function NerCtaBand({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const tone = toneOf(content.Background, 'brand');
  const t = TONES[tone];
  const primary = readLink(content.PrimaryButton);
  const secondary = readLink(content.SecondaryButton);

  return (
    <section {...pa(block)} className={`w-full ${t.section} px-4 py-16 sm:px-6 lg:py-20`}>
      <div className={`mx-auto w-full text-center ${widthClass(content.BlockWidth)}`}>
        {content.Heading ? (
          <h2 {...pa('Heading')} className={`mx-auto max-w-4xl ${HEADING}`}>
            {content.Heading}
          </h2>
        ) : null}
        {content.Text ? (
          <p {...pa('Text')} className={`mx-auto mt-4 max-w-2xl text-lg leading-relaxed ${t.muted}`}>
            {content.Text}
          </p>
        ) : null}
        {primary || secondary ? (
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:justify-center">
            {primary ? (
              <a
                {...pa('PrimaryButton')}
                href={primary.href}
                target={primary.target}
                rel={primary.rel}
                title={primary.title}
                className={buttonClass(tone, 'primary')}
              >
                {primary.text}
              </a>
            ) : null}
            {secondary ? (
              <a
                {...pa('SecondaryButton')}
                href={secondary.href}
                target={secondary.target}
                rel={secondary.rel}
                title={secondary.title}
                className={buttonClass(tone, 'secondary')}
              >
                {secondary.text}
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}
