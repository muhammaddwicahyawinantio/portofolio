import mongoose from 'mongoose';

const asset3DSchema = new mongoose.Schema(
  {
    title: { type: mongoose.Schema.Types.Mixed, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: mongoose.Schema.Types.Mixed, default: '' },
    category: { type: mongoose.Schema.Types.Mixed, required: true, default: 'Props' },
    tags: { type: [String], default: [] },
    glbUrl: { type: String, default: null },
    glbStorageKey: { type: String, default: null },
    glbSize: { type: Number, default: null },
    posterUrl: { type: String, default: null },
    posterStorageKey: { type: String, default: null },
    order: { type: Number, required: true, default: 0 },
    published: { type: Boolean, required: true, default: true },
  },
  { timestamps: true, collection: 'assets_3d' }
);

asset3DSchema.index({ published: 1, order: 1 });

export const Asset3D = mongoose.models.Asset3D || mongoose.model('Asset3D', asset3DSchema);
