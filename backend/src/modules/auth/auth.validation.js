import { z } from 'zod';

const deviceInfoSchema = z.object({
  deviceIdentifier: z.string().trim().min(2).max(128),
  deviceName: z.string().trim().min(1).max(100),
  platform: z.enum(['web', 'android', 'ios', 'desktop', 'other']),
  appVersion: z.string().trim().max(32).optional(),
  pushToken: z.string().trim().optional(),
  pushProvider: z.enum(['fcm', 'apns', 'webpush', 'none']).optional(),
  identityKeyPublic: z.string().trim().optional(),
  signedPreKeyPublic: z.string().trim().optional(),
  registrationId: z.number().int().nonnegative().optional(),
});

export const registerSchema = {
  body: z
    .object({
      username: z
        .string()
        .trim()
        .toLowerCase()
        .min(3)
        .max(30)
        .regex(/^[a-z0-9_.]+$/, 'Username may only contain lowercase letters, numbers, _ and .'),
      displayName: z.string().trim().min(1).max(80),
      email: z.string().trim().email().toLowerCase().optional(),
      phoneNumber: z
        .string()
        .trim()
        .transform((v) => v.replace(/[\s()-]/g, ''))
        .pipe(z.string().regex(/^\+?[1-9]\d{6,14}$/, 'Invalid phone number format'))
        .optional(),
      password: z.string().min(6, 'Password must be at least 6 characters').max(128),
      device: deviceInfoSchema,
    })
    .refine((data) => Boolean(data.email || data.phoneNumber), {
      message: 'Either email or phoneNumber must be provided',
      path: ['email'],
    }),
};

export const loginSchema = {
  body: z.object({
    identifier: z.string().trim().min(1, 'Email, phone number, or username is required'),
    password: z.string().min(1, 'Password is required'),
    device: deviceInfoSchema,
  }),
};

export const refreshSchema = {
  body: z.object({
    refreshToken: z.string().trim().min(1, 'Refresh token is required'),
  }),
};
