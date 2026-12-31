export const SOCKET_EVENTS = {
  // Client -> Server
  MESSAGE_SEND: 'message:send',
  MESSAGE_DELIVERED: 'message:delivered',
  MESSAGE_READ: 'message:read',
  TYPING_START: 'typing:start',
  TYPING_STOP: 'typing:stop',
  PRESENCE_UPDATE: 'presence:update',
  CONVERSATION_JOIN: 'conversation:join',
  CALL_OFFER: 'call:offer',
  CALL_ANSWER: 'call:answer',
  CALL_ICE_CANDIDATE: 'call:ice-candidate',

  // Server -> Client
  MESSAGE_NEW: 'message:new',
  MESSAGE_ACK: 'message:ack',
  MESSAGE_STATUS: 'message:status',
  MESSAGE_UPDATED: 'message:updated',
  MESSAGE_DELETED: 'message:deleted',
  MESSAGE_REACTION: 'message:reaction',
  CONVERSATION_UPDATE: 'conversation:update',
  TYPING_UPDATE: 'typing:update',
  PRESENCE_SNAPSHOT: 'presence:snapshot',
  DEVICE_REVOKED: 'device:revoked',
  CALL_INCOMING: 'call:incoming',
  CALL_STATUS: 'call:status',
};
