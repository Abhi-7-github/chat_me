import { z } from 'zod';

const objectIdRegex = /^[a-f\d]{24}$/i;

export const startCallSchema = {
  body: z.object({
    calleeIds: z.array(z.string().regex(objectIdRegex, 'Invalid userId')).min(1).max(20),
    conversationId: z.string().regex(objectIdRegex, 'Invalid conversationId').optional(),
    callType: z.enum(['audio', 'video']),
  }),
};

export const updateCallStatusSchema = {
  params: z.object({
    callId: z.string().regex(objectIdRegex, 'Invalid callId'),
  }),
  body: z.object({
    status: z.enum(['ongoing', 'ended', 'missed', 'rejected']),
  }),
};
