import test from 'node:test';
import assert from 'node:assert/strict';
import worker, { rewriteShareHtml, invitationUrl } from '../cloudflare/share-preview-worker.js';
const html =
  '<html><head><meta property="og:url" content="https://bidtech.id.vn/"/><meta property="og:image" content="https://bidtech.id.vn/image.jpg"/></head><body>App</body></html>';

test('each short invitation has its own canonical URL; tracking does not change it', () => {
  const result = rewriteShareHtml(html, 'https://bidtech.id.vn/?i=L6oGMVhC&v=4&fbclid=test');
  assert.match(result, /property="og:url" content="https:\/\/bidtech.id.vn\/\?i=L6oGMVhC"/);
  assert.equal((result.match(/property="og:url"/g) || []).length, 1);
  assert.match(result, /og:image/);
  assert.equal(
    invitationUrl('https://bidtech.id.vn/?i=other123'),
    'https://bidtech.id.vn/?i=other123',
  );
  assert.match(rewriteShareHtml(html, 'https://bidtech.id.vn/?to=A%26B&g=b'), /to=A%26B&amp;g=b/);
});

test('HTML fetch strips Range, returns full metadata and avoids cross-guest caching', async (t) => {
  t.mock.method(globalThis, 'fetch', async (request) => {
    assert.equal(request.headers.get('range'), null);
    assert.equal(request.headers.get('if-none-match'), null);
    return new Response(html, {
      headers: { 'content-type': 'text/html', etag: 'old', 'content-range': 'bytes 0-10/100' },
    });
  });
  const response = await worker.fetch(
    new Request('https://bidtech.id.vn/?i=L6oGMVhC', {
      headers: { Range: 'bytes=0-100', 'If-None-Match': 'old' },
    }),
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('x-wedding-share'), 'per-invitation-v1');
  assert.match(response.headers.get('cache-control'), /no-store/);
  assert.equal(response.headers.get('etag'), null);
  assert.equal(response.headers.get('content-range'), null);
  assert.match(await response.text(), /i=L6oGMVhC/);
});

test('image requests pass through and partial origin responses are never misrepresented', async (t) => {
  const image = new Response('image', { headers: { 'content-type': 'image/jpeg' } });
  t.mock.method(globalThis, 'fetch', async () => image);
  assert.equal(await worker.fetch(new Request('https://bidtech.id.vn/image.jpg')), image);
  const partial = new Response('partial', {
    status: 206,
    headers: { 'content-type': 'text/html' },
  });
  t.mock.method(globalThis, 'fetch', async () => partial);
  assert.equal(await worker.fetch(new Request('https://bidtech.id.vn/')), partial);
});
