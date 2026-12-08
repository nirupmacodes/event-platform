import multer from 'multer';
import crypto from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { config } from '../config.js';
import { HttpError } from '../utils/input.js';

export const imageUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

// The file name and MIME type come from the client and can lie, so look at the
// first bytes of the file instead.
function detectExtension(buffer) {
  const hex = buffer.subarray(0, 12).toString('hex');
  if (hex.startsWith('89504e470d0a1a0a')) return 'png';
  if (hex.startsWith('ffd8ff')) return 'jpg';
  if (hex.startsWith('47494638')) return 'gif';
  if (hex.startsWith('52494646') && hex.slice(16) === '57454250') return 'webp';
  return null;
}

function uploadToCloudinary(buffer) {
  return new Promise((resolve, reject) => {
    cloudinary.uploader
      .upload_stream({ folder: 'event-platform' }, (error, result) =>
        error ? reject(error) : resolve(result.secure_url),
      )
      .end(buffer);
  });
}

/** Stores an uploaded image and returns its URL. */
export async function saveImage(file) {
  const extension = detectExtension(file.buffer);
  if (!extension) throw new HttpError(400, 'Upload a PNG, JPG, GIF or WebP image');

  if (config.useCloudinary) return uploadToCloudinary(file.buffer);

  const name = `${crypto.randomUUID()}.${extension}`;
  await mkdir(config.uploadDir, { recursive: true });
  await writeFile(path.join(config.uploadDir, name), file.buffer);
  return `/uploads/${name}`;
}
