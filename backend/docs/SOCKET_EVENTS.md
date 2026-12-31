# Socket.IO Events

Authenticate during handshake via `auth: { token: "<accessToken>" }` or `Authorization: Bearer <accessToken>` header.

## Client -> Server

- `conversation:join` `{ conversationId }` (ack)
- `message:send` `{ conversationId, clientMessageId, messageType, encryptedPayload, replyToMessageId?, expiresAt? }` (ack)
- `message:delivered` `{ messageId }` (ack)
- `message:read` `{ conversationId, messageId? }` (ack)
- `typing:start` `{ conversationId }`
- `typing:stop` `{ conversationId }`
- `presence:update` `{ status: "online" | "offline" }`

## Server -> Client

- `message:new` `{ message }`
- `message:ack` `{ ok, clientMessageId, messageId, duplicate, message }`
- `message:status` `{ conversationId, messageId, status: "delivered" | "read", userId, deviceId, at }`
- `message:updated` `{ message }`
- `message:deleted` `{ conversationId, messageId, scope, deletedAt }`
- `message:reaction` `{ conversationId, messageId, reactions }`
- `conversation:update` `{ conversationId, lastMessage, lastMessageAt }`
- `typing:update` `{ conversationId, userId, deviceId, isTyping }`
- `presence:update` `{ userId, status, lastSeenAt }`
- `device:revoked` `{ deviceId, revokedAt }`

## WebRTC Call Signaling

- Client -> Server: `call:offer`, `call:answer`, `call:ice-candidate` (`{ targetUserId, callId, ...signal }`)
- Server -> Client: `call:incoming`, `call:status`, `call:offer`, `call:answer`, `call:ice-candidate`
