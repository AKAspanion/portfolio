export const MAX_IMAGE_WIDTH = 2000;
export const MAX_IMAGE_MB = 10;

/** firestore.rules refuses a cover that is higher. */
const MAX_IMAGE_HEIGHT = 10000;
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

/**
 * The canvas in the type asked for, or null. A browser that can't write a type
 * gives a PNG instead of failing.
 */
async function encode(
  canvas: HTMLCanvasElement,
  type: 'image/webp' | 'image/jpeg',
): Promise<Blob | null> {
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, type, QUALITY),
  );
  return blob?.type === type ? blob : null;
}

/** The bitmap at that size, as WebP, or as JPEG where WebP can't be written. */
async function draw(
  bitmap: ImageBitmap,
  { width, height }: { width: number; height: number },
): Promise<Blob | null> {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  // Without a context the canvas would encode as a blank image.
  if (!context) return null;

  context.drawImage(bitmap, 0, 0, width, height);
  const webp = await encode(canvas, 'image/webp');
  if (webp) return webp;

  // JPEG has no transparency, and what was transparent would turn black.
  context.fillStyle = '#fff';
  context.fillRect(0, 0, width, height);
  context.drawImage(bitmap, 0, 0, width, height);
  return encode(canvas, 'image/jpeg');
}

/** The image as WebP or JPEG, small enough to upload. */
export async function resizeImage(
  file: File,
): Promise<{ blob: Blob; width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = fitWidth(bitmap.width, bitmap.height);
  const blob = await draw(bitmap, size).finally(() => bitmap.close());
  if (!blob) throw new Error('image-not-encoded');
  if (blob.size > MAX_IMAGE_MB * 1024 * 1024) {
    throw new Error('image-too-large');
  }
  return { blob, ...size };
}
