import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  deleteMessageSchema,
  editMessageSchema,
  listMessagesSchema,
  markReadSchema,
  reactMessageSchema,
  scheduleMessageSchema,
  scheduledParamSchema,
  sendMessageSchema,
  syncMessagesSchema,
} from './messages.validation.js';
import * as messagesController from './messages.controller.js';

const router = Router();

// Offline sync across all conversations
router.get(
  '/messages/sync',
  authenticate,
  validateRequest(syncMessagesSchema),
  messagesController.syncMessages,
);

// Scheduled messages
router.get('/messages/scheduled', authenticate, messagesController.listScheduled);
router.delete(
  '/messages/scheduled/:scheduledId',
  authenticate,
  validateRequest(scheduledParamSchema),
  messagesController.cancelScheduled,
);
router.post(
  '/conversations/:conversationId/messages/schedule',
  authenticate,
  validateRequest(scheduleMessageSchema),
  messagesController.scheduleMessage,
);

// Conversation-scoped message endpoints
router.get(
  '/conversations/:conversationId/messages',
  authenticate,
  validateRequest(listMessagesSchema),
  messagesController.listMessages,
);
router.post(
  '/conversations/:conversationId/messages',
  authenticate,
  validateRequest(sendMessageSchema),
  messagesController.sendMessage,
);
router.post(
  '/conversations/:conversationId/read',
  authenticate,
  validateRequest(markReadSchema),
  messagesController.markRead,
);

// Message-scoped endpoints
router.patch(
  '/messages/:messageId',
  authenticate,
  validateRequest(editMessageSchema),
  messagesController.editMessage,
);
router.delete(
  '/messages/:messageId',
  authenticate,
  validateRequest(deleteMessageSchema),
  messagesController.deleteMessage,
);
router.post(
  '/messages/:messageId/reactions',
  authenticate,
  validateRequest(reactMessageSchema),
  messagesController.reactMessage,
);
router.post('/messages/:messageId/star', authenticate, messagesController.starMessage);

export default router;
