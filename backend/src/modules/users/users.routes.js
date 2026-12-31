import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { updateMeSchema, userParamSchema } from './users.validation.js';
import * as usersController from './users.controller.js';

const router = Router();

router.use(authenticate);

router.get('/me', usersController.getMe);
router.patch('/me', validateRequest(updateMeSchema), usersController.updateMe);
router.get('/:userId', validateRequest(userParamSchema), usersController.getUserById);

export default router;
