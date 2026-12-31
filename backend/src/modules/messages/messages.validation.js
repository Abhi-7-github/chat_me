import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

const encryptedPayloadSchema = z.object({
  ciphertext: z.string().min(1, 'ciphertext is required'),
  encryptionVersion: z.string().trim().max(32).default('e2ee-v1'),
  senderKeyId: z.string().trim().nullable().optional(),
  iv: z.string().trim().nullable().optional(),
  authTag: z.string().trim().nullable().optional(),
  recipientPayloads: z
    .array(
      z.object({
        deviceId: z.string().regex(objectIdRegex, 'Invalid recipient deviceId'),
        ciphertext: z.string().min(1),
      }),
    )
    .optional()
    .default([]),
});

export const listMessagesSchema = {
  params: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
  }),
  query: z.object({
    limit: z.coerce.number().int().min(1).max(100).default(30),
    before: z.string().datetime().optional(),
    after: z.string().datetime().optional(),
  }),
};

export const sendMessageSchema = {
  params: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
  }),
  body: z.object({
    clientMessageId: z.string().trim().min(1).max(128),
    messageType: z
      .enum(['text', 'image', 'video', 'audio', 'voice', 'document', 'system'])
      .default('text'),
    encryptedPayload: encryptedPayloadSchema,
    attachment: z
      .object({
        attachmentId: z.string().regex(objectIdRegex, 'Invalid attachmentId'),
        kind: z.string().trim().max(32).optional(),
        name: z.string().trim().max(255).optional(),
        size: z.string().trim().max(64).optional(),
        mimeType: z.string().trim().max(128).optional(),
      })
      .nullable()
      .optional(),
    replyToMessageId: z.string().regex(objectIdRegex, 'Invalid replyToMessageId').nullable().optional(),
    forwardedFrom: z
      .object({
        messageId: z.string().regex(objectIdRegex),
        conversationId: z.string().regex(objectIdRegex),
      })
      .optional(),
    expiresAt: z.string().datetime().nullable().optional(),
  }),
};

export const editMessageSchema = {
  params: z.object({
    messageId: z.string().regex(objectIdRegex, 'Invalid messageId'),
  }),
  body: z.object({
    encryptedPayload: encryptedPayloadSchema,
  }),
};

export const deleteMessageSchema = {
  params: z.object({
    messageId: z.string().regex(objectIdRegex, 'Invalid messageId'),
  }),
  query: z.object({
    scope: z.enum(['me', 'everyone']).default('me'),
  }),
};

export const reactMessageSchema = {
  params: z.object({
    messageId: z.string().regex(objectIdRegex, 'Invalid messageId'),
  }),
  body: z.object({
    emoji: z.string().trim().min(1).max(16),
  }),
};

export const markReadSchema = {
  params: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
  }),
  body: z.object({
    messageId: z.string().regex(objectIdRegex, 'Invalid messageId').optional(),
  }),
};

export const syncMessagesSchema = {
  query: z.object({
    since: z.string().datetime().optional(),
    limit: z.coerce.number().int().min(1).max(200).default(100),
  }),
};

export const scheduleMessageSchema = {
  params: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
  }),
  body: z.object({
    clientMessageId: z.string().trim().min(1).max(128),
    messageType: z
      .enum(['text', 'image', 'video', 'audio', 'voice', 'document'])
      .default('text'),
    encryptedPayload: encryptedPayloadSchema,
    sendAt: z.string().datetime(),
  }),
};

export const scheduledParamSchema = {
  params: z.object({
    scheduledId: z.string().regex(objectIdRegex, 'Invalid scheduledId'),
  }),
};
