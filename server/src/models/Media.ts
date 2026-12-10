import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true, trim: true },
    originalName: { type: String, required: true, trim: true },
    mimeType: { type: String, required: true, default: 'image/webp' },
    sizeBytes: { type: Number, required: true, min: 0 },
    width: { type: Number, default: 0 },
    height: { type: Number, default: 0 },
    url: { type: String, required: true, trim: true },
    storageKey: { type: String, required: true, unique: true, trim: true },
    provider: { type: String, required: true, enum: ['local', 'cloudinary'], default: 'local' },
    alt: { type: String, default: '', trim: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: 'media' }
);

mediaSchema.index({ createdAt: -1 });

export const Media = mongoose.models.Media || mongoose.model('Media', mediaSchema);
