interface ShareSettings {
  baseUrl: string;
  previewTitle: string;
  previewDescription: string;
  previewImage: string;
  previewImageAlt: string;
  previewImageWidth: number;
  previewImageHeight: number;
}
const escape = (value: string | number) =>
  String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[char]!,
  );

// Render into the source HTML so social crawlers do not have to execute React.
export function renderShareMetadata(share: ShareSettings): string {
  const baseUrl = new URL(share.baseUrl);
  if (baseUrl.protocol !== 'https:')
    throw new Error('sharing.baseUrl must be a public HTTPS address');
  const image = new URL(share.previewImage, baseUrl);
  if (image.protocol !== 'https:') throw new Error('The preview image must use HTTPS');
  const meta = (attribute: 'name' | 'property', key: string, value: string | number) =>
    `<meta ${attribute}="${key}" content="${escape(value)}" />`;
  return [
    `<title>${escape(share.previewTitle)}</title>`,
    meta('name', 'description', share.previewDescription),
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', 'vi_VN'),
    meta('property', 'og:site_name', share.previewTitle),
    meta('property', 'og:title', share.previewTitle),
    meta('property', 'og:description', share.previewDescription),
    // Do not point og:url/canonical at the homepage: preserve each original ?i= invitation link.
    meta('property', 'og:image', image.href),
    meta('property', 'og:image:secure_url', image.href),
    meta('property', 'og:image:type', 'image/png'),
    meta('property', 'og:image:width', share.previewImageWidth),
    meta('property', 'og:image:height', share.previewImageHeight),
    meta('property', 'og:image:alt', share.previewImageAlt),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', share.previewTitle),
    meta('name', 'twitter:description', share.previewDescription),
    meta('name', 'twitter:image', image.href),
    meta('name', 'twitter:image:alt', share.previewImageAlt),
  ].join('\n    ');
}
