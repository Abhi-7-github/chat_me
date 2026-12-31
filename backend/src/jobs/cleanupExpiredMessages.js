import { Message } from '../models/Message.js';
import { logger } from '../utils/logger.js';

export async function runCleanupExpiredMessages(now = new Date()) {
  const result = await Message.deleteMany({
    expiresAt: { $ne: null, $lte: now },
  });
  if (result.deletedCount > 0) {
    logger.info({ deletedCount: result.deletedCount }, 'Cleaned up expired disappearing messages');
  }
  return result.deletedCount;
}
