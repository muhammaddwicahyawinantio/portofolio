import mongoose from 'mongoose';

const workImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: '', trim: true },
    width: { type: Number, default: 1920 },
    height: { type: Number, default: 1200 },
    alt: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const workSchema = new mongoose.Schema(
  {
    title: { type: mongoose.Schema.Types.Mixed, required: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    category: { type: mongoose.Schema.Types.Mixed, required: true },
    year: { type: String, required: true, trim: true, maxlength: 16 },
    shortDescription: { type: mongoose.Schema.Types.Mixed, default: '' },
    description: { type: mongoose.Schema.Types.Mixed, default: '' },
    image: { type: workImageSchema, required: true },
    tone: { type: String, default: '#cfcfcf', trim: true },
    stack: { type: [String], default: [] },
    liveUrl: { type: String, default: '', trim: true },
    repoUrl: { type: String, default: '', trim: true },
    featured: { type: Boolean, default: false, index: true },
    published: { type: Boolean, default: true, index: true },
    order: { type: Number, default: 0, index: true },
  },
  { timestamps: true, collection: 'works' }
);

workSchema.index({ published: 1, order: 1 });
workSchema.index({ published: 1, featured: 1, order: 1 });

export const Work = mongoose.models.Work || mongoose.model('Work', workSchema);
