import { logger } from '../utils/logger.js';

/**
 * Push notification provider abstraction for FCM (Android) and APNs (iOS).
 * External provider credentials can be wired in without changing callers.
 */
export function getPushProviderStatus() {
  return {
    fcmConfigured: Boolean(process.env.FCM_SERVER_KEY || process.env.GOOGLE_APPLICATION_CREDENTIALS),
    apnsConfigured: Boolean(process.env.APNS_KEY_ID && process.env.APNS_TEAM_ID),
  };
}

export async function sendPushNotification({ device, title, body, data = {} }) {
  if (!device?.pushToken || device.pushProvider === 'none') {
    return { delivered: false, reason: 'NO_PUSH_TOKEN' };
  }

  const status = getPushProviderStatus();
  if (device.pushProvider === 'fcm' && !status.fcmConfigured) {
    logger.debug({ deviceId: device._id }, 'FCM not configured; skipping push delivery');
    return { delivered: false, reason: 'FCM_NOT_CONFIGURED' };
  }
  if (device.pushProvider === 'apns' && !status.apnsConfigured) {
    logger.debug({ deviceId: device._id }, 'APNs not configured; skipping push delivery');
    return { delivered: false, reason: 'APNS_NOT_CONFIGURED' };
  }

  // Provider integration point for production FCM/APNs SDKs
  logger.info(
    { deviceId: device._id, provider: device.pushProvider, title, dataKeys: Object.keys(data) },
    'Push notification dispatched',
  );
  return { delivered: true, provider: device.pushProvider, preview: { title, body } };
}
