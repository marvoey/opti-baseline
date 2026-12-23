import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deterministicKey } from '../scripts/lib/cms-api.mjs';
import { assetKey, assetKeyMap, buildMultipart, describeNonImage, fileNameFor, folderKey, parseAssetsSpec, sniffImage } from '../scripts/lib/assets-core.mjs';

/**
 * cms:assets (scripts/cms-assets.mjs): the spec format, the keys an image gets and the upload body. All pure,
 * so none of this needs the CMS. The upload itself was checked by hand against the documented curl form.
 */

const ROOT_KEY = 'e56f85d0e8334e02976a2d11fe4d598c';
const ok = (images: unknown[], extra: object = {}) => parseAssetsSpec({ images, ...extra });

// ---- the spec -----------------------------------------------------------------------------------------------

test('spec: a file or a url per image, names default to the id, the top-level folder is inherited', () => {
  const r = ok([{ id: 'hero', file: 'public/hero.jpg' }, { id: 'card-1', url: 'https://example.com/a.png', name: 'Card one', folder: 'Cards', alt: 'x' }], { folder: 'Home' });
  assert.deepEqual(r.problems, []);
  assert.deepEqual(r.images[0], { id: 'hero', name: 'hero', file: 'public/hero.jpg', folder: 'Home' });
  assert.equal(r.images[1].name, 'Card one');
  assert.equal(r.images[1].folder, 'Cards', 'an image can name its own folder');
  assert.equal(ok([{ id: 'a', file: 'x.png' }]).images[0].folder, null, 'no folder: straight into the site asset folder');
});

test('spec: every kind of mistake is named, with the image it belongs to', () => {
  const p = ok([
    { id: 'Bad_Id', file: 'a.png' },
    { id: 'dup', file: 'a.png' },
    { id: 'dup', file: 'b.png' },
    { id: 'both', file: 'a.png', url: 'https://example.com/a.png' },
    { id: 'neither' },
    { id: 'escape', file: '../outside.png' },
    { id: 'badurl', url: 'ftp://example.com/a.png' },
    { id: 'extra', file: 'a.png', width: 100 },
    'not an object',
  ]).problems.join('\n');
  assert.match(p, /images\[0\] \(Bad_Id\): "id" must be lowercase/);
  assert.match(p, /duplicate id "dup"/);
  assert.match(p, /\(both\): give exactly one of "file"/);
  assert.match(p, /\(neither\): give exactly one of "file"/);
  assert.match(p, /\(escape\): "file" must stay inside the repo/);
  assert.match(p, /\(badurl\): "url" must be an http\(s\) address/);
  assert.match(p, /\(extra\): unknown key "width"/);
  assert.match(p, /images\[8\]: must be an object/);
  assert.match(parseAssetsSpec({ images: [], extra: 1 }).problems.join('\n'), /unknown top-level key "extra"/);
  assert.match(parseAssetsSpec([]).problems[0], /must be a JSON object/);
  assert.match(parseAssetsSpec({}).problems[0], /non-empty list/);
});

// ---- keys ---------------------------------------------------------------------------------------------------

test('keys: stable, and different per site folder, subfolder and id', () => {
  const a = assetKey(ROOT_KEY, null, 'hero');
  assert.match(a, /^[0-9a-f]{32}$/);
  assert.equal(a, assetKey(ROOT_KEY.toUpperCase().replace(/(.{8})/, '$1-'), null, 'hero'), 'a key with dashes or capitals means the same folder');
  assert.notEqual(a, assetKey(ROOT_KEY, 'Home', 'hero'));
  assert.notEqual(a, assetKey(ROOT_KEY, null, 'hero-2'));
  assert.notEqual(a, assetKey('0'.repeat(32), null, 'hero'), 'another site has its own keys');
});

test('keys: subfolders follow the same rule as cms:bulk, so both tools mean the same folder', () => {
  assert.equal(folderKey(ROOT_KEY, 'Cards'), deterministicKey('folder', ROOT_KEY, 'Cards'));
  assert.equal(assetKey(ROOT_KEY, 'Cards', 'a'), deterministicKey('asset', ROOT_KEY, 'Cards', 'a'));
});

test('keys: the map a page spec uses to turn asset:<id> into a key', () => {
  const { images } = ok([{ id: 'a', file: 'a.png' }, { id: 'b', file: 'b.png', folder: 'F' }]);
  const map = assetKeyMap(ROOT_KEY, images);
  assert.deepEqual(Object.keys(map), ['a', 'b']);
  assert.equal(map.b, assetKey(ROOT_KEY, 'F', 'b'));
});

// ---- images -------------------------------------------------------------------------------------------------

const bytes = (...b: number[]) => Buffer.from(b);
const text = (s: string) => Buffer.from(s, 'utf8');

test('sniffing: the kind comes from the first bytes, whatever the file is called', () => {
  assert.equal(sniffImage(bytes(0xff, 0xd8, 0xff, 0xe0, 0, 0x10))!.type, 'jpg');
  assert.equal(sniffImage(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))!.mime, 'image/png');
  assert.equal(sniffImage(text('GIF89a....'))!.type, 'gif');
  assert.equal(sniffImage(Buffer.concat([text('RIFF'), bytes(1, 2, 3, 4), text('WEBPVP8 ')]))!.type, 'webp');
  assert.equal(sniffImage(bytes(0, 0, 1, 0, 1, 0))!.type, 'ico');
  assert.equal(sniffImage(Buffer.concat([bytes(0, 0, 0, 0x1c), text('ftypavif'), bytes(0, 0, 0, 0)]))!.type, 'avif');
  assert.equal(sniffImage(text('BM......'))!.type, 'bmp');
});

test('sniffing: svg with or without an xml header, comments, a BOM and capitals', () => {
  for (const s of ['<svg xmlns="http://www.w3.org/2000/svg"></svg>', '<?xml version="1.0"?>\n<svg viewBox="0 0 1 1"/>', '\uFEFF  <!-- made by x -->\n<SVG></SVG>']) {
    assert.equal(sniffImage(text(s))!.type, 'svg', s);
  }
});

test('sniffing: a web page, JSON or an empty file is not an image, and the message says what it is', () => {
  assert.equal(sniffImage(text('<!DOCTYPE html><html><body>Login</body></html>')), null);
  assert.equal(sniffImage(text('{"error":"forbidden"}')), null);
  assert.equal(sniffImage(Buffer.alloc(0)), null);
  assert.match(describeNonImage(text('<!doctype html><title>x</title>')), /web page/);
  assert.match(describeNonImage(text('{"a":1}')), /JSON/);
  assert.equal(describeNonImage(Buffer.alloc(0)), 'empty');
});

test('file names: the extension matches the content', () => {
  assert.equal(fileNameFor('hero-1', 'png'), 'hero-1.png');
  assert.equal(fileNameFor('hero-1', 'jpeg'), 'hero-1.jpg');
});

// ---- the upload body ----------------------------------------------------------------------------------------

test('multipart body: a JSON content part without a filename, then the file with one, bytes untouched', () => {
  // Bytes that would break a text encoding: a CRLF, a lone 0xff, a NUL and something that looks like a boundary.
  const data = Buffer.concat([bytes(0xff, 0xd8, 0xff, 0x0d, 0x0a, 0x00, 0xff), text('\r\n--B--')]);
  const content = { key: 'k'.repeat(32), contentType: 'ImageMedia', container: ROOT_KEY, initialVersion: { displayName: 'Hero "one"' } };
  const { body, contentType } = buildMultipart({ content, filename: 'hero.jpg', mime: 'image/jpeg', data, boundary: 'B' });
  assert.equal(contentType, 'multipart/form-data; boundary=B');

  const asText = body.toString('latin1');
  const [contentPart, filePart] = asText.split('--B\r\n').slice(1);
  assert.match(contentPart, /^Content-Disposition: form-data; name="content"\r\nContent-Type: application\/json\r\n\r\n/);
  assert.doesNotMatch(contentPart.split('\r\n\r\n')[0], /filename/, 'the JSON part must not look like a file');
  assert.deepEqual(JSON.parse(contentPart.split('\r\n\r\n')[1].replace(/\r\n$/, '')), content);
  assert.match(filePart, /^Content-Disposition: form-data; name="file"; filename="hero\.jpg"\r\nContent-Type: image\/jpeg\r\n\r\n/);

  const start = body.indexOf('filename="hero.jpg"');
  const dataStart = body.indexOf('\r\n\r\n', start) + 4;
  const dataEnd = body.length - Buffer.byteLength('\r\n--B--\r\n');
  assert.ok(body.subarray(dataStart, dataEnd).equals(data), 'the file bytes are exactly what went in');
  assert.ok(body.toString('latin1').endsWith('\r\n--B--\r\n'));
});

test('multipart body: a filename cannot break out of its header', () => {
  const { body } = buildMultipart({ content: {}, filename: 'a"b\r\nX-Evil: 1.png', mime: 'image/png', data: bytes(1), boundary: 'B' });
  const headers = body.toString('latin1').split('\r\n\r\n')[1];
  assert.doesNotMatch(headers, /\r\nX-Evil/);
  assert.match(headers, /filename="a_b__X-Evil: 1\.png"/);
});
