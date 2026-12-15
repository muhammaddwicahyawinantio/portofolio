import mongoose from 'mongoose';

const chatSourceSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    title: { type: String, required: true },
    category: { type: String, required: true },
  },
  { _id: false }
);

const chatMessageSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, trim: true, index: true },
    role: { type: String, required: true, enum: ['user', 'assistant'] },
    content: { type: String, required: true, maxlength: 4000 },
    usedKnowledge: { type: Boolean, required: true, default: false },
    sources: { type: [chatSourceSchema], default: [] },
    model: { type: String, default: '' },
    lang: { type: String, enum: ['en', 'id'], default: 'en' },
    latencyMs: { type: Number, default: 0 },
    createdAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: false, collection: 'chat_messages' }
);

chatMessageSchema.index({ sessionId: 1, createdAt: 1 });
chatMessageSchema.index({ usedKnowledge: 1, createdAt: -1 });
chatMessageSchema.index({ createdAt: -1 });

export const ChatMessage =
  mongoose.models.ChatMessage || mongoose.model('ChatMessage', chatMessageSchema);
