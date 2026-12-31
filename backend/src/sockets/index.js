import { Server } from 'socket.io';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Conversation } from '../models/Conversation.js';
import { User } from '../models/User.js';
import { logger } from '../utils/logger.js';
import { assertConversationParticipant } from '../modules/conversations/conversations.service.js';
import {
  markConversationRead,
  markMessageDelivered,
  sendMessage,
} from '../modules/messages/messages.service.js';
import { socketAuthMiddleware } from './socket.auth.js';
import { emitToUser, setIO } from './socket.emitter.js';
import { SOCKET_EVENTS } from './socket.events.js';

const objectIdRegex = /^[a-f\d]{24}$/i;
const onlineUserSockets = new Map();

export function isUserOnline(userId) {
  const sockets = onlineUserSockets.get(String(userId));
  return Boolean(sockets && sockets.size > 0);
}

export function getOnlineUserIds() {
  return Array.from(onlineUserSockets.keys());
}

const socketSendSchema = z.object({
  conversationId: z.string().regex(objectIdRegex),
  clientMessageId: z.string().trim().min(1).max(128),
  messageType: z
    .enum(['text', 'image', 'video', 'audio', 'voice', 'document', 'system'])
    .default('text'),
  encryptedPayload: z.object({
    ciphertext: z.string().min(1),
    encryptionVersion: z.string().trim().max(32).default('e2ee-v1'),
    senderKeyId: z.string().trim().nullable().optional(),
    iv: z.string().trim().nullable().optional(),
    authTag: z.string().trim().nullable().optional(),
    recipientPayloads: z
      .array(
        z.object({
          deviceId: z.string().regex(objectIdRegex),
          ciphertext: z.string().min(1),
        }),
      )
      .optional()
      .default([]),
  }),
  replyToMessageId: z.string().regex(objectIdRegex).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
});

function replyAck(ack, payload) {
  if (typeof ack === 'function') {
    ack(payload);
  }
}

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.corsOrigins,
      credentials: true,
    },
  });

  setIO(io);
  io.use(socketAuthMiddleware);

  io.on('connection', async (socket) => {
    const userId = socket.data.user.id;
    const deviceId = socket.data.device.id;

    try {
      await socket.join([`user:${userId}`, `device:${deviceId}`]);

      let userSockets = onlineUserSockets.get(userId);
      if (!userSockets) {
        userSockets = new Set();
        onlineUserSockets.set(userId, userSockets);
      }
      const wasOffline = userSockets.size === 0;
      userSockets.add(socket.id);

      const now = new Date();
      const [userDoc, conversations] = await Promise.all([
        User.findByIdAndUpdate(userId, { $set: { lastSeenAt: now } }, { new: true }).select(
          'privacy',
        ),
        Conversation.find({ 'participants.userId': userId }).select('_id'),
      ]);

      if (conversations.length > 0) {
        await socket.join(conversations.map((c) => `conv:${String(c._id)}`));
      }

      // Send currently online users to this newly connected socket
      socket.emit(SOCKET_EVENTS.PRESENCE_SNAPSHOT, {
        userIds: getOnlineUserIds(),
      });

      if (wasOffline && userDoc?.privacy?.onlineVisibility !== 'nobody') {
        socket.broadcast.emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
          userId,
          status: 'online',
          lastSeenAt: now,
        });
      }
    } catch (error) {
      logger.error({ err: error, userId, deviceId }, 'Failed to join initial socket rooms');
    }

    socket.on('disconnect', async () => {
      const userSockets = onlineUserSockets.get(userId);
      if (!userSockets) return;
      userSockets.delete(socket.id);
      if (userSockets.size === 0) {
        onlineUserSockets.delete(userId);
        const now = new Date();
        try {
          const userDoc = await User.findByIdAndUpdate(
            userId,
            { $set: { lastSeenAt: now } },
            { new: true },
          ).select('privacy');
          if (userDoc?.privacy?.onlineVisibility !== 'nobody') {
            socket.broadcast.emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
              userId,
              status: 'offline',
              lastSeenAt: userDoc?.privacy?.lastSeenVisibility === 'nobody' ? null : now,
            });
          }
        } catch {
          // Ignore disconnect cleanup errors
        }
      }
    });

    socket.on(SOCKET_EVENTS.CONVERSATION_JOIN, async (payload, ack) => {
      try {
        const conversationId = payload?.conversationId;
        if (!conversationId || !objectIdRegex.test(conversationId)) {
          return replyAck(ack, { ok: false, code: 'INVALID_CONVERSATION_ID' });
        }
        await assertConversationParticipant(conversationId, userId);
        await socket.join(`conv:${conversationId}`);
        return replyAck(ack, { ok: true, conversationId });
      } catch (error) {
        return replyAck(ack, { ok: false, code: error.code || 'JOIN_FAILED', message: error.message });
      }
    });

    socket.on(SOCKET_EVENTS.MESSAGE_SEND, async (payload, ack) => {
      try {
        const parsed = socketSendSchema.safeParse(payload);
        if (!parsed.success) {
          return replyAck(ack, {
            ok: false,
            code: 'VALIDATION_ERROR',
            details: parsed.error.issues,
          });
        }

        const { conversationId, ...messageBody } = parsed.data;
        const { message, duplicate } = await sendMessage({
          conversationId,
          senderId: userId,
          senderDeviceId: deviceId,
          payload: messageBody,
          excludeSocketId: socket.id,
        });

        const ackPayload = {
          ok: true,
          clientMessageId: message.clientMessageId,
          messageId: String(message._id),
          duplicate,
          message,
        };

        socket.emit(SOCKET_EVENTS.MESSAGE_ACK, ackPayload);
        return replyAck(ack, ackPayload);
      } catch (error) {
        return replyAck(ack, {
          ok: false,
          code: error.code || 'MESSAGE_SEND_FAILED',
          message: error.message,
        });
      }
    });

    socket.on(SOCKET_EVENTS.MESSAGE_DELIVERED, async (payload, ack) => {
      try {
        const messageId = payload?.messageId;
        if (!messageId || !objectIdRegex.test(messageId)) {
          return replyAck(ack, { ok: false, code: 'INVALID_MESSAGE_ID' });
        }
        const result = await markMessageDelivered({ messageId, userId, deviceId });
        return replyAck(ack, { ok: true, ...result });
      } catch (error) {
        return replyAck(ack, {
          ok: false,
          code: error.code || 'DELIVERY_UPDATE_FAILED',
          message: error.message,
        });
      }
    });

    socket.on(SOCKET_EVENTS.MESSAGE_READ, async (payload, ack) => {
      try {
        const conversationId = payload?.conversationId;
        if (!conversationId || !objectIdRegex.test(conversationId)) {
          return replyAck(ack, { ok: false, code: 'INVALID_CONVERSATION_ID' });
        }
        const result = await markConversationRead({
          conversationId,
          userId,
          deviceId,
          messageId: payload?.messageId,
        });
        return replyAck(ack, { ok: true, ...result });
      } catch (error) {
        return replyAck(ack, {
          ok: false,
          code: error.code || 'READ_UPDATE_FAILED',
          message: error.message,
        });
      }
    });

    const handleTyping = (isTyping) => async (payload) => {
      try {
        const conversationId = payload?.conversationId;
        if (!conversationId || !objectIdRegex.test(conversationId)) return;
        await assertConversationParticipant(conversationId, userId);
        socket.to(`conv:${conversationId}`).emit(SOCKET_EVENTS.TYPING_UPDATE, {
          conversationId,
          userId,
          deviceId,
          isTyping,
        });
      } catch {
        // Ignore unauthorized typing events
      }
    };

    socket.on(SOCKET_EVENTS.TYPING_START, handleTyping(true));
    socket.on(SOCKET_EVENTS.TYPING_STOP, handleTyping(false));

    socket.on(SOCKET_EVENTS.PRESENCE_UPDATE, async (payload) => {
      try {
        const status = payload?.status === 'online' ? 'online' : 'offline';
        const now = new Date();
        await User.updateOne({ _id: userId }, { $set: { lastSeenAt: now } });
        socket.broadcast.emit(SOCKET_EVENTS.PRESENCE_UPDATE, {
          userId,
          status,
          lastSeenAt: now,
        });
      } catch {
        // Ignore presence update errors
      }
    });

    const relayCallSignal = (eventName) => (payload) => {
      const targetUserId = payload?.targetUserId;
      if (!targetUserId || !objectIdRegex.test(targetUserId)) return;
      emitToUser(targetUserId, eventName, {
        ...payload,
        fromUserId: userId,
        fromDeviceId: deviceId,
      });
    };

    socket.on(SOCKET_EVENTS.CALL_OFFER, relayCallSignal(SOCKET_EVENTS.CALL_OFFER));
    socket.on(SOCKET_EVENTS.CALL_ANSWER, relayCallSignal(SOCKET_EVENTS.CALL_ANSWER));
    socket.on(SOCKET_EVENTS.CALL_ICE_CANDIDATE, relayCallSignal(SOCKET_EVENTS.CALL_ICE_CANDIDATE));
  });

  return io;
}
