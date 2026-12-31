import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  addMembersSchema,
  createGroupSchema,
  groupParamSchema,
  joinByInviteSchema,
  removeMemberSchema,
  updateGroupSchema,
  updateMemberRoleSchema,
} from './groups.validation.js';
import * as groupsController from './groups.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', groupsController.listGroups);
router.post('/', validateRequest(createGroupSchema), groupsController.createGroup);
router.post('/join/:inviteCode', validateRequest(joinByInviteSchema), groupsController.joinByInvite);

router.get('/:groupId', validateRequest(groupParamSchema), groupsController.getGroup);
router.patch('/:groupId', validateRequest(updateGroupSchema), groupsController.updateGroup);

router.post('/:groupId/members', validateRequest(addMembersSchema), groupsController.addMembers);
router.delete(
  '/:groupId/members/:userId',
  validateRequest(removeMemberSchema),
  groupsController.removeMember,
);
router.patch(
  '/:groupId/members/:userId/role',
  validateRequest(updateMemberRoleSchema),
  groupsController.updateMemberRole,
);

router.post(
  '/:groupId/invite-link',
  validateRequest(groupParamSchema),
  groupsController.rotateInviteLink,
);

export default router;
