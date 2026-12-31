let ioInstance = null;

export function setIO(io) {
  ioInstance = io;
}

export function getIO() {
  return ioInstance;
}

export function joinUserToConversation(userId, conversationId) {
  if (!ioInstance) return;
  ioInstance.in(`user:${String(userId)}`).socketsJoin(`conv:${String(conversationId)}`);
}

export function emitToConversation(conversationId, event, payload, excludeSocketId = null) {
  if (!ioInstance) return;
  const room = `conv:${String(conversationId)}`;
  if (excludeSocketId) {
    ioInstance.to(room).except(excludeSocketId).emit(event, payload);
  } else {
    ioInstance.to(room).emit(event, payload);
  }
}

export function emitToConversationParticipants(
  conversationId,
  participantUserIds,
  event,
  payload,
  excludeSocketId = null,
) {
  if (!ioInstance) return;
  const rooms = [
    `conv:${String(conversationId)}`,
    ...participantUserIds.map((id) => `user:${String(id)}`),
  ];
  const target = ioInstance.to(rooms);
  if (excludeSocketId) {
    target.except(excludeSocketId).emit(event, payload);
  } else {
    target.emit(event, payload);
  }
}

export function emitToUser(userId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`user:${String(userId)}`).emit(event, payload);
}

export function emitToDevice(deviceId, event, payload) {
  if (!ioInstance) return;
  ioInstance.to(`device:${String(deviceId)}`).emit(event, payload);
}
