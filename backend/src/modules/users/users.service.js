import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';

export async function getMyProfile(userId) {
  const user = await User.findOne({ _id: userId, status: 'active' });
  if (!user) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }
  return user.toJSON();
}

export async function updateMyProfile(userId, payload) {
  const user = await User.findOne({ _id: userId, status: 'active' });
  if (!user) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }

  if (payload.displayName !== undefined) user.displayName = payload.displayName;
  if (payload.bio !== undefined) user.bio = payload.bio;
  if (payload.avatarUrl !== undefined) user.avatarUrl = payload.avatarUrl;
  if (payload.privacy) {
    user.privacy = { ...user.privacy.toObject(), ...payload.privacy };
  }

  await user.save();
  return user.toJSON();
}

export async function getPublicUserProfile(targetUserId) {
  const user = await User.findOne({ _id: targetUserId, status: 'active' }).select(
    'username displayName avatarUrl bio privacy lastSeenAt createdAt',
  );
  if (!user) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }

  const profile = user.toJSON();
  if (profile.privacy?.lastSeenVisibility === 'nobody') {
    delete profile.lastSeenAt;
  }
  if (profile.privacy?.profilePhotoVisibility === 'nobody') {
    profile.avatarUrl = null;
  }
  delete profile.privacy;

  return profile;
}
