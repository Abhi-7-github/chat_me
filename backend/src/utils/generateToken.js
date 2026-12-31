import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

/**
 * Signs a short-lived JWT access token bound to a user and device session.
 * @param {{ userId: string, deviceId: string }} payload
 * @returns {string}
 */
export function signAccessToken({ userId, deviceId }) {
  return jwt.sign(
    {
      sub: String(userId),
      deviceId: String(deviceId),
      type: 'access',
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.JWT_ACCESS_EXPIRES_IN },
  );
}

/**
 * Verifies an access token and returns its decoded payload.
 * @param {string} token
 * @returns {{ sub: string, deviceId: string, type: string, iat: number, exp: number }}
 */
export function verifyAccessToken(token) {
  return jwt.verify(token, env.JWT_ACCESS_SECRET);
}

/**
 * Generates an opaque, cryptographically random refresh token and its SHA-256 hash.
 * Only the hash should be stored in MongoDB.
 * @returns {{ rawToken: string, tokenHash: string, expiresAt: Date }}
 */
export function generateRefreshToken() {
  const rawToken = crypto.randomBytes(48).toString('base64url');
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000,
  );
  return { rawToken, tokenHash, expiresAt };
}

/**
 * Computes a deterministic SHA-256 hex digest of a token.
 * @param {string} token
 * @returns {string}
 */
export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generates a unique token family ID for refresh token rotation tracking.
 * @returns {string}
 */
export function generateFamilyId() {
  return crypto.randomUUID();
}
