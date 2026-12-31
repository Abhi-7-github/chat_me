import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { runCleanupExpiredStatus } from '../../src/jobs/cleanupExpiredStatus.js';
import { runScheduledMessagesJob } from '../../src/jobs/scheduledMessages.js';
import { Status } from '../../src/models/Status.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 7 — Contacts, Status, Calls, Notifications, Search & Jobs', () => {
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

  it('manages contacts, status feed, views, reactions, and expired status cleanup', async () => {
    const alice = await registerUser('m7_alice');
    const bob = await registerUser('m7_bob');

    // Bob adds Alice as a contact so he can see her 'contacts' status
    const addContactRes = await request(app)
      .post('/api/v1/contacts')
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({ contactUserId: alice.userId, nickname: 'Alice M7', isFavorite: true });
    expect(addContactRes.status).toBe(201);

    // Alice posts a text status
    const statusRes = await request(app)
      .post('/api/v1/status')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ mediaType: 'text', textContent: 'Hello Lee Chat!', privacy: 'contacts' });
    expect(statusRes.status).toBe(201);
    const statusId = statusRes.body.data.status._id;

    // Bob sees Alice's status in feed
    const feedRes = await request(app)
      .get('/api/v1/status/feed')
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.data.statuses).toHaveLength(1);

    // Bob views and reacts
    const viewRes = await request(app)
      .post(`/api/v1/status/${statusId}/view`)
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(viewRes.status).toBe(200);
    expect(viewRes.body.data.viewersCount).toBe(1);

    const reactRes = await request(app)
      .post(`/api/v1/status/${statusId}/reactions`)
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({ emoji: '🔥' });
    expect(reactRes.status).toBe(200);

    // Expire status and run cleanup job
    await Status.updateOne({ _id: statusId }, { $set: { expiresAt: new Date(Date.now() - 1000) } });
    const deletedCount = await runCleanupExpiredStatus();
    expect(deletedCount).toBe(1);
  });

  it('handles calls, push tokens, search, and scheduled message dispatch', async () => {
    const alice = await registerUser('call_alice');
    const bob = await registerUser('call_bob');

    // Push token registration
    const pushRes = await request(app)
      .post('/api/v1/notifications/push-token')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ pushToken: 'fcm-test-token', pushProvider: 'fcm' });
    expect(pushRes.status).toBe(200);
    expect(pushRes.body.data.pushProvider).toBe('fcm');

    // Search users
    const searchRes = await request(app)
      .get('/api/v1/search/users?q=call_bob')
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.users).toHaveLength(1);
    expect(searchRes.body.data.users[0].username).toBe('call_bob');

    // Start and complete a call
    const callRes = await request(app)
      .post('/api/v1/calls')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ calleeIds: [bob.userId], callType: 'video' });
    expect(callRes.status).toBe(201);
    const callId = callRes.body.data.call._id;

    const answerRes = await request(app)
      .patch(`/api/v1/calls/${callId}/status`)
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({ status: 'ongoing' });
    expect(answerRes.status).toBe(200);

    const endRes = await request(app)
      .patch(`/api/v1/calls/${callId}/status`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ status: 'ended' });
    expect(endRes.status).toBe(200);
    expect(endRes.body.data.call.status).toBe('ended');

    // Schedule a message and run dispatcher job
    const convRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ participantId: bob.userId });
    const convId = convRes.body.data.conversation._id;

    const schedRes = await request(app)
      .post(`/api/v1/conversations/${convId}/messages/schedule`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({
        clientMessageId: 'sched-msg-1',
        encryptedPayload: { ciphertext: 'enc:scheduled-hello' },
        sendAt: new Date(Date.now() + 60000).toISOString(),
      });
    expect(schedRes.status).toBe(201);

    // Run job with future clock to dispatch
    const dispatched = await runScheduledMessagesJob(new Date(Date.now() + 120000));
    expect(dispatched).toBe(1);

    const msgsRes = await request(app)
      .get(`/api/v1/conversations/${convId}/messages`)
      .set('Authorization', `Bearer ${bob.accessToken}`);
    expect(msgsRes.status).toBe(200);
    expect(msgsRes.body.data.messages).toHaveLength(1);
    expect(msgsRes.body.data.messages[0].clientMessageId).toBe('sched-msg-1');
  });
});
