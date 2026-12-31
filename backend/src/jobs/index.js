import { logger } from '../utils/logger.js';
import { runCleanupExpiredStatus } from './cleanupExpiredStatus.js';
import { runCleanupExpiredMessages } from './cleanupExpiredMessages.js';
import { runScheduledMessagesJob } from './scheduledMessages.js';

const timers = [];

export function startBackgroundJobs() {
  const statusTimer = setInterval(() => {
    runCleanupExpiredStatus().catch((err) =>
      logger.error({ err }, 'Error in cleanupExpiredStatus job'),
    );
  }, 60 * 1000);
  statusTimer.unref();

  const messageTimer = setInterval(() => {
    runCleanupExpiredMessages().catch((err) =>
      logger.error({ err }, 'Error in cleanupExpiredMessages job'),
    );
  }, 60 * 1000);
  messageTimer.unref();

  const scheduledTimer = setInterval(() => {
    runScheduledMessagesJob().catch((err) =>
      logger.error({ err }, 'Error in scheduledMessages job'),
    );
  }, 15 * 1000);
  scheduledTimer.unref();

  timers.push(statusTimer, messageTimer, scheduledTimer);
  logger.info('Background jobs started');
}

export function stopBackgroundJobs() {
  while (timers.length > 0) {
    clearInterval(timers.pop());
  }
  logger.info('Background jobs stopped');
}
