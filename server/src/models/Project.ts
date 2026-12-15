import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: mongoose.Schema.Types.Mixed, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: mongoose.Schema.Types.Mixed, required: true },
    content: { type: mongoose.Schema.Types.Mixed, default: '' },
    category: {
      type: String,
      required: true,
      enum: ['web-app', 'landing', '3d', 'dashboard', 'other'],
      default: 'web-app',
    },
    coverMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    galleryMediaIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Media' }],
    tags: { type: [String], default: [] },
    stack: { type: [String], default: [] },
    year: { type: Number, required: true, min: 2015, max: 2100 },
    role: { type: mongoose.Schema.Types.Mixed, default: '' },
    links: {
      live: { type: String, default: '', trim: true },
      repo: { type: String, default: '', trim: true },
    },
    order: { type: Number, required: true, default: 0 },
    featured: { type: Boolean, required: true, default: false },
    status: { type: String, required: true, enum: ['draft', 'published'], default: 'draft' },
  },
  { timestamps: true, collection: 'projects' }
);

projectSchema.index({ status: 1, featured: 1, order: 1, year: -1 });
projectSchema.index({ status: 1, category: 1, order: 1 });
projectSchema.index({ tags: 1 });
projectSchema.index({ stack: 1 });

export const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);
