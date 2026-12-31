import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 4 — Groups & Permissions', () => {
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

  it('creates a group, enforces admin permissions, manages roles, invite links, and group messaging', async () => {
    const owner = await registerUser('grp_owner');
    const member = await registerUser('grp_member');
    const outsider = await registerUser('grp_outsider');

    // Create group with owner + member
    const createRes = await request(app)
      .post('/api/v1/groups')
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({
        name: 'Lee Chat Core',
        description: 'Backend team',
        memberIds: [member.userId],
        settings: { onlyAdminsCanMessage: true },
      });

    expect(createRes.status).toBe(201);
    const groupId = createRes.body.data.group._id;
    const conversationId = createRes.body.data.group.conversationId;
    expect(createRes.body.data.group.memberCount).toBe(2);

    // Non-admin member cannot send message when onlyAdminsCanMessage is true
    const blockedMsgRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${member.accessToken}`)
      .send({
        clientMessageId: 'grp-msg-blocked',
        encryptedPayload: { ciphertext: 'enc:hi' },
      });
    expect(blockedMsgRes.status).toBe(403);

    // Non-admin member cannot add members when onlyAdminsCanAddMembers is true
    const blockedAddRes = await request(app)
      .post(`/api/v1/groups/${groupId}/members`)
      .set('Authorization', `Bearer ${member.accessToken}`)
      .send({ memberIds: [outsider.userId] });
    expect(blockedAddRes.status).toBe(403);

    // Owner promotes member to admin
    const roleRes = await request(app)
      .patch(`/api/v1/groups/${groupId}/members/${member.userId}/role`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ role: 'admin' });
    expect(roleRes.status).toBe(200);

    // Promoted admin can now send a message to the group conversation
    const allowedMsgRes = await request(app)
      .post(`/api/v1/conversations/${conversationId}/messages`)
      .set('Authorization', `Bearer ${member.accessToken}`)
      .send({
        clientMessageId: 'grp-msg-ok',
        encryptedPayload: { ciphertext: 'enc:admin-hi' },
      });
    expect(allowedMsgRes.status).toBe(201);

    // Rotate invite link & let outsider join
    const inviteRes = await request(app)
      .post(`/api/v1/groups/${groupId}/invite-link`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    expect(inviteRes.status).toBe(200);
    const { inviteCode } = inviteRes.body.data;

    const joinRes = await request(app)
      .post(`/api/v1/groups/join/${inviteCode}`)
      .set('Authorization', `Bearer ${outsider.accessToken}`);
    expect(joinRes.status).toBe(200);
    expect(joinRes.body.data.group.memberCount).toBe(3);

    // Owner removes outsider
    const removeRes = await request(app)
      .delete(`/api/v1/groups/${groupId}/members/${outsider.userId}`)
      .set('Authorization', `Bearer ${owner.accessToken}`);
    expect(removeRes.status).toBe(200);
    expect(removeRes.body.data.group.memberCount).toBe(2);
  });
});
