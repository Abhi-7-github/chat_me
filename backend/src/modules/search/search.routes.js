import { Router } from 'express';
import { z } from 'zod';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import { User } from '../../models/User.js';
import { Group } from '../../models/Group.js';
import { Conversation } from '../../models/Conversation.js';

const router = Router();

const searchQuerySchema = {
  query: z.object({
    q: z.string().trim().min(1).max(64),
    limit: z.coerce.number().int().min(1).max(50).default(20),
  }),
};

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.use(authenticate);

router.get(
  '/users',
  validateRequest(searchQuerySchema),
  asyncHandler(async (req, res) => {
    const regex = new RegExp(escapeRegex(req.query.q), 'i');
    const users = await User.find({
      _id: { $ne: req.user.id },
      status: 'active',
      $or: [{ username: regex }, { displayName: regex }, { email: regex }, { phoneNumber: regex }],
    })
      .select('username displayName avatarUrl bio')
      .limit(req.query.limit);

    return sendResponse(res, 200, { users }, 'User search complete');
  }),
);

router.get(
  '/groups',
  validateRequest(searchQuerySchema),
  asyncHandler(async (req, res) => {
    const regex = new RegExp(escapeRegex(req.query.q), 'i');
    const memberConvs = await Conversation.find({
      type: 'group',
      'participants.userId': req.user.id,
    }).select('groupId');

    const groupIds = memberConvs.map((c) => c.groupId).filter(Boolean);
    const groups = await Group.find({
      _id: { $in: groupIds },
      name: regex,
    }).limit(req.query.limit);

    return sendResponse(res, 200, { groups }, 'Group search complete');
  }),
);

export default router;
