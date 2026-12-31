import { ScheduledMessage } from '../models/ScheduledMessage.js';
import { sendMessage } from '../modules/messages/messages.service.js';
import { logger } from '../utils/logger.js';

export async function runScheduledMessagesJob(now = new Date()) {
  const dueMessages = await ScheduledMessage.find({
    status: 'pending',
    sendAt: { $lte: now },
  })
    .sort({ sendAt: 1 })
    .limit(50);

  let dispatched = 0;

  for (const item of dueMessages) {
    try {
      const { message } = await sendMessage({
        conversationId: item.conversationId,
        senderId: item.senderId,
        senderDeviceId: item.senderDeviceId,
        payload: {
          clientMessageId: item.clientMessageId,
          messageType: item.messageType,
          encryptedPayload: item.encryptedPayload.toObject
            ? item.encryptedPayload.toObject()
            : item.encryptedPayload,
        },
      });

      item.status = 'sent';
      item.dispatchedMessageId = message._id;
      await item.save();
      dispatched += 1;
    } catch (error) {
      item.status = 'failed';
      item.errorReason = error.message || 'Dispatch failed';
      await item.save();
      logger.warn(
        { scheduledMessageId: item._id, err: error.message },
        'Failed to dispatch scheduled message',
      );
    }
  }

  return dispatched;
}
