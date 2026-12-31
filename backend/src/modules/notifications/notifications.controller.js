import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as notificationsService from './notifications.service.js';

export const registerPushToken = asyncHandler(async (req, res) => {
  const result = await notificationsService.registerDevicePushToken({
    userId: req.user.id,
    deviceId: req.device.id,
    pushToken: req.body.pushToken,
    pushProvider: req.body.pushProvider,
  });
  return sendResponse(res, 200, result, 'Push token registered');
});

export const unregisterPushToken = asyncHandler(async (req, res) => {
  const result = await notificationsService.unregisterDevicePushToken({
    userId: req.user.id,
    deviceId: req.device.id,
  });
  return sendResponse(res, 200, result, 'Push token removed');
});
