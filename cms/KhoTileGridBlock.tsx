import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { KHO_BACKGROUND_ENUM, bgClass, imageSrc, isDark } from './khoShared';

/** One tile inside the tile grid (embedded). */
export const KhoTileContentType = contentType({
  key: 'KhoTile',
  baseType: '_component',
  displayName: '[KHO] Tile',
  description: 'One tile with an optional title, text and photo, used inside the tile grid.',
  mayContainTypes: [],
  properties: {
    Title: { type: 'string', displayName: 'Title', description: 'Tile title (pillars, steps, or the look name on a palette photo). Renders as h3.', isLocalized: true, sortOrder: 10 },
    Text: { type: 'string', displayName: 'Text', description: 'Photo caption (photos), description (pillars) or note (steps).', isLocalized: true, sortOrder: 20 },
    Image: { type: 'contentReference', displayName: 'Image', description: 'Photo or illustration.', allowedTypes: ['_image'], sortOrder: 30 },
    ImageAlt: { type: 'string', displayName: 'Image alt text', description: 'Alt text of the photo or illustration.', isLocalized: true, sortOrder: 40 },
  },
});

export const KhoTileGridBlockContentType = contentType({
  key: 'KhoTileGridBlock',
  baseType: '_component',
  displayName: '[KHO] Tile Grid',
  description: 'A row or grid of tiles: captioned photos, text pillars, or a static step sequence.',
  // A block with an array property must be sectionEnabled only: the CMS rejects elementEnabled.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Variant: {
      type: 'string',
      displayName: 'Variant',
      description: 'Photo grid (2 columns; 4 tiles make a 2x2 grid), pillars (text columns) or steps (sequence with optional images). Default: Photo grid.',
      sortOrder: 10,
      enum: [
        { value: 'photos', displayName: 'Photo grid' },
        { value: 'pillars', displayName: 'Pillars' },
        { value: 'steps', displayName: 'Steps' },
      ],
    },
    Eyebrow: { type: 'string', displayName: 'Eyebrow', description: 'Optional small label above the tiles. Renders as the section h2.', isLocalized: true, sortOrder: 20 },
    Tiles: {
      type: 'array',
      displayName: 'Tiles',
      description: 'Tiles in display order.',
      sortOrder: 30,
      items: { type: 'component', contentType: KhoTileContentType },
    },
    Background: { type: 'string', displayName: 'Background', description: 'Band colour. Default: White.', sortOrder: 40, enum: KHO_BACKGROUND_ENUM },
  },
});

type Props = { content: ContentProps<typeof KhoTileGridBlockContentType> };

export default function KhoTileGridBlock({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const dark = isDark(content.Background);
  const variant = content.Variant === 'pillars' || content.Variant === 'steps' ? content.Variant : 'photos';
  const tiles = content.Tiles ?? [];
  const sub = dark ? 'text-white/80' : 'text-khov-graphite';
  const titleCls = `font-display text-2xl ${dark ? 'text-white' : 'text-blue-950'}`;

  const eyebrow = content.Eyebrow ? (
    <h2
      {...pa('Eyebrow')}
      className={`mb-10 text-center text-xs font-semibold uppercase tracking-[0.25em] ${dark ? 'text-white/70' : 'text-khov-graphite'}`}
    >
      {content.Eyebrow}
    </h2>
  ) : null;

  return (
    <section {...pa(block)} className={`w-full px-6 py-14 md:py-20 ${bgClass(content.Background)}`}>
      <div className="container mx-auto">
        {eyebrow}
        {variant === 'photos' ? (
          <div {...pa('Tiles')} className="mx-auto grid max-w-5xl gap-8 md:grid-cols-2">
            {tiles.map((t, i) => {
              const src = imageSrc(t.Image);
              return (
                <figure key={i}>
                  <div className="relative">
                    {src ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={src} alt={t.ImageAlt || t.Title || ''} className="h-auto w-full" loading="lazy" />
                    ) : (
                      <div className="aspect-square w-full bg-blue-100" />
                    )}
                    {t.Title ? (
                      <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/60 to-transparent px-5 pb-4 pt-10 text-white">
                        <span className="font-display text-2xl italic">looks.</span>
                        <span className="mx-2 opacity-70" aria-hidden="true">|</span>
                        <span className="text-sm font-semibold uppercase tracking-[0.25em]">{t.Title}</span>
                      </span>
                    ) : null}
                  </div>
                  {t.Text ? <figcaption className={`mt-4 text-base leading-relaxed ${sub}`}>{t.Text}</figcaption> : null}
                </figure>
              );
            })}
          </div>
        ) : null}

        {variant === 'pillars' ? (
          <div {...pa('Tiles')} className={`grid gap-10 ${tiles.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {tiles.map((t, i) => {
              const src = imageSrc(t.Image);
              return (
                <div key={i} className="text-center">
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={t.ImageAlt || ''} className="mx-auto mb-5 h-auto w-full max-w-sm" loading="lazy" />
                  ) : null}
                  {t.Title ? <h3 className={titleCls}>{t.Title}</h3> : null}
                  {t.Text ? <p className={`mx-auto mt-3 max-w-sm leading-relaxed ${sub}`}>{t.Text}</p> : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {variant === 'steps' ? (
          <ol {...pa('Tiles')} className={`grid gap-10 ${tiles.length >= 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
            {tiles.map((t, i) => {
              const src = imageSrc(t.Image);
              return (
                <li key={i} className="flex flex-col">
                  <span className={`mb-4 flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ${dark ? 'bg-white text-blue-950' : 'bg-blue-950 text-white'}`}>
                    {i + 1}
                  </span>
                  {src ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={src} alt={t.ImageAlt || ''} className="mb-5 h-auto w-full" loading="lazy" />
                  ) : null}
                  {t.Title ? <h3 className={titleCls}>{t.Title}</h3> : null}
                  {t.Text ? <p className={`mt-2 text-sm ${sub}`}>{t.Text}</p> : null}
                </li>
              );
            })}
          </ol>
        ) : null}
      </div>
    </section>
  );
}
