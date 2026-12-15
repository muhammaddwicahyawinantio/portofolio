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
    headline: { type: mongoose.Schema.Types.Mixed, required: true },
    subheadline: { type: mongoose.Schema.Types.Mixed, default: '' },
    bioShort: { type: mongoose.Schema.Types.Mixed, default: '' },
    bioParagraphs: { type: mongoose.Schema.Types.Mixed, default: [] },
    location: { type: String, required: true, default: 'Banjarmasin, ID', trim: true },
    timezone: { type: String, required: true, default: 'Asia/Makassar', trim: true },
    openForWork: { type: Boolean, required: true, default: true },
    idEnabled: { type: Boolean, default: true },
    availabilityLabel: { type: mongoose.Schema.Types.Mixed, default: 'Available for freelance' },
    email: { type: String, required: true, lowercase: true, trim: true },
    avatarMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    heroImageMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    aboutBackImageMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    setupImageMediaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Media', default: null },
    setupDevices: { type: [String], default: [] },
    cvUrl: { type: String, default: '', trim: true },
    cvFileName: { type: String, default: '', trim: true },
    socials: { type: [socialSchema], default: [] },
  },
  { timestamps: true, collection: 'profiles' }
);

export const Profile = mongoose.models.Profile || mongoose.model('Profile', profileSchema);
