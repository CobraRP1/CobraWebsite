/**
 * Intrinsic size of an image in public/, read at build time.
 *
 * Every <img> gets width/height so the browser reserves its space before the
 * image loads (no layout shift; also keeps text in place at high zoom). Images
 * come from YAML, so the size is read from the file itself instead of being
 * typed by hand. Supports JPEG and PNG (the formats used in public/assets/);
 * anything else returns {} and the <img> simply has no size attributes.
 *
 *   <img src={href(p)} {...imageSize(p)} alt="…" />
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface ImageSize {
  width?: number;
  height?: number;
}

const cache = new Map<string, ImageSize>();

export function imageSize(publicPath: string): ImageSize {
  const cached = cache.get(publicPath);
  if (cached) return cached;

  let size: ImageSize = {};
  try {
    const buf = readFileSync(join(process.cwd(), 'public', publicPath.replace(/^\//, '')));
    size = readPng(buf) ?? readJpeg(buf) ?? {};
  } catch {
    size = {};
  }
  cache.set(publicPath, size);
  return size;
}

function readPng(buf: Buffer): ImageSize | null {
  // 8-byte signature, then the IHDR chunk: width and height as 32-bit big-endian.
  if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47) return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

function readJpeg(buf: Buffer): ImageSize | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) return null;
    const marker = buf[offset + 1];
    // Start-of-frame markers (C0–CF except C4 DHT, C8 JPG, CC DAC) hold the size.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return { height: buf.readUInt16BE(offset + 5), width: buf.readUInt16BE(offset + 7) };
    }
    offset += 2 + buf.readUInt16BE(offset + 2);
  }
  return null;
}
