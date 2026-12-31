import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 3 — Conversations', () => {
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

  async function registerTestUser(username) {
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

  it('creates or retrieves a direct conversation idempotently and updates preferences', async () => {
    const alice = await registerTestUser('alice_conv');
    const bob = await registerTestUser('bob_conv');

    const createRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ participantId: bob.userId });

    expect(createRes.status).toBe(201);
    const convId = createRes.body.data.conversation._id;
    expect(createRes.body.data.conversation.type).toBe('direct');

    // Second call from Bob returns the same conversation (200)
    const getSameRes = await request(app)
      .post('/api/v1/conversations')
      .set('Authorization', `Bearer ${bob.accessToken}`)
      .send({ participantId: alice.userId });
    expect(getSameRes.status).toBe(200);
    expect(getSameRes.body.data.conversation._id).toBe(convId);

    // Pin & archive preferences for Alice
    const prefRes = await request(app)
      .patch(`/api/v1/conversations/${convId}/preferences`)
      .set('Authorization', `Bearer ${alice.accessToken}`)
      .send({ isPinned: true, isArchived: true });
    expect(prefRes.status).toBe(200);
    expect(prefRes.body.data.conversation.selfState.isPinned).toBe(true);
    expect(prefRes.body.data.conversation.selfState.isArchived).toBe(true);

    // Filter archived vs non-archived
    const archivedList = await request(app)
      .get('/api/v1/conversations?archived=true')
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(archivedList.status).toBe(200);
    expect(archivedList.body.data.conversations).toHaveLength(1);

    const activeList = await request(app)
      .get('/api/v1/conversations?archived=false')
      .set('Authorization', `Bearer ${alice.accessToken}`);
    expect(activeList.status).toBe(200);
    expect(activeList.body.data.conversations).toHaveLength(0);
  });
});
