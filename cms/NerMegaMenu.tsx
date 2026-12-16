import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { EYEBROW, readLink } from './nerShared';

/**
 * [NER] Mega Menu — one top-level menu in the site header (Platform, Solutions, Pricing,
 * Customers, Resources): a label, an optional "View all" link, and groups of links with a short
 * description under each. A menu with no groups is a plain link (e.g. Pricing).
 *
 * Three small types make up the menu:
 *   [NER] Mega Menu  ->  Groups: [NER] Menu Group  ->  Links: [NER] Menu Link
 *
 * A group heading can link to an overview page (Heading link), so a menu only needs to list the
 * most important links and the overview lists the rest.
 *
 * The menus are shared blocks (folder Navigation). They are placed, in order, in the Content area
 * of the page "Site navigation" (route /site-navigation/), which is where the header reads them
 * from (app/_components/MainNav.tsx). A link can appear in several groups, like on newrelic.com.
 *
 * On that page these components render a plain, readable preview of the menu. The header itself
 * is drawn by MainNav, not by these components.
 */

// ── Link ─────────────────────────────────────────────────────────────────────

export const NerMenuLinkContentType = contentType({
  key: 'NerMenuLink',
  baseType: '_component',
  displayName: '[NER] Menu Link',
  description: 'One link in a [NER] Menu Group: label, short description and the page or address.',
  properties: {
    Label: {
      type: 'string',
      displayName: 'Label',
      description: 'Link text, e.g. "APM 360".',
      isLocalized: true,
      sortOrder: 10,
    },
    Description: {
      type: 'string',
      displayName: 'Description',
      description: 'Optional short line under the label, e.g. "End-to-end visibility across applications".',
      isLocalized: true,
      sortOrder: 20,
    },
    Link: {
      type: 'link',
      displayName: 'Page or address',
      description: 'Pick a page in this site, or paste an address for an external link.',
      isLocalized: true,
      sortOrder: 30,
    },
  },
});

type LinkProps = { content: ContentProps<typeof NerMenuLinkContentType> };

export function NerMenuLink({ content }: LinkProps) {
  const { pa } = getPreviewUtils(content);
  const link = content.Link ? readLink({ ...content.Link, text: content.Label || content.Link.text || 'Link' }) : null;
  return (
    <div className="py-1.5">
      {link ? (
        <a {...pa('Link')} href={link.href} target={link.target} rel={link.rel} className="font-medium underline-offset-4 hover:underline">
          {content.Label || link.text}
        </a>
      ) : (
        <span {...pa('Label')} className="font-medium">
          {content.Label}
        </span>
      )}
      {content.Description ? (
        <span {...pa('Description')} className="block text-sm opacity-70">
          {content.Description}
        </span>
      ) : null}
    </div>
  );
}

// ── Group ────────────────────────────────────────────────────────────────────

export const NerMenuGroupContentType = contentType({
  key: 'NerMenuGroup',
  baseType: '_component',
  displayName: '[NER] Menu Group',
  description: 'A titled group of links inside a [NER] Mega Menu, e.g. "Digital Experience Monitoring".',
  properties: {
    Heading: {
      type: 'string',
      displayName: 'Heading',
      description: 'Group title. Leave empty for a group without a title.',
      isLocalized: true,
      sortOrder: 10,
    },
    HeadingLink: {
      type: 'link',
      displayName: 'Heading link',
      description: 'Optional page the group heading links to, e.g. an overview of everything in the group.',
      isLocalized: true,
      sortOrder: 15,
    },
    Links: {
      type: 'array',
      displayName: 'Links',
      description: 'The links in this group, in order.',
      isLocalized: true,
      sortOrder: 20,
      items: {
        type: 'content',
        allowedTypes: [NerMenuLinkContentType],
        restrictedTypes: [],
      },
    },
  },
});

type GroupProps = { content: ContentProps<typeof NerMenuGroupContentType> };

export function NerMenuGroup({ content }: GroupProps) {
  const { pa } = getPreviewUtils(content);
  const headingLink = content.HeadingLink
    ? readLink({ ...content.HeadingLink, text: content.Heading || content.HeadingLink.text || 'View all' })
    : null;
  return (
    <div className="break-inside-avoid pb-6">
      {content.Heading ? (
        <h3 {...pa('Heading')} className={`${EYEBROW} mb-2 text-blue-800`}>
          {headingLink ? (
            <a {...pa('HeadingLink')} href={headingLink.href} target={headingLink.target} rel={headingLink.rel} className="underline-offset-4 hover:underline">
              {content.Heading} <span aria-hidden="true">→</span>
            </a>
          ) : (
            content.Heading
          )}
        </h3>
      ) : null}
      <div {...pa('Links')}>
        {(content.Links ?? []).map((item, i) => (
          <OptimizelyComponent key={i} content={item} />
        ))}
      </div>
    </div>
  );
}

// ── Menu ─────────────────────────────────────────────────────────────────────

export const NerMegaMenuContentType = contentType({
  key: 'NerMegaMenu',
  baseType: '_component',
  displayName: '[NER] Mega Menu',
  description: 'One top-level header menu with groups of links. Place it on the "Site navigation" page.',
  properties: {
    Label: {
      type: 'string',
      displayName: 'Menu label',
      description: 'Text in the header, e.g. "Platform".',
      isLocalized: true,
      sortOrder: 10,
    },
    TopLink: {
      type: 'link',
      displayName: 'Main link',
      description:
        'The menu\'s own page, e.g. "View Platform". Shown at the top of the open menu; a menu with no groups is just this link.',
      isLocalized: true,
      sortOrder: 20,
    },
    Groups: {
      type: 'array',
      displayName: 'Groups',
      description: 'The groups of links, in order. Leave empty for a plain link.',
      isLocalized: true,
      sortOrder: 30,
      items: {
        type: 'content',
        allowedTypes: [NerMenuGroupContentType],
        restrictedTypes: [],
      },
    },
  },
});

type Props = { content: ContentProps<typeof NerMegaMenuContentType> };

/** Preview of one menu, as shown on the "Site navigation" page. */
export default function NerMegaMenu({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const top = readLink(content.TopLink);
  return (
    <section {...pa(block)} className="w-full border-b border-blue-950/10 bg-white px-4 py-10 text-blue-950 sm:px-6">
      <div className="mx-auto max-w-6xl">
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
          <h2 {...pa('Label')} className="text-2xl sm:text-3xl">
            {content.Label}
          </h2>
          {top ? (
            <a {...pa('TopLink')} href={top.href} target={top.target} rel={top.rel} className="text-sm font-medium underline underline-offset-4">
              {top.text} <span aria-hidden="true">→</span>
            </a>
          ) : null}
        </div>
        <div {...pa('Groups')} className="gap-8 sm:columns-2 lg:columns-3">
          {(content.Groups ?? []).map((item, i) => (
            <OptimizelyComponent key={i} content={item} />
          ))}
        </div>
      </div>
    </section>
  );
}
