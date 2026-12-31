import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/generateToken.js';
import { User } from '../models/User.js';
import { Device } from '../models/Device.js';

/**
 * Express middleware that authenticates a request via Bearer JWT access token,
 * verifies the user is active, and verifies the bound device session is not revoked.
 */
export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(
        new ApiError(401, 'Authentication required', { code: 'UNAUTHORIZED' }),
      );
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(
        new ApiError(401, 'Authentication token missing', { code: 'UNAUTHORIZED' }),
      );
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(
        new ApiError(401, 'Invalid or expired access token', { code: 'INVALID_TOKEN' }),
      );
    }

    if (decoded.type !== 'access' || !decoded.sub || !decoded.deviceId) {
      return next(
        new ApiError(401, 'Invalid token claims', { code: 'INVALID_TOKEN' }),
      );
    }

    const [user, device] = await Promise.all([
      User.findById(decoded.sub),
      Device.findById(decoded.deviceId),
    ]);

    if (!user || user.status !== 'active') {
      return next(
        new ApiError(401, 'User account not found or inactive', { code: 'UNAUTHORIZED' }),
      );
    }

    if (!device || String(device.userId) !== String(user._id) || device.revokedAt) {
      return next(
        new ApiError(401, 'Device session has been revoked', { code: 'DEVICE_REVOKED' }),
      );
    }

    req.user = {
      id: String(user._id),
      username: user.username,
      displayName: user.displayName,
    };

    req.device = {
      id: String(device._id),
      deviceIdentifier: device.deviceIdentifier,
      platform: device.platform,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
