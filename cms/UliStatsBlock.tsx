import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { StatIconGlyph } from '../app/_components/UliIcons';

/** [ULI] Stat Item: one stat card (icon, big number, label). */
export const UliStatItemContentType = contentType({
  key: 'UliStatItem',
  baseType: '_component',
  displayName: '[ULI] Stat Item',
  description: 'One stat card: an icon, a big number and a small label.',
  properties: {
    Icon: {
      type: 'string',
      displayName: 'Icon',
      description: 'Line icon shown at the top of the card.',
      enum: [
        { value: 'people', displayName: 'People' },
        { value: 'flag', displayName: 'Flag' },
        { value: 'globe', displayName: 'Globe' },
        { value: 'skyline', displayName: 'Skyline' },
      ],
      sortOrder: 10,
    },
    Value: {
      type: 'string',
      displayName: 'Value',
      description: 'The big number or figure, for example 45K+.',
      isLocalized: true,
      sortOrder: 20,
    },
    Label: {
      type: 'string',
      displayName: 'Label',
      description: 'Small label under the figure.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

/** [ULI] Stat Cards: a row of pale-green stat cards. */
export const UliStatsBlockContentType = contentType({
  key: 'UliStatsBlock',
  baseType: '_component',
  displayName: '[ULI] Stat Cards',
  description: 'Row of pale-green stat cards, each with an icon, a number and a label.',
  // Array of components, so sectionEnabled only.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Stats: {
      type: 'array',
      displayName: 'Stats',
      description: 'The stat cards, left to right.',
      items: { type: 'component', contentType: UliStatItemContentType },
      sortOrder: 10,
    },
  },
});

type Props = { content: ContentProps<typeof UliStatsBlockContentType> };

export default function UliStats({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;

  return (
    <section {...pa(block)} className="px-4 pb-10 lg:pb-12">
      <ul {...pa('Stats')} className="mx-auto grid max-w-6xl grid-cols-2 gap-x-2 gap-y-6 lg:grid-cols-4 lg:gap-x-4">
        {(content.Stats ?? []).map((stat, i) => (
          <li key={`${stat.Label}-${i}`} className="flex flex-col">
            <span aria-hidden="true" className="mb-[-4px] block text-center">
              <StatIconGlyph name={stat.Icon} className="mx-auto size-[72px] shrink-0 text-blue-800 lg:size-20" />
            </span>
            <div className="flex grow flex-col items-center justify-between border-t-[2.5px] border-blue-800 bg-blue-50 px-3 py-6 text-center lg:py-5">
              <p aria-label={`${stat.Value ?? ''} ${stat.Label ?? ''}`.trim()}>
                <span aria-hidden="true" className="uli-type-lg block text-uli-charcoal">
                  {stat.Value}
                </span>
                <span aria-hidden="true" className="uli-type-xs mt-2 block text-uli-slate">
                  {stat.Label}
                </span>
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
