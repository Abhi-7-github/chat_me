import { z } from 'zod';

export const registerPushTokenSchema = {
  body: z.object({
    pushToken: z.string().trim().min(1),
    pushProvider: z.enum(['fcm', 'apns', 'webpush']),
  }),
};
