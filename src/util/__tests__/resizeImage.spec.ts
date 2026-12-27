import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { fitWidth, MAX_IMAGE_MB, resizeImage } from '@/util/resizeImage';

describe('fitWidth', () => {
  const size = (width: number, height: number) => ({ width, height });

  it.each([
    ['a wide image', size(4000, 3000), size(2000, 1500)],
    ['a small image, unchanged', size(800, 600), size(800, 600)],
    ['a size that does not divide evenly', size(3000, 1001), size(2000, 667)],
    // firestore.rules lets no cover over 10000 high in.
    ['a tall screenshot', size(1000, 20000), size(500, 10000)],
    ['a thin strip', size(9000, 1), size(2000, 1)],
  ])('fits %s', (_, { width, height }, fitted) => {
    expect(fitWidth(width, height)).toEqual(fitted);
  });
});

describe('resizeImage', () => {
  const file = new File(['photo'], 'photo.jpg', { type: 'image/jpeg' });
  const bitmap = { width: 4000, height: 3000, close: vi.fn() };
  const drawImage = vi.fn();
  let encoded: Blob | null;
  let canvas: { width: number; height: number };
  let askedFor: string | undefined;

  beforeEach(() => {
    encoded = new Blob(['webp'], { type: 'image/webp' });
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      drawImage,
    } as unknown as GPUCanvasContext);
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      function (this: HTMLCanvasElement, done, type) {
        canvas = { width: this.width, height: this.height };
        askedFor = type;
        done(encoded);
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('encodes the resized image as WebP', async () => {
    await expect(resizeImage(file)).resolves.toEqual({
      blob: encoded,
      width: 2000,
      height: 1500,
    });
    expect(createImageBitmap).toHaveBeenCalledWith(file);
    expect(canvas).toEqual({ width: 2000, height: 1500 });
    expect(drawImage).toHaveBeenCalledExactlyOnceWith(bitmap, 0, 0, 2000, 1500);
    expect(askedFor).toBe('image/webp');
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('refuses a result over the size limit', async () => {
    const limit = MAX_IMAGE_MB * 1024 * 1024;
    encoded = new Blob([new Uint8Array(limit + 1)], { type: 'image/webp' });
    await expect(resizeImage(file)).rejects.toThrow('image-too-large');
    encoded = new Blob([new Uint8Array(limit)], { type: 'image/webp' });
    await expect(resizeImage(file)).resolves.toHaveProperty('blob', encoded);
  });

  it('refuses another format, which a browser that cannot write WebP gives', async () => {
    encoded = new Blob(['png'], { type: 'image/png' });
    await expect(resizeImage(file)).rejects.toThrow('webp-unsupported');
  });

  it('rejects when the image cannot be encoded', async () => {
    encoded = null;
    await expect(resizeImage(file)).rejects.toThrow('image-not-encoded');
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('rejects when there is no canvas to draw on, rather than give a blank', async () => {
    vi.mocked(HTMLCanvasElement.prototype).getContext.mockReturnValue(null);
    await expect(resizeImage(file)).rejects.toThrow('image-not-encoded');
  });

  it('rejects when the file is not an image', async () => {
    vi.mocked(createImageBitmap).mockRejectedValue(new Error('not an image'));
    await expect(resizeImage(file)).rejects.toThrow('not an image');
  });
});
