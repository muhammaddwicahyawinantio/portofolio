import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    start: { type: Date, default: null },
    end: { type: Date, default: null },
    visitorTimezone: { type: String, required: true, default: 'Asia/Makassar', trim: true },
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 100 },
    email: { type: String, required: true, lowercase: true, trim: true },
    topic: { type: String, required: true, trim: true, minlength: 3, maxlength: 240 },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'approved', 'declined', 'cancelled'],
      default: 'pending',
    },
    meetingUrl: { type: String, default: '', trim: true },
    adminNote: { type: String, default: '', trim: true },
  },
  { timestamps: true, collection: 'bookings' }
);

// Atomic anti double-booking guarantee for active slots (pending/approved) with a scheduled date.
bookingSchema.index(
  { start: 1 },
  {
    unique: true,
    partialFilterExpression: {
      start: { $type: 'date' },
      status: { $in: ['pending', 'approved'] },
    },
  }
);
bookingSchema.index({ status: 1, start: 1 });

export const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);
