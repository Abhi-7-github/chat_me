import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  createStatusSchema,
  statusParamSchema,
  statusReactionSchema,
} from './status.validation.js';
import * as statusController from './status.controller.js';

const router = Router();

router.use(authenticate);

router.post('/', validateRequest(createStatusSchema), statusController.createStatus);
router.get('/feed', statusController.getFeed);
router.post('/:statusId/view', validateRequest(statusParamSchema), statusController.viewStatus);
router.post(
  '/:statusId/reactions',
  validateRequest(statusReactionSchema),
  statusController.reactStatus,
);
router.delete('/:statusId', validateRequest(statusParamSchema), statusController.deleteStatus);

export default router;
