import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as messagesService from './messages.service.js';

export const listMessages = asyncHandler(async (req, res) => {
  const result = await messagesService.listConversationMessages({
    conversationId: req.params.conversationId,
    userId: req.user.id,
    ...req.query,
  });
  return sendResponse(res, 200, result, 'Messages retrieved');
});

export const sendMessage = asyncHandler(async (req, res) => {
  const { message, duplicate } = await messagesService.sendMessage({
    conversationId: req.params.conversationId,
    senderId: req.user.id,
    senderDeviceId: req.device.id,
    payload: req.body,
  });
  return sendResponse(
    res,
    duplicate ? 200 : 201,
    { message, duplicate },
    duplicate ? 'Message already processed' : 'Message sent',
  );
});

export const editMessage = asyncHandler(async (req, res) => {
  const message = await messagesService.editMessage({
    messageId: req.params.messageId,
    userId: req.user.id,
    encryptedPayload: req.body.encryptedPayload,
  });
  return sendResponse(res, 200, { message }, 'Message updated');
});

export const deleteMessage = asyncHandler(async (req, res) => {
  const result = await messagesService.deleteMessage({
    messageId: req.params.messageId,
    userId: req.user.id,
    scope: req.query.scope,
  });
  return sendResponse(res, 200, result, 'Message deleted');
});

export const reactMessage = asyncHandler(async (req, res) => {
  const result = await messagesService.toggleReaction({
    messageId: req.params.messageId,
    userId: req.user.id,
    emoji: req.body.emoji,
  });
  return sendResponse(res, 200, result, 'Reaction updated');
});

export const starMessage = asyncHandler(async (req, res) => {
  const result = await messagesService.toggleStarMessage({
    messageId: req.params.messageId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, result, 'Star status updated');
});

export const markRead = asyncHandler(async (req, res) => {
  const result = await messagesService.markConversationRead({
    conversationId: req.params.conversationId,
    userId: req.user.id,
    deviceId: req.device.id,
    messageId: req.body?.messageId,
  });
  return sendResponse(res, 200, result, 'Conversation marked as read');
});

export const syncMessages = asyncHandler(async (req, res) => {
  const result = await messagesService.syncOfflineMessages({
    userId: req.user.id,
    ...req.query,
  });
  return sendResponse(res, 200, result, 'Offline sync complete');
});

export const scheduleMessage = asyncHandler(async (req, res) => {
  const scheduled = await messagesService.scheduleMessage({
    conversationId: req.params.conversationId,
    senderId: req.user.id,
    senderDeviceId: req.device.id,
    payload: req.body,
  });
  return sendResponse(res, 201, { scheduledMessage: scheduled }, 'Message scheduled');
});

export const listScheduled = asyncHandler(async (req, res) => {
  const scheduledMessages = await messagesService.listScheduledMessages(req.user.id);
  return sendResponse(res, 200, { scheduledMessages }, 'Scheduled messages retrieved');
});

export const cancelScheduled = asyncHandler(async (req, res) => {
  const scheduledMessage = await messagesService.cancelScheduledMessage({
    scheduledId: req.params.scheduledId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, { scheduledMessage }, 'Scheduled message cancelled');
});
