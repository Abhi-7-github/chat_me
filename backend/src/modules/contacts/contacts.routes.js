import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { validateRequest } from '../../middleware/validateRequest.js';
import {
  addContactSchema,
  contactParamSchema,
  updateContactSchema,
} from './contacts.validation.js';
import * as contactsController from './contacts.controller.js';

const router = Router();

router.use(authenticate);

router.get('/', contactsController.listContacts);
router.post('/', validateRequest(addContactSchema), contactsController.addContact);
router.patch('/:contactUserId', validateRequest(updateContactSchema), contactsController.updateContact);
router.delete('/:contactUserId', validateRequest(contactParamSchema), contactsController.removeContact);

export default router;
