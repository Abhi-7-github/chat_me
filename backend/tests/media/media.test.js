import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 5 — Media Upload, Authorization & Storage', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  });

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  async function registerUser(username) {
    const res = await request(app).post('/api/v1/auth/register').send({
      username,
      displayName: username,
      email: `${username}@example.com`,
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: `dev-${username}`,
        deviceName: 'Chrome',
        platform: 'web',
      },
    });
    return {
      userId: res.body.data.user._id,
      accessToken: res.body.data.tokens.accessToken,
    };
  }

  it('uploads media, enforces conversation authorization on download, and allows uploader to delete', async () => {
    const alice = await registerUser('media_alice');
    const bob = await registerUser('media_bob');
    const outsider = await registerUser('media_outsider');

    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ participantId: bob.userId });
    const convId = convRes.body.data.conversation._id;

    // Unsupported MIME type rejected
    const badMimeRes = await request(app)
      .post('/api/v1/media/upload')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .field('conversationId', convId)
      .attach('file', Buffer.from('console.log(1)'), {
        filename: 'script.js',
        contentType: 'application/javascript',
      });
    expect(badMimeRes.status).toBe(400);
    expect(badMimeRes.body.code).toBe('UNSUPPORTED_MEDIA_TYPE');

    // Valid PNG upload
    const payloadBytes = Buffer.from('fake-png-binary-content');
    const uploadRes = await request(app)
      .post('/api/v1/media/upload')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .field('conversationId', convId)
      .field('isEncrypted', 'true')
      .field('encryptionAlgorithm', 'AES-256-GCM')
      .attach('file', payloadBytes, {
        filename: 'photo.png',
        contentType: 'image/png',
      });

    expect(uploadRes.status).toBe(201);
    const attachment = uploadRes.body.data.attachment;
    expect(attachment.mediaType).toBe('image');
    expect(attachment.storageProvider).toBe('local');
    expect(attachment.encryption.isEncrypted).toBe(true);

    // Outsider cannot read metadata or download
    const outsiderMeta = await request(app)
      .get(`/api/v1/media/${attachment._id}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    expect(outsiderMeta.status).toBe(404);

    const outsiderDownload = await request(app)
      .get(`/api/v1/media/${attachment._id}/download`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    expect(outsiderDownload.status).toBe(404);

    // Bob (conversation participant) can download the exact bytes
    const bobDownload = await request(app)
      .get(`/api/v1/media/${attachment._id}/download`)
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(bobDownload.status).toBe(200);
    expect(Buffer.compare(bobDownload.body, payloadBytes)).toBe(0);

    // Bob cannot delete Alice's attachment
    const bobDelete = await request(app)
      .delete(`/api/v1/media/${attachment._id}`)
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(bobDelete.status).toBe(403);

    // Alice deletes her attachment (cleans up stored file too)
    const aliceDelete = await request(app)
      .delete(`/api/v1/media/${attachment._id}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(aliceDelete.status).toBe(200);
  });
});
