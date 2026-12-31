import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as statusService from './status.service.js';

export const createStatus = asyncHandler(async (req, res) => {
  const status = await statusService.createStatus({
    userId: req.user.id,
    payload: req.body,
  });
  return sendResponse(res, 201, { status }, 'Status created');
});

export const getFeed = asyncHandler(async (req, res) => {
  const statuses = await statusService.getStatusFeed(req.user.id);
  return sendResponse(res, 200, { statuses }, 'Status feed retrieved');
});

export const viewStatus = asyncHandler(async (req, res) => {
  const result = await statusService.markStatusViewed({
    statusId: req.params.statusId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, result, 'Status marked as viewed');
});

export const reactStatus = asyncHandler(async (req, res) => {
  const result = await statusService.reactToStatus({
    statusId: req.params.statusId,
    userId: req.user.id,
    emoji: req.body.emoji,
  });
  return sendResponse(res, 200, result, 'Status reaction added');
});

export const deleteStatus = asyncHandler(async (req, res) => {
  const result = await statusService.deleteStatus({
    statusId: req.params.statusId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, result, 'Status deleted');
});
