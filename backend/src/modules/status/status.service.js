import { Status } from '../../models/Status.js';
import { Contact } from '../../models/Contact.js';
import { ApiError } from '../../utils/ApiError.js';

const STATUS_TTL_MS = 24 * 60 * 60 * 1000;

function canViewStatus(statusDoc, viewerId, contactOwnerIds) {
  const ownerId = String(statusDoc.userId?._id ?? statusDoc.userId);
  if (ownerId === String(viewerId)) return true;

  if (statusDoc.privacy === 'only') {
    return statusDoc.allowedUserIds.some((id) => String(id) === String(viewerId));
  }

  if (statusDoc.privacy === 'except') {
    const excluded = statusDoc.excludedUserIds.some((id) => String(id) === String(viewerId));
    return !excluded && contactOwnerIds.has(ownerId);
  }

  return contactOwnerIds.has(ownerId);
}

export async function createStatus({ userId, payload }) {
  const expiresAt = new Date(Date.now() + STATUS_TTL_MS);
  const status = await Status.create({
    userId,
    mediaType: payload.mediaType,
    textContent: payload.textContent ?? null,
    backgroundColor: payload.backgroundColor ?? '#1E293B',
    attachmentId: payload.attachmentId ?? null,
    privacy: payload.privacy,
    allowedUserIds: payload.allowedUserIds,
    excludedUserIds: payload.excludedUserIds,
    expiresAt,
  });

  return status.toJSON();
}

export async function getStatusFeed(userId) {
  const now = new Date();
  const contacts = await Contact.find({ userId }).select('contactUserId');
  const contactIds = contacts.map((c) => c.contactUserId);
  const contactSet = new Set(contactIds.map(String));

  const candidates = await Status.find({
    expiresAt: { $gt: now },
    $or: [{ userId }, { userId: { $in: contactIds } }, { allowedUserIds: userId }],
  })
    .sort({ createdAt: -1 })
    .populate('userId', 'username displayName avatarUrl');

  return candidates
    .filter((s) => canViewStatus(s, userId, contactSet))
    .map((s) => s.toJSON());
}

export async function markStatusViewed({ statusId, userId }) {
  const status = await Status.findOne({ _id: statusId, expiresAt: { $gt: new Date() } });
  if (!status) {
    throw new ApiError(404, 'Status not found or expired', { code: 'STATUS_NOT_FOUND' });
  }

  if (String(status.userId) !== String(userId)) {
    const alreadyViewed = status.viewers.some((v) => String(v.userId) === String(userId));
    if (!alreadyViewed) {
      status.viewers.push({ userId, viewedAt: new Date() });
      await status.save();
    }
  }

  return { statusId: String(status._id), viewersCount: status.viewers.length };
}

export async function reactToStatus({ statusId, userId, emoji }) {
  const status = await Status.findOne({ _id: statusId, expiresAt: { $gt: new Date() } });
  if (!status) {
    throw new ApiError(404, 'Status not found or expired', { code: 'STATUS_NOT_FOUND' });
  }

  status.reactions.push({ userId, emoji, reactedAt: new Date() });
  await status.save();

  return { statusId: String(status._id), reactions: status.reactions };
}

export async function deleteStatus({ statusId, userId }) {
  const result = await Status.deleteOne({ _id: statusId, userId });
  if (result.deletedCount === 0) {
    throw new ApiError(404, 'Status not found or forbidden', { code: 'STATUS_NOT_FOUND' });
  }
  return { statusId: String(statusId) };
}
