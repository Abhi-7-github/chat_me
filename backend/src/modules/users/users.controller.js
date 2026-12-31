import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as usersService from './users.service.js';

export const getMe = asyncHandler(async (req, res) => {
  const user = await usersService.getMyProfile(req.user.id);
  return sendResponse(res, 200, { user, currentDevice: req.device }, 'Profile retrieved');
});

export const updateMe = asyncHandler(async (req, res) => {
  const user = await usersService.updateMyProfile(req.user.id, req.body);
  return sendResponse(res, 200, { user }, 'Profile updated');
});

export const getUserById = asyncHandler(async (req, res) => {
  const user = await usersService.getPublicUserProfile(req.params.userId);
  return sendResponse(res, 200, { user }, 'User retrieved');
});
