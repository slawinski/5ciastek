import { createHash } from 'node:crypto';
import { APIError } from 'payload';
import sharp from 'sharp';

export const maxPhotoInputBytes = 6 * 1024 * 1024;
const maxPixels = 24_000_000;
export const maxPhotoSide = 1600;
const maxJpegBytes = 512 * 1024;
export const maxPhotoBase64Length = 4 * Math.ceil(maxJpegBytes / 3);
export const invalidPhoto = () => new APIError('Wybierz pojedyncze zdjęcie JPEG lub PNG w dozwolonym rozmiarze.', 400);
export const photoDigest = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

const pngSignature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

// Some decoders expose only the default PNG frame. Check animation chunks ourselves,
// stepping by chunk length so compressed pixels and metadata are not mistaken for chunks.
function stillPng(bytes: Buffer) {
  for (let i = pngSignature.length; i + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(i);
    const type = bytes.toString('ascii', i + 4, i + 8);
    i += 12 + length;
    if (i > bytes.length || type === 'acTL' || type === 'fcTL' || type === 'fdAT') return false;
    if (type === 'IEND') return length === 0 && i === bytes.length;
  }
  return false;
}

// Follow JPEG segment boundaries through each scan. Reject MPO and any bytes
// after the first EOI rather than silently keeping the first of several images.
function stillJpeg(bytes: Buffer) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return false;
  let inScan = false;
  let sawScan = false;
  for (let i = 2; i < bytes.length;) {
    if (inScan) i = bytes.indexOf(0xff, i);
    if (i < 0 || bytes[i++] !== 0xff) return false;
    while (bytes[i] === 0xff) i++;
    const marker = bytes[i++];
    if (inScan && (marker === 0 || (marker >= 0xd0 && marker <= 0xd7))) continue;
    if (marker === 0xd9) return sawScan && i === bytes.length;
    if (marker === 0xd8 || marker === 0 || i + 2 > bytes.length) return false;
    const length = bytes.readUInt16BE(i);
    if (length < 2 || i + length > bytes.length) return false;
    if (marker === 0xe2 && length >= 6 && bytes.toString('latin1', i + 2, i + 6) === 'MPF\0') return false;
    inScan = marker === 0xda;
    sawScan ||= inScan;
    i += length;
  }
  return false;
}

export async function normalizePhoto(bytes: Buffer) {
  if (bytes.length === 0 || bytes.length > maxPhotoInputBytes) throw invalidPhoto();
  const format = bytes.subarray(0, 8).equals(pngSignature) && stillPng(bytes) ? 'png' : stillJpeg(bytes) ? 'jpeg' : null;
  if (!format) throw invalidPhoto();
  try {
    const image = sharp(bytes, { autoOrient: true, failOn: 'warning', limitInputPixels: maxPixels });
    const { format: decoded, width, height, pages } = await image.metadata();
    if (decoded !== format || (pages ?? 1) !== 1 || !width || !height || width * height > maxPixels) throw invalidPhoto();
    const { data, info } = await image.resize(maxPhotoSide, maxPhotoSide, { fit: 'inside', withoutEnlargement: true })
      .flatten({ background: '#ffffff' }).jpeg({ quality: 80 }).toBuffer({ resolveWithObject: true });
    if (data.length > maxJpegBytes) throw invalidPhoto();
    return { jpegBase64: data.toString('base64'), digest: photoDigest(data), width: info.width, height: info.height };
  } catch {
    // Do not surface decoder diagnostics or any input metadata.
    throw invalidPhoto();
  }
}

/** Validate bounded storage without re-encoding or deriving retry identity from it. */
export function storedPhotoBytes({ jpegBase64, digest, width, height }: { jpegBase64?: unknown; digest?: unknown; width?: unknown; height?: unknown }) {
  const side = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= maxPhotoSide;
  if (!side(width) || !side(height) || typeof jpegBase64 !== 'string' || jpegBase64.length > maxPhotoBase64Length) return null;
  const bytes = Buffer.from(jpegBase64, 'base64');
  if (bytes.length > maxJpegBytes || bytes.toString('base64') !== jpegBase64 || !stillJpeg(bytes) || photoDigest(bytes) !== digest) return null;
  return bytes;
}
