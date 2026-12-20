export interface ImageDimensions {
  width: number;
  height: number;
}

export const MIN_IMAGE_WIDTH = 400;
export const MIN_IMAGE_HEIGHT = 300;
export const MIN_ASPECT_RATIO = 0.5;
export const MAX_ASPECT_RATIO = 3.0;

/**
 * Extracts width and height from PNG, JPEG, or WebP buffers without external deps.
 * Returns null if the buffer header is invalid or unsupported.
 */
export function getImageDimensions(buffer: Buffer, mimetype: string): ImageDimensions | null {
  if (!buffer || buffer.length < 24) return null;

  // PNG: 8-byte signature + IHDR chunk (width at 16, height at 20, big-endian)
  if (
    mimetype === 'image/png' &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return {
      width: buffer.readUInt32BE(16),
      height: buffer.readUInt32BE(20),
    };
  }

  // JPEG: scan SOF0..SOF3 / SOF5..SOF7 / SOF9..SOF11 / SOF13..SOF15 markers
  if ((mimetype === 'image/jpeg' || mimetype === 'image/jpg') && buffer[0] === 0xff && buffer[1] === 0xd8) {
    let offset = 2;
    while (offset + 9 < buffer.length) {
      if (buffer[offset] !== 0xff) {
        offset++;
        continue;
      }
      const marker = buffer[offset + 1]!;
      // Standalone markers (RST, SOI, EOI, TEM)
      if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
        offset += 2;
        continue;
      }
      const isSOF =
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf);
      if (isSOF) {
        return {
          height: buffer.readUInt16BE(offset + 5),
          width: buffer.readUInt16BE(offset + 7),
        };
      }
      const segmentLen = buffer.readUInt16BE(offset + 2);
      if (segmentLen < 2) break;
      offset += 2 + segmentLen;
    }
    return null;
  }

  // WebP: RIFF....WEBP followed by VP8 / VP8L / VP8X
  if (
    mimetype === 'image/webp' &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP'
  ) {
    const chunk = buffer.toString('ascii', 12, 16);
    if (chunk === 'VP8 ' && buffer.length >= 30) {
      return {
        width: buffer.readUInt16LE(26) & 0x3fff,
        height: buffer.readUInt16LE(28) & 0x3fff,
      };
    }
    if (chunk === 'VP8L' && buffer.length >= 25) {
      const bits = buffer.readUInt32LE(21);
      return {
        width: (bits & 0x3fff) + 1,
        height: ((bits >> 14) & 0x3fff) + 1,
      };
    }
    if (chunk === 'VP8X' && buffer.length >= 30) {
      const width = 1 + (buffer[24]! | (buffer[25]! << 8) | (buffer[26]! << 16));
      const height = 1 + (buffer[27]! | (buffer[28]! << 8) | (buffer[29]! << 16));
      return { width, height };
    }
  }

  return null;
}

export function validateImageDimensions(
  buffer: Buffer,
  mimetype: string
): { valid: true; width: number; height: number } | { valid: false; reason: string } {
  const dims = getImageDimensions(buffer, mimetype);
  if (!dims || dims.width <= 0 || dims.height <= 0) {
    return { valid: false, reason: 'Invalid or corrupted image file. Please upload a valid JPEG, PNG, or WebP photo.' };
  }

  if (dims.width < MIN_IMAGE_WIDTH || dims.height < MIN_IMAGE_HEIGHT) {
    return {
      valid: false,
      reason: `Image dimensions (${dims.width}×${dims.height}px) are too small. Minimum required is ${MIN_IMAGE_WIDTH}×${MIN_IMAGE_HEIGHT}px.`,
    };
  }

  const ratio = dims.width / dims.height;
  if (ratio < MIN_ASPECT_RATIO || ratio > MAX_ASPECT_RATIO) {
    return {
      valid: false,
      reason: `Image aspect ratio (${dims.width}×${dims.height}px) is too narrow or wide. Please use a standard landscape or 4:3 photo.`,
    };
  }

  return { valid: true, width: dims.width, height: dims.height };
}
