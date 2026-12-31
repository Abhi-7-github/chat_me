import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { createApp } from '../src/app.js';
import { validateRequest } from '../src/middleware/validateRequest.js';
import { errorHandler } from '../src/middleware/errorHandler.js';
import { notFound } from '../src/middleware/notFound.js';
import { asyncHandler } from '../src/utils/asyncHandler.js';
import { ApiError } from '../src/utils/ApiError.js';

describe('Milestone 1 — Foundation', () => {
  const app = createApp();

  it('GET /api/v1/health returns 200 and service health metadata', async () => {
    const res = await request(app).get('/api/v1/health');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toBe('Service is healthy');
    expect(res.body.data).toMatchObject({
      service: 'lee-chat-backend',
      status: 'ok',
      environment: 'test',
      database: {
        status: expect.any(String),
      },
    });
    expect(typeof res.body.data.uptimeSeconds).toBe('number');
    expect(typeof res.body.data.timestamp).toBe('string');
  });

  it('returns standardized 404 JSON for unknown routes', async () => {
    const res = await request(app).get('/api/v1/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      success: false,
      code: 'ROUTE_NOT_FOUND',
      message: 'Route not found: GET /api/v1/does-not-exist',
    });
  });

  it('returns 400 INVALID_JSON on malformed JSON payload', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({
      success: false,
      code: 'INVALID_JSON',
    });
  });

  it('validates requests with validateRequest and forwards ApiError cleanly', async () => {
    const testApp = express();
    testApp.use(express.json());

    const schema = {
      body: z.object({
        username: z.string().min(3),
      }),
    };

    testApp.post(
      '/test-validate',
      validateRequest(schema),
      asyncHandler(async (req, res) => {
        if (req.body.username === 'forbidden') {
          throw new ApiError(403, 'Username not allowed', { code: 'FORBIDDEN_NAME' });
        }
        res.status(200).json({ success: true, username: req.body.username });
      }),
    );

    testApp.use(notFound);
    testApp.use(errorHandler);

    const invalidRes = await request(testApp).post('/test-validate').send({ username: 'ab' });
    expect(invalidRes.status).toBe(400);
    expect(invalidRes.body.code).toBe('VALIDATION_ERROR');
    expect(invalidRes.body.details).toEqual([
      { path: 'username', message: 'String must contain at least 3 character(s)' },
    ]);

    const forbiddenRes = await request(testApp)
      .post('/test-validate')
      .send({ username: 'forbidden' });
    expect(forbiddenRes.status).toBe(403);
    expect(forbiddenRes.body).toEqual({
      success: false,
      code: 'FORBIDDEN_NAME',
      message: 'Username not allowed',
    });

    const validRes = await request(testApp).post('/test-validate').send({ username: 'alice' });
    expect(validRes.status).toBe(200);
    expect(validRes.body).toEqual({ success: true, username: 'alice' });
  });
});
