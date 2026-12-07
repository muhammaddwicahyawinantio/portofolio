import mongoose from 'mongoose';

const weeklyRuleSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    enabled: { type: Boolean, required: true, default: true },
    startTime: { type: String, required: true, default: '09:00' },
    endTime: { type: String, required: true, default: '17:00' },
  },
  { _id: false }
);

export const DEFAULT_WEEKLY_RULES = [
  { dayOfWeek: 0, enabled: false, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 1, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 2, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 3, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 4, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 5, enabled: true, startTime: '09:00', endTime: '17:00' },
  { dayOfWeek: 6, enabled: false, startTime: '09:00', endTime: '17:00' },
];

const availabilitySchema = new mongoose.Schema(
  {
    singletonKey: { type: String, required: true, unique: true, enum: ['default'], default: 'default' },
    timezone: { type: String, required: true, default: 'Asia/Makassar' },
    slotDurationMin: { type: Number, required: true, default: 30, min: 15, max: 120 },
    bufferMin: { type: Number, required: true, default: 0, min: 0, max: 60 },
    maxDaysAhead: { type: Number, required: true, default: 30, min: 1, max: 180 },
    weeklyRules: { type: [weeklyRuleSchema], default: () => DEFAULT_WEEKLY_RULES },
    blockedDates: { type: [String], default: [] },
  },
  { timestamps: true, collection: 'availability' }
);

export const Availability =
  mongoose.models.Availability || mongoose.model('Availability', availabilitySchema);
