import authRoutes from './auth.routes.js';
import userRoutes from './user.routes.js';
import messageRoutes from './message.routes.js';
import groupRoutes from './group.routes.js';

/**
 * Mount all API route modules onto the Express application.
 */
export function registerRoutes(app) {
  app.use('/api/auth', authRoutes);
  app.use('/api', userRoutes);
  app.use('/api/messages', messageRoutes);
  app.use('/api/groups', groupRoutes);
}
