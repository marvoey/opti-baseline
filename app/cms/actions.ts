'use server';

import { revalidatePath } from 'next/cache';
import { registeredContentTypes } from '@/cms/registry';
import type { CmsContentTypeProperty } from '@/lib/cms/contentTypes';
import {
  createContentItem,
  getContentItem,
  inputToPropertyValue,
  isEditableProperty,
  publishContentItem,
  saveContentItem,
  type CmsPropertyData,
} from '@/lib/cms/content';

type ActionResult = { ok: boolean; message?: string; key?: string };

type RegisteredType = { key: string; properties?: Record<string, CmsContentTypeProperty> };

function findRegisteredType(key: string): RegisteredType | undefined {
  return (registeredContentTypes as unknown as RegisteredType[]).find((ct) => ct.key === key);
}

/** Build the CMA `properties` bag from a submitted form, using `property.<Name>`
 * fields. Only editable property types are read; anything else is left out of
 * the request (unsupported in this minimal UI — see PropertyField). */
function propertiesFromFormData(
  properties: Record<string, CmsContentTypeProperty> | undefined,
  formData: FormData,
): { properties: Record<string, CmsPropertyData>; error?: string } {
  const result: Record<string, CmsPropertyData> = {};
  for (const [name, prop] of Object.entries(properties ?? {})) {
    if (!isEditableProperty(prop)) continue;
    const raw = formData.get(`property.${name}`);
    if (raw === null) continue;
    // An optional field left blank has nothing to send — e.g. an empty
    // string isn't a valid RFC3339 dateTime, so the CMA 400s on it. Boolean
    // checkboxes are exempt: their hidden-input fallback always submits
    // "true"/"false", never "".
    if (prop.type !== 'boolean' && String(raw).trim() === '') continue;
    try {
      result[name] = inputToPropertyValue(prop, String(raw));
    } catch {
      return {
        properties: result,
        error: `Invalid value for "${prop.displayName ?? name}" — expected valid JSON.`,
      };
    }
  }
  return { properties: result };
}

export async function createContentItemAction(formData: FormData): Promise<ActionResult> {
  const contentTypeKey = String(formData.get('contentType') ?? '').trim();
  const displayName = String(formData.get('displayName') ?? '').trim();
  if (!contentTypeKey) return { ok: false, message: 'Choose a content type.' };
  if (!displayName) return { ok: false, message: 'Display name is required.' };

  const { properties, error } = propertiesFromFormData(findRegisteredType(contentTypeKey)?.properties, formData);
  if (error) return { ok: false, message: error };

  const result = await createContentItem({ contentTypeKey, displayName, properties });
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath('/cms');
  return { ok: true, key: result.key };
}

export async function updateContentItemAction(key: string, formData: FormData): Promise<ActionResult> {
  const displayName = String(formData.get('displayName') ?? '').trim();
  if (!displayName) return { ok: false, message: 'Display name is required.' };

  const current = await getContentItem(key);
  if (!current.ok) return { ok: false, message: current.message };

  const { properties, error } = propertiesFromFormData(
    findRegisteredType(current.version.contentType)?.properties,
    formData,
  );
  if (error) return { ok: false, message: error };

  const result = await saveContentItem(key, current.version, { displayName, properties });
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath('/cms');
  revalidatePath(`/cms/${encodeURIComponent(key)}`);
  return { ok: true };
}

export async function publishContentItemAction(key: string, version: string): Promise<ActionResult> {
  const result = await publishContentItem(key, version);
  if (!result.ok) return { ok: false, message: result.message };

  revalidatePath('/cms');
  revalidatePath(`/cms/${encodeURIComponent(key)}`);
  return { ok: true };
}
