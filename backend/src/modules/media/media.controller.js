import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as mediaService from './media.service.js';

export const uploadMedia = asyncHandler(async (req, res) => {
  const attachment = await mediaService.uploadAttachment({
    userId: req.user.id,
    deviceId: req.device.id,
    file: req.file,
    body: req.body,
  });
  return sendResponse(res, 201, { attachment }, 'Media uploaded');
});

export const getMediaMetadata = asyncHandler(async (req, res) => {
  const attachment = await mediaService.getAuthorizedAttachment({
    attachmentId: req.params.attachmentId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, { attachment: attachment.toJSON() }, 'Attachment retrieved');
});

export const downloadMedia = asyncHandler(async (req, res) => {
  const { attachment, media } = await mediaService.downloadAuthorizedAttachment({
    attachmentId: req.params.attachmentId,
    userId: req.user.id,
  });

  if (media.type === 'redirect') {
    return res.redirect(media.url);
  }

  res.setHeader('Content-Type', attachment.mimeType);
  res.setHeader(
    'Content-Disposition',
    `inline; filename="${encodeURIComponent(attachment.originalName)}"`,
  );
  return media.stream.pipe(res);
});

export const removeMedia = asyncHandler(async (req, res) => {
  const result = await mediaService.deleteAttachment({
    attachmentId: req.params.attachmentId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, result, 'Attachment deleted');
});
