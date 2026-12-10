import mongoose from 'mongoose';

const socialSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, required: true, trim: true },
    icon: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const profileSchema = new mongoose.Schema(
  {
    singletonKey: { type: String, required: true, unique: true, enum: ['default'], default: 'default' },
    fullName: { type: String, required: true, trim: true },
    headline: { type: String, required: true, trim: true },
    subheadline: { type: String, default: '', trim: true },
    bioShort: { type: String, default: '', trim: true },
    bioParagraphs: { type: [String], default: [] },
    location: { type: String, required: true, default: 'Banjarmasin, ID', trim: true },
    timezone: { type: String, required: true, default: 'Asia/Makassar', trim: true },
    openForWork: { type: Boolean, required: true, default: true },
    availabilityLabel: { type: String, default: 'Available for freelance', trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    avatarMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    heroImageMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    socials: { type: [socialSchema], default: [] },
  },
  { timestamps: true, collection: 'profiles' }
);

export const Profile = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
