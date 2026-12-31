import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as conversationsService from './conversations.service.js';

export const listConversations = asyncHandler(async (req, res) => {
  const result = await conversationsService.listUserConversations({
    userId: req.user.id,
    ...req.query,
  });
  return sendResponse(res, 200, result, 'Conversations retrieved');
});

export const createDirectConversation = asyncHandler(async (req, res) => {
  const { conversation, created } = await conversationsService.getOrCreateDirectConversation({
    currentUserId: req.user.id,
    participantId: req.body.participantId,
  });
  return sendResponse(
    res,
    created ? 201 : 200,
    { conversation },
    created ? 'Conversation created' : 'Conversation retrieved',
  );
});

export const getConversation = asyncHandler(async (req, res) => {
  const conversation = await conversationsService.getConversationById({
    conversationId: req.params.conversationId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, { conversation }, 'Conversation retrieved');
});

export const updatePreferences = asyncHandler(async (req, res) => {
  const conversation = await conversationsService.updateConversationPreferences({
    conversationId: req.params.conversationId,
    userId: req.user.id,
    payload: req.body,
  });
  return sendResponse(res, 200, { conversation }, 'Conversation preferences updated');
});
