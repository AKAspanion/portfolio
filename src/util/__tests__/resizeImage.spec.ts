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
  const webp = new Blob(['webp'], { type: 'image/webp' });
  const jpeg = new Blob(['jpeg'], { type: 'image/jpeg' });
  const png = new Blob(['png'], { type: 'image/png' });
  const bitmap = { width: 4000, height: 3000, close: vi.fn() };

  /** What the browser answers when asked for each type. */
  let answers: Record<string, Blob | null>;
  /** What was done to the canvas, in order. */
  let steps: unknown[][];

  const context = {
    fillStyle: '',
    fillRect(...area: number[]) {
      steps.push(['fill', this.fillStyle, ...area]);
    },
    drawImage(...args: unknown[]) {
      steps.push(['draw', ...args]);
    },
  };

  const drawn = ['draw', bitmap, 0, 0, 2000, 1500];
  const asWebp = ['encode', 'image/webp', 0.85, 2000, 1500];
  const asJpeg = ['encode', 'image/jpeg', 0.85, 2000, 1500];

  beforeEach(() => {
    answers = { 'image/webp': webp, 'image/jpeg': jpeg };
    steps = [];
    vi.stubGlobal('createImageBitmap', vi.fn().mockResolvedValue(bitmap));
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      context as unknown as GPUCanvasContext,
    );
    vi.spyOn(HTMLCanvasElement.prototype, 'toBlob').mockImplementation(
      function (this: HTMLCanvasElement, done, type = '', quality) {
        steps.push(['encode', type, quality, this.width, this.height]);
        done(answers[type] ?? null);
      },
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    vi.clearAllMocks();
  });

  it('encodes the resized image as WebP', async () => {
    const image = await resizeImage(file);
    expect(image).toEqual({ blob: webp, width: 2000, height: 1500 });
    expect(image.blob).toBe(webp);
    expect(createImageBitmap).toHaveBeenCalledWith(file);
    // Nothing is painted behind it: WebP keeps what is transparent.
    expect(steps).toEqual([drawn, asWebp]);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it.each([
    ['gives a PNG instead', png],
    ['gives nothing', null],
  ])('encodes it as JPEG on white when the browser %s', async (_, answer) => {
    answers['image/webp'] = answer;
    const image = await resizeImage(file);
    expect(image).toEqual({ blob: jpeg, width: 2000, height: 1500 });
    expect(image.blob).toBe(jpeg);
    expect(steps).toEqual([
      drawn,
      asWebp,
      ['fill', '#fff', 0, 0, 2000, 1500],
      drawn,
      asJpeg,
    ]);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it.each([
    ['nothing', null],
    ['another format', png],
  ])('rejects when both encodings give %s', async (_, answer) => {
    answers = { 'image/webp': answer, 'image/jpeg': answer };
    await expect(resizeImage(file)).rejects.toThrow('image-not-encoded');
    expect(steps).toContainEqual(asJpeg);
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it.each(['image/webp', 'image/jpeg'])(
    'refuses a result in %s over the size limit',
    async (type) => {
      const limit = MAX_IMAGE_MB * 1024 * 1024;
      answers = { [type]: new Blob([new Uint8Array(limit + 1)], { type }) };
      await expect(resizeImage(file)).rejects.toThrow('image-too-large');
      const largest = new Blob([new Uint8Array(limit)], { type });
      answers = { [type]: largest };
      expect((await resizeImage(file)).blob).toBe(largest);
    },
  );

  it('rejects when there is no canvas to draw on, rather than give a blank', async () => {
    vi.mocked(HTMLCanvasElement.prototype).getContext.mockReturnValue(null);
    await expect(resizeImage(file)).rejects.toThrow('image-not-encoded');
    expect(bitmap.close).toHaveBeenCalledOnce();
  });

  it('rejects when the file is not an image', async () => {
    vi.mocked(createImageBitmap).mockRejectedValue(new Error('not an image'));
    await expect(resizeImage(file)).rejects.toThrow('not an image');
  });
});
