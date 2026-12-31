import { verifyAccessToken } from '../utils/generateToken.js';
import { User } from '../models/User.js';
import { Device } from '../models/Device.js';

export async function socketAuthMiddleware(socket, next) {
  try {
    const authToken = socket.handshake.auth?.token;
    const headerAuth = socket.handshake.headers?.authorization;
    const rawToken =
      authToken ||
      (headerAuth && headerAuth.startsWith('Bearer ') ? headerAuth.slice(7).trim() : null);

    if (!rawToken) {
      return next(new Error('UNAUTHORIZED: Authentication token required'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(rawToken);
    } catch {
      return next(new Error('INVALID_TOKEN: Invalid or expired access token'));
    }

    if (decoded.type !== 'access' || !decoded.sub || !decoded.deviceId) {
      return next(new Error('INVALID_TOKEN: Invalid token claims'));
    }

    const [user, device] = await Promise.all([
      User.findById(decoded.sub),
      Device.findById(decoded.deviceId),
    ]);

    if (!user || user.status !== 'active') {
      return next(new Error('UNAUTHORIZED: User account not found or inactive'));
    }

    if (!device || String(device.userId) !== String(user._id) || device.revokedAt) {
      return next(new Error('DEVICE_REVOKED: Device session has been revoked'));
    }

    socket.data.user = {
      id: String(user._id),
      username: user.username,
      displayName: user.displayName,
    };

    socket.data.device = {
      id: String(device._id),
      deviceIdentifier: device.deviceIdentifier,
      platform: device.platform,
    };

    return next();
  } catch (error) {
    return next(error);
  }
}
