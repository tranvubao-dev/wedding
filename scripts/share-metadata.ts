import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

interface ShareSettings {
  baseUrl: string;
  facebookAppId?: string;
  previewTitle: string;
  previewDescription: string;
  previewImage: string;
  previewImageType?: string;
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
    meta('name', 'robots', 'index, follow, max-image-preview:large'),
    `<link rel="image_src" href="${escape(image.href)}" />`,
    `<meta itemprop="name" content="${escape(share.previewTitle)}" />`,
    `<meta itemprop="description" content="${escape(share.previewDescription)}" />`,
    `<meta itemprop="image" content="${escape(image.href)}" />`,
    meta('property', 'og:type', 'website'),
    meta('property', 'og:locale', 'vi_VN'),
    meta('property', 'og:site_name', share.previewTitle),
    meta('property', 'og:title', share.previewTitle),
    meta('property', 'og:description', share.previewDescription),
    // All invitations share one public preview object. This metadata does not redirect the browser.
    meta('property', 'og:url', baseUrl.href),
    ...(share.facebookAppId?.trim()
      ? [meta('property', 'fb:app_id', share.facebookAppId.trim())]
      : []),
    meta('property', 'og:image', image.href),
    meta('property', 'og:image:url', image.href),
    meta('property', 'og:image:secure_url', image.href),
    meta('property', 'og:image:type', share.previewImageType || 'image/png'),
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

export function inspectShareImage(data: Buffer): { width: number; height: number; type: string } {
  if (
    data.length >= 24 &&
    data.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  ) {
    return { width: data.readUInt32BE(16), height: data.readUInt32BE(20), type: 'image/png' };
  }
  if (data.length >= 4 && data[0] === 0xff && data[1] === 0xd8) {
    let offset = 2;
    const frames = new Set([
      0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
    ]);
    while (offset + 4 < data.length) {
      if (data[offset++] !== 0xff) continue;
      let marker = data[offset++];
      while (marker === 0xff && offset < data.length) marker = data[offset++];
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x00 || marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7)) continue;
      const size = data.readUInt16BE(offset);
      if (size < 2 || offset + size > data.length) break;
      if (frames.has(marker) && size >= 7)
        return {
          width: data.readUInt16BE(offset + 5),
          height: data.readUInt16BE(offset + 3),
          type: 'image/jpeg',
        };
      offset += size;
    }
  }
  throw new Error('Ảnh chia sẻ cần là PNG hoặc JPEG hợp lệ.');
}

export function validateShareImage(share: ShareSettings, publicDir: string) {
  if (/^https?:\/\//.test(share.previewImage)) return;
  const path = resolve(publicDir, share.previewImage.replace(/^\.\//, '').replace(/^\//, ''));
  const data = readFileSync(path);
  const actual = inspectShareImage(data);
  if (actual.width !== share.previewImageWidth || actual.height !== share.previewImageHeight) {
    throw new Error(
      `Ảnh chia sẻ thực tế ${actual.width}×${actual.height}, khác kích thước trong config (${share.previewImageWidth}×${share.previewImageHeight}). Hãy dùng ảnh 1200×630 và cập nhật config.`,
    );
  }
  if (actual.type !== (share.previewImageType || 'image/png'))
    throw new Error('previewImageType không đúng định dạng ảnh chia sẻ.');
  if (data.length > 1_000_000)
    throw new Error(
      `Ảnh chia sẻ quá nặng (${(data.length / 1_000_000).toFixed(1)} MB). Hãy nén xuống dưới 1 MB để trình đọc link tải nhanh.`,
    );
}
