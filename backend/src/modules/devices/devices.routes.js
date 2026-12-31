import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  deviceParamSchema,
  registerDeviceSchema,
  updateDeviceSchema,
} from './devices.validation.js';
import * as devicesController from './devices.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', devicesController.listDevices);
router.post('/', validateRequest(registerDeviceSchema), devicesController.registerDevice);
router.patch('/:deviceId', validateRequest(updateDeviceSchema), devicesController.updateDevice);
router.delete('/:deviceId', validateRequest(deviceParamSchema), devicesController.revokeDevice);

export default router;
