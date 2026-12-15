import mongoose from 'mongoose';

const chatSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, trim: true },
    ip: { type: String, default: 'unknown', trim: true },
    country: { type: String, default: 'Local', trim: true },
    region: { type: String, default: '', trim: true },
    city: { type: String, default: 'Unknown', trim: true },
    userAgent: { type: String, default: '', maxlength: 400 },
    lang: { type: String, enum: ['en', 'id'], default: 'en' },
    createdAt: { type: Date, required: true, default: Date.now },
    lastMessageAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false, collection: 'chat_sessions' }
);

chatSessionSchema.index({ lastMessageAt: -1 });
chatSessionSchema.index({ ip: 1 });
chatSessionSchema.index({ country: 1 });

export const ChatSession =
  mongoose.models.ChatSession || mongoose.model('ChatSession', chatSessionSchema);
