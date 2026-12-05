// Cloudinary serves only the pixels needed for each viewport, in an automatic format.
export function optimizedImage(src: string, width: number): string {
  if (!/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(src)) return src;
  return src.replace(
    '/image/upload/',
    `/image/upload/f_auto,q_auto,c_limit,w_${Math.round(width)}/`,
  );
}

export function responsiveImage(src: string, widths = [400, 640, 960, 1440]): string | undefined {
  if (optimizedImage(src, 400) === src) return undefined;
  return widths.map((width) => `${optimizedImage(src, width)} ${width}w`).join(', ');
}

// Match descriptors to real widths: c_limit never enlarges the original image.
export function albumImageSources(image: { url: string; width: number; height: number }) {
  const maxWidth = Math.min(image.width, 1920);
  const widths = [...[400, 640, 960, 1440].filter((width) => width < maxWidth), maxWidth];
  return {
    src: optimizedImage(image.url, Math.min(960, image.width)),
    srcSet: responsiveImage(image.url, widths),
    width: image.width,
    height: image.height,
  };
}

export const ALBUM_COVER_SIZES =
  '(max-width: 700px) calc(100vw - 40px), (max-width: 780px) calc(100vw - 80px), 700px';

export const LIGHTBOX_IMAGE_SIZES = '(max-width: 767px) calc(100vw - 32px), 896px';
