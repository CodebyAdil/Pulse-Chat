import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { socketAuthMiddleware } from '../middleware/auth.js';
import { Group } from '../models/index.js';

/**
 * Initialize Socket.io on the HTTP server and return emitter helpers for routes.
 */
export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      methods: ['GET', 'POST', 'DELETE'],
      credentials: true,
    },
  });

  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('user:join', ({ userId }) => {
      if (userId === socket.userId) {
        socket.join(`user:${userId}`);
      }
    });

    socket.on('disconnect', () => {
      // Rooms are cleaned up automatically on disconnect.
    });
  });

  return {
    emitMessage(msg) {
      if (msg.recipientId) {
        io.to(`user:${msg.recipientId}`).emit('message:new', msg);
        io.to(`user:${msg.senderId}`).emit('message:new', msg);
      }

      if (msg.groupId) {
        Group.findById(msg.groupId)
          .select('members')
          .then((group) => {
            if (!group) return;
            for (const memberId of group.members) {
              io.to(`user:${memberId}`).emit('message:new', msg);
            }
          })
          .catch((err) => console.error('emit group message', err));
      }
    },

    emitDelete(msgId) {
      io.emit('message:deleted', msgId);
    },
  };
}
