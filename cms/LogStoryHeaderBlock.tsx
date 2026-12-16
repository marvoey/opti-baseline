/* eslint-disable @next/next/no-img-element */
import type { ReactNode } from 'react';
import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';
import { PROSE_CLASS, imageSrc } from './logShared';

/** The brands a customer story can be filed under (the Brand filter of the stories listing). */
export const LOG_STORY_BRANDS = ['Cat Lift Trucks', 'Jungheinrich', 'Mitsubishi', 'UniCarriers'] as const;

export const LogStoryHeaderBlockContentType = contentType({
  key: 'LogStoryHeaderBlock',
  baseType: '_component',
  displayName: '[LOG] Story Header',
  description:
    'Top of a customer story: photo, title and subtitle in a dark band, then read time, share links, the intro and topic tags. The Customer Stories listing reads its title, excerpt, photo, brand and topics from this block.',
  // Topics is an array, so this block can only be a section.
  compositionBehaviors: ['sectionEnabled'],
  mayContainTypes: [],
  properties: {
    Title: {
      type: 'string',
      displayName: 'Title',
      description: 'Story title. Shown as the page H1 and as the card heading in the stories listing.',
      isLocalized: true,
      sortOrder: 10,
    },
    Description: {
      type: 'string',
      displayName: 'Subtitle',
      description: 'One line under the title.',
      isLocalized: true,
      sortOrder: 20,
    },
    Image: {
      type: 'contentReference',
      displayName: 'Photo',
      description: '16:9 story photo. Also the thumbnail in the stories listing and in related-story cards.',
      allowedTypes: ['_image'],
      sortOrder: 30,
    },
    ImageAlt: {
      type: 'string',
      displayName: 'Photo description',
      description: 'Alt text for the photo.',
      isLocalized: true,
      sortOrder: 40,
    },
    ReadTime: {
      type: 'string',
      displayName: 'Read time',
      description: 'For example 5 min read. Leave empty to hide it.',
      isLocalized: true,
      sortOrder: 50,
    },
    Intro: {
      type: 'richText',
      displayName: 'Intro',
      description: 'Opening paragraphs, shown below the share links.',
      isLocalized: true,
      sortOrder: 60,
    },
    Topics: {
      type: 'array',
      displayName: 'Topics',
      description:
        'Topics for the Related Topics filter, one per entry, spelled the same way every time. The first topic is the tag on the listing card.',
      isLocalized: true,
      sortOrder: 70,
      items: { type: 'string' },
    },
    Brand: {
      type: 'string',
      displayName: 'Brand',
      description: 'Brand for the Brand filter of the stories listing.',
      sortOrder: 80,
      enum: LOG_STORY_BRANDS.map((value) => ({ value, displayName: value })),
    },
    Excerpt: {
      type: 'string',
      displayName: 'Listing summary',
      description: 'One or two sentences shown on the listing card and related-story cards.',
      isLocalized: true,
      sortOrder: 90,
    },
    PublishDate: {
      type: 'dateTime',
      displayName: 'Story date',
      description: 'Used to sort the listing, newest first.',
      sortOrder: 100,
    },
    ListOrder: {
      type: 'integer',
      displayName: 'Listing position',
      description: 'Optional. Stories with a number come first, lowest first; the rest follow by story date.',
      sortOrder: 110,
    },
  },
});

export type LogStoryHeaderContent = ContentProps<typeof LogStoryHeaderBlockContentType>;

type Props = {
  content: LogStoryHeaderContent;
  /** Breadcrumb element (built by app/_components/LogStoryHeaderWithCrumbs, which needs next/*). */
  breadcrumb?: ReactNode;
  /** Absolute address of this story, for the share links. */
  shareUrl?: string;
  /** The stories listing, so a topic tag can open it filtered on that topic. */
  listingHref?: string;
};

const iconClass = 'inline-flex h-9 w-9 items-center justify-center rounded-full bg-white text-blue-950 hover:bg-blue-950 hover:text-white';

function ShareLinks({ url, title }: { url: string; title: string }) {
  const u = encodeURIComponent(url);
  const links = [
    {
      label: 'Share on Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      path: 'M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H7v4h2v9h4v-9h3l1-4h-4V9c0-.6.4-1 1-1z',
    },
    { label: 'Share on X', href: `https://twitter.com/intent/tweet?url=${u}`, path: 'M4 4l7.2 9.6L4.3 20H6l6-5.4 4.4 5.4H20l-7.5-10L19 4h-1.7l-5.4 4.9L8 4z' },
    {
      label: 'Share on LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}`,
      path: 'M5 9h3v11H5zM6.5 4a1.8 1.8 0 110 3.6 1.8 1.8 0 010-3.6zM10 9h2.9v1.5c.4-.8 1.5-1.7 3.1-1.7 3.2 0 3.8 2.1 3.8 4.9V20h-3v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9V20h-3z',
    },
    {
      label: 'Share by email',
      href: `mailto:?subject=${encodeURIComponent(title)}&body=${u}`,
      path: 'M3 6h18v12H3zM3 6l9 7 9-7',
    },
  ];
  return (
    <div className="flex flex-wrap items-center gap-4">
      <h2 className="text-sm font-bold">Share this article</h2>
      <ul className="flex gap-2">
        {links.map((l) => (
          <li key={l.label}>
            <a href={l.href} target={l.href.startsWith('mailto:') ? undefined : '_blank'} rel="noopener noreferrer" className={iconClass}>
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill={l.label.includes('email') ? 'none' : 'currentColor'} stroke={l.label.includes('email') ? 'currentColor' : 'none'} strokeWidth="1.8">
                <path d={l.path} />
              </svg>
              <span className="sr-only">{l.label}{l.href.startsWith('mailto:') ? '' : ' (opens in a new tab)'}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function LogStoryHeader({ content, breadcrumb, shareUrl, listingHref }: Props) {
  const { pa } = getPreviewUtils(content);
  const src = imageSrc(content.Image);
  const topics = (content.Topics ?? []).filter((t): t is string => !!t);
  const title = content.Title ?? '';

  return (
    <>
      <section className="w-full bg-white px-4 py-6 md:py-10">
        <div className="mx-auto max-w-6xl rounded-panel bg-blue-950 p-6 text-white md:p-10">
          {breadcrumb}
          <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
            {src ? (
              <img {...pa('Image')} src={src} alt={content.ImageAlt ?? ''} fetchPriority="high" className="aspect-video w-full rounded-card object-cover" />
            ) : null}
            <div className={src ? '' : 'md:col-span-2'}>
              {title ? (
                <h1 {...pa('Title')} className="font-display text-3xl font-extrabold leading-tight sm:text-4xl min-[1440px]:text-5xl">
                  {title}
                </h1>
              ) : null}
              {content.Description ? (
                <p {...pa('Description')} className="mt-5 text-lg leading-relaxed md:text-xl">
                  {content.Description}
                </p>
              ) : null}
            </div>
          </div>
        </div>
      </section>
      <section className="w-full bg-neutral-gray-4 px-4 py-10 text-blue-950 md:py-14">
        <div className="mx-auto max-w-3xl">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-blue-950/15 pb-5">
            {content.ReadTime ? (
              <p {...pa('ReadTime')} className="inline-flex items-center gap-2 text-sm font-bold">
                <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="9" />
                  <path d="M12 7v5l3 2" />
                </svg>
                {content.ReadTime}
              </p>
            ) : (
              <span />
            )}
            {shareUrl ? <ShareLinks url={shareUrl} title={title} /> : null}
          </div>
          {content.Intro?.json ? (
            <div {...pa('Intro')} className={`mt-6 ${PROSE_CLASS}`}>
              <RichTextRenderer content={content.Intro.json} />
            </div>
          ) : null}
          {topics.length ? (
            <ul {...pa('Topics')} className="mt-6 flex flex-wrap gap-2" aria-label="Topics">
              {topics.map((t) => (
                <li key={t}>
                  <a
                    href={listingHref ? `${listingHref}?topic=${encodeURIComponent(t)}` : '#'}
                    className="inline-block rounded-button border border-blue-950 px-3 py-1 text-sm font-bold hover:bg-blue-950 hover:text-white"
                  >
                    {t}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    </>
  );
}
