import mongoose from 'mongoose';

const creativeItemSchema = new mongoose.Schema(
  {
    title: { type: mongoose.Schema.Types.Mixed, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    kind: { type: String, required: true, enum: ['game', '3d', 'experiment'] },
    summary: { type: mongoose.Schema.Types.Mixed, default: '' },
    routePath: { type: String, required: true, trim: true },
    thumbnailUrl: { type: String, trim: true, default: '' },
    coverMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    order: { type: Number, required: true, default: 0 },
    status: { type: String, required: true, enum: ['draft', 'published'], default: 'published' },
  },
  { timestamps: true, collection: 'creative_items' }
);

creativeItemSchema.index({ status: 1, order: 1 });

export const CreativeItem =
  mongoose.models.CreativeItem || mongoose.model('CreativeItem', creativeItemSchema);
