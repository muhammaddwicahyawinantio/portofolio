import mongoose from 'mongoose';

const educationSchema = new mongoose.Schema(
  {
    institution: { type: String, required: true, trim: true },
    title: { type: mongoose.Schema.Types.Mixed, required: true },
    kind: {
      type: String,
      required: true,
      enum: ['degree', 'organization', 'certification'],
      default: 'degree',
    },
    periodLabel: { type: String, required: true, trim: true },
    description: { type: mongoose.Schema.Types.Mixed, default: '' },
    order: { type: Number, required: true, default: 0 },
    status: { type: String, required: true, enum: ['draft', 'published'], default: 'published' },
  },
  { timestamps: true, collection: 'education' }
);

educationSchema.index({ status: 1, order: 1 });

export const Education = mongoose.models.Education || mongoose.model('Education', educationSchema);
