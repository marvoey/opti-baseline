import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

/**
 * [ULI] Redirect: sends visitors from a retired page to its closest equivalent.
 * Redirects are CONTENT: created once as shared items (folder "ULI Redirects (demo)"),
 * published like any other item, and read from Optimizely Graph by the front end
 * (proxy.ts answers the old URL with a real 301 or 302). No developer ticket, no
 * redeploy: an editor creates the redirect when the page is archived.
 */
export const UliRedirectContentType = contentType({
  key: 'UliRedirect',
  baseType: '_component',
  displayName: '[ULI] Redirect',
  description:
    'Sends visitors from a retired page to its closest equivalent. Published like any content; the front end answers the old URL with a real 301 or 302.',
  properties: {
    FromPath: {
      type: 'string',
      displayName: 'Old path',
      description: 'Path of the retired page, for example /past-programs/2019-spring-forum-recap. No domain and no language prefix.',
      isRequired: true,
      sortOrder: 10,
    },
    ToPath: {
      type: 'string',
      displayName: 'Send visitors to',
      description: 'A path on the same site (for example /events) or a full URL (https://...).',
      isRequired: true,
      sortOrder: 20,
    },
    StatusCode: {
      type: 'string',
      displayName: 'Type',
      description: 'Permanent (301) tells search engines to move the old URL\u2019s ranking to the new one.',
      isRequired: true,
      enum: [
        { value: '301', displayName: 'Permanent (301)' },
        { value: '302', displayName: 'Temporary (302)' },
      ],
      sortOrder: 30,
    },
    Note: {
      type: 'string',
      displayName: 'Note',
      description: 'Why the page was retired. Not shown to visitors.',
      sortOrder: 40,
    },
  },
});

type Props = { content: ContentProps<typeof UliRedirectContentType> };

/** Standalone rendering (what an editor sees when previewing the shared item). */
export default function UliRedirect({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  return (
    <section {...pa(block)} className="mx-auto max-w-xl border border-uli-grey bg-white p-5 text-uli-charcoal">
      <p className="uli-badge inline-block">Redirect {content.StatusCode}</p>
      <p className="mt-3 break-all font-mono text-sm">
        <span {...pa('FromPath')}>{content.FromPath}</span> {'\u2192'} <span {...pa('ToPath')}>{content.ToPath}</span>
      </p>
      {content.Note ? (
        <p {...pa('Note')} className="mt-2 text-sm text-uli-slate">
          {content.Note}
        </p>
      ) : null}
    </section>
  );
}
