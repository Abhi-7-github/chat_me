import { Conversation } from '../../models/Conversation.js';
import { Group } from '../../models/Group.js';
import { Message } from '../../models/Message.js';
import { ScheduledMessage } from '../../models/ScheduledMessage.js';
import { ApiError } from '../../utils/ApiError.js';
import { assertConversationParticipant } from '../conversations/conversations.service.js';
import { isBlockedBetween } from '../privacy/privacy.service.js';
import {
  emitToConversation,
  emitToConversationParticipants,
  emitToUser,
} from '../../sockets/socket.emitter.js';
import { SOCKET_EVENTS } from '../../sockets/socket.events.js';

export async function listConversationMessages({
  conversationId,
  userId,
  limit = 30,
  before,
  after,
}) {
  await assertConversationParticipant(conversationId, userId);

  const query = {
    conversationId,
    deletedFor: { $ne: userId },
  };

  if (before && after) {
    query.createdAt = { $gt: new Date(after), $lt: new Date(before) };
  } else if (before) {
    query.createdAt = { $lt: new Date(before) };
  } else if (after) {
    query.createdAt = { $gt: new Date(after) };
  }

  const sortOrder = after && !before ? 1 : -1;

  const rows = await Message.find(query)
    .sort({ createdAt: sortOrder })
    .limit(limit + 1)
    .populate({
      path: 'replyToMessageId',
      select: 'senderId encryptedPayload deletedForEveryoneAt',
      populate: { path: 'senderId', select: 'username displayName' },
    });

  const hasMore = rows.length > limit;
  const sliced = hasMore ? rows.slice(0, limit) : rows;
  const messages = sortOrder === -1 ? sliced.reverse() : sliced;

  return {
    messages: messages.map((m) => m.toJSON()),
    pagination: {
      hasMore,
      nextCursor:
        hasMore && messages.length > 0
          ? (sortOrder === -1
              ? messages[0].createdAt
              : messages[messages.length - 1].createdAt
            ).toISOString()
          : null,
    },
  };
}

export async function sendMessage({
  conversationId,
  senderId,
  senderDeviceId,
  payload,
  excludeSocketId = null,
}) {
  const conversation = await assertConversationParticipant(conversationId, senderId);

  if (conversation.type === 'direct') {
    const otherParticipant = conversation.participants.find(
      (p) => String(p.userId) !== String(senderId),
    );
    if (otherParticipant && (await isBlockedBetween(senderId, otherParticipant.userId))) {
      throw new ApiError(403, 'Message blocked because a user block exists', {
        code: 'USER_BLOCKED',
      });
    }
  }

  if (conversation.type === 'group' && conversation.groupId) {
    const group = await Group.findById(conversation.groupId).select('settings');
    if (group?.settings?.onlyAdminsCanMessage) {
      const senderParticipant = conversation.participants.find(
        (p) => String(p.userId) === String(senderId),
      );
      if (!senderParticipant || !['owner', 'admin'].includes(senderParticipant.role)) {
        throw new ApiError(403, 'Only group admins can send messages in this group', {
          code: 'FORBIDDEN',
        });
      }
    }
  }

  // Idempotency check
  const existing = await Message.findOne({
    conversationId,
    senderId,
    clientMessageId: payload.clientMessageId,
  });

  if (existing) {
    return { message: existing.toJSON(), duplicate: true };
  }

  const message = await Message.create({
    conversationId,
    senderId,
    senderDeviceId,
    clientMessageId: payload.clientMessageId,
    messageType: payload.messageType || 'text',
    encryptedPayload: payload.encryptedPayload,
    attachment: payload.attachment ?? undefined,
    replyToMessageId: payload.replyToMessageId ?? null,
    forwardedFrom: payload.forwardedFrom ?? undefined,
    expiresAt: payload.expiresAt ? new Date(payload.expiresAt) : null,
  });

  if (message.replyToMessageId) {
    await message.populate({
      path: 'replyToMessageId',
      select: 'senderId encryptedPayload deletedForEveryoneAt',
      populate: { path: 'senderId', select: 'username displayName' },
    });
  }

  const now = message.createdAt || new Date();

  // Update conversation metadata and increment unreadCount for other participants
  await Conversation.updateOne(
    { _id: conversationId },
    {
      $set: {
        lastMessage: {
          messageId: message._id,
          senderId,
          senderDeviceId,
          messageType: message.messageType,
          sentAt: now,
        },
        lastMessageAt: now,
      },
      $inc: {
        'participants.$[other].unreadCount': 1,
      },
    },
    {
      arrayFilters: [{ 'other.userId': { $ne: senderId } }],
    },
  );

  const messageJson = message.toJSON();

  // Broadcast after persistence to both conversation room and all participant user rooms
  const participantIds = conversation.participants.map((p) => p.userId);
  emitToConversationParticipants(
    conversationId,
    participantIds,
    SOCKET_EVENTS.MESSAGE_NEW,
    { message: messageJson },
    excludeSocketId,
  );

  for (const participant of conversation.participants) {
    emitToUser(participant.userId, SOCKET_EVENTS.CONVERSATION_UPDATE, {
      conversationId: String(conversationId),
      lastMessage: {
        messageId: String(message._id),
        senderId: String(senderId),
        senderDeviceId: String(senderDeviceId),
        messageType: message.messageType,
        sentAt: now,
      },
      lastMessageAt: now,
    });
  }

  return { message: messageJson, duplicate: false };
}

export async function editMessage({ messageId, userId, encryptedPayload }) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new ApiError(404, 'Message not found', { code: 'MESSAGE_NOT_FOUND' });
  }

  if (String(message.senderId) !== String(userId)) {
    throw new ApiError(403, 'Only the sender can edit this message', { code: 'FORBIDDEN' });
  }

  if (message.deletedForEveryoneAt) {
    throw new ApiError(400, 'Cannot edit a deleted message', { code: 'MESSAGE_DELETED' });
  }

  message.encryptedPayload = encryptedPayload;
  message.editedAt = new Date();
  await message.save();

  const messageJson = message.toJSON();
  emitToConversation(message.conversationId, SOCKET_EVENTS.MESSAGE_UPDATED, {
    message: messageJson,
  });

  return messageJson;
}

export async function deleteMessage({ messageId, userId, scope = 'me' }) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new ApiError(404, 'Message not found', { code: 'MESSAGE_NOT_FOUND' });
  }

  await assertConversationParticipant(message.conversationId, userId);

  if (scope === 'everyone') {
    if (String(message.senderId) !== String(userId)) {
      throw new ApiError(403, 'Only the sender can delete for everyone', { code: 'FORBIDDEN' });
    }

    message.deletedForEveryoneAt = new Date();
    message.encryptedPayload = {
      ciphertext: '[deleted]',
      encryptionVersion: message.encryptedPayload?.encryptionVersion || 'e2ee-v1',
      senderKeyId: null,
      iv: null,
      authTag: null,
      recipientPayloads: [],
    };
    await message.save();

    emitToConversation(message.conversationId, SOCKET_EVENTS.MESSAGE_DELETED, {
      conversationId: String(message.conversationId),
      messageId: String(message._id),
      scope: 'everyone',
      deletedAt: message.deletedForEveryoneAt,
    });

    return { messageId: String(message._id), scope: 'everyone' };
  }

  await Message.updateOne(
    { _id: messageId },
    { $addToSet: { deletedFor: userId } },
  );

  return { messageId: String(message._id), scope: 'me' };
}

export async function toggleReaction({ messageId, userId, emoji }) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new ApiError(404, 'Message not found', { code: 'MESSAGE_NOT_FOUND' });
  }

  await assertConversationParticipant(message.conversationId, userId);

  const existingIndex = message.reactions.findIndex(
    (r) => String(r.userId) === String(userId) && r.emoji === emoji,
  );

  if (existingIndex >= 0) {
    message.reactions.splice(existingIndex, 1);
  } else {
    message.reactions.push({ userId, emoji, reactedAt: new Date() });
  }

  await message.save();

  const payload = {
    conversationId: String(message.conversationId),
    messageId: String(message._id),
    reactions: message.reactions,
  };

  emitToConversation(message.conversationId, SOCKET_EVENTS.MESSAGE_REACTION, payload);
  return payload;
}

export async function toggleStarMessage({ messageId, userId }) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new ApiError(404, 'Message not found', { code: 'MESSAGE_NOT_FOUND' });
  }

  await assertConversationParticipant(message.conversationId, userId);

  const alreadyStarred = message.starredBy.some((id) => String(id) === String(userId));
  if (alreadyStarred) {
    message.starredBy = message.starredBy.filter((id) => String(id) !== String(userId));
  } else {
    message.starredBy.push(userId);
  }

  await message.save();
  return { messageId: String(message._id), starred: !alreadyStarred };
}

export async function markMessageDelivered({ messageId, userId, deviceId }) {
  const message = await Message.findById(messageId);
  if (!message) {
    throw new ApiError(404, 'Message not found', { code: 'MESSAGE_NOT_FOUND' });
  }

  const conversation = await assertConversationParticipant(message.conversationId, userId);

  const alreadyDelivered = message.deliveredTo.some(
    (d) => String(d.userId) === String(userId) && String(d.deviceId) === String(deviceId),
  );

  if (!alreadyDelivered) {
    const at = new Date();
    message.deliveredTo.push({ userId, deviceId, at });
    await message.save();

    const participantIds = conversation.participants.map((p) => p.userId);
    emitToConversationParticipants(
      message.conversationId,
      participantIds,
      SOCKET_EVENTS.MESSAGE_STATUS,
      {
        conversationId: String(message.conversationId),
        messageId: String(message._id),
        status: 'delivered',
        userId: String(userId),
        deviceId: String(deviceId),
        at,
      },
    );
  }

  return { messageId: String(message._id), status: 'delivered' };
}

export async function markConversationRead({ conversationId, userId, deviceId, messageId }) {
  const conversation = await assertConversationParticipant(conversationId, userId);

  let targetMessageId = messageId || conversation.lastMessage?.messageId || null;
  const now = new Date();

  await Conversation.updateOne(
    { _id: conversationId, 'participants.userId': userId },
    {
      $set: {
        'participants.$.unreadCount': 0,
        'participants.$.lastReadAt': now,
        ...(targetMessageId ? { 'participants.$.lastReadMessageId': targetMessageId } : {}),
      },
    },
  );

  await Message.updateMany(
    {
      conversationId,
      senderId: { $ne: userId },
      'readBy.userId': { $ne: userId },
    },
    {
      $push: {
        readBy: { userId, deviceId, at: now },
      },
    },
  );

  const participantIds = conversation.participants.map((p) => p.userId);
  emitToConversationParticipants(
    conversationId,
    participantIds,
    SOCKET_EVENTS.MESSAGE_STATUS,
    {
      conversationId: String(conversationId),
      messageId: targetMessageId ? String(targetMessageId) : null,
      status: 'read',
      userId: String(userId),
      deviceId: String(deviceId),
      at: now,
    },
  );

  return {
    conversationId: String(conversationId),
    lastReadMessageId: targetMessageId ? String(targetMessageId) : null,
    readAt: now,
  };
}

export async function syncOfflineMessages({ userId, since, limit = 100 }) {
  const conversations = await Conversation.find({ 'participants.userId': userId }).select('_id');
  const conversationIds = conversations.map((c) => c._id);

  if (conversationIds.length === 0) {
    return { messages: [], pagination: { hasMore: false, nextCursor: null } };
  }

  const query = {
    conversationId: { $in: conversationIds },
    deletedFor: { $ne: userId },
  };

  if (since) {
    query.updatedAt = { $gt: new Date(since) };
  }

  const rows = await Message.find(query)
    .sort({ updatedAt: 1 })
    .limit(limit + 1);

  const hasMore = rows.length > limit;
  const messages = (hasMore ? rows.slice(0, limit) : rows).map((m) => m.toJSON());

  const nextCursor =
    hasMore && messages.length > 0
      ? messages[messages.length - 1].updatedAt.toISOString()
      : null;

  return {
    messages,
    pagination: {
      hasMore,
      nextCursor,
    },
  };
}

export async function scheduleMessage({ conversationId, senderId, senderDeviceId, payload }) {
  await assertConversationParticipant(conversationId, senderId);
  const sendAt = new Date(payload.sendAt);
  if (sendAt <= new Date()) {
    throw new ApiError(400, 'sendAt must be in the future', { code: 'INVALID_SCHEDULE_TIME' });
  }

  const scheduled = await ScheduledMessage.create({
    conversationId,
    senderId,
    senderDeviceId,
    clientMessageId: payload.clientMessageId,
    messageType: payload.messageType || 'text',
    encryptedPayload: payload.encryptedPayload,
    sendAt,
  });

  return scheduled.toJSON();
}

export async function listScheduledMessages(userId) {
  return ScheduledMessage.find({ senderId: userId, status: 'pending' }).sort({ sendAt: 1 });
}

export async function cancelScheduledMessage({ scheduledId, userId }) {
  const scheduled = await ScheduledMessage.findOneAndUpdate(
    { _id: scheduledId, senderId: userId, status: 'pending' },
    { $set: { status: 'cancelled' } },
    { new: true },
  );
  if (!scheduled) {
    throw new ApiError(404, 'Pending scheduled message not found', {
      code: 'SCHEDULED_MESSAGE_NOT_FOUND',
    });
  }
  return scheduled.toJSON();
}
