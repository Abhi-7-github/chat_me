import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  publishKeyBundleSchema,
  reportUserSchema,
  updatePrivacySettingsSchema,
  userParamSchema,
} from './privacy.validation.js';
import * as privacyController from './privacy.controller.js';

const router = Router();

router.use(authenticate);

// E2EE Device Key Management
router.put('/keys/bundle', validateRequest(publishKeyBundleSchema), privacyController.publishKeyBundle);
router.get('/keys/prekeys/count', privacyController.getPreKeyCount);
router.get('/keys/users/:userId', validateRequest(userParamSchema), privacyController.getUserKeyBundles);

// Privacy Settings
router.get('/settings', privacyController.getSettings);
router.patch('/settings', validateRequest(updatePrivacySettingsSchema), privacyController.updateSettings);

// Blocking & Reporting
router.get('/blocked', privacyController.listBlocked);
router.post('/blocked/:userId', validateRequest(userParamSchema), privacyController.blockUser);
router.delete('/blocked/:userId', validateRequest(userParamSchema), privacyController.unblockUser);
router.post('/report', validateRequest(reportUserSchema), privacyController.reportUser);

// Security Audit Logs
router.get('/audit-logs', privacyController.getAuditLogs);

export default router;
