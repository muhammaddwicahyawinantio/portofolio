import mongoose from 'mongoose';

const knowledgeDocSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    category: {
      type: String,
      required: true,
      enum: ['general', 'services', 'availability', 'faq', 'technical'],
      default: 'general',
    },
    content: { type: String, required: true, maxlength: 4000 },
    tags: { type: [String], default: [] },
    isActive: { type: Boolean, required: true, default: true },
  },
  { timestamps: true, collection: 'knowledge_docs' }
);

knowledgeDocSchema.index({ isActive: 1, category: 1 });
knowledgeDocSchema.index(
  { title: 'text', content: 'text', tags: 'text' },
  { weights: { title: 4, tags: 3, content: 1 } }
);

export const KnowledgeDoc =
  mongoose.models.KnowledgeDoc || mongoose.model('KnowledgeDoc', knowledgeDocSchema);
