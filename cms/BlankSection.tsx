import { BlankSectionContentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyGridSection, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

type Props = { content: ContentProps<typeof BlankSectionContentType> };

export default function BlankSection({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  return (
    <section {...pa(content)}>
      <OptimizelyGridSection nodes={content.nodes ?? []} />
    </section>
  );
}
