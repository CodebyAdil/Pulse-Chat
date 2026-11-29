import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  displayName: { type: String, required: true },
  avatarColor: { type: String, default: '#3b82f6' },
  createdAt: { type: Date, default: Date.now },
});

export const User = mongoose.model('User', userSchema);
