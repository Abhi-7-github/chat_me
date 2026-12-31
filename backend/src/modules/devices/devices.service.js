import { Device } from '../../models/Device.js';
import { RefreshToken } from '../../models/RefreshToken.js';
import { ApiError } from '../../utils/ApiError.js';
import { emitToDevice } from '../../sockets/socket.emitter.js';
import { SOCKET_EVENTS } from '../../sockets/socket.events.js';

export async function listUserDevices({ userId, currentDeviceId }) {
  const devices = await Device.find({ userId, revokedAt: null }).sort({ lastActiveAt: -1 });
  return devices.map((device) => ({
    ...device.toJSON(),
    isCurrent: String(device._id) === String(currentDeviceId),
  }));
}

export async function upsertUserDevice({ userId, payload, meta = {} }) {
  const update = {
    deviceName: payload.deviceName,
    platform: payload.platform,
    appVersion: payload.appVersion ?? null,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    lastActiveAt: new Date(),
    revokedAt: null,
  };

  if (payload.pushToken !== undefined) update.pushToken = payload.pushToken;
  if (payload.pushProvider !== undefined) update.pushProvider = payload.pushProvider;
  if (payload.identityKeyPublic !== undefined) update.identityKeyPublic = payload.identityKeyPublic;
  if (payload.signedPreKeyPublic !== undefined) update.signedPreKeyPublic = payload.signedPreKeyPublic;
  if (payload.registrationId !== undefined) update.registrationId = payload.registrationId;

  const device = await Device.findOneAndUpdate(
    { userId, deviceIdentifier: payload.deviceIdentifier },
    { $set: update, $setOnInsert: { userId, deviceIdentifier: payload.deviceIdentifier } },
    { new: true, upsert: true, runValidators: true },
  );

  return device.toJSON();
}

export async function updateUserDevice({ userId, deviceId, payload }) {
  const device = await Device.findOne({ _id: deviceId, userId, revokedAt: null });
  if (!device) {
    throw new ApiError(404, 'Device not found', { code: 'DEVICE_NOT_FOUND' });
  }

  Object.assign(device, payload, { lastActiveAt: new Date() });
  await device.save();

  return device.toJSON();
}

export async function revokeUserDevice({ userId, deviceId }) {
  const device = await Device.findOne({ _id: deviceId, userId, revokedAt: null });
  if (!device) {
    throw new ApiError(404, 'Device not found or already revoked', { code: 'DEVICE_NOT_FOUND' });
  }

  const now = new Date();
  device.revokedAt = now;
  await Promise.all([
    device.save(),
    RefreshToken.updateMany(
      { userId, deviceId: device._id, revokedAt: null },
      { $set: { revokedAt: now } },
    ),
  ]);

  emitToDevice(device._id, SOCKET_EVENTS.DEVICE_REVOKED, {
    deviceId: String(device._id),
    revokedAt: now,
  });

  return { deviceId: String(device._id), revokedAt: now };
}
