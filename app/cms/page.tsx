import type { Metadata } from 'next';
import Link from 'next/link';
import { registeredContentTypes } from '@/cms/registry';
import { listContentItems, type CmsContentVersionStatus } from '@/lib/cms/content';
import type { CmsContentTypeProperty } from '@/lib/cms/contentTypes';
import { listImages } from '@/lib/cms/images';
import ContentItemForm, { type ContentTypeOption } from './_components/ContentItemForm';

export const metadata: Metadata = {
  title: 'Content · CMS',
  description: 'Create and edit content items in the Optimizely CMS.',
};

// Content data is environment-specific and shouldn't be cached at build time.
export const dynamic = 'force-dynamic';

/**
 * /cms — a minimal content-item CMS: lists content under the CMS root
 * container and lets you create a new item of any registered content type,
 * or edit an existing one (/cms/[key]). Complement to /admin, which manages
 * content *types* rather than content *items*.
 */
export default async function CmsPage() {
  const [result, imagesResult] = await Promise.all([listContentItems(), listImages()]);
  const images = imagesResult.ok ? imagesResult.images : [];

  const contentTypes = (registeredContentTypes as unknown as RegisteredType[])
    .map((ct) => ({ key: ct.key, displayName: ct.displayName, properties: ct.properties ?? {} }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName)) as ContentTypeOption[];

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <header className="mb-10 border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-900">Content</h1>
        <p className="mt-2 text-slate-600">Create and edit content items in the Optimizely CMS.</p>
      </header>

      {!result.ok ? (
        <div
          className={`mb-10 rounded-2xl border p-6 ${
            result.reason === 'missing-credentials'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <p className="font-medium">
            {result.reason === 'missing-credentials'
              ? 'CMS credentials not configured'
              : 'Could not load content from the CMS'}
          </p>
          <p className="mt-1 text-sm">{result.message}</p>
        </div>
      ) : (
        <section className="mb-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-center border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium uppercase tracking-wider text-slate-400">
            <span className="flex-1">Display name</span>
            <span className="w-40 shrink-0">Type</span>
            <span className="w-28 shrink-0 text-right">Status</span>
          </div>
          {result.items.length === 0 ? (
            <p className="px-4 py-8 text-center text-sm text-slate-400">
              No content yet — create the first item below.
            </p>
          ) : (
            result.items.map((item) => (
              <Link
                key={item.key}
                href={`/cms/${encodeURIComponent(item.key)}`}
                className="flex items-center border-b border-slate-100 px-4 py-3 text-sm last:border-0 hover:bg-slate-50"
              >
                <span className="flex-1 truncate font-medium text-slate-900">{item.displayName}</span>
                <code className="w-40 shrink-0 truncate font-mono text-xs text-slate-500">{item.contentType}</code>
                <span className="w-28 shrink-0 text-right">
                  <StatusBadge status={item.status} />
                </span>
              </Link>
            ))
          )}
        </section>
      )}

      <section>
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-slate-500">New content</h2>
        <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <ContentItemForm mode="create" contentTypes={contentTypes} images={images} />
        </div>
      </section>
    </main>
  );
}

type RegisteredType = { key: string; displayName: string; properties?: Record<string, CmsContentTypeProperty> };

function StatusBadge({ status }: { status: CmsContentVersionStatus | 'unknown' }) {
  const className =
    status === 'published'
      ? 'bg-emerald-50 text-emerald-700'
      : status === 'draft'
        ? 'bg-amber-50 text-amber-700'
        : 'bg-slate-100 text-slate-500';
  return <span className={`rounded-full px-2 py-0.5 text-xs font-medium ${className}`}>{status}</span>;
}
