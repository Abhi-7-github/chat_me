import { Conversation } from '../../models/Conversation.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { isBlockedBetween } from '../privacy/privacy.service.js';
import { joinUserToConversation } from '../../sockets/socket.emitter.js';

function buildDirectKey(userA, userB) {
  const [first, second] = [String(userA), String(userB)].sort();
  return `${first}:${second}`;
}

function formatConversationForUser(conversationDoc, currentUserId) {
  const conv = conversationDoc.toJSON ? conversationDoc.toJSON() : conversationDoc;
  const selfParticipant = conv.participants.find(
    (p) => String(p.userId?._id ?? p.userId) === String(currentUserId),
  );

  return {
    ...conv,
    selfState: selfParticipant
      ? {
          role: selfParticipant.role,
          unreadCount: selfParticipant.unreadCount,
          lastReadMessageId: selfParticipant.lastReadMessageId,
          lastReadAt: selfParticipant.lastReadAt,
          mutedUntil: selfParticipant.mutedUntil,
          isPinned: selfParticipant.isPinned,
          isArchived: selfParticipant.isArchived,
        }
      : null,
  };
}

export async function assertConversationParticipant(conversationId, userId) {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    'participants.userId': userId,
  });

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found or access denied', {
      code: 'CONVERSATION_NOT_FOUND',
    });
  }

  return conversation;
}

export async function getOrCreateDirectConversation({ currentUserId, participantId }) {
  if (String(currentUserId) === String(participantId)) {
    throw new ApiError(400, 'Cannot start a direct conversation with yourself', {
      code: 'INVALID_PARTICIPANT',
    });
  }

  const targetUser = await User.findOne({ _id: participantId, status: 'active' });
  if (!targetUser) {
    throw new ApiError(404, 'Recipient user not found', { code: 'USER_NOT_FOUND' });
  }

  if (await isBlockedBetween(currentUserId, participantId)) {
    throw new ApiError(403, 'Cannot start conversation because a block exists between users', {
      code: 'USER_BLOCKED',
    });
  }

  const directKey = buildDirectKey(currentUserId, participantId);

  let conversation = await Conversation.findOne({ directKey }).populate(
    'participants.userId',
    'username displayName avatarUrl lastSeenAt',
  );

  let created = false;
  if (!conversation) {
    conversation = await Conversation.create({
      type: 'direct',
      directKey,
      participants: [{ userId: currentUserId }, { userId: participantId }],
    });
    conversation = await conversation.populate(
      'participants.userId',
      'username displayName avatarUrl lastSeenAt',
    );
    created = true;
    joinUserToConversation(currentUserId, conversation._id);
    joinUserToConversation(participantId, conversation._id);
  }

  return {
    conversation: formatConversationForUser(conversation, currentUserId),
    created,
  };
}

export async function listUserConversations({ userId, limit = 20, cursor, archived }) {
  const query = {
    'participants.userId': userId,
  };

  if (archived !== undefined) {
    query.participants = {
      $elemMatch: {
        userId,
        isArchived: archived === 'true',
      },
    };
  }

  if (cursor) {
    query.lastMessageAt = { $lt: new Date(cursor) };
  }

  const rows = await Conversation.find(query)
    .sort({ lastMessageAt: -1 })
    .limit(limit + 1)
    .populate('participants.userId', 'username displayName avatarUrl lastSeenAt');

  const hasMore = rows.length > limit;
  const items = (hasMore ? rows.slice(0, limit) : rows).map((doc) =>
    formatConversationForUser(doc, userId),
  );

  const nextCursor =
    hasMore && items.length > 0 ? items[items.length - 1].lastMessageAt.toISOString() : null;

  return {
    conversations: items,
    pagination: {
      hasMore,
      nextCursor,
    },
  };
}

export async function getConversationById({ conversationId, userId }) {
  const conversation = await Conversation.findOne({
    _id: conversationId,
    'participants.userId': userId,
  }).populate('participants.userId', 'username displayName avatarUrl lastSeenAt');

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found or access denied', {
      code: 'CONVERSATION_NOT_FOUND',
    });
  }

  return formatConversationForUser(conversation, userId);
}

export async function updateConversationPreferences({ conversationId, userId, payload }) {
  const updateFields = {};
  if (payload.isPinned !== undefined) {
    updateFields['participants.$.isPinned'] = payload.isPinned;
  }
  if (payload.isArchived !== undefined) {
    updateFields['participants.$.isArchived'] = payload.isArchived;
  }
  if (payload.mutedUntil !== undefined) {
    updateFields['participants.$.mutedUntil'] = payload.mutedUntil
      ? new Date(payload.mutedUntil)
      : null;
  }

  const updated = await Conversation.findOneAndUpdate(
    { _id: conversationId, 'participants.userId': userId },
    { $set: updateFields },
    { new: true },
  ).populate('participants.userId', 'username displayName avatarUrl lastSeenAt');

  if (!updated) {
    throw new ApiError(404, 'Conversation not found or access denied', {
      code: 'CONVERSATION_NOT_FOUND',
    });
  }

  return formatConversationForUser(updated, userId);
}
