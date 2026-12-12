import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { renderShareMetadata } from '../scripts/share-metadata.ts';
import { WEDDING_CONFIG } from '../src/config.ts';

test('social metadata includes the couple and a public absolute image URL without running JavaScript', () => {
  const metadata = renderShareMetadata(WEDDING_CONFIG.sharing);
  assert.match(metadata, /property="og:title" content="Thiệp cưới Vũ Bảo &amp; Quỳnh Như/);
  assert.match(
    metadata,
    /property="og:image" content="https:\/\/bidtech\.id\.vn\/wedding-share-20261212\.png"/,
  );
  assert.match(metadata, /name="twitter:card" content="summary_large_image"/);
  assert.doesNotMatch(metadata, /property="og:url"|rel="canonical"/);
});

test('metadata safely escapes editable titles and supports a repository subpath', () => {
  const metadata = renderShareMetadata({
    ...WEDDING_CONFIG.sharing,
    baseUrl: 'https://example.com/wedding/',
    previewTitle: 'A & B "hello" <test>',
  });
  assert.match(metadata, /A &amp; B &quot;hello&quot; &lt;test&gt;/);
  assert.match(metadata, /https:\/\/example\.com\/wedding\/wedding-share-20261212\.png/);
});

test('the real share image is 1200 by 630, copied as a small standalone PNG', () => {
  const image = readFileSync(new URL('../public/wedding-share-20261212.png', import.meta.url));
  assert.equal(image.readUInt32BE(16), 1200);
  assert.equal(image.readUInt32BE(20), 630);
  assert.ok(image.byteLength < 1_000_000);
});
