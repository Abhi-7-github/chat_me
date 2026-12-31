import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import path from 'node:path';
import { env } from '../config/env.js';
import { getCloudinaryClient, isCloudinaryConfigured } from '../config/cloudinary.js';

const LOCAL_UPLOAD_DIR = path.resolve(process.cwd(), env.LOCAL_UPLOAD_DIR || 'uploads');

function getProviderName() {
  if (env.STORAGE_PROVIDER === 'cloudinary' && isCloudinaryConfigured()) {
    return 'cloudinary';
  }
  return 'local';
}

export async function uploadMediaBuffer({ buffer, originalName, mimeType, folder = 'lee-chat' }) {
  const provider = getProviderName();
  const checksumSha256 = crypto.createHash('sha256').update(buffer).digest('hex');

  if (provider === 'cloudinary') {
    const client = getCloudinaryClient();
    const result = await new Promise((resolve, reject) => {
      const stream = client.uploader.upload_stream(
        {
          folder,
          resource_type: 'auto',
          public_id: `${Date.now()}-${crypto.randomUUID()}`,
        },
        (error, uploaded) => {
          if (error) return reject(error);
          return resolve(uploaded);
        },
      );
      stream.end(buffer);
    });

    return {
      storageProvider: 'cloudinary',
      storageKey: result.public_id,
      url: result.secure_url,
      checksumSha256,
    };
  }

  // Local disk storage fallback (never stores media bytes in MongoDB)
  await fs.mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  const ext = path.extname(originalName || '').slice(0, 16);
  const storageKey = `${Date.now()}-${crypto.randomUUID()}${ext}`;
  const filePath = path.join(LOCAL_UPLOAD_DIR, storageKey);
  await fs.writeFile(filePath, buffer);

  return {
    storageProvider: 'local',
    storageKey,
    url: null,
    checksumSha256,
    mimeType,
  };
}

export async function getMediaReadStream({ storageProvider, storageKey }) {
  if (storageProvider === 'local') {
    const safeKey = path.basename(storageKey);
    const filePath = path.join(LOCAL_UPLOAD_DIR, safeKey);
    await fs.access(filePath);
    return {
      type: 'stream',
      stream: createReadStream(filePath),
    };
  }

  if (storageProvider === 'cloudinary') {
    const client = getCloudinaryClient();
    if (!client) {
      throw new Error('Cloudinary is not configured');
    }
    const url = client.url(storageKey, { secure: true });
    return {
      type: 'redirect',
      url,
    };
  }

  throw new Error(`Unsupported storage provider: ${storageProvider}`);
}

export async function deleteStoredMedia({ storageProvider, storageKey }) {
  if (storageProvider === 'local') {
    const safeKey = path.basename(storageKey);
    const filePath = path.join(LOCAL_UPLOAD_DIR, safeKey);
    await fs.rm(filePath, { force: true });
    return;
  }

  if (storageProvider === 'cloudinary') {
    const client = getCloudinaryClient();
    if (client) {
      await client.uploader.destroy(storageKey, { resource_type: 'auto' });
    }
  }
}
