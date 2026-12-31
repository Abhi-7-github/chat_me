import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const uploadMediaSchema = {
  body: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
    mediaType: z.enum(['image', 'video', 'audio', 'voice', 'document']).optional(),
    width: z.coerce.number().int().positive().optional(),
    height: z.coerce.number().int().positive().optional(),
    durationSeconds: z.coerce.number().positive().optional(),
    isEncrypted: z
      .union([z.boolean(), z.enum(['true', 'false'])])
      .transform((v) => v === true || v === 'true')
      .optional(),
    encryptionAlgorithm: z.string().trim().max(64).optional(),
    iv: z.string().trim().max(128).optional(),
    keyDigest: z.string().trim().max(128).optional(),
  }),
};

export const attachmentParamSchema = {
  params: z.object({
    attachmentId: z.string().regex(objectIdRegex, 'Invalid attachmentId'),
  }),
};
