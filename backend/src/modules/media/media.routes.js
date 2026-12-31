import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import { mediaUpload, uploadRateLimiter } from '../../middleware/uploadLimiter.js';
import { attachmentParamSchema, uploadMediaSchema } from './media.validation.js';
import * as mediaController from './media.controller.js';

const router = Router();

router.use(authenticate);

router.post(
  '/upload',
  uploadRateLimiter,
  mediaUpload.single('file'),
  validateRequest(uploadMediaSchema),
  mediaController.uploadMedia,
);
router.get(
  '/:attachmentId',
  validateRequest(attachmentParamSchema),
  mediaController.getMediaMetadata,
);
router.get(
  '/:attachmentId/download',
  validateRequest(attachmentParamSchema),
  mediaController.downloadMedia,
);
router.delete(
  '/:attachmentId',
  validateRequest(attachmentParamSchema),
  mediaController.removeMedia,
);

export default router;
