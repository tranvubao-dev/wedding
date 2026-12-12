import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  renderShareMetadata,
  inspectShareImage,
  validateShareImage,
} from '../scripts/share-metadata.ts';
import { WEDDING_CONFIG } from '../src/config.ts';

test('social metadata includes the couple and a public absolute image URL without running JavaScript', () => {
  const metadata = renderShareMetadata(WEDDING_CONFIG.sharing);
  assert.match(metadata, /property="og:title" content="Thiệp cưới Vũ Bảo &amp; Quỳnh Như/);
  assert.match(
    metadata,
    /property="og:image" content="https:\/\/bidtech\.id\.vn\/wedding-share-preview-v2\.jpg"/,
  );
  assert.match(metadata, /name="twitter:card" content="summary_large_image"/);
  assert.match(metadata, /property="og:url" content="https:\/\/bidtech\.id\.vn\/"/);
  assert.doesNotMatch(metadata, /rel="canonical"|http-equiv="refresh"/);
  assert.match(metadata, /rel="image_src"/);
  assert.doesNotMatch(metadata, /property="fb:app_id"/);
});

test('metadata safely escapes editable titles and supports a repository subpath', () => {
  const metadata = renderShareMetadata({
    ...WEDDING_CONFIG.sharing,
    baseUrl: 'https://example.com/wedding/',
    previewTitle: 'A & B "hello" <test>',
  });
  assert.match(metadata, /A &amp; B &quot;hello&quot; &lt;test&gt;/);
  assert.match(metadata, /https:\/\/example\.com\/wedding\/wedding-share-preview-v2\.jpg/);
});

test('share image matches its declared format/dimensions and stays under 1 MB', () => {
  const image = readFileSync(
    new URL(`../public/${WEDDING_CONFIG.sharing.previewImage}`, import.meta.url),
  );
  assert.deepEqual(inspectShareImage(image), { width: 1200, height: 630, type: 'image/jpeg' });
  assert.ok(image.byteLength < 1_000_000);
  validateShareImage(WEDDING_CONFIG.sharing, new URL('../public', import.meta.url).pathname);
});

test('build rejects incorrect dimensions before deploying a broken preview', () => {
  assert.throws(
    () =>
      validateShareImage(
        { ...WEDDING_CONFIG.sharing, previewImageWidth: 7116 },
        new URL('../public', import.meta.url).pathname,
      ),
    /khác kích thước/,
  );
  assert.throws(
    () =>
      validateShareImage(
        { ...WEDDING_CONFIG.sharing, previewImageType: 'image/png' },
        new URL('../public', import.meta.url).pathname,
      ),
    /không đúng định dạng/,
  );
});

test('Meta app ID is included only when a real configured value is present', () => {
  const metadata = renderShareMetadata({ ...WEDDING_CONFIG.sharing, facebookAppId: '1234567890' });
  assert.match(metadata, /property="fb:app_id" content="1234567890"/);
});
