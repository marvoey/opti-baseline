import {
  config,
  initContentTypeRegistry,
  initDisplayTemplateRegistry,
  BlankExperienceContentType,
  BlankSectionContentType,
} from '@optimizely/cms-sdk';
import { initReactComponentRegistry } from '@optimizely/cms-sdk/react/server';
import { requireEnv } from '@/lib/env';
import { TextContentType } from './Text';
import TextComponent from './Text';
import BlankExperienceComponent from './BlankExperience';
import BlankSectionComponent from './BlankSection';

const env = requireEnv();

config({
  apiKey: env.OPTIMIZELY_GRAPH_SINGLE_KEY,
  graphUrl: env.OPTIMIZELY_GRAPH_GATEWAY,
});

export const registeredContentTypes = [
  BlankExperienceContentType,
  BlankSectionContentType,
  TextContentType,
];

initContentTypeRegistry(registeredContentTypes);

initDisplayTemplateRegistry([]);

initReactComponentRegistry({
  resolver: {
    BlankExperience: BlankExperienceComponent,
    BlankSection: BlankSectionComponent,
    Text: TextComponent,
  },
});
