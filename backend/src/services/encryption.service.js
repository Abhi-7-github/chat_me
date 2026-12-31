import { Device } from '../models/Device.js';
import { DeviceKeyBundle } from '../models/DeviceKeyBundle.js';
import { AuditLog } from '../models/AuditLog.js';
import { ApiError } from '../utils/ApiError.js';

export async function publishDeviceKeyBundle({ userId, deviceId, payload, meta = {} }) {
  const bundle = await DeviceKeyBundle.findOneAndUpdate(
    { userId, deviceId },
    {
      $set: {
        userId,
        deviceId,
        registrationId: payload.registrationId,
        identityKeyPublic: payload.identityKeyPublic,
        signedPreKey: payload.signedPreKey,
        oneTimePreKeys: payload.oneTimePreKeys.map((k) => ({
          keyId: k.keyId,
          publicKey: k.publicKey,
          consumedAt: null,
        })),
      },
    },
    { new: true, upsert: true, runValidators: true },
  );

  await Device.updateOne(
    { _id: deviceId, userId },
    {
      $set: {
        identityKeyPublic: payload.identityKeyPublic,
        signedPreKeyPublic: payload.signedPreKey.publicKey,
        registrationId: payload.registrationId,
      },
    },
  );

  await AuditLog.create({
    userId,
    deviceId,
    action: 'E2EE_KEY_BUNDLE_PUBLISHED',
    targetId: String(deviceId),
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: {
      registrationId: payload.registrationId,
      oneTimePreKeysCount: payload.oneTimePreKeys.length,
    },
  });

  return {
    deviceId: String(bundle.deviceId),
    registrationId: bundle.registrationId,
    unconsumedPreKeysCount: bundle.oneTimePreKeys.filter((k) => !k.consumedAt).length,
  };
}

export async function getRemainingPreKeyCount({ userId, deviceId }) {
  const bundle = await DeviceKeyBundle.findOne({ userId, deviceId }).select('oneTimePreKeys');
  if (!bundle) {
    return { unconsumedPreKeysCount: 0 };
  }
  return {
    unconsumedPreKeysCount: bundle.oneTimePreKeys.filter((k) => !k.consumedAt).length,
  };
}

export async function fetchUserDeviceKeyBundles(targetUserId) {
  const activeDevices = await Device.find({
    userId: targetUserId,
    revokedAt: null,
  }).select('_id deviceIdentifier platform');

  if (activeDevices.length === 0) {
    throw new ApiError(404, 'No active devices found for user', { code: 'NO_ACTIVE_DEVICES' });
  }

  const deviceIds = activeDevices.map((d) => d._id);
  const bundles = await DeviceKeyBundle.find({
    userId: targetUserId,
    deviceId: { $in: deviceIds },
  });

  const results = [];
  for (const bundle of bundles) {
    const unconsumed = bundle.oneTimePreKeys.find((k) => !k.consumedAt);
    let oneTimePreKey = null;

    if (unconsumed) {
      // Atomically claim this one-time prekey so concurrent senders don't reuse it
      const claimed = await DeviceKeyBundle.findOneAndUpdate(
        {
          _id: bundle._id,
          oneTimePreKeys: {
            $elemMatch: { keyId: unconsumed.keyId, consumedAt: null },
          },
        },
        {
          $set: { 'oneTimePreKeys.$.consumedAt': new Date() },
        },
        { new: true },
      );

      if (claimed) {
        oneTimePreKey = {
          keyId: unconsumed.keyId,
          publicKey: unconsumed.publicKey,
        };
      }
    }

    results.push({
      deviceId: String(bundle.deviceId),
      registrationId: bundle.registrationId,
      identityKeyPublic: bundle.identityKeyPublic,
      signedPreKey: {
        keyId: bundle.signedPreKey.keyId,
        publicKey: bundle.signedPreKey.publicKey,
        signature: bundle.signedPreKey.signature,
      },
      oneTimePreKey,
    });
  }

  return results;
}
