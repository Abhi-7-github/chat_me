import { Device } from '../models/Device.js';
import { sendPushNotification } from './push.service.js';

export async function notifyUserDevices({ userId, title, body, data = {} }) {
  const devices = await Device.find({
    userId,
    revokedAt: null,
    pushToken: { $ne: null },
    pushProvider: { $ne: 'none' },
  });

  const results = await Promise.all(
    devices.map((device) => sendPushNotification({ device, title, body, data })),
  );

  return results;
}
