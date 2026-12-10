import type { TaxonomyBlock } from './fetchByTaxonomy';
import type { ExperienceSeed, CompositionNode } from './seedExperience';
import { PRODUCT_CATEGORY, MAKER_ATTRIBUTE, RECOGNITION, EVENT } from './taxonomy';

export type AssemblyParams = {
  productCategory?: string;
  makerAttribute?: string;
  recognition?: string;
  event?: string;
};

function contentRef(key: string): string {
  return `cms://content/${key}`;
}

function wrapInSection(block: TaxonomyBlock): CompositionNode {
  return {
    nodeType: 'section',
    displayName: block.displayName,
    layoutType: 'grid',
    component: { contentType: 'BlankSection' },
    nodes: [{
      nodeType: 'row',
      displayName: block.displayName,
      nodes: [{
        nodeType: 'column',
        displayName: 'Content',
        nodes: [{
          nodeType: 'component',
          displayName: block.displayName,
          component: { contentType: block._type, reference: contentRef(block.key) },
        }],
      }],
    }],
  };
}

export function assembleComposition(
  blocks: TaxonomyBlock[],
  params: AssemblyParams,
): ExperienceSeed {
  const heroes    = blocks.filter(b => b._type === 'SFA_HeroBannerBlock').slice(0, 1);
  const alerts    = blocks.filter(b => b._type === 'SFA_AlertCalloutBlock');
  const richTexts = blocks.filter(b => b._type === 'RichTextBlock');
  const splits    = blocks.filter(b => b._type === 'SFA_TwoColumnSplitBlock');
  const carousels = blocks.filter(b => b._type === 'SFA_DynamicCarouselBlock');
  const metrics   = blocks.filter(b => b._type === 'SFA_MetricCardBlock');

  const nodes: CompositionNode[] = [];

  for (const hero of heroes) {
    nodes.push(wrapInSection(hero));
  }

  for (const alert of alerts) {
    nodes.push(wrapInSection(alert));
  }

  for (const rt of richTexts) {
    nodes.push(wrapInSection(rt));
  }

  for (const split of splits) {
    nodes.push(wrapInSection(split));
  }

  for (const carousel of carousels) {
    nodes.push(wrapInSection(carousel));
  }

  // All metric cards share one section in a single row, each in its own column.
  if (metrics.length > 0) {
    nodes.push({
      nodeType: 'section',
      displayName: 'Metrics',
      layoutType: 'grid',
      component: { contentType: 'BlankSection' },
      nodes: [{
        nodeType: 'row',
        displayName: 'Metrics',
        nodes: metrics.map(m => ({
          nodeType: 'column',
          displayName: m.displayName,
          nodes: [{
            nodeType: 'component',
            displayName: m.displayName,
            component: { contentType: m._type, reference: contentRef(m.key) },
          }],
        })),
      }],
    });
  }

  const parts: string[] = ['assembled'];
  const labels: string[] = [];
  if (params.productCategory) { parts.push(`c${params.productCategory}`); labels.push(PRODUCT_CATEGORY[params.productCategory]?.displayName ?? params.productCategory); }
  if (params.makerAttribute)  { parts.push(`m${params.makerAttribute}`);  labels.push(MAKER_ATTRIBUTE[params.makerAttribute]?.displayName  ?? params.makerAttribute); }
  if (params.recognition)     { parts.push(`r${params.recognition}`);     labels.push(RECOGNITION[params.recognition]?.displayName         ?? params.recognition); }
  if (params.event)           { parts.push(`e${params.event}`);           labels.push(EVENT[params.event]?.displayName                     ?? params.event); }

  return {
    displayName: labels.length ? `Assembled: ${labels.join(' · ')}` : 'Assembled Page',
    routeSegment: parts.join('--'),
    locale: 'en',
    composition: {
      nodeType: 'experience',
      layoutType: 'outline',
      nodes,
    },
  };
}
