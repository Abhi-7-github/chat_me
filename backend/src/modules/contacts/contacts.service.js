import { Contact } from '../../models/Contact.js';
import { User } from '../../models/User.js';
import { ApiError } from '../../utils/ApiError.js';

export async function listContacts(userId) {
  return Contact.find({ userId })
    .sort({ isFavorite: -1, updatedAt: -1 })
    .populate('contactUserId', 'username displayName avatarUrl bio lastSeenAt');
}

export async function addContact({ userId, payload }) {
  if (String(userId) === String(payload.contactUserId)) {
    throw new ApiError(400, 'Cannot add yourself as a contact', { code: 'INVALID_OPERATION' });
  }

  const target = await User.findOne({ _id: payload.contactUserId, status: 'active' }).select('_id');
  if (!target) {
    throw new ApiError(404, 'User not found', { code: 'USER_NOT_FOUND' });
  }

  const contact = await Contact.findOneAndUpdate(
    { userId, contactUserId: payload.contactUserId },
    {
      $set: {
        nickname: payload.nickname ?? null,
        ...(payload.isFavorite !== undefined ? { isFavorite: payload.isFavorite } : {}),
      },
      $setOnInsert: { userId, contactUserId: payload.contactUserId },
    },
    { new: true, upsert: true, runValidators: true },
  ).populate('contactUserId', 'username displayName avatarUrl bio lastSeenAt');

  return contact.toJSON();
}

export async function updateContact({ userId, contactUserId, payload }) {
  const contact = await Contact.findOneAndUpdate(
    { userId, contactUserId },
    { $set: payload },
    { new: true, runValidators: true },
  ).populate('contactUserId', 'username displayName avatarUrl bio lastSeenAt');

  if (!contact) {
    throw new ApiError(404, 'Contact not found', { code: 'CONTACT_NOT_FOUND' });
  }
  return contact.toJSON();
}

export async function removeContact({ userId, contactUserId }) {
  const result = await Contact.deleteOne({ userId, contactUserId });
  if (result.deletedCount === 0) {
    throw new ApiError(404, 'Contact not found', { code: 'CONTACT_NOT_FOUND' });
  }
  return { contactUserId: String(contactUserId) };
}
