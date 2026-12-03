// Stores uploaded photos in Supabase Storage and gives back their address.

import { randomUUID } from 'node:crypto';
import { supabase } from './supabase.js';

export const IMAGE_BUCKET = 'product-images';
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;

// A file is judged by its first bytes, not by its name.
const TYPES = [
  { mime: 'image/jpeg', extension: 'jpg', matches: (b) => b.toString('hex', 0, 3) === 'ffd8ff' },
  { mime: 'image/png', extension: 'png', matches: (b) => b.toString('hex', 0, 8) === '89504e470d0a1a0a' },
  { mime: 'image/gif', extension: 'gif', matches: (b) => /^GIF8[79]a$/.test(b.toString('latin1', 0, 6)) },
  {
    mime: 'image/webp',
    extension: 'webp',
    matches: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP',
  },
];

// Returns the public address, or null when the file is not a photo.
export async function storeImage(bytes) {
  const type = Buffer.isBuffer(bytes) && TYPES.find((candidate) => candidate.matches(bytes));
  if (!type) return null;

  const name = `${randomUUID()}.${type.extension}`;
  const bucket = () => supabase.storage.from(IMAGE_BUCKET);
  const upload = () => bucket().upload(name, bytes, { contentType: type.mime, cacheControl: '31536000' });

  let { error } = await upload();

  // The very first upload: create the public folder ("bucket") for photos.
  if (error && /bucket not found/i.test(error.message)) {
    const created = await supabase.storage.createBucket(IMAGE_BUCKET, {
      public: true,
      fileSizeLimit: MAX_IMAGE_BYTES,
      allowedMimeTypes: TYPES.map((candidate) => candidate.mime),
    });
    if (created.error && !/already exists/i.test(created.error.message)) {
      throw new Error(`Storage error: ${created.error.message}`);
    }
    ({ error } = await upload());
  }

  if (error) throw new Error(`Storage error: ${error.message}`);
  return bucket().getPublicUrl(name).data.publicUrl;
}
