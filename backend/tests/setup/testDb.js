import mongoose from 'mongoose';
import { env } from '../../src/config/env.js';

export async function connectTestDb(dbName = 'lee_chat_test') {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be configured in .env to run database integration tests.');
  }
  if (mongoose.connection.readyState === 1) {
    return;
  }
  await mongoose.connect(env.MONGODB_URI, {
    dbName,
    serverSelectionTimeoutMS: 20000,
  });
}

export async function clearTestDb() {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((collection) => collection.deleteMany({})));
}

export async function disconnectTestDb() {
  // Connection is shared across sequential test files (isolate: false) and closed on process exit.
}
