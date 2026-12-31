import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { clearTestDb, connectTestDb, disconnectTestDb } from '../setup/testDb.js';

describe('Milestone 2 — Authentication', () => {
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

  const baseDevice = {
    deviceIdentifier: 'web-chrome-001',
    deviceName: 'Chrome on Windows',
    platform: 'web',
  };

  it('registers a new user, returns tokens, and hides passwordHash', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      username: 'alice_dev',
      displayName: 'Alice',
      email: 'alice@example.com',
      password: 'StrongPassword123!',
      device: baseDevice,
    });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.username).toBe('alice_dev');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    expect(res.body.data.device.deviceIdentifier).toBe('web-chrome-001');
    expect(res.body.data.tokens.accessToken).toEqual(expect.any(String));
    expect(res.body.data.tokens.refreshToken).toEqual(expect.any(String));
  });

  it('rejects duplicate username or email with 409', async () => {
    await request(app).post('/api/v1/auth/register').send({
      username: 'bob_chat',
      displayName: 'Bob',
      email: 'bob@example.com',
      password: 'StrongPassword123!',
      device: baseDevice,
    });

    const dupUser = await request(app).post('/api/v1/auth/register').send({
      username: 'bob_chat',
      displayName: 'Bob 2',
      email: 'bob2@example.com',
      password: 'StrongPassword123!',
      device: baseDevice,
    });
    expect(dupUser.status).toBe(409);
    expect(dupUser.body.code).toBe('USERNAME_TAKEN');
  });

  it('logs in with email or username and rotates refresh tokens', async () => {
    await request(app).post('/api/v1/auth/register').send({
      username: 'charlie',
      displayName: 'Charlie',
      email: 'charlie@example.com',
      password: 'StrongPassword123!',
      device: baseDevice,
    });

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      identifier: 'charlie@example.com',
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: 'android-pixel-9',
        deviceName: 'Pixel 9',
        platform: 'android',
      },
    });

    expect(loginRes.status).toBe(200);
    const { accessToken, refreshToken } = loginRes.body.data.tokens;

    // Access protected user profile
    const meRes = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.username).toBe('charlie');
    expect(meRes.body.data.currentDevice.platform).toBe('android');

    // Rotate refresh token
    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(refreshRes.status).toBe(200);
    const newRefreshToken = refreshRes.body.data.tokens.refreshToken;
    expect(newRefreshToken).not.toBe(refreshToken);

    // Reusing old refresh token triggers reuse detection and revokes family
    const reuseRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(reuseRes.status).toBe(401);
    expect(reuseRes.body.code).toBe('REFRESH_TOKEN_REUSED');

    // Subsequent attempt with the rotated token also fails because family was revoked
    const revokedFamilyRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: newRefreshToken });
    expect(revokedFamilyRes.status).toBe(401);
  });

  it('logs out current device and invalidates its access token immediately', async () => {
    const regRes = await request(app).post('/api/v1/auth/register').send({
      username: 'dana',
      displayName: 'Dana',
      phoneNumber: '+14155550101',
      password: 'StrongPassword123!',
      device: baseDevice,
    });

    const { accessToken, refreshToken } = regRes.body.data.tokens;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(logoutRes.status).toBe(200);

    const meAfterLogout = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meAfterLogout.status).toBe(401);
    expect(meAfterLogout.body.code).toBe('DEVICE_REVOKED');

    const refreshAfterLogout = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken });
    expect(refreshAfterLogout.status).toBe(401);
  });

  it('logs out all devices via /auth/logout-all', async () => {
    await request(app).post('/api/v1/auth/register').send({
      username: 'erin',
      displayName: 'Erin',
      email: 'erin@example.com',
      password: 'StrongPassword123!',
      device: baseDevice,
    });

    const phoneLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'erin',
      password: 'StrongPassword123!',
      device: {
        deviceIdentifier: 'ios-iphone-16',
        deviceName: 'iPhone 16',
        platform: 'ios',
      },
    });

    const webLogin = await request(app).post('/api/v1/auth/login').send({
      identifier: 'erin',
      password: 'StrongPassword123!',
      device: baseDevice,
    });

    const logoutAllRes = await request(app)
      .post('/api/v1/auth/logout-all')
      .set('Authorization', `Bearer ${webLogin.body.data.tokens.accessToken}`);
    expect(logoutAllRes.status).toBe(200);

    const phoneCheck = await request(app)
      .get('/api/v1/users/me')
      .set('Authorization', `Bearer ${phoneLogin.body.data.tokens.accessToken}`);
    expect(phoneCheck.status).toBe(401);
  });
});
