import 'dotenv/config';

const nodeEnv = process.env.NODE_ENV || 'development';
const rawOrigins = process.env.CLIENT_ORIGIN || 'http://localhost:5173';

export const env = {
  nodeEnv,
  isDev: nodeEnv === 'development',
  port: process.env.PORT || 5000,
  mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/chatapp',
  clientOrigins: rawOrigins.split(',').map((o) => o.trim()).filter(Boolean),
  jwtSecret: process.env.JWT_SECRET || 'dev-secret',
};
