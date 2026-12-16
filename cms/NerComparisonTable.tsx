import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { blockWidth, widthClass } from './blockWidth';
import { EYEBROW, HEADING, SECTION_SPACING, TONES, buttonClass, readLink, toneField, toneOf } from './nerShared';

/**
 * [NER] Comparison Table — the "Compare to suit your scale." table on the pricing page:
 * column headings across the top, then rows with a label and one cell per column. A row can be a
 * group heading that spans the table. Each row is its own small content item ([NER] Table Row).
 *
 * On phones the table scrolls sideways and the first column stays readable.
 *
 * Section only: the CMS rejects a list property (`Rows`) on an elementEnabled type.
 */

export const NerTableRowContentType = contentType({
  key: 'NerTableRow',
  baseType: '_component',
  displayName: '[NER] Table Row',
  description: 'One row in a [NER] Comparison Table: a label and one cell per column, or a group heading.',
  properties: {
    RowLabel: {
      type: 'string',
      displayName: 'Row label',
      description: 'Text in the first column, e.g. "Core users".',
      isLocalized: true,
      sortOrder: 10,
    },
    Cells: {
      type: 'array',
      displayName: 'Cells',
      description: 'One value per column after the label, in the same order as the column headings.',
      isLocalized: true,
      sortOrder: 20,
      items: { type: 'string' },
    },
    IsGroupHeading: {
      type: 'boolean',
      displayName: 'Group heading',
      description: 'Show this row as a heading across the whole table (cells are ignored).',
      sortOrder: 30,
    },
  },
});

/** Rows are drawn by the table itself (they need the column count), so this only renders in preview. */
type RowProps = { content: ContentProps<typeof NerTableRowContentType> };
export function NerTableRow({ content }: RowProps) {
  return (
    <div className="text-sm">
      <strong>{content.RowLabel}</strong> {(content.Cells ?? []).join(' · ')}
    </div>
  );
}

export const NerComparisonTableContentType = contentType({
  key: 'NerComparisonTable',
  baseType: '_component',
  displayName: '[NER] Comparison Table',
  description: 'A table that compares plans or options: column headings, then rows of values.',
  // Section only: the CMS rejects the `Rows` list on an elementEnabled type.
  compositionBehaviors: ['sectionEnabled'],
  properties: {
    ...blockWidth(),
    ...toneField(),
    Eyebrow: {
      type: 'string',
      displayName: 'Label',
      description: 'Optional small all-caps label above the heading.',
      isLocalized: true,
      sortOrder: 10,
    },
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Heading above the table.',
      isLocalized: true,
      sortOrder: 20,
    },
    Intro: {
      type: 'string',
      displayName: 'Intro',
      description: 'Optional sentence under the heading.',
      isLocalized: true,
      sortOrder: 30,
    },
    ColumnHeadings: {
      type: 'array',
      displayName: 'Column headings',
      description: 'Headings across the top. The first one is for the label column (it can be empty).',
      isLocalized: true,
      sortOrder: 40,
      items: { type: 'string' },
    },
    Rows: {
      type: 'array',
      displayName: 'Rows',
      description: 'The rows, in order.',
      isLocalized: true,
      sortOrder: 50,
      items: {
        type: 'content',
        allowedTypes: [NerTableRowContentType],
        restrictedTypes: [],
      },
    },
    Button: {
      type: 'link',
      displayName: 'Button',
      description: 'Optional button under the table.',
      isLocalized: true,
      sortOrder: 60,
    },
  },
});

type Row = { RowLabel?: string | null; Cells?: (string | null)[] | null; IsGroupHeading?: boolean | null };
type Props = { content: ContentProps<typeof NerComparisonTableContentType> };

export default function NerComparisonTable({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const tone = toneOf(content.Background, 'white');
  const t = TONES[tone];
  const headings = (content.ColumnHeadings ?? []).map((h) => h ?? '');
  const rows = (content.Rows ?? []) as Row[];
  const valueColumns = Math.max(headings.length - 1, ...rows.map((r) => r.Cells?.length ?? 0), 1);
  const button = readLink(content.Button);
  const line = tone === 'dark' ? 'border-white/15' : 'border-blue-950/15';

  return (
    <section {...pa(block)} className={`w-full ${t.section} ${SECTION_SPACING}`}>
      <div className={`mx-auto w-full ${widthClass(content.BlockWidth)}`}>
        {content.Eyebrow || content.Heading || content.Intro ? (
          <div className="mx-auto mb-10 max-w-3xl text-center lg:mb-14">
            {content.Eyebrow ? (
              <p {...pa('Eyebrow')} className={`${EYEBROW} ${t.eyebrow} mb-4`}>
                {content.Eyebrow}
              </p>
            ) : null}
            {content.Heading ? (
              <h2 {...pa('Heading')} className={HEADING}>
                {content.Heading}
              </h2>
            ) : null}
            {content.Intro ? (
              <p {...pa('Intro')} className={`mt-4 text-lg leading-relaxed ${t.muted}`}>
                {content.Intro}
              </p>
            ) : null}
          </div>
        ) : null}
        <div {...pa('Rows')} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <table className="w-full min-w-[40rem] border-collapse text-left text-sm sm:text-base">
            {headings.length ? (
              <thead {...pa('ColumnHeadings')}>
                <tr className={`border-b-2 ${line}`}>
                  {Array.from({ length: valueColumns + 1 }, (_, i) => (
                    <th key={i} scope="col" className="px-3 py-4 align-bottom font-semibold">
                      {headings[i] ?? ''}
                    </th>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {rows.map((row, i) =>
                row.IsGroupHeading ? (
                  <tr key={i} className={`border-b ${line}`}>
                    <th colSpan={valueColumns + 1} scope="colgroup" className={`px-3 pb-3 pt-8 ${EYEBROW} ${t.eyebrow}`}>
                      {row.RowLabel}
                    </th>
                  </tr>
                ) : (
                  <tr key={i} className={`border-b ${line}`}>
                    <th scope="row" className="px-3 py-4 align-top font-medium">
                      {row.RowLabel}
                    </th>
                    {Array.from({ length: valueColumns }, (_, c) => (
                      <td key={c} className={`px-3 py-4 align-top ${t.muted}`}>
                        {row.Cells?.[c] ?? ''}
                      </td>
                    ))}
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
        {button ? (
          <div className="mt-10 flex justify-center">
            <a
              {...pa('Button')}
              href={button.href}
              target={button.target}
              rel={button.rel}
              title={button.title}
              className={buttonClass(tone, 'primary')}
            >
              {button.text}
            </a>
          </div>
        ) : null}
      </div>
    </section>
  );
}
