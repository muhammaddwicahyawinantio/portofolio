import mongoose from 'mongoose';

const projectSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    summary: { type: String, required: true, trim: true, maxlength: 300 },
    content: { type: String, default: '' },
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
    role: { type: String, default: '', trim: true },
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
projectSchema.index(
  { title: 'text', summary: 'text', content: 'text', tags: 'text', stack: 'text' },
  { weights: { title: 5, tags: 3, stack: 3, summary: 2, content: 1 } }
);

export const Project = mongoose.models.Project || mongoose.model('Project', projectSchema);
