import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Connect to MongoDB using Mongoose.
 */
export async function connectDatabase() {
  await mongoose.connect(env.mongodbUri);
  console.log('MongoDB connected');
}
