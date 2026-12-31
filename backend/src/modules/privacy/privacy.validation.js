import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const publishKeyBundleSchema = {
  body: z.object({
    registrationId: z.number().int().positive(),
    identityKeyPublic: z.string().trim().min(16),
    signedPreKey: z.object({
      keyId: z.number().int().nonnegative(),
      publicKey: z.string().trim().min(16),
      signature: z.string().trim().min(16),
    }),
    oneTimePreKeys: z
      .array(
        z.object({
          keyId: z.number().int().nonnegative(),
          publicKey: z.string().trim().min(16),
        }),
      )
      .max(200)
      .default([]),
  }),
};

export const userParamSchema = {
  params: z.object({
    userId: z.string().regex(objectIdRegex, 'Invalid userId'),
  }),
};

export const updatePrivacySettingsSchema = {
  body: z
    .object({
      lastSeenVisibility: z.enum(['everyone', 'contacts', 'nobody']).optional(),
      onlineVisibility: z.enum(['everyone', 'contacts', 'nobody']).optional(),
      profilePhotoVisibility: z.enum(['everyone', 'contacts', 'nobody']).optional(),
      readReceipts: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one privacy setting is required',
    }),
};

export const reportUserSchema = {
  body: z.object({
    reportedUserId: z.string().regex(objectIdRegex, 'Invalid reportedUserId'),
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId').optional(),
    messageId: z.string().regex(objectIdRegex, 'Invalid messageId').optional(),
    reason: z.enum(['spam', 'harassment', 'impersonation', 'illegal_content', 'other']),
    details: z.string().trim().max(1000).optional().default(''),
  }),
};
