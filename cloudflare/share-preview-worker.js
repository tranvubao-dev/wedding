// Deploy as a Worker Route in front of the existing GitHub Pages DNS origin.
// No Supabase secrets, API tokens or account credentials are needed here.
const escapeAttribute = (value) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char],
  );

export function invitationUrl(requestUrl) {
  const url = new URL(requestUrl);
  for (const key of [...url.searchParams.keys()]) {
    if (key === 'v' || key === 'fbclid' || key.startsWith('utm_')) url.searchParams.delete(key);
  }
  url.hash = '';
  return url.href;
}

export function rewriteShareHtml(html, requestUrl) {
  const canonical = escapeAttribute(invitationUrl(requestUrl));
  const cleaned = html
    .replace(/<meta\b[^>]*\bproperty\s*=\s*["']og:url["'][^>]*>/gi, '')
    .replace(/<link\b[^>]*\brel\s*=\s*["']canonical["'][^>]*>/gi, '');
  return cleaned.replace(
    /<head\b[^>]*>/i,
    (head) => `${head}
    <meta property="og:url" content="${canonical}" />
    <link rel="canonical" href="${canonical}" />`,
  );
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    // Assets, APIs, QR codes and non-read operations pass through without modifications.
    if (!['GET', 'HEAD'].includes(request.method) || !['/', '/index.html'].includes(url.pathname)) {
      return fetch(request);
    }
    const headers = new Headers(request.headers);
    for (const name of ['Range', 'If-Range', 'If-None-Match', 'If-Modified-Since'])
      headers.delete(name);
    // On a Worker Route, fetch(request) reaches the existing DNS origin (GitHub Pages).
    const origin = await fetch(new Request(request, { headers }), {
      cf: { cacheEverything: false, cacheTtl: 0 },
    });
    if (origin.status !== 200 || !origin.headers.get('content-type')?.includes('text/html'))
      return origin;
    const responseHeaders = new Headers(origin.headers);
    for (const name of [
      'content-length',
      'content-encoding',
      'content-range',
      'accept-ranges',
      'etag',
      'last-modified',
    ])
      responseHeaders.delete(name);
    responseHeaders.set('content-type', 'text/html; charset=utf-8');
    responseHeaders.set('cache-control', 'private, no-store, max-age=0');
    responseHeaders.set('x-wedding-share', 'per-invitation-v1');
    const html =
      request.method === 'HEAD' ? null : rewriteShareHtml(await origin.text(), request.url);
    return new Response(html, { status: 200, headers: responseHeaders });
  },
};
