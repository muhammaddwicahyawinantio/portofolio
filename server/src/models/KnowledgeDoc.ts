import mongoose from 'mongoose';

export const KNOWLEDGE_CATEGORIES = [
  'general',
  'services',
  'availability',
  'faq',
  'technical',
  'profile',
  'expertise',
  'skills',
  'pricing',
  'projects',
  'experience',
  'education',
  'process',
] as const;

const knowledgeDocSchema = new mongoose.Schema(
  {
    slug: { type: String, unique: true, sparse: true, lowercase: true, trim: true },
    title: { type: String, trim: true, maxlength: 140, default: '' },
    titleEn: { type: String, trim: true, maxlength: 140, default: '' },
    titleId: { type: String, trim: true, maxlength: 140, default: '' },
    category: {
      type: String,
      required: true,
      enum: KNOWLEDGE_CATEGORIES,
      default: 'general',
    },
    content: { type: String, maxlength: 4000, default: '' },
    contentEn: { type: String, maxlength: 4000, default: '' },
    contentId: { type: String, maxlength: 4000, default: '' },
    keywords: { type: String, trim: true, maxlength: 500, default: '' },
    tags: { type: [String], default: [] },
    source: { type: String, enum: ['seed', 'admin'], required: true, default: 'admin' },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true, collection: 'knowledge_docs' }
);

knowledgeDocSchema.index({ isActive: 1, category: 1 });
knowledgeDocSchema.index({ source: 1 });

export const KnowledgeDoc =
  mongoose.models.KnowledgeDoc || mongoose.model('KnowledgeDoc', knowledgeDocSchema);
