import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const registerDeviceSchema = {
  body: z.object({
    deviceIdentifier: z.string().trim().min(2).max(128),
    deviceName: z.string().trim().min(1).max(100),
    platform: z.enum(['web', 'android', 'ios', 'desktop', 'other']),
    appVersion: z.string().trim().max(32).optional(),
    pushToken: z.string().trim().optional(),
    pushProvider: z.enum(['fcm', 'apns', 'webpush', 'none']).optional(),
    identityKeyPublic: z.string().trim().optional(),
    signedPreKeyPublic: z.string().trim().optional(),
    registrationId: z.number().int().nonnegative().optional(),
  }),
};

export const updateDeviceSchema = {
  params: z.object({
    deviceId: z.string().regex(objectIdRegex, 'Invalid deviceId'),
  }),
  body: z
    .object({
      deviceName: z.string().trim().min(1).max(100).optional(),
      appVersion: z.string().trim().max(32).optional(),
      pushToken: z.string().trim().nullable().optional(),
      pushProvider: z.enum(['fcm', 'apns', 'webpush', 'none']).optional(),
      identityKeyPublic: z.string().trim().optional(),
      signedPreKeyPublic: z.string().trim().optional(),
      registrationId: z.number().int().nonnegative().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const deviceParamSchema = {
  params: z.object({
    deviceId: z.string().regex(objectIdRegex, 'Invalid deviceId'),
  }),
};
