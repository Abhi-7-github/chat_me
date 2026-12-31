import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as groupsService from './groups.service.js';

export const createGroup = asyncHandler(async (req, res) => {
  const group = await groupsService.createGroup({
    creatorId: req.user.id,
    payload: req.body,
  });
  return sendResponse(res, 201, { group }, 'Group created');
});

export const listGroups = asyncHandler(async (req, res) => {
  const groups = await groupsService.listMyGroups(req.user.id);
  return sendResponse(res, 200, { groups }, 'Groups retrieved');
});

export const getGroup = asyncHandler(async (req, res) => {
  const group = await groupsService.getGroupDetails({
    groupId: req.params.groupId,
    userId: req.user.id,
  });
  return sendResponse(res, 200, { group }, 'Group retrieved');
});

export const updateGroup = asyncHandler(async (req, res) => {
  const group = await groupsService.updateGroup({
    groupId: req.params.groupId,
    userId: req.user.id,
    payload: req.body,
  });
  return sendResponse(res, 200, { group }, 'Group updated');
});

export const addMembers = asyncHandler(async (req, res) => {
  const group = await groupsService.addGroupMembers({
    groupId: req.params.groupId,
    actorId: req.user.id,
    memberIds: req.body.memberIds,
  });
  return sendResponse(res, 200, { group }, 'Members added');
});

export const removeMember = asyncHandler(async (req, res) => {
  const group = await groupsService.removeGroupMember({
    groupId: req.params.groupId,
    actorId: req.user.id,
    targetUserId: req.params.userId,
  });
  return sendResponse(res, 200, { group }, 'Member removed');
});

export const updateMemberRole = asyncHandler(async (req, res) => {
  const group = await groupsService.updateMemberRole({
    groupId: req.params.groupId,
    actorId: req.user.id,
    targetUserId: req.params.userId,
    role: req.body.role,
  });
  return sendResponse(res, 200, { group }, 'Member role updated');
});

export const rotateInviteLink = asyncHandler(async (req, res) => {
  const result = await groupsService.rotateInviteCode({
    groupId: req.params.groupId,
    actorId: req.user.id,
  });
  return sendResponse(res, 200, result, 'Invite link rotated');
});

export const joinByInvite = asyncHandler(async (req, res) => {
  const group = await groupsService.joinGroupByInvite({
    inviteCode: req.params.inviteCode,
    userId: req.user.id,
  });
  return sendResponse(res, 200, { group }, 'Joined group');
});
