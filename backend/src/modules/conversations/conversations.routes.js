import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  conversationParamSchema,
  createDirectConversationSchema,
  listConversationsSchema,
  updatePreferencesSchema,
} from './conversations.validation.js';
import * as conversationsController from './conversations.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', validateRequest(listConversationsSchema), conversationsController.listConversations);
router.post(
  '/',
  validateRequest(createDirectConversationSchema),
  conversationsController.createDirectConversation,
);
router.get(
  '/:conversationId',
  validateRequest(conversationParamSchema),
  conversationsController.getConversation,
);
router.patch(
  '/:conversationId/preferences',
  validateRequest(updatePreferencesSchema),
  conversationsController.updatePreferences,
);

export default router;
