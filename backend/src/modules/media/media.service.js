import { Attachment } from '../../models/Attachment.js';
import { ApiError } from '../../utils/ApiError.js';
import { ALLOWED_MIME_TYPES, MAX_SIZE_BY_TYPE } from '../../middleware/uploadLimiter.js';
import { assertConversationParticipant } from '../conversations/conversations.service.js';
import {
  deleteStoredMedia,
  getMediaReadStream,
  uploadMediaBuffer,
} from '../../services/storage.service.js';

export async function uploadAttachment({ userId, deviceId, file, body }) {
  if (!file) {
    throw new ApiError(400, 'Media file is required', { code: 'FILE_REQUIRED' });
  }

  await assertConversationParticipant(body.conversationId, userId);

  const inferredType = ALLOWED_MIME_TYPES.get(file.mimetype);
  const mediaType = body.mediaType || inferredType || 'document';
  const maxBytes = MAX_SIZE_BY_TYPE[mediaType] || MAX_SIZE_BY_TYPE.document;

  if (file.size > maxBytes) {
    throw new ApiError(
      413,
      `File exceeds maximum allowed size (${Math.round(maxBytes / (1024 * 1024))} MB) for ${mediaType}`,
      { code: 'FILE_TOO_LARGE' },
    );
  }

  const stored = await uploadMediaBuffer({
    buffer: file.buffer,
    originalName: file.originalname,
    mimeType: file.mimetype,
  });

  const attachment = await Attachment.create({
    uploaderId: userId,
    uploaderDeviceId: deviceId,
    conversationId: body.conversationId,
    mediaType,
    originalName: file.originalname || 'file',
    mimeType: file.mimetype,
    sizeBytes: file.size,
    storageProvider: stored.storageProvider,
    storageKey: stored.storageKey,
    url: stored.url,
    metadata: {
      width: body.width ?? null,
      height: body.height ?? null,
      durationSeconds: body.durationSeconds ?? null,
      checksumSha256: stored.checksumSha256,
    },
    encryption: {
      isEncrypted: Boolean(body.isEncrypted),
      algorithm: body.encryptionAlgorithm ?? null,
      iv: body.iv ?? null,
      keyDigest: body.keyDigest ?? null,
    },
  });

  return attachment.toJSON();
}

export async function getAuthorizedAttachment({ attachmentId, userId }) {
  const attachment = await Attachment.findById(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found', { code: 'ATTACHMENT_NOT_FOUND' });
  }

  await assertConversationParticipant(attachment.conversationId, userId);
  return attachment;
}

export async function downloadAuthorizedAttachment({ attachmentId, userId }) {
  const attachment = await getAuthorizedAttachment({ attachmentId, userId });
  const media = await getMediaReadStream({
    storageProvider: attachment.storageProvider,
    storageKey: attachment.storageKey,
  });

  return { attachment, media };
}

export async function deleteAttachment({ attachmentId, userId }) {
  const attachment = await Attachment.findById(attachmentId);
  if (!attachment) {
    throw new ApiError(404, 'Attachment not found', { code: 'ATTACHMENT_NOT_FOUND' });
  }

  if (String(attachment.uploaderId) !== String(userId)) {
    throw new ApiError(403, 'Only the uploader can delete this attachment', {
      code: 'FORBIDDEN',
    });
  }

  await deleteStoredMedia({
    storageProvider: attachment.storageProvider,
    storageKey: attachment.storageKey,
  });
  await Attachment.deleteOne({ _id: attachment._id });

  return { attachmentId: String(attachment._id) };
}
