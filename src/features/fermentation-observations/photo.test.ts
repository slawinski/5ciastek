// @vitest-environment node
import { createHash, randomBytes } from 'node:crypto';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { normalizePhoto } from './photo';

const image = (width = 40, height = 20) => sharp({ create: { width, height, channels: 3, background: '#c88744' } });

describe('crumb photo normalization', () => {
  it('orients JPEG and strips EXIF (including synthetic GPS) and profiles', async () => {
    const source = await image().withMetadata({ orientation: 6 }).withExifMerge({ IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '1/1 0/1 0/1' } }).jpeg().toBuffer();
    expect(await sharp(source).metadata()).toMatchObject({ orientation: 6, exif: expect.any(Buffer) });
    const photo = await normalizePhoto(source);
    expect(photo).toMatchObject({ width: 20, height: 40 });
    const bytes = Buffer.from(photo.jpegBase64, 'base64');
    expect(photo.digest).toBe(createHash('sha256').update(bytes).digest('hex'));
    const metadata = await sharp(bytes).metadata();
    expect(metadata).toMatchObject({ format: 'jpeg', width: 20, height: 40, hasProfile: false });
    expect(metadata.exif).toBeUndefined();
    expect(metadata.orientation).toBeUndefined();
  });

  it('normalizes PNG and caps the longest side without distortion', async () => {
    const photo = await normalizePhoto(await image(2000, 1000).png().toBuffer());
    expect(photo).toMatchObject({ width: 1600, height: 800 });
    expect((await sharp(Buffer.from(photo.jpegBase64, 'base64')).metadata()).format).toBe('jpeg');
  });

  it('rejects invalid, truncated, unsupported and multiple images', async () => {
    const jpeg = await image().jpeg().toBuffer();
    for (const bytes of [Buffer.from('not an image'), jpeg.subarray(0, -20), await image().webp().toBuffer(), Buffer.concat([jpeg, jpeg])]) {
      await expect(normalizePhoto(bytes)).rejects.toThrow();
    }
  });

  it('rejects source, pixel and normalized byte counts above the limits', async () => {
    const oversizedPixels = await image(6000, 4001).jpeg().toBuffer();
    const detailed = await sharp(randomBytes(1600 * 1600), { raw: { width: 1600, height: 1600, channels: 1 } }).png().toBuffer();
    for (const bytes of [Buffer.alloc(6 * 1024 * 1024 + 1), oversizedPixels, detailed]) {
      await expect(normalizePhoto(bytes)).rejects.toThrow();
    }
  });
});
