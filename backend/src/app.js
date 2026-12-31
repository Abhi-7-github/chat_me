import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import pinoHttp from 'pino-http';
import { API_PREFIX, APP_NAME } from './config/constants.js';
import { env } from './config/env.js';
import { getDatabaseStatus } from './config/database.js';
import { logger } from './utils/logger.js';
import { sendResponse } from './utils/ApiResponse.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import authRoutes from './modules/auth/auth.routes.js';
import deviceRoutes from './modules/devices/devices.routes.js';
import userRoutes from './modules/users/users.routes.js';
import conversationRoutes from './modules/conversations/conversations.routes.js';
import messageRoutes from './modules/messages/messages.routes.js';
import groupRoutes from './modules/groups/groups.routes.js';
import mediaRoutes from './modules/media/media.routes.js';
import privacyRoutes from './modules/privacy/privacy.routes.js';
import contactRoutes from './modules/contacts/contacts.routes.js';
import statusRoutes from './modules/status/status.routes.js';
import callRoutes from './modules/calls/calls.routes.js';
import notificationRoutes from './modules/notifications/notifications.routes.js';
import searchRoutes from './modules/search/search.routes.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.corsOrigins,
      credentials: true,
    }),
  );

  if (!env.isTest) {
    app.use(pinoHttp({ logger }));
  }

  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  app.use(API_PREFIX, apiRateLimiter);

  app.get(`${API_PREFIX}/health`, (_req, res) => {
    const dbStatus = getDatabaseStatus();
    return sendResponse(
      res,
      200,
      {
        service: APP_NAME,
        status: 'ok',
        environment: env.NODE_ENV,
        uptimeSeconds: Math.floor(process.uptime()),
        timestamp: new Date().toISOString(),
        database: {
          status: dbStatus,
        },
      },
      'Service is healthy',
    );
  });

  app.use(`${API_PREFIX}/auth`, authRoutes);
  app.use(`${API_PREFIX}/devices`, deviceRoutes);
  app.use(`${API_PREFIX}/users`, userRoutes);
  app.use(`${API_PREFIX}/conversations`, conversationRoutes);
  app.use(`${API_PREFIX}/groups`, groupRoutes);
  app.use(`${API_PREFIX}/media`, mediaRoutes);
  app.use(`${API_PREFIX}/privacy`, privacyRoutes);
  app.use(`${API_PREFIX}/contacts`, contactRoutes);
  app.use(`${API_PREFIX}/status`, statusRoutes);
  app.use(`${API_PREFIX}/calls`, callRoutes);
  app.use(`${API_PREFIX}/notifications`, notificationRoutes);
  app.use(`${API_PREFIX}/search`, searchRoutes);
  app.use(API_PREFIX, messageRoutes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

const app = createApp();
export default app;
