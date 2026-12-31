import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const addContactSchema = {
  body: z.object({
    contactUserId: z.string().regex(objectIdRegex, 'Invalid contactUserId'),
    nickname: z.string().trim().max(80).nullable().optional(),
    isFavorite: z.boolean().optional(),
  }),
};

export const updateContactSchema = {
  params: z.object({
    contactUserId: z.string().regex(objectIdRegex, 'Invalid contactUserId'),
  }),
  body: z
    .object({
      nickname: z.string().trim().max(80).nullable().optional(),
      isFavorite: z.boolean().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field is required',
    }),
};

export const contactParamSchema = {
  params: z.object({
    contactUserId: z.string().regex(objectIdRegex, 'Invalid contactUserId'),
  }),
};
