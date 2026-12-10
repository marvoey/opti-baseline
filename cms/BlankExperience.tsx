import { BlankExperienceContentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComposition, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { ComponentWrapper } from './wrappers';

type Props = { content: ContentProps<typeof BlankExperienceContentType> };

export default function BlankExperience({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  return (
    <main {...pa(content)}>
      <OptimizelyComposition nodes={content.composition?.nodes ?? []} ComponentWrapper={ComponentWrapper} />
    </main>
  );
}
