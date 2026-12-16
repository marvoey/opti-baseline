import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import KhoStateMapClient, { type KhoMapStateItem } from '../app/_components/KhoStateMapClient';
import { H2_CLASS, KHO_BACKGROUND_ENUM, bgClass, isDark, linkHref, type KhoLink } from './khoShared';

/** One state where K. Hovnanian builds. Shared content, created by scripts/specs/kho-states.json. */
export const KhoMapStateContentType = contentType({
  key: 'KhoMapState',
  baseType: '_component',
  displayName: '[KHO] Map State',
  description: 'One state where K. Hovnanian builds, with the link its map shape and select option lead to.',
  mayContainTypes: [],
  properties: {
    Name: { type: 'string', displayName: 'Name', description: 'State name (for example Texas), used for the select option and the map tile.', isLocalized: true, sortOrder: 10 },
    Link: { type: 'link', displayName: 'Link', description: 'Where the state leads. Use # until the state pages exist.', isLocalized: true, sortOrder: 20 },
  },
});

export const KhoStateMapBlockContentType = contentType({
  key: 'KhoStateMapBlock',
  baseType: '_component',
  displayName: '[KHO] State Map',
  description: 'Interactive US map with a prompt, an Available states select and a Select a State button, driven by shared map states.',
  // A block with an array property (States) must be sectionEnabled only: the CMS rejects elementEnabled.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: { type: 'string', displayName: 'Heading', description: 'Prompt above the map, rendered as h2.', isLocalized: true, sortOrder: 10 },
    SelectLabel: { type: 'string', displayName: 'Select label', description: 'Label and first option of the state select.', isLocalized: true, sortOrder: 20 },
    ButtonLabel: { type: 'string', displayName: 'Button label', description: 'Text of the button next to the select.', isLocalized: true, sortOrder: 30 },
    States: {
      type: 'array',
      displayName: 'States',
      description: 'Shared map states that are filled on the map and listed in the select.',
      sortOrder: 40,
      items: { type: 'content', allowedTypes: [KhoMapStateContentType] },
    },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour behind the map. Default: White.', sortOrder: 50, enum: KHO_BACKGROUND_ENUM },
  },
});

/** Graph inlines the referenced state's fields into the list. */
type InlinedState = { Name?: string | null; Link?: KhoLink };

type Props = { content: ContentProps<typeof KhoStateMapBlockContentType> };

export default function KhoStateMapBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background);
  const states: KhoMapStateItem[] = ((content.States ?? []) as unknown as InlinedState[])
    .filter((s): s is InlinedState & { Name: string } => !!s?.Name)
    .map((s) => ({ name: s.Name, href: linkHref(s.Link) ?? '#' }));

  return (
    <section {...pa(block)} className={`w-full px-6 py-16 md:py-20 ${bgClass(content.Background)}`}>
      <div className="container mx-auto">
        {content.Heading ? (
          <h2 {...pa('Heading')} className={`mb-10 text-center ${H2_CLASS} ${dark ? 'text-white' : 'text-blue-950'}`}>
            {content.Heading}
          </h2>
        ) : null}
        <div {...pa('States')}>
          <KhoStateMapClient
            states={states}
            selectLabel={content.SelectLabel || 'Available states'}
            buttonLabel={content.ButtonLabel || 'Select a State'}
            dark={dark}
          />
        </div>
      </div>
    </section>
  );
}
