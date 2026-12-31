import { Call } from '../../models/Call.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { emitToUser } from '../../sockets/socket.emitter.js';
import { SOCKET_EVENTS } from '../../sockets/socket.events.js';

export async function initiateCall({ callerId, callerDeviceId, payload }) {
  const uniqueCallees = Array.from(new Set(payload.calleeIds.map(String))).filter(
    (id) => id !== String(callerId),
  );

  if (uniqueCallees.length === 0) {
    throw new ApiError(400, 'At least one valid callee is required', { code: 'INVALID_CALLEES' });
  }

  const activeCallees = await User.find({ _id: { $in: uniqueCallees }, status: 'active' }).select(
    '_id',
  );
  if (activeCallees.length !== uniqueCallees.length) {
    throw new ApiError(404, 'One or more callees not found', { code: 'USER_NOT_FOUND' });
  }

  const call = await Call.create({
    callerId,
    callerDeviceId,
    calleeIds: uniqueCallees,
    conversationId: payload.conversationId ?? null,
    callType: payload.callType,
    status: 'ringing',
  });

  await call.populate([
    { path: 'callerId', select: 'username displayName' },
    { path: 'calleeIds', select: 'username displayName' },
  ]);

  const callJson = call.toJSON();
  for (const calleeId of uniqueCallees) {
    emitToUser(calleeId, SOCKET_EVENTS.CALL_INCOMING, { call: callJson });
  }

  return callJson;
}

export async function listUserCalls(userId, limit = 30) {
  return Call.find({
    $or: [{ callerId: userId }, { calleeIds: userId }],
  })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('callerId', 'username displayName')
    .populate('calleeIds', 'username displayName');
}

export async function updateCallStatus({ callId, userId, status }) {
  const call = await Call.findById(callId);
  if (!call) {
    throw new ApiError(404, 'Call not found', { code: 'CALL_NOT_FOUND' });
  }

  const isParticipant =
    String(call.callerId) === String(userId) ||
    call.calleeIds.some((id) => String(id) === String(userId));
  if (!isParticipant) {
    throw new ApiError(403, 'Not authorized to update this call', { code: 'FORBIDDEN' });
  }

  const now = new Date();
  call.status = status;

  if (status === 'ongoing' && !call.startedAt) {
    call.startedAt = now;
  }

  if (['ended', 'missed', 'rejected'].includes(status)) {
    call.endedAt = now;
    if (call.startedAt) {
      call.durationSeconds = Math.max(0, Math.round((now - call.startedAt) / 1000));
    }
  }

  await call.save();

  const callJson = call.toJSON();
  const notifyIds = [String(call.callerId), ...call.calleeIds.map(String)];
  for (const uid of notifyIds) {
    emitToUser(uid, SOCKET_EVENTS.CALL_STATUS, { call: callJson });
  }

  return callJson;
}
