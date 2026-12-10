import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ChevronLeft } from 'lucide-react';
import { registeredContentTypes } from '@/cms/registry';
import { getContentItem, propertyValueToInput } from '@/lib/cms/content';
import type { CmsContentTypeProperty } from '@/lib/cms/contentTypes';
import { listImages } from '@/lib/cms/images';
import ContentItemForm from '../_components/ContentItemForm';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const key = decodeURIComponent((await params).key);
  return { title: `${key} · Content · CMS` };
}

type RegisteredType = { key: string; displayName: string; properties?: Record<string, CmsContentTypeProperty> };

/** /cms/[key] — edit one content item's scalar properties and publish it. */
export default async function ContentItemPage({ params }: Props) {
  // Next leaves the route segment percent-encoded; content keys are plain
  // GUID-like strings today, but decode defensively (mirrors /admin/[key]).
  const key = decodeURIComponent((await params).key);
  const [result, imagesResult] = await Promise.all([getContentItem(key), listImages()]);
  const images = imagesResult.ok ? imagesResult.images : [];

  if (!result.ok) {
    if (result.reason === 'not-found') notFound();
    return (
      <main className="mx-auto w-full max-w-3xl px-6 py-12">
        <BackLink />
        <div
          className={`rounded-2xl border p-6 ${
            result.reason === 'missing-credentials'
              ? 'border-amber-200 bg-amber-50 text-amber-800'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <p className="font-medium">
            {result.reason === 'missing-credentials'
              ? 'CMS credentials not configured'
              : 'Could not load this content item'}
          </p>
          <p className="mt-1 text-sm">{result.message}</p>
        </div>
      </main>
    );
  }

  const { node, version } = result;
  const registered = (registeredContentTypes as unknown as RegisteredType[]).find(
    (ct) => ct.key === version.contentType,
  );
  const properties = registered?.properties ?? {};

  const values: Record<string, string> = {};
  for (const [name, prop] of Object.entries(properties)) {
    values[name] = propertyValueToInput(prop, version.properties?.[name]);
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-12">
      <BackLink />

      <header className="mb-8">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">{version.displayName}</h1>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-500">
            {version.status}
          </span>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-500">
          <code className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">{node.key}</code>
          <span>{registered?.displayName ?? version.contentType}</span>
        </div>
      </header>

      <div className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <ContentItemForm
          mode="edit"
          contentKey={node.key}
          version={version.version}
          status={version.status}
          contentType={{
            key: version.contentType,
            displayName: registered?.displayName ?? version.contentType,
            properties,
          }}
          displayName={version.displayName}
          values={values}
          images={images}
        />
      </div>
    </main>
  );
}

function BackLink() {
  return (
    <Link
      href="/cms"
      className="mb-6 inline-flex items-center gap-1 text-sm text-slate-500 transition-colors hover:text-slate-900"
    >
      <ChevronLeft size={16} />
      All content
    </Link>
  );
}
