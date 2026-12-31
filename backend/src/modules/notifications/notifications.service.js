import { Device } from '../../models/Device.js';
import { getPushProviderStatus } from '../../services/push.service.js';
import { ApiError } from '../../utils/ApiError.js';

export async function registerDevicePushToken({ userId, deviceId, pushToken, pushProvider }) {
  const device = await Device.findOneAndUpdate(
    { _id: deviceId, userId, revokedAt: null },
    { $set: { pushToken, pushProvider, lastActiveAt: new Date() } },
    { new: true },
  );

  if (!device) {
    throw new ApiError(404, 'Active device not found', { code: 'DEVICE_NOT_FOUND' });
  }

  return {
    deviceId: String(device._id),
    pushProvider: device.pushProvider,
    pushConfigured: Boolean(device.pushToken),
    providerStatus: getPushProviderStatus(),
  };
}

export async function unregisterDevicePushToken({ userId, deviceId }) {
  await Device.updateOne(
    { _id: deviceId, userId },
    { $set: { pushToken: null, pushProvider: 'none' } },
  );
  return { deviceId: String(deviceId), pushProvider: 'none' };
}
