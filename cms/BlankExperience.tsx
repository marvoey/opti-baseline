import { BlankExperienceContentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComposition } from '@optimizely/cms-sdk/react/server';
import { ComponentWrapper } from './wrappers';

type Props = { content: ContentProps<typeof BlankExperienceContentType> };

export default function BlankExperience({ content }: Props) {
  return (
    <main>
      <OptimizelyComposition nodes={content.composition?.nodes ?? []} ComponentWrapper={ComponentWrapper} />
    </main>
  );
}
