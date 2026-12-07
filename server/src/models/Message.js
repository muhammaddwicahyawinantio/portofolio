import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    subject: { type: String, required: true, trim: true, minlength: 2, maxlength: 160 },
    body: { type: String, required: true, trim: true, minlength: 10, maxlength: 3000 },
    isRead: { type: Boolean, required: true, default: false },
    status: { type: String, required: true, enum: ['new', 'replied', 'archived'], default: 'new' },
    ipHash: { type: String, default: '' },
  },
  { timestamps: true, collection: 'messages' }
);

messageSchema.index({ createdAt: -1 });
messageSchema.index({ isRead: 1, status: 1, createdAt: -1 });

export const Message = mongoose.models.Message || mongoose.model('Message', messageSchema);
