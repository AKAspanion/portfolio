export const MAX_IMAGE_WIDTH = 2000;
export const MAX_IMAGE_MB = 10;

/** firestore.rules refuses a cover that is higher. */
const MAX_IMAGE_HEIGHT = 10000;
const WEBP = 'image/webp';
const QUALITY = 0.85;

/** The size the image is shrunk to, in whole pixels. It never grows. */
export function fitWidth(
  width: number,
  height: number,
): { width: number; height: number } {
  const scale = Math.min(1, MAX_IMAGE_WIDTH / width, MAX_IMAGE_HEIGHT / height);
  const fit = (length: number) => Math.max(1, Math.round(length * scale));
  return { width: fit(width), height: fit(height) };
}

/** The image as WebP, small enough to upload. */
export async function resizeImage(
  file: File,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = fitWidth(bitmap.width, bitmap.height);
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  context?.drawImage(bitmap, 0, 0, size.width, size.height);
  bitmap.close();

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, WEBP, QUALITY),
  );
  // Without a context the canvas would encode as a blank image.
  if (!context || !blob) throw new Error('image-not-encoded');
  // A browser that can't write WebP gives a PNG instead of failing.
  if (blob.type !== WEBP) throw new Error('webp-unsupported');
  if (blob.size > MAX_IMAGE_MB * 1024 * 1024) {
    throw new Error('image-too-large');
  }
  return { blob, ...size };
}
