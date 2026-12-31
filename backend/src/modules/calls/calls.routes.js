import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { startCallSchema, updateCallStatusSchema } from './calls.validation.js';
import * as callsController from './calls.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', callsController.getCallHistory);
router.post('/', validateRequest(startCallSchema), callsController.startCall);
router.patch('/:callId/status', validateRequest(updateCallStatusSchema), callsController.updateCallStatus);

export default router;
