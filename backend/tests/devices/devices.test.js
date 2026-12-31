import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 2 — Device Management & User Profiles', () => {
  const app = createApp();

  beforeAll(async () => {
    await connectTestDb();
  }, 60000);

  beforeEach(async () => {
    await clearTestDb();
  });

  afterAll(async () => {
    await disconnectTestDb();
  });

  it('lists linked devices, updates device keys, and remotely revokes another device', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      username: 'frank',
      displayName: 'Frank',
      email: 'frank@example.com',
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: 'android-1',
        deviceName: 'Galaxy S25',
        platform: 'android',
        identityKeyPublic: 'pub-key-android-1',
      },
    });

    const mobileAccess = regRes.body.data.tokens.accessToken;
    const mobileDeviceId = regRes.body.data.device._id;

    // Login from a second independent device (web)
    const webLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'frank@example.com',
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: 'web-1',
        deviceName: 'Firefox on Linux',
        platform: 'web',
      },
    });

    const webAccess = webLogin.body.data.tokens.accessToken;

    // List devices from web
    const listRes = await request(app)
      .get('/api/v1/devices')
      .set('Authorization', `Bearer ${webAccess}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.devices).toHaveLength(2);

    const currentFlags = listRes.body.data.devices.map((d) => ({
      id: d.deviceIdentifier,
      isCurrent: d.isCurrent,
    }));
    expect(currentFlags).toContainEqual({ id: 'web-1', isCurrent: true });
    expect(currentFlags).toContainEqual({ id: 'android-1', isCurrent: false });

    // Update mobile device pushToken
    const patchRes = await request(app)
      .patch(`/api/v1/devices/${mobileDeviceId}`)
      .set('Authorization', `Bearer ${mobileAccess}`)
      .send({ pushToken: 'fcm-token-123', pushProvider: 'fcm' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.device.pushToken).toBe('fcm-token-123');

    // Web remotely revokes the mobile device
    const revokeRes = await request(app)
      .delete(`/api/v1/devices/${mobileDeviceId}`)
      .set('Authorization', `Bearer ${webAccess}`);
    expect(revokeRes.status).toBe(200);

    // Mobile access token is now rejected
    const mobileCheck = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${mobileAccess}`);
    expect(mobileCheck.status).toBe(401);
    expect(mobileCheck.body.code).toBe('DEVICE_REVOKED');
  });

  it('updates user profile and respects privacy settings on public profile lookup', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      username: 'grace',
      displayName: 'Grace',
      email: 'grace@example.com',
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: 'web-grace',
        deviceName: 'Chrome',
        platform: 'web',
      },
    });

    const token = regRes.body.data.tokens.accessToken;
    const userId = regRes.body.data.user._id;

    const patchRes = await request(app)
      .patch('/api/v1/users/me')
      .set('Authorization', `Bearer ${token}`)
      .send({
        bio: 'Privacy first',
        avatarUrl: 'https://example.com/avatar.png',
        privacy: { lastSeenVisibility: 'nobody', profilePhotoVisibility: 'nobody' },
      });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.user.bio).toBe('Privacy first');

    const publicRes = await request(app)
      .get(`/api/v1/users/${userId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(publicRes.status).toBe(200);
    expect(publicRes.body.data.user.lastSeenAt).toBeUndefined();
    expect(publicRes.body.data.user.avatarUrl).toBeNull();
  });
});
