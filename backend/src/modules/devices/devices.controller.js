import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as devicesService from './devices.service.js';

export const listDevices = asyncHandler(async (req, res) => {
  const devices = await devicesService.listUserDevices({
    userId: req.user.id,
    currentDeviceId: req.device.id,
  });
  return sendResponse(res, 200, { devices }, 'Linked devices retrieved');
});

export const registerDevice = asyncHandler(async (req, res) => {
  const device = await devicesService.upsertUserDevice({
    userId: req.user.id,
    payload: req.body,
    meta: {
      ipAddress: req.ip || null,
      userAgent: req.get('user-agent') || null,
    },
  });
  return sendResponse(res, 201, { device }, 'Device registered');
});

export const updateDevice = asyncHandler(async (req, res) => {
  const device = await devicesService.updateUserDevice({
    userId: req.user.id,
    deviceId: req.params.deviceId,
    payload: req.body,
  });
  return sendResponse(res, 200, { device }, 'Device updated');
});

export const revokeDevice = asyncHandler(async (req, res) => {
  const result = await devicesService.revokeUserDevice({
    userId: req.user.id,
    deviceId: req.params.deviceId,
  });
  return sendResponse(res, 200, result, 'Device revoked');
});
