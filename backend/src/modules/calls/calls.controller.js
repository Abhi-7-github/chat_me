import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as callsService from './calls.service.js';

export const startCall = asyncHandler(async (req, res) => {
  const call = await callsService.initiateCall({
    callerId: req.user.id,
    callerDeviceId: req.device.id,
    payload: req.body,
  });
  return sendResponse(res, 201, { call }, 'Call initiated');
});

export const getCallHistory = asyncHandler(async (req, res) => {
  const calls = await callsService.listUserCalls(req.user.id);
  return sendResponse(res, 200, { calls }, 'Call history retrieved');
});

export const updateCallStatus = asyncHandler(async (req, res) => {
  const call = await callsService.updateCallStatus({
    callId: req.params.callId,
    userId: req.user.id,
    status: req.body.status,
  });
  return sendResponse(res, 200, { call }, 'Call status updated');
});
