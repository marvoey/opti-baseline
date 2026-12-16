import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { H2_CLASS, KHO_BACKGROUND_ENUM, bgClass, isDark, linkHref, type KhoLink } from './khoShared';

/** One state link followed by its city links (embedded in the directory). */
export const KhoCityGroupContentType = contentType({
  key: 'KhoCityGroup',
  baseType: '_component',
  displayName: '[KHO] City Group',
  description: 'One state link followed by the links to its city pages.',
  mayContainTypes: [],
  properties: {
    StateLink: { type: 'link', displayName: 'State link', description: 'Link text is the state name; the URL is the state page.', isLocalized: true, sortOrder: 10 },
    Cities: {
      type: 'array',
      displayName: 'City links',
      description: 'One link per city page, in display order.',
      isLocalized: true,
      sortOrder: 20,
      items: { type: 'link' },
    },
  },
});

export const KhoCityDirectoryBlockContentType = contentType({
  key: 'KhoCityDirectoryBlock',
  baseType: '_component',
  displayName: '[KHO] City Directory',
  description: 'A panel with a heading and a multi-column list of states, each followed by its city links.',
  // A block with an array property must be sectionEnabled only: the CMS rejects elementEnabled.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: { type: 'string', displayName: 'Heading', description: 'Section heading, rendered as h2.', isLocalized: true, sortOrder: 10 },
    Groups: {
      type: 'array',
      displayName: 'State groups',
      description: 'State groups in display order.',
      sortOrder: 20,
      items: { type: 'component', contentType: KhoCityGroupContentType },
    },
    Background: { type: 'string', displayName: 'Background', description: 'Panel colour. Default: Ice.', sortOrder: 30, enum: KHO_BACKGROUND_ENUM },
  },
});

type Props = { content: ContentProps<typeof KhoCityDirectoryBlockContentType> };

export default function KhoCityDirectoryBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background, 'ice');
  const linkCls = dark ? 'text-white/85 hover:text-white' : 'text-khov-ink hover:text-blue-800';

  return (
    <section {...pa(block)} className="w-full bg-white px-4 py-14 md:py-20">
      <div className={`container mx-auto px-6 py-10 md:px-10 ${bgClass(content.Background, 'ice')}`}>
        {content.Heading ? (
          <h2 {...pa('Heading')} className={`mb-8 ${H2_CLASS} ${dark ? 'text-white' : 'text-blue-950'}`}>
            {content.Heading}
          </h2>
        ) : null}
        <div {...pa('Groups')} className="columns-2 gap-8 md:columns-4 lg:columns-6">
          {(content.Groups ?? []).map((g, i) => {
            const stateHref = linkHref(g.StateLink as KhoLink);
            const cities = ((g.Cities ?? []) as KhoLink[]).filter((c) => c?.text);
            return (
              <div key={i} className="mb-6 break-inside-avoid">
                {g.StateLink?.text ? (
                  <p className="mb-2 font-semibold">
                    {stateHref ? (
                      <a href={stateHref} className={`${dark ? 'text-white' : 'text-blue-950'} hover:underline underline-offset-4`}>
                        {g.StateLink.text}
                      </a>
                    ) : (
                      g.StateLink.text
                    )}
                  </p>
                ) : null}
                <ul className="space-y-1.5 text-sm">
                  {cities.map((c, j) => (
                    <li key={j}>
                      {linkHref(c) ? (
                        <a href={linkHref(c) as string} className={`${linkCls} transition-colors`}>
                          {c?.text}
                        </a>
                      ) : (
                        <span className={linkCls}>{c?.text}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
