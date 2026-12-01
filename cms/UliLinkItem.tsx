import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { linkAttrs, linkText } from './uliHelpers';

/**
 * [ULI] Link Item: one link (text + URL). Embedded in the hero region buttons,
 * the About intro council links and the Financial Reports bar.
 */
export const UliLinkItemContentType = contentType({
  key: 'UliLinkItem',
  baseType: '_component',
  displayName: '[ULI] Link Item',
  description: 'One link (text and URL) used in a short list such as region buttons, council links or documents.',
  properties: {
    Link: {
      type: 'link',
      displayName: 'Link',
      description: 'Link text and destination.',
      isLocalized: true,
      sortOrder: 10,
    },
  },
});

type Props = { content: ContentProps<typeof UliLinkItemContentType> };

/** Standalone rendering (normally the parent block renders its own items). */
export default function UliLinkItem({ content }: Props) {
  const attrs = linkAttrs(content.Link);
  return (
    <a {...attrs} className="font-medium text-blue-800 underline underline-offset-2 hover:text-blue-700">
      {linkText(content.Link, attrs.href)}
    </a>
  );
}
