import { contentType } from '@optimizely/cms-sdk';

/**
 * The CMS's built-in media types, so the preview can open an uploaded image, video or file.
 *
 * Every CMS has these three. They have no properties of their own: the file URL and MIME type live
 * in `_metadata` (`url.default`, `mimeType`). They are registered with the SDK only (cms/registry.ts),
 * so that getPreviewContent can build a query for them. Without that it throws
 * `GraphMissingContentTypeError` when an editor opens a media item.
 *
 * This file is deliberately outside cms/: `yarn cms:push` and `cms:align` read every
 * contentType() under cms/, and these types belong to the CMS, not to this repo.
 */
export const ImageMediaContentType = contentType({
  key: 'ImageMedia',
  baseType: '_image',
  displayName: 'Image media',
  properties: {},
});

export const VideoMediaContentType = contentType({
  key: 'VideoMedia',
  baseType: '_video',
  displayName: 'Video media',
  properties: {},
});

export const GenericMediaContentType = contentType({
  key: 'GenericMedia',
  baseType: '_media',
  displayName: 'Generic media',
  properties: {},
});

export const mediaContentTypes = [ImageMediaContentType, VideoMediaContentType, GenericMediaContentType];
