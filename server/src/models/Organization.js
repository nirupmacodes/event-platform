import mongoose from 'mongoose';

const organizationSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    phone: { type: String, required: true },
    // select: false keeps the hash out of every query unless asked for
    passwordHash: { type: String, required: true, select: false },
    logoUrl: { type: String, default: '' },
    description: { type: String, default: '' },
  },
  { timestamps: true },
);

organizationSchema.methods.toProfile = function toProfile() {
  const { _id, name, email, phone, logoUrl, description } = this;
  return { id: _id, name, email, phone, logoUrl, description };
};

export const Organization = mongoose.model('Organization', organizationSchema);
