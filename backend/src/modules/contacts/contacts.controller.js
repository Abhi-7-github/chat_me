import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendResponse } from '../../utils/ApiResponse.js';
import * as contactsService from './contacts.service.js';

export const listContacts = asyncHandler(async (req, res) => {
  const contacts = await contactsService.listContacts(req.user.id);
  return sendResponse(res, 200, { contacts }, 'Contacts retrieved');
});

export const addContact = asyncHandler(async (req, res) => {
  const contact = await contactsService.addContact({
    userId: req.user.id,
    payload: req.body,
  });
  return sendResponse(res, 201, { contact }, 'Contact saved');
});

export const updateContact = asyncHandler(async (req, res) => {
  const contact = await contactsService.updateContact({
    userId: req.user.id,
    contactUserId: req.params.contactUserId,
    payload: req.body,
  });
  return sendResponse(res, 200, { contact }, 'Contact updated');
});

export const removeContact = asyncHandler(async (req, res) => {
  const result = await contactsService.removeContact({
    userId: req.user.id,
    contactUserId: req.params.contactUserId,
  });
  return sendResponse(res, 200, result, 'Contact removed');
});
