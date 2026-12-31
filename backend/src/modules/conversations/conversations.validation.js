import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createDirectConversationSchema = {
  body: z.object({
    participantId: z.string().regex(objectIdRegex, 'Invalid participantId'),
  }),
};

export const listConversationsSchema = {
  query: z.object({
    limit: z.coerce.number().int().min(1).max(50).default(20),
    cursor: z.string().datetime().optional(),
    archived: z.enum(['true', 'false']).optional(),
  }),
};

export const conversationParamSchema = {
  params: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
  }),
};

export const updatePreferencesSchema = {
  params: z.object({
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId'),
  }),
  body: z
    .object({
      isPinned: z.boolean().optional(),
      isArchived: z.boolean().optional(),
      mutedUntil: z.string().datetime().nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one preference field is required',
    }),
};
