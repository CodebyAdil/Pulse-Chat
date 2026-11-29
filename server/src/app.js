import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { registerRoutes } from './routes/index.js';

/**
 * Create and configure the Express application.
 */
export function createApp(socketEmitter) {
  const app = express();
  app.use(cors({ origin: env.clientOrigin }));
  app.use(express.json());

  // Attach Socket.io emitter helpers so route handlers can broadcast events.
  app.use((req, _res, next) => {
    req.io = socketEmitter;
    next();
  });

  registerRoutes(app);
  return app;
}
