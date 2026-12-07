import mongoose from 'mongoose';

const experienceSchema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 120 },
    company: { type: String, required: true, trim: true, maxlength: 120 },
    location: { type: String, default: '', trim: true },
    periodLabel: { type: String, required: true, trim: true },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    isCurrent: { type: Boolean, required: true, default: false },
    summary: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    stack: { type: [String], default: [] },
    order: { type: Number, required: true, default: 0 },
    status: { type: String, required: true, enum: ['draft', 'published'], default: 'published' },
  },
  { timestamps: true, collection: 'experiences' }
);

experienceSchema.index({ status: 1, order: 1 });
experienceSchema.index({
  role: 'text',
  company: 'text',
  summary: 'text',
  description: 'text',
  stack: 'text',
});

export const Experience =
  mongoose.models.Experience || mongoose.model('Experience', experienceSchema);
