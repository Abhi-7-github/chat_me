# Database Schema

## `users` (`User`)

- `username`: String, required, unique, lowercase, trimmed (`^[a-z0-9_.]+$`)
- `displayName`: String, required, trimmed
- `email`: String, unique, sparse, lowercase
- `phoneNumber`: String, unique, sparse
- `passwordHash`: String, required, `select: false`
- `avatarUrl`: String | null
- `bio`: String
- `status`: `'active' | 'suspended' | 'deleted'` (indexed)
- `privacy`: `{ lastSeenVisibility, onlineVisibility, profilePhotoVisibility, readReceipts }`
- `lastSeenAt`: Date
- `timestamps`: `createdAt`, `updatedAt`

## `devices` (`Device`)

- `userId`: ObjectId ref `User`, required, indexed
- `deviceIdentifier`: String, required
- `deviceName`: String, required
- `platform`: `'web' | 'android' | 'ios' | 'desktop' | 'other'`
- `appVersion`: String | null
- `pushToken`: String | null
- `pushProvider`: `'fcm' | 'apns' | 'webpush' | 'none'`
- `identityKeyPublic`, `signedPreKeyPublic`, `registrationId`: E2EE per-device key foundation
- `ipAddress`, `userAgent`, `lastActiveAt`
- `revokedAt`: Date | null (indexed)
- **Indexes**: `{ userId: 1, deviceIdentifier: 1 }` (unique)

## `refreshtokens` (`RefreshToken`)

- `userId`: ObjectId ref `User`, required, indexed
- `deviceId`: ObjectId ref `Device`, required, indexed
- `tokenHash`: String (SHA-256 hex), required, unique
- `familyId`: String (UUID), required, indexed
- `expiresAt`: Date, required (TTL index `expireAfterSeconds: 0`)
- `revokedAt`: Date | null
- `replacedByTokenHash`: String | null
- `createdByIp`: String | null
- `timestamps`: `createdAt`, `updatedAt`

## `conversations` (`Conversation`)

- `type`: `'direct' | 'group'` (indexed)
- `directKey`: String (unique sparse, sorted `userA:userB` for direct chats)
- `groupId`: ObjectId ref `Group` | null
- `participants`: Array of `{ userId, role, unreadCount, lastReadMessageId, lastReadAt, mutedUntil, isPinned, isArchived, joinedAt }`
- `lastMessage`: `{ messageId, senderId, senderDeviceId, messageType, sentAt }`
- `lastMessageAt`: Date (indexed)
- **Indexes**: `{ 'participants.userId': 1, lastMessageAt: -1 }`, `{ directKey: 1 }` (unique sparse)

## `messages` (`Message`)

- `conversationId`: ObjectId ref `Conversation`, required, indexed
- `senderId`: ObjectId ref `User`, required, indexed
- `senderDeviceId`: ObjectId ref `Device`, required
- `clientMessageId`: String, required (idempotency key)
- `messageType`: `'text' | 'image' | 'video' | 'audio' | 'voice' | 'document' | 'system'`
- `encryptedPayload`: `{ ciphertext, encryptionVersion, senderKeyId, iv, authTag, recipientPayloads: [{ deviceId, ciphertext }] }`
- `replyToMessageId`, `forwardedFrom`, `reactions`, `deliveredTo`, `readBy`, `editedAt`, `deletedFor`, `deletedForEveryoneAt`, `expiresAt`
- **Indexes**: `{ conversationId: 1, createdAt: -1 }`, `{ conversationId: 1, senderId: 1, clientMessageId: 1 }` (unique)

## `groups` (`Group`)

- `conversationId`: ObjectId ref `Conversation`, required, unique
- `name`: String, required
- `description`: String
- `avatarUrl`: String | null
- `createdBy`: ObjectId ref `User`, required, indexed
- `inviteCode`: String (unique sparse)
- `inviteCodeEnabled`: Boolean (default `true`)
- `maxMembers`: Number (default `500`)
- `settings`: `{ onlyAdminsCanMessage, onlyAdminsCanEditInfo, onlyAdminsCanAddMembers }`
- `timestamps`: `createdAt`, `updatedAt`

## `attachments` (`Attachment`)

- `uploaderId`: ObjectId ref `User`, required, indexed
- `uploaderDeviceId`: ObjectId ref `Device`, required
- `conversationId`: ObjectId ref `Conversation`, required, indexed
- `mediaType`: `'image' | 'video' | 'audio' | 'voice' | 'document'`
- `originalName`, `mimeType`, `sizeBytes`
- `storageProvider`: `'local' | 'cloudinary' | 's3'`
- `storageKey`, `url`
- `metadata`: `{ width, height, durationSeconds, checksumSha256 }`
- `encryption`: `{ isEncrypted, algorithm, iv, keyDigest }`
- **Indexes**: `{ conversationId: 1, createdAt: -1 }`

## `devicekeybundles` (`DeviceKeyBundle`)

- `userId`: ObjectId ref `User`, indexed
- `deviceId`: ObjectId ref `Device`, unique
- `registrationId`: Number
- `identityKeyPublic`: String (public key only)
- `signedPreKey`: `{ keyId, publicKey, signature }`
- `oneTimePreKeys`: `[{ keyId, publicKey, consumedAt }]`

## `blockedusers` (`BlockedUser`), `userreports` (`UserReport`), `auditlogs` (`AuditLog`)

- `BlockedUser`: `{ blockerId, blockedId }` with unique index `{ blockerId: 1, blockedId: 1 }`
- `UserReport`: `{ reporterId, reportedUserId, conversationId, messageId, reason, details, status }`
- `AuditLog`: `{ userId, deviceId, action, targetId, ipAddress, userAgent, metadata }`, indexed `{ userId: 1, createdAt: -1 }`

## `contacts` (`Contact`), `statuses` (`Status`), `calls` (`Call`), `scheduledmessages` (`ScheduledMessage`)

- `Contact`: `{ userId, contactUserId, nickname, isFavorite }` with unique index `{ userId: 1, contactUserId: 1 }`
- `Status`: `{ userId, mediaType, textContent, backgroundColor, attachmentId, privacy, allowedUserIds, excludedUserIds, viewers, reactions, expiresAt }`, indexed `{ userId: 1, expiresAt: -1 }`
- `Call`: `{ callerId, callerDeviceId, calleeIds, conversationId, callType, status, startedAt, endedAt, durationSeconds }`, indexed `{ calleeIds: 1, createdAt: -1 }`
- `ScheduledMessage`: `{ conversationId, senderId, senderDeviceId, clientMessageId, messageType, encryptedPayload, sendAt, status, dispatchedMessageId }`, indexed `{ status: 1, sendAt: 1 }`
