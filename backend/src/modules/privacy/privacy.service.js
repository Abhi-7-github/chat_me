import { BlockedUser } from '../../models/BlockedUser.js';
import { UserReport } from '../../models/UserReport.js';
import { AuditLog } from '../../models/AuditLog.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';

export async function isBlockedBetween(userA, userB) {
  const existing = await BlockedUser.findOne({
    $or: [
      { blockerId: userA, blockedId: userB },
      { blockerId: userB, blockedId: userA },
    ],
  }).select('_id');

  return Boolean(existing);
}

export async function getPrivacySettings(userId) {
  const user = await User.findById(userId).select('privacy');
  if (!user) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }
  return user.privacy;
}

export async function updatePrivacySettings(userId, payload, meta = {}) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }

  user.privacy = { ...user.privacy.toObject(), ...payload };
  await user.save();

  await AuditLog.create({
    userId,
    action: 'PRIVACY_SETTINGS_UPDATED',
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: payload,
  });

  return user.privacy;
}

export async function listBlockedUsers(userId) {
  const blocks = await BlockedUser.find({ blockerId: userId })
    .sort({ createdAt: -1 })
    .populate('blockedId', 'username displayName avatarUrl');

  return blocks.map((b) => ({
    blockedUser: b.blockedId,
    blockedAt: b.createdAt,
  }));
}

export async function blockUser({ blockerId, blockedId, meta = {} }) {
  if (String(blockerId) === String(blockedId)) {
    throw new ApiError(400, 'Cannot block yourself', { code: 'INVALID_OPERATION' });
  }

  const target = await User.findOne({ _id: blockedId, status: 'active' }).select('_id');
  if (!target) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }

  await BlockedUser.updateOne(
    { blockerId, blockedId },
    { $setOnInsert: { blockerId, blockedId } },
    { upsert: true },
  );

  await AuditLog.create({
    userId: blockerId,
    action: 'USER_BLOCKED',
    targetId: String(blockedId),
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return { blockedUserId: String(blockedId) };
}

export async function unblockUser({ blockerId, blockedId, meta = {} }) {
  const result = await BlockedUser.deleteOne({ blockerId, blockedId });
  if (result.deletedCount === 0) {
    throw new ApiError(404, 'User is not blocked', { code: 'BLOCK_NOT_FOUND' });
  }

  await AuditLog.create({
    userId: blockerId,
    action: 'USER_UNBLOCKED',
    targetId: String(blockedId),
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
  });

  return { unblockedUserId: String(blockedId) };
}

export async function reportUser({ reporterId, payload, meta = {} }) {
  if (String(reporterId) === String(payload.reportedUserId)) {
    throw new ApiError(400, 'Cannot report yourself', { code: 'INVALID_OPERATION' });
  }

  const target = await User.findById(payload.reportedUserId).select('_id');
  if (!target) {
    throw new ApiError(404, 'Reported user not found', { code: 'USER_NOT_FOUND' });
  }

  const report = await UserReport.create({
    reporterId,
    reportedUserId: payload.reportedUserId,
    conversationId: payload.conversationId ?? null,
    messageId: payload.messageId ?? null,
    reason: payload.reason,
    details: payload.details ?? '',
  });

  await AuditLog.create({
    userId: reporterId,
    action: 'USER_REPORTED',
    targetId: String(payload.reportedUserId),
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    metadata: { reason: payload.reason, reportId: String(report._id) },
  });

  return report.toJSON();
}

export async function listAuditLogs(userId, limit = 50) {
  return AuditLog.find({ userId }).sort({ createdAt: -1 }).limit(limit);
}
