import bcrypt from 'bcryptjs';
import { User } from '../../models/User.js';
import { Device } from '../../models/Device.js';
import { RefreshToken } from '../../models/RefreshToken.js';
import { ApiError } from '../../utils/ApiError.js';
import {
  generateFamilyId,
  generateRefreshToken,
  hashToken,
  signAccessToken,
} from '../../utils/generateToken.js';

const BCRYPT_ROUNDS = 12;

async function upsertDeviceForUser(userId, deviceInput, meta = {}) {
  const now = new Date();
  const update = {
    deviceName: deviceInput.deviceName,
    platform: deviceInput.platform,
    appVersion: deviceInput.appVersion ?? null,
    ipAddress: meta.ipAddress ?? null,
    userAgent: meta.userAgent ?? null,
    lastActiveAt: now,
    revokedAt: null,
  };

  if (deviceInput.pushToken !== undefined) {
    update.pushToken = deviceInput.pushToken;
  }
  if (deviceInput.pushProvider !== undefined) {
    update.pushProvider = deviceInput.pushProvider;
  }
  if (deviceInput.identityKeyPublic !== undefined) {
    update.identityKeyPublic = deviceInput.identityKeyPublic;
  }
  if (deviceInput.signedPreKeyPublic !== undefined) {
    update.signedPreKeyPublic = deviceInput.signedPreKeyPublic;
  }
  if (deviceInput.registrationId !== undefined) {
    update.registrationId = deviceInput.registrationId;
  }

  return Device.findOneAndUpdate(
    { userId, deviceIdentifier: deviceInput.deviceIdentifier },
    { $set: update, $setOnInsert: { userId, deviceIdentifier: deviceInput.deviceIdentifier } },
    { new: true, upsert: true, runValidators: true },
  );
}

async function issueSessionTokens({ userId, deviceId, familyId = generateFamilyId(), ipAddress = null }) {
  const accessToken = signAccessToken({ userId, deviceId });
  const { rawToken: refreshToken, tokenHash, expiresAt } = generateRefreshToken();

  await RefreshToken.create({
    userId,
    deviceId,
    tokenHash,
    familyId,
    expiresAt,
    createdByIp: ipAddress,
  });

  return { accessToken, refreshToken };
}

export async function registerUser(payload, meta = {}) {
  const { username, displayName, email, phoneNumber, password, device: deviceInput } = payload;

  const existingConditions = [{ username }];
  if (email) existingConditions.push({ email });
  if (phoneNumber) existingConditions.push({ phoneNumber });

  const existingUser = await User.findOne({ $or: existingConditions });
  if (existingUser) {
    if (existingUser.username === username) {
      throw new ApiError(409, 'Username is already taken', { code: 'USERNAME_TAKEN' });
    }
    if (email && existingUser.email === email) {
      throw new ApiError(409, 'Email is already registered', { code: 'EMAIL_TAKEN' });
    }
    throw new ApiError(409, 'Phone number is already registered', { code: 'PHONE_TAKEN' });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  const user = await User.create({
    username,
    displayName,
    ...(email ? { email } : {}),
    ...(phoneNumber ? { phoneNumber } : {}),
    passwordHash,
  });

  const device = await upsertDeviceForUser(user._id, deviceInput, meta);
  const tokens = await issueSessionTokens({
    userId: user._id,
    deviceId: device._id,
    ipAddress: meta.ipAddress,
  });

  return {
    user: user.toJSON(),
    device: device.toJSON(),
    tokens,
  };
}

export async function loginUser(payload, meta = {}) {
  const { identifier, password, device: deviceInput } = payload;
  const normalized = identifier.trim().toLowerCase();

  const user = await User.findOne({
    $or: [
      { email: normalized },
      { username: normalized },
      { phoneNumber: identifier.trim() },
    ],
  }).select('+passwordHash');

  if (!user) {
    throw new ApiError(401, 'Invalid credentials', { code: 'INVALID_CREDENTIALS' });
  }

  if (user.status !== 'active') {
    throw new ApiError(403, 'Account is not active', { code: 'ACCOUNT_INACTIVE' });
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials', { code: 'INVALID_CREDENTIALS' });
  }

  user.lastSeenAt = new Date();
  await user.save();

  const device = await upsertDeviceForUser(user._id, deviceInput, meta);

  // Revoke any prior active refresh tokens for this device on fresh login
  await RefreshToken.updateMany(
    { userId: user._id, deviceId: device._id, revokedAt: null },
    { $set: { revokedAt: new Date() } },
  );

  const tokens = await issueSessionTokens({
    userId: user._id,
    deviceId: device._id,
    ipAddress: meta.ipAddress,
  });

  return {
    user: user.toJSON(),
    device: device.toJSON(),
    tokens,
  };
}

export async function refreshSession(refreshToken, meta = {}) {
  const tokenHash = hashToken(refreshToken);
  const tokenDoc = await RefreshToken.findOne({ tokenHash });

  if (!tokenDoc) {
    throw new ApiError(401, 'Invalid refresh token', { code: 'INVALID_REFRESH_TOKEN' });
  }

  if (tokenDoc.revokedAt) {
    // Token reuse detected — revoke entire token family
    await RefreshToken.updateMany(
      { familyId: tokenDoc.familyId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new ApiError(401, 'Refresh token reuse detected; session revoked', {
      code: 'REFRESH_TOKEN_REUSED',
    });
  }

  if (tokenDoc.expiresAt <= new Date()) {
    throw new ApiError(401, 'Refresh token expired', { code: 'REFRESH_TOKEN_EXPIRED' });
  }

  const [user, device] = await Promise.all([
    User.findById(tokenDoc.userId),
    Device.findById(tokenDoc.deviceId),
  ]);

  if (!user || user.status !== 'active') {
    throw new ApiError(401, 'User account not found or inactive', { code: 'UNAUTHORIZED' });
  }

  if (!device || device.revokedAt) {
    throw new ApiError(401, 'Device session has been revoked', { code: 'DEVICE_REVOKED' });
  }

  const accessToken = signAccessToken({ userId: user._id, deviceId: device._id });
  const { rawToken: newRefreshToken, tokenHash: newTokenHash, expiresAt } = generateRefreshToken();

  tokenDoc.revokedAt = new Date();
  tokenDoc.replacedByTokenHash = newTokenHash;
  await tokenDoc.save();

  await RefreshToken.create({
    userId: user._id,
    deviceId: device._id,
    tokenHash: newTokenHash,
    familyId: tokenDoc.familyId,
    expiresAt,
    createdByIp: meta.ipAddress ?? null,
  });

  device.lastActiveAt = new Date();
  await device.save();

  return {
    tokens: {
      accessToken,
      refreshToken: newRefreshToken,
    },
  };
}

export async function logoutCurrentDevice({ userId, deviceId }) {
  const now = new Date();
  await Promise.all([
    RefreshToken.updateMany(
      { userId, deviceId, revokedAt: null },
      { $set: { revokedAt: now } },
    ),
    Device.updateOne(
      { _id: deviceId, userId, revokedAt: null },
      { $set: { revokedAt: now } },
    ),
  ]);
}

export async function logoutAllDevices({ userId }) {
  const now = new Date();
  await Promise.all([
    RefreshToken.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: now } },
    ),
    Device.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: now } },
    ),
  ]);
}
