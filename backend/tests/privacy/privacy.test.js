import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 6 — Privacy, Blocking, Audit Logs & E2EE Keys', () => {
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
      deviceId: res.body.data.device._id,
      accessToken: res.body.data.tokens.accessToken,
    };
  }

  it('publishes device key bundles and atomically consumes one-time prekeys on fetch', async () => {
    const alice = await registerUser('e2ee_alice');
    const bob = await registerUser('e2ee_bob');

    const publishRes = await request(app)
      .put('/api/v1/privacy/keys/bundle')
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({
        registrationId: 4242,
        identityKeyPublic: 'identity-pub-key-bob-123456',
        signedPreKey: {
          keyId: 1,
          publicKey: 'signed-prekey-pub-bob-123456',
          signature: 'signed-prekey-sig-bob-123456',
        },
        oneTimePreKeys: [
          { keyId: 101, publicKey: 'otpk-101-pub-key-123456' },
          { keyId: 102, publicKey: 'otpk-102-pub-key-123456' },
        ],
      });

    expect(publishRes.status).toBe(200);
    expect(publishRes.body.data.unconsumedPreKeysCount).toBe(2);

    // Alice fetches Bob's bundles -> consumes 101
    const fetch1 = await request(app)
      .get(`/api/v1/privacy/keys/users/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(fetch1.status).toBe(200);
    expect(fetch1.body.data.bundles).toHaveLength(1);
    expect(fetch1.body.data.bundles[0].oneTimePreKey.keyId).toBe(101);

    // Second fetch -> consumes 102
    const fetch2 = await request(app)
      .get(`/api/v1/privacy/keys/users/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(fetch2.status).toBe(200);
    expect(fetch2.body.data.bundles[0].oneTimePreKey.keyId).toBe(102);

    // Bob checks remaining prekey count -> 0
    const countRes = await request(app)
      .get('/api/v1/privacy/keys/prekeys/count')
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(countRes.status).toBe(200);
    expect(countRes.body.data.unconsumedPreKeysCount).toBe(0);
  });

  it('blocks users, prevents direct messaging while blocked, reports users, and records audit logs', async () => {
    const alice = await registerUser('priv_alice');
    const bob = await registerUser('priv_bob');

    // Create direct conversation before blocking
    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ participantId: bob.userId });
    const convId = convRes.body.data.conversation._id;

    // Alice blocks Bob
    const blockRes = await request(app)
      .post(`/api/v1/privacy/blocked/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(blockRes.status).toBe(200);

    // Bob cannot send a direct message to Alice
    const blockedSend = await request(app)
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({
        clientMessageId: 'blocked-msg-1',
        encryptedPayload: { ciphertext: 'enc:should-fail' },
      });
    expect(blockedSend.status).toBe(403);
    expect(blockedSend.body.code).toBe('USER_BLOCKED');

    // Alice reports Bob
    const reportRes = await request(app)
      .post('/api/v1/privacy/report')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({
        reportedUserId: bob.userId,
        conversationId: convId,
        reason: 'spam',
        details: 'Unwanted messages',
      });
    expect(reportRes.status).toBe(201);

    // Alice unblocks Bob
    const unblockRes = await request(app)
      .delete(`/api/v1/privacy/blocked/${bob.userId}`)
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(unblockRes.status).toBe(200);

    // Bob can now send message
    const allowedSend = await request(app)
      .post(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({
        clientMessageId: 'unblocked-msg-1',
        encryptedPayload: { ciphertext: 'enc:now-works' },
      });
    expect(allowedSend.status).toBe(201);

    // Audit logs recorded Alice's security actions
    const logsRes = await request(app)
      .get('/api/v1/privacy/audit-logs')
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(logsRes.status).toBe(200);
    const actions = logsRes.body.data.logs.map((l) => l.action);
    expect(actions).toContain('USER_BLOCKED');
    expect(actions).toContain('USER_REPORTED');
    expect(actions).toContain('USER_UNBLOCKED');
  });
});
