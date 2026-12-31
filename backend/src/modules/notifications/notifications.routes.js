import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { registerPushTokenSchema } from './notifications.validation.js';
import * as notificationsController from './notifications.controller.js';

const router = Router();

router.use(authenticate);

router.post(
  '/push-token',
  validateRequest(registerPushTokenSchema),
  notificationsController.registerPushToken,
);
router.delete('/push-token', notificationsController.unregisterPushToken);

export default router;
