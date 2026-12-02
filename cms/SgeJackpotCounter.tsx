import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { sgeBackground, sgeTone } from './sgeUi';

/**
 * [SGE] Jackpot Counter: the payout total shown digit by digit in rounded tiles, with a
 * heading, a line under it and a footnote. Section block. The amount is a plain field,
 * so an editor (or a test) can change it without touching code.
 */
export const SgeJackpotCounterContentType = contentType({
  key: 'SgeJackpotCounter',
  baseType: '_component',
  displayName: '[SGE] Jackpot Counter',
  description: 'A big payout amount in digit tiles, with a heading, a line of text and a footnote.',
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Title under the amount, for example 2026 Jackpot Payout.',
      isLocalized: true,
      sortOrder: 10,
    },
    Subheading: {
      type: 'string',
      displayName: 'Subheading',
      description: 'A line under the heading.',
      isLocalized: true,
      sortOrder: 20,
    },
    CurrencySymbol: {
      type: 'string',
      displayName: 'Currency symbol',
      description: 'Shown in its own tile before the amount, for example $. Leave empty for none.',
      sortOrder: 30,
    },
    Amount: {
      type: 'string',
      displayName: 'Amount',
      description: 'Digits only, for example 10706234. Commas are added for you.',
      sortOrder: 40,
    },
    Footnote: {
      type: 'string',
      displayName: 'Footnote',
      description: 'Small print under the counter, for example the date range.',
      isLocalized: true,
      sortOrder: 50,
    },
    ...sgeBackground(60, 'charcoal'),
  },
});

type Props = { content: ContentProps<typeof SgeJackpotCounterContentType> };

type Tile = { char: string; kind: 'symbol' | 'digit' | 'comma' };

/** One tile per digit, a plain comma after every group of three, and the symbol first. */
function buildTiles(amount: string | null | undefined, symbol: string | null | undefined): Tile[] {
  const digits = (amount ?? '').replace(/\D/g, '').split('');
  const tiles: Tile[] = [];
  const mark = symbol?.trim();
  if (mark) tiles.push({ char: mark, kind: 'symbol' });
  digits.forEach((digit, i) => {
    tiles.push({ char: digit, kind: 'digit' });
    const remaining = digits.length - 1 - i;
    if (remaining > 0 && remaining % 3 === 0) tiles.push({ char: ',', kind: 'comma' });
  });
  return tiles;
}

export default function SgeJackpotCounter({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = sgeTone(content.Background, 'charcoal');
  const tiles = buildTiles(content.Amount, content.CurrencySymbol);
  const spoken = tiles.map((tile) => tile.char).join('');

  return (
    <section {...pa(block)} className={`w-full px-4 py-12 md:px-6 md:py-16 ${tone.section}`}>
      <div className="mx-auto max-w-6xl text-center">
        {tiles.length > 0 ? (
          <div
            {...pa('Amount')}
            role="img"
            aria-label={spoken}
            className="flex flex-wrap items-end justify-center gap-1 sm:gap-2"
          >
            {tiles.map((tile, i) =>
              tile.kind === 'comma' ? (
                <span key={i} aria-hidden="true" className="pb-1 font-display text-3xl sm:text-5xl md:text-6xl">
                  {tile.char}
                </span>
              ) : (
                <span
                  key={i}
                  aria-hidden="true"
                  className={`inline-flex h-12 w-7 items-center justify-center rounded-lg font-display text-3xl tabular-nums sm:h-20 sm:w-12 sm:rounded-2xl sm:text-5xl md:h-28 md:w-[4.5rem] md:rounded-[30px] md:text-7xl ${tone.accent}`}
                >
                  {tile.char}
                </span>
              ),
            )}
          </div>
        ) : null}
        {content.Heading ? (
          <h2 {...pa('Heading')} className="mt-8 text-4xl md:text-5xl">
            {content.Heading}
          </h2>
        ) : null}
        {content.Subheading ? (
          <p {...pa('Subheading')} className="mt-3 text-xl font-medium md:text-2xl">
            {content.Subheading}
          </p>
        ) : null}
        {content.Footnote ? (
          <p {...pa('Footnote')} className={`mt-4 text-sm ${tone.muted}`}>
            {content.Footnote}
          </p>
        ) : null}
      </div>
    </section>
  );
}
