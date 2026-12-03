import { contentType, type ContentProps } from '@optimizely/cms-sdk';
import { getPreviewUtils } from '@optimizely/cms-sdk/react/server';

import { parseAprimoAsset } from './aprimoAsset';

/**
 * Aprimo Asset Picker - shows one asset chosen from Aprimo DAM.
 *
 * `AprimoAsset` is a plain string property. In CMS, Settings > Content Types > Aprimo Asset Picker >
 * AprimoAsset > Editor, select the "Aprimo Asset" extension (OCP app aprimo_cms_asset_picker). That editor
 * saves the picked asset as a JSON document into the string (see ./aprimoAsset.ts); this component parses
 * it and renders the public Aprimo CDN image.
 *
 * Defined to match the type created in the CMS UI (key, base type, section/element composition behaviors), so
 * `yarn cms:align` shows it in sync. The editor assignment is a CMS setting and is not part of this definition.
 */
export const AprimoAssetPickerContentType = contentType({
  key: 'AprimoAssetPicker',
  baseType: '_component',
  displayName: 'Aprimo Asset Picker',
  description: 'Aprimo Asset Picker test',
  compositionBehaviors: ['sectionEnabled', 'elementEnabled'],
  // Explicit on purpose: CLI v3 otherwise defaults a `_component` to mayContainTypes ['*'], which would
  // drift from the CMS type (created with []).
  mayContainTypes: [],
  properties: {
    AprimoAsset: {
      type: 'string',
      displayName: 'AprimoAsset',
      sortOrder: 0,
    },
  },
});

type Props = { content: ContentProps<typeof AprimoAssetPickerContentType> };

export default function AprimoAssetPicker({ content }: Props) {
  const { pa } = getPreviewUtils(content);
  const block = (content as { __composition?: { key: string } }).__composition;
  const asset = parseAprimoAsset(content.AprimoAsset);

  if (!asset) {
    // Nothing picked yet: show a hint to editors in the CMS preview, render nothing on the live site.
    if (!content.__context) return null;
    return (
      <section {...pa(block)} className="w-full px-6 py-12">
        <div
          {...pa('AprimoAsset')}
          className="mx-auto max-w-3xl rounded-lg border border-dashed border-gray-300 px-6 py-10 text-center text-sm text-gray-500"
        >
          No Aprimo asset selected yet. Use the Aprimo Asset field to pick one.
        </div>
      </section>
    );
  }

  return (
    <section {...pa(block)} className="w-full px-6 py-12">
      <figure {...pa('AprimoAsset')} className="mx-auto max-w-3xl">
        {/* Plain <img>: cms/*.tsx must stay free of next/* imports (the cms:push bundler), and next/image
            would also need p1.aprimocdn.net in images.remotePatterns. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={asset.url}
          alt={asset.alt || asset.title || ''}
          width={asset.width ?? undefined}
          height={asset.height ?? undefined}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-lg"
        />
        {asset.title ? <figcaption className="mt-3 text-center text-sm text-gray-600">{asset.title}</figcaption> : null}
      </figure>
    </section>
  );
}
