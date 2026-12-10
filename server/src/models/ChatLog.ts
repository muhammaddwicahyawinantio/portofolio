import mongoose from 'mongoose';

const NINETY_DAYS_SECONDS = 90 * 24 * 60 * 60;

const chatLogSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, trim: true },
    visitorLang: { type: String, enum: ['id', 'en', 'other'], default: 'en' },
    userMessage: { type: String, required: true, maxlength: 500 },
    assistantReply: { type: String, required: true, maxlength: 2000 },
    retrievedSources: { type: [String], default: [] },
    flaggedGuardrail: { type: Boolean, required: true, default: false },
    latencyMs: { type: Number, default: 0 },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false, collection: 'chat_logs' }
);

chatLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: NINETY_DAYS_SECONDS });
chatLogSchema.index({ sessionId: 1, createdAt: 1 });

export const ChatLog = mongoose.models.ChatLog || mongoose.model('ChatLog', chatLogSchema);
