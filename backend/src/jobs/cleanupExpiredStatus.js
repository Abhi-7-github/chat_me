import { Status } from '../models/Status.js';
import { logger } from '../utils/logger.js';

export async function runCleanupExpiredStatus(now = new Date()) {
  const result = await Status.deleteMany({ expiresAt: { $lte: now } });
  if (result.deletedCount > 0) {
    logger.info({ deletedCount: result.deletedCount }, 'Cleaned up expired statuses');
  }
  return result.deletedCount;
}
