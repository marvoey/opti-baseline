import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { OptimizelyComponent, getPreviewUtils } from '@optimizely/cms-sdk/react/server';
import { RichText as RichTextRenderer } from '@optimizely/cms-sdk/react/richText';

import { expandReferences, previewContextOf } from './expandRefs';
import { EYEBROW, RICH_TEXT, assetUrl, buttonClass, readLink, videoSource } from './nerShared';
import { RichTextContentType } from './RichText';
import { NerCtaBandContentType } from './NerCtaBand';
import { NerFeatureCardGridContentType } from './NerFeatureCardGrid';
import { NerTestimonialContentType } from './NerTestimonial';
import { NerStatsBandContentType } from './NerStatsBand';

/**
 * [NER] Customer Story — a customer case study page (/customers/dominos/ and so on), laid out like
 * newrelic.com: a dark banner with the headline and an optional video, a fact sidebar (logo,
 * industry, region, business challenge, products), the story text, a pull quote with headshot,
 * an optional headline number, "Recommended" stories, then any extra blocks (e.g. the shared
 * "Get started today for free" band).
 *
 * The facts are separate fields (not free text) so the Customers hub and the "Recommended" cards
 * can show them consistently. Recommended stories are references to other Customer Story pages.
 */
export const NerCustomerStoryContentType = contentType({
  key: 'NerCustomerStory',
  baseType: '_page',
  displayName: '[NER] Customer Story',
  description: 'A customer case study: headline, facts, story, quote, recommended stories.',
  mayContainTypes: [],
  properties: {
    MetaTitle: {
      type: 'string',
      displayName: 'Meta Title',
      description: 'Browser tab / SEO title. Falls back to the page name.',
      isLocalized: true,
      sortOrder: 1,
    },
    MetaDescription: {
      type: 'string',
      displayName: 'Meta Description',
      description: 'Summary shown in search results (150–160 characters).',
      isLocalized: true,
      sortOrder: 2,
    },
    CompanyName: {
      type: 'string',
      displayName: 'Company name',
      description: 'The customer, e.g. "Domino\'s".',
      isLocalized: true,
      sortOrder: 10,
    },
    Headline: {
      type: 'string',
      displayName: 'Headline',
      description: 'The page title, e.g. "Domino\'s makes fast pizza delivery even faster."',
      isLocalized: true,
      sortOrder: 20,
    },
    Summary: {
      type: 'string',
      displayName: 'Summary',
      description: 'One or two sentences, used in the banner and on story cards.',
      isLocalized: true,
      sortOrder: 30,
    },
    StoryLink: {
      type: 'link',
      displayName: 'Banner button',
      description: 'Optional button in the banner, e.g. "Read Case Study" (a PDF or video).',
      isLocalized: true,
      sortOrder: 40,
    },
    VideoUrl: {
      type: 'url',
      displayName: 'Video address',
      description: 'Optional YouTube, Vimeo or Wistia link, shown in the story.',
      isLocalized: true,
      sortOrder: 50,
    },
    Logo: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Logo',
      description: 'Customer logo for the sidebar. Without it, the company name is shown.',
      sortOrder: 60,
    },
    Industry: {
      type: 'string',
      displayName: 'Industry',
      description: 'e.g. "E-commerce & Retail".',
      isLocalized: true,
      sortOrder: 70,
    },
    Region: {
      type: 'string',
      displayName: 'Region',
      description: 'e.g. "Europe".',
      isLocalized: true,
      sortOrder: 80,
    },
    Challenge: {
      type: 'string',
      displayName: 'Business challenge',
      description: 'e.g. "Application Modernization".',
      isLocalized: true,
      sortOrder: 90,
    },
    Products: {
      type: 'string',
      displayName: 'Products used',
      description: 'Optional, comma-separated, e.g. "APM 360, Service Levels".',
      isLocalized: true,
      sortOrder: 100,
    },
    StatValue: {
      type: 'string',
      displayName: 'Headline number',
      description: 'Optional, e.g. "99.6%".',
      isLocalized: true,
      sortOrder: 110,
    },
    StatLabel: {
      type: 'string',
      displayName: 'Headline number label',
      description: 'What the number means, e.g. "availability".',
      isLocalized: true,
      sortOrder: 120,
    },
    Body: {
      type: 'richText',
      displayName: 'Story',
      description: 'The case study text. Use sub-headings and paragraphs.',
      isLocalized: true,
      sortOrder: 130,
    },
    Quote: {
      type: 'string',
      displayName: 'Pull quote',
      description: 'Optional quote, without quotation marks.',
      isLocalized: true,
      sortOrder: 140,
    },
    PersonName: {
      type: 'string',
      displayName: 'Quote: name',
      description: 'Who said it.',
      isLocalized: true,
      sortOrder: 150,
    },
    JobTitle: {
      type: 'string',
      displayName: 'Quote: job title',
      description: 'Their role and company.',
      isLocalized: true,
      sortOrder: 160,
    },
    Headshot: {
      type: 'contentReference',
      allowedTypes: ['_image'],
      displayName: 'Quote: headshot',
      description: 'Optional round photo of the person.',
      sortOrder: 170,
    },
    Related: {
      type: 'array',
      displayName: 'Recommended stories',
      description: 'Up to three other customer stories, shown as cards.',
      isLocalized: true,
      sortOrder: 180,
      items: {
        type: 'contentReference',
        allowedTypes: ['NerCustomerStory'],
      },
    },
    Content: {
      type: 'array',
      displayName: 'Extra blocks',
      description: 'Optional blocks after the story, e.g. the shared "Get started today for free" band.',
      isLocalized: true,
      sortOrder: 190,
      items: {
        type: 'content',
        allowedTypes: [
          RichTextContentType,
          NerCtaBandContentType,
          NerFeatureCardGridContentType,
          NerTestimonialContentType,
          NerStatsBandContentType,
        ],
        restrictedTypes: [],
      },
    },
  },
});

type Story = {
  CompanyName?: string | null;
  Headline?: string | null;
  Summary?: string | null;
  Industry?: string | null;
  _metadata?: { url?: { default?: string | null } | null; displayName?: string | null };
};

type Props = { content: ContentProps<typeof NerCustomerStoryContentType> };

function Fact({ label, value, field, pa }: { label: string; value?: string | null; field: string; pa: (f: string) => object }) {
  if (!value) return null;
  return (
    <div className="border-t border-white/15 py-4">
      <dt className={`${EYEBROW} text-blue-200`}>{label}</dt>
      <dd {...pa(field)} className="mt-1 text-white">
        {value}
      </dd>
    </div>
  );
}

export default async function NerCustomerStory({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const logo = assetUrl(content.Logo);
  const headshot = assetUrl(content.Headshot);
  const video = videoSource(content.VideoUrl);
  const storyLink = readLink(content.StoryLink);
  const related = (await expandReferences<Story>(content.Related as { key?: string | null }[] | null, previewContextOf(content))).slice(0, 3);
  const blocks = content.Content ?? [];

  return (
    <main className="w-full">
      {/* Banner */}
      <section className="w-full bg-blue-950 px-4 pb-16 pt-10 text-white sm:px-6 lg:pb-24">
        <div className="mx-auto max-w-6xl">
          {/* Plain <a>: cms/*.tsx must not import next/* (the CMS CLI bundler cannot resolve it). */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/customers/" className="text-sm font-medium text-white/80 underline-offset-4 hover:text-white hover:underline">
            <span aria-hidden="true">←</span> Back to our customers
          </a>
          <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_18rem] lg:gap-16">
            <div>
              {content.Headline ? (
                <h1 {...pa('Headline')} className="text-4xl sm:text-5xl lg:text-6xl">
                  {content.Headline}
                </h1>
              ) : null}
              {content.Summary ? (
                <p {...pa('Summary')} className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75 sm:text-xl">
                  {content.Summary}
                </p>
              ) : null}
              {storyLink ? (
                <div className="mt-8">
                  <a
                    {...pa('StoryLink')}
                    href={storyLink.href}
                    target={storyLink.target}
                    rel={storyLink.rel}
                    className={buttonClass('dark', 'primary')}
                  >
                    {storyLink.text}
                  </a>
                </div>
              ) : null}
            </div>
            {/* Fact sidebar */}
            <aside aria-label="About the customer" className="rounded-2xl bg-white/5 p-6 ring-1 ring-white/10">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img {...pa('Logo')} src={logo} alt={content.CompanyName ?? ''} className="mb-4 h-10 w-auto object-contain brightness-0 invert" />
              ) : content.CompanyName ? (
                <p {...pa('CompanyName')} className="mb-4 text-2xl font-semibold">
                  {content.CompanyName}
                </p>
              ) : null}
              <dl>
                <Fact label="Industry" value={content.Industry} field="Industry" pa={pa} />
                <Fact label="Region" value={content.Region} field="Region" pa={pa} />
                <Fact label="Business challenge" value={content.Challenge} field="Challenge" pa={pa} />
                <Fact label="Products used" value={content.Products} field="Products" pa={pa} />
              </dl>
            </aside>
          </div>
        </div>
      </section>

      {/* Story */}
      <section className="w-full bg-white px-4 py-16 text-blue-950 sm:px-6 lg:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-[1fr_18rem] lg:gap-16">
          <div>
            {video ? (
              <div {...pa('VideoUrl')} className="mb-10 aspect-video w-full overflow-hidden rounded-2xl bg-blue-950">
                {video.kind === 'file' ? (
                  <video src={video.src} controls playsInline preload="metadata" className="h-full w-full" aria-label={content.Headline ?? undefined} />
                ) : (
                  <iframe
                    src={video.src}
                    title={content.Headline ?? 'Customer story video'}
                    loading="lazy"
                    allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
                    allowFullScreen
                    className="h-full w-full"
                  />
                )}
              </div>
            ) : null}
            {content.Body?.json ? (
              <div {...pa('Body')} className={`text-lg ${RICH_TEXT} [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:text-2xl marker:text-blue-800`}>
                <RichTextRenderer content={content.Body?.json} />
              </div>
            ) : null}
          </div>
          <div className="space-y-10">
            {content.StatValue ? (
              <div className="rounded-2xl bg-blue-200 p-6 text-blue-950">
                <p {...pa('StatValue')} className="font-display text-5xl font-semibold tracking-tight">
                  {content.StatValue}
                </p>
                {content.StatLabel ? (
                  <p {...pa('StatLabel')} className="mt-2 text-lg">
                    {content.StatLabel}
                  </p>
                ) : null}
              </div>
            ) : null}
            {content.Quote ? (
              <figure className="border-l-4 border-blue-800 pl-6">
                <blockquote {...pa('Quote')} className="text-xl leading-relaxed">
                  <span aria-hidden="true">“</span>
                  {content.Quote}
                  <span aria-hidden="true">”</span>
                </blockquote>
                {content.PersonName ? (
                  <figcaption className="mt-4 flex items-center gap-3">
                    {headshot ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img {...pa('Headshot')} src={headshot} alt="" className="h-12 w-12 rounded-full object-cover" />
                    ) : null}
                    <span>
                      <span {...pa('PersonName')} className="block font-semibold">
                        {content.PersonName}
                      </span>
                      {content.JobTitle ? (
                        <span {...pa('JobTitle')} className="block text-sm text-blue-950/70">
                          {content.JobTitle}
                        </span>
                      ) : null}
                    </span>
                  </figcaption>
                ) : null}
              </figure>
            ) : null}
          </div>
        </div>
      </section>

      {/* Recommended */}
      {related.length ? (
        <section {...pa('Related')} className="w-full bg-blue-50 px-4 py-16 text-blue-950 sm:px-6 lg:py-24">
          <div className="mx-auto max-w-6xl">
            <h2 className="mb-10 text-3xl sm:text-4xl">Recommended</h2>
            <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((s, i) => {
                const href = s._metadata?.url?.default ?? '#';
                return (
                  <li key={i}>
                    <a href={href} className="flex h-full flex-col rounded-2xl bg-white p-6 ring-1 ring-blue-950/10 transition-shadow hover:shadow-lg sm:p-8">
                      {s.Industry ? <span className={`${EYEBROW} text-blue-800`}>{s.Industry}</span> : null}
                      <span className="mt-3 text-xl font-semibold">{s.Headline || s.CompanyName || s._metadata?.displayName}</span>
                      {s.Summary ? <span className="mt-3 text-blue-950/75">{s.Summary}</span> : null}
                      <span className="mt-auto pt-6 text-sm font-medium underline underline-offset-4">Read Customer Story</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      ) : null}

      {/* Extra blocks */}
      <div {...pa('Content')}>
        {blocks.map((item, i) => (
          <OptimizelyComponent key={i} content={item} />
        ))}
      </div>
    </main>
  );
}
