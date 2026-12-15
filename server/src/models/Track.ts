import mongoose from 'mongoose';

const trackSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 140 },
    artist: { type: String, required: true, trim: true, maxlength: 140 },
    thumbnailUrl: { type: String, default: null },
    thumbnailStorageKey: { type: String, default: null },
    audioUrl: { type: String, default: null },
    audioStorageKey: { type: String, default: null },
    audioSize: { type: Number, default: null },
    order: { type: Number, required: true, default: 0 },
    published: { type: Boolean, required: true, default: true },
    seedKey: { type: String, default: undefined },
  },
  { timestamps: true, collection: 'tracks' }
);

trackSchema.index({ published: 1, order: 1 });
trackSchema.index({ seedKey: 1 }, { unique: true, sparse: true });

export const Track = mongoose.models.Track || mongoose.model('Track', trackSchema);
