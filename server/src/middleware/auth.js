import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/index.js';

/**
 * Sign a 7-day JWT for a user ID.
 */
export function signToken(userId) {
  return jwt.sign({ userId }, env.jwtSecret, { expiresIn: '7d' });
}

async function verifyUserFromToken(token) {
  const payload = jwt.verify(token, env.jwtSecret);
  const user = await User.findById(payload.userId);
  if (!user) throw new Error('User not found');
  return user;
}

/**
 * Express middleware: validates Bearer token and attaches req.user.
 */
export async function authMiddleware(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'No token provided' });

  try {
    req.user = await verifyUserFromToken(token);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid token' });
  }
}

/**
 * Socket.io middleware: validates token from socket.handshake.auth.
 */
export async function socketAuthMiddleware(socket, next) {
  const token = socket.handshake.auth?.token;
  if (!token) return next(new Error('No token provided'));

  try {
    const user = await verifyUserFromToken(token);
    socket.userId = String(user._id);
    next();
  } catch {
    next(new Error('Invalid token'));
  }
}
