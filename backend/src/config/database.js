import mongoose from 'mongoose';
import { env } from './env.js';
import { DB_READY_STATES } from './constants.js';
import { logger } from '../utils/logger.js';

/**
 * Connects to MongoDB using Mongoose.
 * @param {string} [uri] - Optional MongoDB connection string override.
 * @returns {Promise<typeof mongoose | null>}
 */
export async function connectDatabase(uri = env.MONGODB_URI) {
  if (!uri) {
    logger.warn('MONGODB_URI is not configured; skipping database connection.');
    return null;
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  logger.info(
    { host: connection.connection.host, name: connection.connection.name },
    'Connected to MongoDB',
  );

  return connection;
}

/**
 * Gracefully closes the active MongoDB connection.
 * @returns {Promise<void>}
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}

/**
 * Returns the current Mongoose connection state label.
 * @returns {string}
 */
export function getDatabaseStatus() {
  return DB_READY_STATES[mongoose.connection.readyState] ?? 'unknown';
}
