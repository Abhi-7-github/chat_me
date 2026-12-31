import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createStatusSchema = {
  body: z
    .object({
      mediaType: z.enum(['text', 'image', 'video']),
      textContent: z.string().trim().max(700).optional(),
      backgroundColor: z.string().trim().max(32).optional(),
      attachmentId: z.string().regex(objectIdRegex, 'Invalid attachmentId').optional(),
      privacy: z.enum(['contacts', 'except', 'only']).default('contacts'),
      allowedUserIds: z.array(z.string().regex(objectIdRegex)).default([]),
      excludedUserIds: z.array(z.string().regex(objectIdRegex)).default([]),
    })
    .refine(
      (data) =>
        (data.mediaType === 'text' && Boolean(data.textContent)) ||
        (data.mediaType !== 'text' && Boolean(data.attachmentId)),
      {
        message: 'Text status requires textContent; media status requires attachmentId',
      },
    ),
};

export const statusParamSchema = {
  params: z.object({
    statusId: z.string().regex(objectIdRegex, 'Invalid statusId'),
  }),
};

export const statusReactionSchema = {
  params: z.object({
    statusId: z.string().regex(objectIdRegex, 'Invalid statusId'),
  }),
  body: z.object({
    emoji: z.string().trim().min(1).max(16),
  }),
};
