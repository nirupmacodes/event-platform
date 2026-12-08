import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema(
  {
    key: String,
    label: String,
    type: String,
    value: mongoose.Schema.Types.Mixed, // string, or array for checkboxes
  },
  { _id: false },
);

// Registrations are their own collection because an event can have thousands.
const registrationSchema = new mongoose.Schema(
  {
    registrationId: { type: String, required: true, unique: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
    organization: { type: mongoose.Schema.Types.ObjectId, ref: 'Organization', required: true },
    ticketId: { type: mongoose.Schema.Types.ObjectId, required: true },
    ticketName: { type: String, required: true },
    // Copied out of the answers so they can be searched
    name: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String, default: '' },
    answers: [answerSchema],
  },
  { timestamps: true },
);

// One registration per email address per event
registrationSchema.index({ event: 1, email: 1 }, { unique: true });
registrationSchema.index({ event: 1, createdAt: -1 });
registrationSchema.index({ organization: 1, createdAt: -1 });

export const Registration = mongoose.model('Registration', registrationSchema);
