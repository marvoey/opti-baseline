'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { describeType } from '@/app/admin/_lib/display';
import type { CmsContentTypeProperty } from '@/lib/cms/contentTypes';
import { isEditableProperty, isImagePickerProperty } from '@/lib/cms/content';
import type { CmsImage } from '@/lib/cms/images';
import { createContentItemAction, publishContentItemAction, updateContentItemAction } from '../actions';

export type ContentTypeOption = {
  key: string;
  displayName: string;
  properties: Record<string, CmsContentTypeProperty>;
};

type Props =
  | { mode: 'create'; contentTypes: ContentTypeOption[]; images: CmsImage[] }
  | {
      mode: 'edit';
      contentKey: string;
      version: string;
      status: string;
      contentType: ContentTypeOption;
      displayName: string;
      values: Record<string, string>;
      images: CmsImage[];
    };

/**
 * Create/edit form for one content item, driven entirely by a content type's
 * registered property schema — no per-type bespoke forms. Only scalar
 * property types (string/url/dateTime/boolean/integer/float/json/richText)
 * get an input; everything else (references, nested content, links) is
 * shown as an unsupported note (see lib/cms/content.ts `isEditableProperty`).
 */
export default function ContentItemForm(props: Props) {
  const router = useRouter();
  const [selectedKey, setSelectedKey] = useState(
    props.mode === 'create' ? props.contentTypes[0]?.key ?? '' : props.contentType.key,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSaving, startSave] = useTransition();
  const [isPublishing, startPublish] = useTransition();

  const contentType =
    props.mode === 'create' ? props.contentTypes.find((ct) => ct.key === selectedKey) : props.contentType;

  const properties = Object.entries(contentType?.properties ?? {}).sort(
    ([, a], [, b]) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  );

  function handleSubmit(formData: FormData) {
    setError(null);
    startSave(async () => {
      const result =
        props.mode === 'create'
          ? await createContentItemAction(formData)
          : await updateContentItemAction(props.contentKey, formData);

      if (!result.ok) {
        setError(result.message ?? 'Save failed.');
        return;
      }
      if (props.mode === 'create' && result.key) {
        router.push(`/cms/${encodeURIComponent(result.key)}`);
      } else {
        router.refresh();
      }
    });
  }

  function handlePublish() {
    if (props.mode !== 'edit') return;
    setError(null);
    startPublish(async () => {
      const result = await publishContentItemAction(props.contentKey, props.version);
      if (!result.ok) setError(result.message ?? 'Publish failed.');
      else router.refresh();
    });
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      {props.mode === 'create' && (
        <div>
          <label className="block text-sm font-medium text-slate-700">Content type</label>
          <select
            name="contentType"
            value={selectedKey}
            onChange={(e) => setSelectedKey(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
          >
            {props.contentTypes.map((ct) => (
              <option key={ct.key} value={ct.key}>
                {ct.displayName} ({ct.key})
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700">Display name</label>
        <input
          type="text"
          name="displayName"
          required
          defaultValue={props.mode === 'edit' ? props.displayName : ''}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
        />
      </div>

      {properties.map(([name, prop]) => (
        <PropertyField
          key={name}
          name={name}
          prop={prop}
          defaultValue={props.mode === 'edit' ? props.values[name] : undefined}
          images={props.images}
        />
      ))}

      {error && (
        <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm text-red-700">{error}</p>
      )}

      <div className="flex items-center gap-3 pt-2">
        <button
          type="submit"
          disabled={isSaving}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {isSaving ? 'Saving…' : props.mode === 'create' ? 'Create' : 'Save'}
        </button>
        {props.mode === 'edit' && (
          <button
            type="button"
            onClick={handlePublish}
            disabled={isPublishing || props.status === 'published'}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {props.status === 'published' ? 'Published' : isPublishing ? 'Publishing…' : 'Publish'}
          </button>
        )}
      </div>
    </form>
  );
}

function PropertyField({
  name,
  prop,
  defaultValue,
  images,
}: {
  name: string;
  prop: CmsContentTypeProperty;
  defaultValue?: string;
  images: CmsImage[];
}) {
  const label = prop.displayName ?? name;

  if (isImagePickerProperty(prop)) {
    return <ImagePickerField name={name} prop={prop} defaultValue={defaultValue} images={images} />;
  }

  if (!isEditableProperty(prop)) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-3 py-2 text-sm text-slate-400">
        <span className="font-medium text-slate-500">{label}</span> — {describeType(prop)} isn&rsquo;t
        editable in this minimal UI yet.
      </div>
    );
  }

  const fieldName = `property.${name}`;

  if (prop.type === 'boolean') {
    return (
      <label className="flex items-center gap-2 text-sm text-slate-700">
        {/* Checkbox first: FormData.get() returns the first same-named entry,
            so this wins "true" when checked; the hidden fallback supplies
            "false" when unchecked (unchecked checkboxes submit nothing). */}
        <input
          type="checkbox"
          name={fieldName}
          value="true"
          defaultChecked={defaultValue === 'true'}
          className="rounded border-slate-300 text-slate-900 focus:ring-slate-400"
        />
        <input type="hidden" name={fieldName} value="false" />
        {label}
      </label>
    );
  }

  const isMultiline = prop.type === 'richText' || prop.type === 'json';

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">
        {label}
        {prop.isRequired && <span className="ml-1 text-red-500">*</span>}
      </label>
      {prop.description && <p className="mt-0.5 text-xs text-slate-400">{prop.description}</p>}
      {isMultiline ? (
        <textarea
          name={fieldName}
          rows={prop.type === 'json' ? 6 : 4}
          required={prop.isRequired}
          defaultValue={defaultValue}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 font-mono text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
        />
      ) : (
        <input
          type={prop.type === 'integer' || prop.type === 'float' ? 'number' : prop.type === 'url' ? 'url' : 'text'}
          step={prop.type === 'float' ? 'any' : undefined}
          name={fieldName}
          required={prop.isRequired}
          defaultValue={defaultValue}
          placeholder={prop.type === 'dateTime' ? 'e.g. 2026-01-01T00:00:00Z (RFC 3339)' : undefined}
          className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-slate-400 focus:outline-none"
        />
      )}
    </div>
  );
}

const IMAGE_URI_PREFIX = 'cms://content/';

/** Thumbnail-grid picker for a `contentReference` property scoped to
 * `_Image` (e.g. HeroBlock.BackgroundImage) — see isImagePickerProperty. */
function ImagePickerField({
  name,
  prop,
  defaultValue,
  images,
}: {
  name: string;
  prop: CmsContentTypeProperty;
  defaultValue?: string;
  images: CmsImage[];
}) {
  const label = prop.displayName ?? name;
  const fieldName = `property.${name}`;
  const [selected, setSelected] = useState(defaultValue ?? '');

  const selectedKey = selected.startsWith(IMAGE_URI_PREFIX) ? selected.slice(IMAGE_URI_PREFIX.length) : selected;
  const selectedIsUnknown = selectedKey !== '' && !images.some((img) => img.key === selectedKey);

  return (
    <div>
      <label className="block text-sm font-medium text-slate-700">
        {label}
        {prop.isRequired && <span className="ml-1 text-red-500">*</span>}
      </label>
      {prop.description && <p className="mt-0.5 text-xs text-slate-400">{prop.description}</p>}
      <input type="hidden" name={fieldName} value={selected} />

      {selectedIsUnknown && (
        <p className="mt-1 text-xs text-amber-600">
          Currently set to <code className="font-mono">{selectedKey}</code> (not shown below).
        </p>
      )}

      <div className="mt-2 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelected('')}
          title="No image"
          className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-lg border text-xs text-slate-400 ${
            selected === ''
              ? 'border-slate-900 ring-2 ring-slate-900'
              : 'border-dashed border-slate-200 hover:border-slate-300'
          }`}
        >
          None
        </button>
        {images.length === 0 && (
          <p className="flex items-center px-2 text-sm text-slate-400">No images found.</p>
        )}
        {images.map((img) => {
          const uri = `${IMAGE_URI_PREFIX}${img.key}`;
          const isSelected = selected === uri;
          return (
            <button
              key={img.key}
              type="button"
              onClick={() => setSelected(uri)}
              title={`${img.displayName}${img.width && img.height ? ` (${img.width}×${img.height})` : ''}`}
              className={`h-16 w-16 shrink-0 overflow-hidden rounded-lg border ${
                isSelected ? 'border-slate-900 ring-2 ring-slate-900' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Arbitrary CMS-hosted asset URLs — same as cms/HeroBlock.tsx's
                  own <img> for this exact field, so no next/image domain config. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.displayName} className="h-full w-full object-cover" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
