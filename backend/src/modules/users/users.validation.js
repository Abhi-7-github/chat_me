import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const updateMeSchema = {
  body: z
    .object({
      displayName: z.string().trim().min(1).max(80).optional(),
      bio: z.string().trim().max(250).optional(),
      avatarUrl: z.string().trim().url().nullable().optional(),
      privacy: z
        .object({
          lastSeenVisibility: z.enum(['everyone', 'contacts', 'nobody']).optional(),
          onlineVisibility: z.enum(['everyone', 'contacts', 'nobody']).optional(),
          profilePhotoVisibility: z.enum(['everyone', 'contacts', 'nobody']).optional(),
          readReceipts: z.boolean().optional(),
        })
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const userParamSchema = {
  params: z.object({
    userId: z.string().regex(objectIdRegex, 'Invalid userId'),
  }),
};
