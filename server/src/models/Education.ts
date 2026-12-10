import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    kind: {
      type: String,
      required: true,
      enum: ['degree', 'organization', 'certification'],
      default: 'degree',
    },
    periodLabel: { type: String, required: true, trim: true },
    description: { type: String, default: '', maxlength: 500 },
    order: { type: Number, required: true, default: 0 },
    status: { type: String, required: true, enum: ['draft', 'published'], default: 'published' },
  },
  { timestamps: true, collection: 'education' }
);

educationSchema.index({ status: 1, order: 1 });

export const Education = mongoose.models.Education || mongoose.model('Education', educationSchema);
