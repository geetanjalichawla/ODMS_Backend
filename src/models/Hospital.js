const { Schema, model } = require('mongoose');

const HospitalSchema = new Schema(
  {
    id: { type: String, required: true, unique: true },
    hospital_name: { type: String, required: true },
    registration_id: { type: String, required: true },
    location: { type: String, required: true },
    contact: { type: String, required: true },
    updated_at: { type: String, required: true }
  },
  { versionKey: false , timestamps: true }
);

// Indexes for fast lookup
HospitalSchema.index({ registration_id: 1 });
HospitalSchema.index({ hospital_name: 1 });

const Hospital = model('hospitals', HospitalSchema);
module.exports = { Hospital };
