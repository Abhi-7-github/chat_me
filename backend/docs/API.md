# Lee Chat Backend API

Base prefix: `/api/v1`

## Health Check

### `GET /api/v1/health`

Returns service health and database connection state.

---

## Authentication (`/api/v1/auth`)

### `POST /api/v1/auth/register`

Registers a new user, creates/links the initial device session, and returns `{ user, device, tokens: { accessToken, refreshToken } }`.

### `POST /api/v1/auth/login`

Logs in with `identifier` (email, phoneNumber, or username), `password`, and `device` metadata. Returns `{ user, device, tokens }`.

### `POST /api/v1/auth/refresh`

Rotates a refresh token (`{ refreshToken }`) and returns `{ tokens: { accessToken, refreshToken } }`. Detects token reuse and revokes the entire token family if a previously rotated token is replayed.

### `POST /api/v1/auth/logout` _(Authenticated)_

Revokes the current device session and its refresh tokens.

### `POST /api/v1/auth/logout-all` _(Authenticated)_

Revokes all device sessions and refresh tokens for the authenticated user.

---

## Devices (`/api/v1/devices`) _(Authenticated)_

- `GET /api/v1/devices` — Lists active linked devices with `isCurrent`.
- `POST /api/v1/devices` — Registers or updates a linked device (including push token and E2EE public key metadata).
- `PATCH /api/v1/devices/:deviceId` — Updates device name, push token, or public keys.
- `DELETE /api/v1/devices/:deviceId` — Remotely revokes a device and invalidates its tokens.

---

## Users (`/api/v1/users`) _(Authenticated)_

- `GET /api/v1/users/me` — Returns the authenticated user's profile and current device.
- `PATCH /api/v1/users/me` — Updates `displayName`, `bio`, `avatarUrl`, and `privacy` settings.
- `GET /api/v1/users/:userId` — Returns public user profile respecting privacy settings.

---

## Conversations (`/api/v1/conversations`) _(Authenticated)_

- `GET /api/v1/conversations` — Cursor-paginated list of user's conversations (`?limit=20&cursor=...&archived=true|false`).
- `POST /api/v1/conversations` — Creates or retrieves a 1-to-1 conversation (`{ participantId }`).
- `GET /api/v1/conversations/:conversationId` — Retrieves conversation details and `selfState`.
- `PATCH /api/v1/conversations/:conversationId/preferences` — Updates `isPinned`, `isArchived`, or `mutedUntil`.

---

## Messages (`/api/v1`) _(Authenticated)_

- `GET /api/v1/conversations/:conversationId/messages` — Cursor-paginated messages (`?limit=30&before=...&after=...`).
- `POST /api/v1/conversations/:conversationId/messages` — Sends an encrypted message idempotently (`clientMessageId`), persists it, and broadcasts via Socket.IO.
- `POST /api/v1/conversations/:conversationId/read` — Marks conversation read up to `messageId`, resets `unreadCount`, and broadcasts read receipt.
- `PATCH /api/v1/messages/:messageId` — Edits sender's encrypted message payload.
- `DELETE /api/v1/messages/:messageId?scope=me|everyone` — Deletes a message for self or for everyone.
- `POST /api/v1/messages/:messageId/reactions` — Toggles an emoji reaction.
- `GET /api/v1/messages/sync?since=<ISO>&limit=100` — Cursor-based offline synchronization across all conversations.

---

## Groups (`/api/v1/groups`) _(Authenticated)_

- `GET /api/v1/groups` — Lists groups the user belongs to.
- `POST /api/v1/groups` — Creates a group and its linked `group` conversation.
- `GET /api/v1/groups/:groupId` — Retrieves group details and participants.
- `PATCH /api/v1/groups/:groupId` — Updates group name, description, avatar, invite link toggle, or settings (enforces admin role).
- `POST /api/v1/groups/:groupId/members` — Adds members to the group.
- `DELETE /api/v1/groups/:groupId/members/:userId` — Removes a member or leaves the group.
- `PATCH /api/v1/groups/:groupId/members/:userId/role` — Promotes/demotes a member (`admin` / `member`, owner-only).
- `POST /api/v1/groups/:groupId/invite-link` — Rotates the group invite code (admin/owner).
- `POST /api/v1/groups/join/:inviteCode` — Joins a group using a valid invite code.

---

## Media (`/api/v1/media`) _(Authenticated)_

- `POST /api/v1/media/upload` — Multipart upload (`file`, `conversationId`, optional `mediaType`, `width`, `height`, `durationSeconds`, `isEncrypted`, `encryptionAlgorithm`, `iv`, `keyDigest`). Validates MIME type, size limits, and conversation membership.
- `GET /api/v1/media/:attachmentId` — Retrieves attachment metadata (conversation participant only).
- `GET /api/v1/media/:attachmentId/download` — Streams or redirects to the media file (conversation participant only).
- `DELETE /api/v1/media/:attachmentId` — Deletes attachment metadata and stored file (uploader only).

---

## Privacy & E2EE Keys (`/api/v1/privacy`) _(Authenticated)_

- `PUT /api/v1/privacy/keys/bundle` — Publishes/rotates the current device's public identity key, signed prekey, and one-time prekeys.
- `GET /api/v1/privacy/keys/prekeys/count` — Returns remaining unconsumed one-time prekeys for the current device.
- `GET /api/v1/privacy/keys/users/:userId` — Fetches public key bundles for all active devices of `userId` (atomically consuming 1 one-time prekey per device).
- `GET /api/v1/privacy/settings` & `PATCH /api/v1/privacy/settings` — Manages privacy preferences.
- `GET /api/v1/privacy/blocked`, `POST /api/v1/privacy/blocked/:userId`, `DELETE /api/v1/privacy/blocked/:userId` — Block/unblock users (enforced on direct conversations and messaging).
- `POST /api/v1/privacy/report` — Submits a user/message abuse report.
- `GET /api/v1/privacy/audit-logs` — Retrieves security audit logs for the authenticated user.

---

## Contacts (`/api/v1/contacts`) _(Authenticated)_

- `GET /api/v1/contacts`, `POST /api/v1/contacts`, `PATCH /api/v1/contacts/:contactUserId`, `DELETE /api/v1/contacts/:contactUserId`

## Status (`/api/v1/status`) _(Authenticated)_

- `POST /api/v1/status` — Creates a 24h status (`text`, `image`, or `video`).
- `GET /api/v1/status/feed` — Lists non-expired statuses visible to the user.
- `POST /api/v1/status/:statusId/view`, `POST /api/v1/status/:statusId/reactions`, `DELETE /api/v1/status/:statusId`

## Calls (`/api/v1/calls`) _(Authenticated)_

- `GET /api/v1/calls`, `POST /api/v1/calls`, `PATCH /api/v1/calls/:callId/status`

## Notifications (`/api/v1/notifications`) _(Authenticated)_

- `POST /api/v1/notifications/push-token`, `DELETE /api/v1/notifications/push-token`

## Search (`/api/v1/search`) _(Authenticated)_

- `GET /api/v1/search/users?q=...`, `GET /api/v1/search/groups?q=...`

## Scheduled Messages (`/api/v1`) _(Authenticated)_

- `POST /api/v1/conversations/:conversationId/messages/schedule`, `GET /api/v1/messages/scheduled`, `DELETE /api/v1/messages/scheduled/:scheduledId`
