import mongoose from 'mongoose';

const skillSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    group: {
      type: String,
      required: true,
      enum: ['frontend', 'backend', 'database', 'tools'],
      default: 'frontend',
    },
    level: {
      type: String,
      enum: ['core', 'proficient', 'familiar'],
      default: 'proficient',
    },
    icon: { type: String, default: '', trim: true },
    order: { type: Number, required: true, default: 0 },
    showInMarquee: { type: Boolean, required: true, default: false },
  },
  { timestamps: true, collection: 'skills' }
);

skillSchema.index({ group: 1, order: 1 });
skillSchema.index({ name: 1, group: 1 }, { unique: true });

export const Skill = mongoose.models.Skill || mongoose.model('Skill', skillSchema);
