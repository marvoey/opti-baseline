import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { UliLinkItemContentType } from './UliLinkItem';
import { linkAttrs, linkText } from './uliHelpers';
import { ArrowRightIcon } from '../app/_components/UliIcons';

/**
 * [ULI] Link List Bar: light-gray bar with a small label, a white card of
 * inline links and an optional bold link at the far end (About: Financial Reports).
 */
export const UliLinkListBlockContentType = contentType({
  key: 'UliLinkListBlock',
  baseType: '_component',
  displayName: '[ULI] Link List Bar',
  description: 'Light-gray bar with a small label, a card of inline links and an optional link at the far end.',
  // Array of components, so sectionEnabled only.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Small uppercase label, for example Financial Reports.',
      isLocalized: true,
      sortOrder: 10,
    },
    Links: {
      type: 'array',
      displayName: 'Links',
      description: 'The inline links in the white card, for example report documents.',
      items: { type: 'component', contentType: UliLinkItemContentType },
      sortOrder: 20,
    },
    TrailingLink: {
      type: 'link',
      displayName: 'Trailing link',
      description: 'Optional bold green link with an arrow at the far right, for example Contact us.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

type Props = { content: ContentProps<typeof UliLinkListBlockContentType> };

export default function UliLinkList({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const trailing = linkAttrs(content.TrailingLink);
  const trailingLabel = linkText(content.TrailingLink);

  return (
    <section {...pa(block)} className="bg-uli-grey-light">
      <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-6 py-8 lg:flex-row lg:items-center lg:gap-10 lg:py-10">
        <h2
          {...pa('Heading')}
          className="text-xs font-bold uppercase tracking-[0.15em] text-uli-slate lg:rotate-180 lg:[writing-mode:vertical-rl]"
        >
          {content.Heading}
        </h2>
        <ul
          {...pa('Links')}
          className="flex flex-1 flex-col divide-y divide-uli-grey bg-white sm:flex-row sm:divide-x sm:divide-y-0"
        >
          {(content.Links ?? []).map((item, i) => {
            const attrs = linkAttrs(item.Link);
            return (
              <li key={`${attrs.href}-${i}`} className="flex-1 px-6 py-4 text-center">
                <a {...attrs} className="font-medium text-blue-800 hover:underline">
                  {linkText(item.Link, attrs.href)}
                </a>
              </li>
            );
          })}
        </ul>
        {trailingLabel ? (
          <a
            {...trailing}
            className="inline-flex items-center gap-2 font-bold text-blue-800 transition-colors hover:text-blue-700 lg:ml-auto"
          >
            {trailingLabel}
            <ArrowRightIcon className="size-4" />
          </a>
        ) : null}
      </div>
    </section>
  );
}
