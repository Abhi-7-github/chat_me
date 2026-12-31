import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Group } from '../../models/Group.js';
import { Conversation } from '../../models/Conversation.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';
import { emitToConversation, emitToUser } from '../../sockets/socket.emitter.js';
import { SOCKET_EVENTS } from '../../sockets/socket.events.js';

function isAdminRole(role) {
  return role === 'owner' || role === 'admin';
}

function generateInviteCode() {
  return crypto.randomBytes(9).toString('base64url');
}

async function getGroupAndConversation(groupId, userId) {
  const group = await Group.findById(groupId);
  if (!group) {
    throw new ApiError(404, 'Group not found', { code: 'GROUP_NOT_FOUND' });
  }

  const conversation = await Conversation.findById(group.conversationId).populate(
    'participants.userId',
    'username displayName avatarUrl',
  );
  if (!conversation) {
    throw new ApiError(404, 'Group conversation not found', { code: 'CONVERSATION_NOT_FOUND' });
  }

  const member = conversation.participants.find(
    (p) => String(p.userId?._id ?? p.userId) === String(userId),
  );
  if (!member) {
    throw new ApiError(403, 'You are not a member of this group', { code: 'NOT_GROUP_MEMBER' });
  }

  return { group, conversation, member };
}

function formatGroupResponse(group, conversation) {
  return {
    ...group.toJSON(),
    participants: conversation.participants,
    memberCount: conversation.participants.length,
  };
}

export async function createGroup({ creatorId, payload }) {
  const uniqueMemberIds = Array.from(
    new Set([String(creatorId), ...(payload.memberIds || []).map(String)]),
  );

  const activeUsers = await User.find({
    _id: { $in: uniqueMemberIds },
    status: 'active',
  }).select('_id');

  if (activeUsers.length !== uniqueMemberIds.length) {
    throw new ApiError(400, 'One or more specified members do not exist or are inactive', {
      code: 'INVALID_MEMBERS',
    });
  }

  const conversationId = new mongoose.Types.ObjectId();
  const group = await Group.create({
    conversationId,
    name: payload.name,
    description: payload.description ?? '',
    avatarUrl: payload.avatarUrl ?? null,
    createdBy: creatorId,
    inviteCode: generateInviteCode(),
    ...(payload.settings ? { settings: payload.settings } : {}),
  });

  const participants = uniqueMemberIds.map((uid) => ({
    userId: uid,
    role: uid === String(creatorId) ? 'owner' : 'member',
  }));

  const conversation = await Conversation.create({
    _id: conversationId,
    type: 'group',
    groupId: group._id,
    participants,
    lastMessageAt: new Date(),
  });

  await conversation.populate('participants.userId', 'username displayName avatarUrl');

  const formatted = formatGroupResponse(group, conversation);
  for (const uid of uniqueMemberIds) {
    emitToUser(uid, SOCKET_EVENTS.CONVERSATION_UPDATE, {
      conversationId: String(conversation._id),
      groupId: String(group._id),
      type: 'group',
    });
  }

  return formatted;
}

export async function listMyGroups(userId) {
  const conversations = await Conversation.find({
    type: 'group',
    'participants.userId': userId,
  })
    .sort({ lastMessageAt: -1 })
    .select('_id groupId participants lastMessageAt');

  const groupIds = conversations.map((c) => c.groupId).filter(Boolean);
  const groups = await Group.find({ _id: { $in: groupIds } });
  const groupMap = new Map(groups.map((g) => [String(g._id), g]));

  return conversations
    .map((conv) => {
      const group = groupMap.get(String(conv.groupId));
      if (!group) return null;
      return formatGroupResponse(group, conv);
    })
    .filter(Boolean);
}

export async function getGroupDetails({ groupId, userId }) {
  const { group, conversation } = await getGroupAndConversation(groupId, userId);
  return formatGroupResponse(group, conversation);
}

export async function updateGroup({ groupId, userId, payload }) {
  const { group, conversation, member } = await getGroupAndConversation(groupId, userId);

  const isSettingsUpdate =
    payload.settings !== undefined || payload.inviteCodeEnabled !== undefined;

  if (isSettingsUpdate && !isAdminRole(member.role)) {
    throw new ApiError(403, 'Only group admins can update group settings', { code: 'FORBIDDEN' });
  }

  if (group.settings.onlyAdminsCanEditInfo && !isAdminRole(member.role)) {
    throw new ApiError(403, 'Only group admins can edit group info', { code: 'FORBIDDEN' });
  }

  if (payload.name !== undefined) group.name = payload.name;
  if (payload.description !== undefined) group.description = payload.description;
  if (payload.avatarUrl !== undefined) group.avatarUrl = payload.avatarUrl;
  if (payload.inviteCodeEnabled !== undefined) group.inviteCodeEnabled = payload.inviteCodeEnabled;
  if (payload.settings) {
    group.settings = { ...group.settings.toObject(), ...payload.settings };
  }

  await group.save();
  const formatted = formatGroupResponse(group, conversation);

  emitToConversation(conversation._id, SOCKET_EVENTS.CONVERSATION_UPDATE, {
    conversationId: String(conversation._id),
    groupId: String(group._id),
    name: group.name,
  });

  return formatted;
}

export async function addGroupMembers({ groupId, actorId, memberIds }) {
  const { group, conversation, member } = await getGroupAndConversation(groupId, actorId);

  if (group.settings.onlyAdminsCanAddMembers && !isAdminRole(member.role)) {
    throw new ApiError(403, 'Only group admins can add members', { code: 'FORBIDDEN' });
  }

  const existingIds = new Set(
    conversation.participants.map((p) => String(p.userId?._id ?? p.userId)),
  );
  const newIds = Array.from(new Set(memberIds.map(String))).filter((id) => !existingIds.has(id));

  if (newIds.length === 0) {
    return formatGroupResponse(group, conversation);
  }

  if (conversation.participants.length + newIds.length > group.maxMembers) {
    throw new ApiError(400, `Group cannot exceed ${group.maxMembers} members`, {
      code: 'GROUP_FULL',
    });
  }

  const activeUsers = await User.find({ _id: { $in: newIds }, status: 'active' }).select('_id');
  if (activeUsers.length !== newIds.length) {
    throw new ApiError(400, 'One or more specified users do not exist or are inactive', {
      code: 'INVALID_MEMBERS',
    });
  }

  const newParticipants = newIds.map((uid) => ({ userId: uid, role: 'member' }));
  const updatedConv = await Conversation.findByIdAndUpdate(
    conversation._id,
    { $push: { participants: { $each: newParticipants } } },
    { new: true },
  ).populate('participants.userId', 'username displayName avatarUrl');

  for (const uid of newIds) {
    emitToUser(uid, SOCKET_EVENTS.CONVERSATION_UPDATE, {
      conversationId: String(conversation._id),
      groupId: String(group._id),
    });
  }

  return formatGroupResponse(group, updatedConv);
}

export async function removeGroupMember({ groupId, actorId, targetUserId }) {
  const { group, conversation, member } = await getGroupAndConversation(groupId, actorId);

  const targetParticipant = conversation.participants.find(
    (p) => String(p.userId?._id ?? p.userId) === String(targetUserId),
  );
  if (!targetParticipant) {
    throw new ApiError(404, 'Target user is not a member of this group', {
      code: 'MEMBER_NOT_FOUND',
    });
  }

  const isSelf = String(actorId) === String(targetUserId);
  if (!isSelf && !isAdminRole(member.role)) {
    throw new ApiError(403, 'Only group admins can remove other members', { code: 'FORBIDDEN' });
  }

  if (targetParticipant.role === 'owner' && !isSelf) {
    throw new ApiError(403, 'Group owner cannot be removed', { code: 'FORBIDDEN' });
  }

  if (targetParticipant.role === 'owner' && isSelf && conversation.participants.length > 1) {
    throw new ApiError(400, 'Owner must transfer ownership or be the last member before leaving', {
      code: 'OWNER_CANNOT_LEAVE',
    });
  }

  const updatedConv = await Conversation.findByIdAndUpdate(
    conversation._id,
    { $pull: { participants: { userId: targetUserId } } },
    { new: true },
  ).populate('participants.userId', 'username displayName avatarUrl');

  return formatGroupResponse(group, updatedConv);
}

export async function updateMemberRole({ groupId, actorId, targetUserId, role }) {
  const { group, conversation, member } = await getGroupAndConversation(groupId, actorId);

  if (member.role !== 'owner') {
    throw new ApiError(403, 'Only the group owner can change member roles', {
      code: 'FORBIDDEN',
    });
  }

  if (String(actorId) === String(targetUserId)) {
    throw new ApiError(400, 'Cannot change the group owner role', { code: 'INVALID_OPERATION' });
  }

  const updatedConv = await Conversation.findOneAndUpdate(
    { _id: conversation._id, 'participants.userId': targetUserId },
    { $set: { 'participants.$.role': role } },
    { new: true },
  ).populate('participants.userId', 'username displayName avatarUrl');

  if (!updatedConv) {
    throw new ApiError(404, 'Target user is not a member of this group', {
      code: 'MEMBER_NOT_FOUND',
    });
  }

  return formatGroupResponse(group, updatedConv);
}

export async function rotateInviteCode({ groupId, actorId }) {
  const { group, member } = await getGroupAndConversation(groupId, actorId);

  if (!isAdminRole(member.role)) {
    throw new ApiError(403, 'Only group admins can manage invite links', { code: 'FORBIDDEN' });
  }

  group.inviteCode = generateInviteCode();
  group.inviteCodeEnabled = true;
  await group.save();

  return {
    groupId: String(group._id),
    inviteCode: group.inviteCode,
    inviteCodeEnabled: group.inviteCodeEnabled,
  };
}

export async function joinGroupByInvite({ inviteCode, userId }) {
  const group = await Group.findOne({ inviteCode });
  if (!group || !group.inviteCodeEnabled) {
    throw new ApiError(404, 'Invalid or disabled invite link', { code: 'INVALID_INVITE_CODE' });
  }

  const conversation = await Conversation.findById(group.conversationId);
  if (!conversation) {
    throw new ApiError(404, 'Group conversation not found', { code: 'CONVERSATION_NOT_FOUND' });
  }

  const alreadyMember = conversation.participants.some(
    (p) => String(p.userId) === String(userId),
  );
  if (alreadyMember) {
    await conversation.populate('participants.userId', 'username displayName avatarUrl');
    return formatGroupResponse(group, conversation);
  }

  if (conversation.participants.length >= group.maxMembers) {
    throw new ApiError(400, 'Group has reached its maximum member limit', {
      code: 'GROUP_FULL',
    });
  }

  const updatedConv = await Conversation.findByIdAndUpdate(
    conversation._id,
    { $push: { participants: { userId, role: 'member' } } },
    { new: true },
  ).populate('participants.userId', 'username displayName avatarUrl');

  return formatGroupResponse(group, updatedConv);
}
