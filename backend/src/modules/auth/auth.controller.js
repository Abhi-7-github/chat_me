import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as authService from './auth.service.js';

function extractRequestMeta(req) {
  return {
    ipAddress: req.ip || null,
    userAgent: req.get('user-agent') || null,
  };
}

export const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body, extractRequestMeta(req));
  return sendResponse(res, 201, result, 'Registration successful');
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body, extractRequestMeta(req));
  return sendResponse(res, 200, result, 'Login successful');
});

export const refresh = asyncHandler(async (req, res) => {
  const result = await authService.refreshSession(req.body.refreshToken, extractRequestMeta(req));
  return sendResponse(res, 200, result, 'Token refreshed');
});

export const logout = asyncHandler(async (req, res) => {
  await authService.logoutCurrentDevice({
    userId: req.user.id,
    deviceId: req.device.id,
  });
  return sendResponse(res, 200, null, 'Logged out from current device');
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllDevices({ userId: req.user.id });
  return sendResponse(res, 200, null, 'Logged out from all devices');
});
