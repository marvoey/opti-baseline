import { contentType, displayTemplate, type ContentProps } from '@optimizely/cms-sdk';
import type { StructureContainerProps } from '@optimizely/cms-sdk/react/server';
import { OptimizelyGridSection, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ComponentWrapper } from './wrappers';

export const BlankSectionContentType = contentType({
  key: 'BlankSection',
  baseType: '_section',
  displayName: 'Blank Section',
  properties: {
    Override: {
      type: 'string',
      displayName: 'Class Override',
      description: 'Advanced: a raw class string. When set, replaces the Background/Padding/Width settings entirely for this section.',
    },
  },
});

export const BlankSectionDisplayTemplate = displayTemplate({
  key: 'BlankSectionDefault',
  isDefault: true,
  displayName: 'Blank Section',
  contentType: 'BlankSection',
  settings: {
    background: {
      displayName: 'Background',
      editor: 'select' as const,
      sortOrder: 0,
      choices: {
        white: { displayName: 'White', sortOrder: 0 },
        muted: { displayName: 'Muted', sortOrder: 1 },
        dark: { displayName: 'Dark', sortOrder: 2 },
      },
    },
    padding: {
      displayName: 'Padding',
      editor: 'select' as const,
      sortOrder: 1,
      choices: {
        sm: { displayName: 'Small', sortOrder: 0 },
        md: { displayName: 'Medium', sortOrder: 1 },
        lg: { displayName: 'Large', sortOrder: 2 },
      },
    },
    width: {
      displayName: 'Width',
      editor: 'select' as const,
      sortOrder: 2,
      choices: {
        full: { displayName: 'Full', sortOrder: 0 },
        contained: { displayName: 'Contained', sortOrder: 1 },
      },
    },
  },
});

const BACKGROUND_CLASSES: Record<string, string> = {
  white: 'bg-white',
  muted: 'bg-gray-50',
  dark: 'bg-gray-900 text-white',
};

const PADDING_CLASSES: Record<string, string> = {
  sm: 'py-4',
  md: 'py-8',
  lg: 'py-16',
};

const WIDTH_CLASSES: Record<string, string> = {
  full: 'w-full',
  contained: 'w-full max-w-6xl mx-auto px-6',
};

type Props = {
  content: ContentProps<typeof BlankSectionContentType>;
  displaySettings?: ContentProps<typeof BlankSectionDisplayTemplate>;
};

export default function BlankSection({ content, displaySettings }: Props) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { pa } = getPreviewUtils(content as any);
  const nodes = content.nodes ?? [];

  const override = content.Override?.trim();
  let sectionClassName: string;
  if (override) {
    sectionClassName = override;
  } else {
    const backgroundClass = (displaySettings?.background && BACKGROUND_CLASSES[displaySettings.background]) ?? BACKGROUND_CLASSES.white;
    const paddingClass = (displaySettings?.padding && PADDING_CLASSES[displaySettings.padding]) ?? PADDING_CLASSES.md;
    const widthClass = (displaySettings?.width && WIDTH_CLASSES[displaySettings.width]) ?? WIDTH_CLASSES.full;
    sectionClassName = `${widthClass} ${backgroundClass} ${paddingClass}`;
  }

  function SectionRow({ node, children }: StructureContainerProps) {
    const hasColumns = (node.nodes?.length ?? 0) > 0;
    return (
      <div {...pa(node)} className="flex gap-4 w-full">
        {hasColumns ? children : (
          <div className="flex-1 border border-dashed border-gray-300 rounded p-4 text-center">
            <p className="text-sm font-medium text-gray-500">This row has no columns yet</p>
            <p className="mt-1 text-sm text-gray-400">
              Split this row into columns to place content side by side, then drop elements like Rich Text into a column.
            </p>
          </div>
        )}
      </div>
    );
  }

  function SectionColumn({ node, children }: StructureContainerProps) {
    const hasComponents = (node.nodes?.length ?? 0) > 0;
    return (
      <div {...pa(node)} className="flex-1">
        {hasComponents ? children : (
          <div className="border border-dashed border-gray-300 rounded p-4 text-center">
            <p className="text-sm font-medium text-gray-500">This column has no content yet</p>
            <p className="mt-1 text-sm text-gray-400">
              Add an element, such as Rich Text, to fill this column.
            </p>
          </div>
        )}
      </div>
    );
  }

  if (nodes.length === 0) {
    return (
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      <section {...pa(content as any)} className={`${sectionClassName} border border-dashed border-gray-300 rounded-lg text-center`}>
        <p className="text-sm font-medium text-gray-500">This section has no rows yet</p>
        <p className="mt-1 text-sm text-gray-400">
          Add a row to start filling this section, then split it into columns.
        </p>
        <dl className="mt-6 grid gap-4 text-left sm:grid-cols-2 max-w-lg mx-auto">
          <div>
            <dt className="text-sm font-medium text-gray-500">Row</dt>
            <dd className="mt-1 text-sm text-gray-400">
              A horizontal strip within the section. Add multiple rows to stack content vertically.
            </dd>
          </div>
          <div>
            <dt className="text-sm font-medium text-gray-500">Column</dt>
            <dd className="mt-1 text-sm text-gray-400">
              Splits a row into side-by-side slots. Once a row has columns, drop elements like Rich Text into them.
            </dd>
          </div>
        </dl>
      </section>
    );
  }

  return (
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    <section {...pa(content as any)} className={sectionClassName}>
      <OptimizelyGridSection
        nodes={nodes}
        row={SectionRow}
        column={SectionColumn}
        ComponentWrapper={ComponentWrapper}
      />
    </section>
  );
}
