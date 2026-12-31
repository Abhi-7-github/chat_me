import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as encryptionService from '../../services/encryption.service.js';
import * as privacyService from './privacy.service.js';

function getMeta(req) {
  return {
    ipAddress: req.ip || null,
    userAgent: req.get('user-agent') || null,
  };
}

export const publishKeyBundle = asyncHandler(async (req, res) => {
  const result = await encryptionService.publishDeviceKeyBundle({
    userId: req.user.id,
    deviceId: req.device.id,
    payload: req.body,
    meta: getMeta(req),
  });
  return sendResponse(res, 200, result, 'Device key bundle published');
});

export const getPreKeyCount = asyncHandler(async (req, res) => {
  const result = await encryptionService.getRemainingPreKeyCount({
    userId: req.user.id,
    deviceId: req.device.id,
  });
  return sendResponse(res, 200, result, 'Prekey count retrieved');
});

export const getUserKeyBundles = asyncHandler(async (req, res) => {
  const bundles = await encryptionService.fetchUserDeviceKeyBundles(req.params.userId);
  return sendResponse(res, 200, { bundles }, 'User device key bundles retrieved');
});

export const getSettings = asyncHandler(async (req, res) => {
  const privacy = await privacyService.getPrivacySettings(req.user.id);
  return sendResponse(res, 200, { privacy }, 'Privacy settings retrieved');
});

export const updateSettings = asyncHandler(async (req, res) => {
  const privacy = await privacyService.updatePrivacySettings(req.user.id, req.body, getMeta(req));
  return sendResponse(res, 200, { privacy }, 'Privacy settings updated');
});

export const listBlocked = asyncHandler(async (req, res) => {
  const blocked = await privacyService.listBlockedUsers(req.user.id);
  return sendResponse(res, 200, { blocked }, 'Blocked users retrieved');
});

export const blockUser = asyncHandler(async (req, res) => {
  const result = await privacyService.blockUser({
    blockerId: req.user.id,
    blockedId: req.params.userId,
    meta: getMeta(req),
  });
  return sendResponse(res, 200, result, 'User blocked');
});

export const unblockUser = asyncHandler(async (req, res) => {
  const result = await privacyService.unblockUser({
    blockerId: req.user.id,
    blockedId: req.params.userId,
    meta: getMeta(req),
  });
  return sendResponse(res, 200, result, 'User unblocked');
});

export const reportUser = asyncHandler(async (req, res) => {
  const report = await privacyService.reportUser({
    reporterId: req.user.id,
    payload: req.body,
    meta: getMeta(req),
  });
  return sendResponse(res, 201, { report }, 'Report submitted');
});

export const getAuditLogs = asyncHandler(async (req, res) => {
  const logs = await privacyService.listAuditLogs(req.user.id);
  return sendResponse(res, 200, { logs }, 'Security audit logs retrieved');
});
