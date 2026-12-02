import cors from 'cors';
import express from 'express';
import { env } from './config/env.js';
import { registerRoutes } from './routes/index.js';

const corsOptions = {
  origin(origin, callback) {
    // Allow non-browser requests (curl, server-to-server) or configured origins
    if (!origin || env.clientOrigins.includes(origin)) {
      return callback(null, true);
    }
    if (env.isDev && origin.startsWith('http://localhost:')) {
      return callback(null, true);
    }
    return callback(new Error(`CORS blocked for origin: ${origin}`));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
};

/**
 * Create and configure the Express application.
 */
export function createApp(socketEmitter) {
  const app = express();
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));
  app.use(express.json());

  // Attach Socket.io emitter helpers so route handlers can broadcast events.
  app.use((req, _res, next) => {
    req.io = socketEmitter;
    next();
  });

  registerRoutes(app);
  return app;
}
