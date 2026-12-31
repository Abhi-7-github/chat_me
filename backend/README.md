# Lee Chat Backend

Shared **Node.js + Express + MongoDB + Socket.IO** backend for **Lee Chat**, serving both the **React Web** and **Flutter Mobile** clients through one unified REST API, authentication system, and real-time event server.

## Tech Stack

- **Runtime & Language**: Node.js (ES Modules, JavaScript)
- **Framework**: Express.js
- **Database & ODM**: MongoDB Atlas + Mongoose
- **Real-Time**: Socket.IO (authenticated handshakes, rooms, acknowledgements, WebRTC signaling)
- **Authentication**: JWT access tokens + SHA-256 hashed rotating refresh tokens (with reuse detection) + `bcryptjs`
- **Validation**: Zod
- **Media Storage**: Replaceable `storage.service.js` abstraction (`local` disk fallback + Cloudinary)
- **Logging & Security**: Pino, `pino-http`, Helmet, CORS, `express-rate-limit`
- **Testing**: Vitest + Supertest + `socket.io-client`

## Project Structure

```text
backend/
├── docs/
│   ├── API.md
│   ├── DATABASE_SCHEMA.md
│   └── SOCKET_EVENTS.md
├── src/
│   ├── config/          # env, database, cloudinary, constants
│   ├── jobs/            # background cleanup & scheduled message dispatcher
│   ├── middleware/      # authenticate, errorHandler, notFound, rateLimiter, uploadLimiter, validateRequest
│   ├── models/          # Mongoose schemas (User, Device, RefreshToken, Conversation, Message, Group, Attachment, DeviceKeyBundle, BlockedUser, UserReport, AuditLog, Contact, Status, Call, ScheduledMessage)
│   ├── modules/         # auth, users, devices, conversations, messages, groups, media, privacy, contacts, status, calls, notifications, search
│   ├── services/        # storage, encryption, push, notification
│   ├── sockets/         # Socket.IO server, auth, event constants, emitter
│   ├── utils/           # ApiError, ApiResponse, asyncHandler, generateToken, logger
│   ├── app.js
│   └── server.js
├── tests/               # Milestone 1–7 integration tests
├── .env.example
├── .gitignore
├── package.json
└── vitest.config.js
```

## Getting Started

1. **Configure environment variables**
   Copy `.env.example` to `.env` and fill in your values:
   ```bash
   cp .env.example .env
   ```
   Required in production: `MONGODB_URI` and `JWT_ACCESS_SECRET` (minimum 32 characters).

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Run the server**
   ```bash
   # Development (auto-reload)
   npm run dev

   # Production
   npm start
   ```

4. **Run the test suite**
   ```bash
   npm test
   ```
   Tests connect to an isolated `lee_chat_test` database using `MONGODB_URI`.

## Implemented Milestones

- **Milestone 1 — Foundation**: ES Module Express app, Zod env validation, MongoDB connection lifecycle, Helmet/CORS, Pino structured logging with sensitive field redaction, centralized error handling, `GET /api/v1/health`, and graceful shutdown.
- **Milestone 2 — Authentication & Devices**: Registration, login (email/username/phone), rotating refresh tokens with reuse detection, `logout` and `logout-all`, independent multi-device sessions, remote device revocation, and privacy-aware user profiles.
- **Milestone 3 — Messaging & Real-Time**: 1-to-1 conversations, idempotent encrypted message persistence (`clientMessageId`), edit/delete/reactions, delivery & read receipts, typing indicators, presence, cursor pagination, and offline message synchronization (`GET /api/v1/messages/sync`).
- **Milestone 4 — Groups**: Group creation linked to `group` conversations, owner/admin/member roles, server-side permission enforcement (`onlyAdminsCanMessage`, `onlyAdminsCanEditInfo`, `onlyAdminsCanAddMembers`), invite link rotation, and join-by-invite.
- **Milestone 5 — Media**: Multipart uploads with MIME & size validation, conversation-authorized metadata/downloads, and a replaceable storage service (`local` and `cloudinary`).
- **Milestone 6 — Privacy & Encryption**: Per-device E2EE public key bundles (`identityKeyPublic`, `signedPreKey`, atomic one-time prekey consumption), user blocking enforced on direct chats/messages, user reporting, privacy settings, and security audit logs.
- **Milestone 7 — Additional Features**: Contacts, 24-hour Status updates with privacy & cleanup job, Calls + WebRTC signaling, push token registration (`FCM` / `APNs` abstraction), user & group search, scheduled messages, and disappearing message cleanup job.

## Documentation

- [REST API Reference](docs/API.md)
- [Socket.IO Events](docs/SOCKET_EVENTS.md)
- [Database Schema & Indexes](docs/DATABASE_SCHEMA.md)

## Security & External Integrations

- **End-to-End Encryption**: The backend stores and routes encrypted payloads and distributes per-device public key bundles. Private keys must remain on client devices, and full E2EE is completed once the Web and Mobile clients integrate the client-side cryptographic protocol.
- **Cloud Media & Push**: Configure `STORAGE_PROVIDER=cloudinary` (with `CLOUDINARY_*` credentials) for cloud media storage, and `FCM_SERVER_KEY` / `GOOGLE_APPLICATION_CREDENTIALS` or `APNS_*` credentials when enabling push delivery.
