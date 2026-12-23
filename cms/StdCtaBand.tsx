import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { blockWidth } from './blockWidth';
import { CtaLink, SectionShell } from './stdParts';
import {
  accentText,
  alignOf,
  alignSetting,
  backgroundOf,
  backgroundSetting,
  hasLink,
  isDark,
  mutedText,
  type StdSettings,
} from './stdShared';

/**
 * StdCtaBand: a short band that asks for one action. Heading, supporting text, up to two buttons.
 *
 * Built from what 11 of the 12 demos on this base each made for themselves (a "CTA banner", "promo band", "CTA
 * band"): a heading, a line of text and one or two links. Same fields in every demo; the look comes from the
 * StdCtaBandStyles display template. Fields are only ever added, never renamed or removed.
 */
export const StdCtaBandContentType = contentType({
  key: 'StdCtaBand',
  baseType: '_component',
  displayName: '[STD] Call-to-action band',
  description: 'A short band that asks for one action: heading, supporting text and up to two buttons.',
  compositionBehaviors: ['elementEnabled', 'sectionEnabled'],
  // Explicit on purpose (see RichText.tsx): CLI v3 otherwise defaults a `_component` to mayContainTypes ['*'].
  mayContainTypes: [],
  properties: {
    ...blockWidth(),
    Eyebrow: {
      type: 'string',
      displayName: 'Eyebrow',
      description: 'Short label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'What the band asks for, in a few words.',
      isLocalized: true,
      sortOrder: 20,
    },
    Body: {
      type: 'string',
      displayName: 'Supporting text',
      description: 'One or two sentences under the heading.',
      isLocalized: true,
      sortOrder: 30,
    },
    PrimaryCta: {
      type: 'link',
      displayName: 'Primary button',
      description: 'The main action.',
      isLocalized: true,
      sortOrder: 40,
    },
    SecondaryCta: {
      type: 'link',
      displayName: 'Secondary button',
      description: 'Optional second action.',
      isLocalized: true,
      sortOrder: 50,
    },
  },
});

/** Style choices editors see in Visual Builder. Setting names are shared across the Std library: keep them. */
export const StdCtaBandStyles = displayTemplate({
  key: 'StdCtaBandStyles',
  displayName: '[STD] CTA band style',
  contentType: 'StdCtaBand',
  isDefault: true,
  settings: {
    // A call to action stands out: Brand is this block's default background.
    ...backgroundSetting(10, 'brand'),
    ...alignSetting(20, 'center'),
  },
});

type Props = {
  content: ContentProps<typeof StdCtaBandContentType>;
  displaySettings?: StdSettings;
};

export default function StdCtaBand({ content, displaySettings }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  const background = backgroundOf(displaySettings, 'brand');
  const onDark = isDark(background);
  const centered = alignOf(displaySettings, 'center') === 'center';

  const hasCta = hasLink(content.PrimaryCta) || hasLink(content.SecondaryCta);

  const text = (
    <div className={centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {content.Eyebrow ? (
        <p {...pa('Eyebrow')} className={`std-eyebrow text-sm font-semibold uppercase tracking-wider ${accentText(onDark)}`}>
          {content.Eyebrow}
        </p>
      ) : null}
      {content.Heading ? (
        <h2 {...pa('Heading')} className="std-heading mt-2 font-display text-3xl leading-tight md:text-4xl">
          {content.Heading}
        </h2>
      ) : null}
      {content.Body ? (
        <p {...pa('Body')} className={`std-intro mt-4 text-lg ${mutedText(onDark)}`}>
          {content.Body}
        </p>
      ) : null}
    </div>
  );

  const buttons = hasCta ? (
    <div className={`flex flex-wrap gap-3 ${centered ? 'mt-8 justify-center' : 'md:justify-end'}`}>
      <CtaLink link={content.PrimaryCta} primary onDark={onDark} edit={pa('PrimaryCta')} />
      <CtaLink link={content.SecondaryCta} primary={false} onDark={onDark} edit={pa('SecondaryCta')} />
    </div>
  ) : null;

  return (
    <SectionShell edit={pa(block)} background={background} width={content.BlockWidth}>
      {centered ? (
        <>
          {text}
          {buttons}
        </>
      ) : (
        <div className={`grid items-center gap-8 ${buttons ? 'md:grid-cols-[1fr_auto]' : ''}`}>
          {text}
          {buttons}
        </div>
      )}
    </SectionShell>
  );
}
