import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const createGroupSchema = {
  body: z.object({
    name: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).optional().default(''),
    avatarUrl: z.string().trim().url().nullable().optional(),
    memberIds: z.array(z.string().regex(objectIdRegex, 'Invalid userId')).max(200).default([]),
    settings: z
      .object({
        onlyAdminsCanMessage: z.boolean().optional(),
        onlyAdminsCanEditInfo: z.boolean().optional(),
        onlyAdminsCanAddMembers: z.boolean().optional(),
      })
      .optional(),
  }),
};

export const groupParamSchema = {
  params: z.object({
    groupId: z.string().regex(objectIdRegex, 'Invalid groupId'),
  }),
};

export const updateGroupSchema = {
  params: z.object({
    groupId: z.string().regex(objectIdRegex, 'Invalid groupId'),
  }),
  body: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      description: z.string().trim().max(500).optional(),
      avatarUrl: z.string().trim().url().nullable().optional(),
      inviteCodeEnabled: z.boolean().optional(),
      settings: z
        .object({
          onlyAdminsCanMessage: z.boolean().optional(),
          onlyAdminsCanEditInfo: z.boolean().optional(),
          onlyAdminsCanAddMembers: z.boolean().optional(),
        })
        .optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
};

export const addMembersSchema = {
  params: z.object({
    groupId: z.string().regex(objectIdRegex, 'Invalid groupId'),
  }),
  body: z.object({
    memberIds: z.array(z.string().regex(objectIdRegex, 'Invalid userId')).min(1).max(100),
  }),
};

export const removeMemberSchema = {
  params: z.object({
    groupId: z.string().regex(objectIdRegex, 'Invalid groupId'),
    userId: z.string().regex(objectIdRegex, 'Invalid userId'),
  }),
};

export const updateMemberRoleSchema = {
  params: z.object({
    groupId: z.string().regex(objectIdRegex, 'Invalid groupId'),
    userId: z.string().regex(objectIdRegex, 'Invalid userId'),
  }),
  body: z.object({
    role: z.enum(['admin', 'member']),
  }),
};

export const joinByInviteSchema = {
  params: z.object({
    inviteCode: z.string().trim().min(6).max(64),
  }),
};
