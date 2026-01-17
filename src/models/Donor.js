
const { Schema, model } = require('mongoose');

const DonorSchema = new Schema({
  id: { type: String, required: true, unique: true },
  age: { type: Number, required: true },
  gender: { type: String, enum: ['male','female','other'], required: true },
  blood_group: { type: String, enum: ['A+','A-','B+','B-','AB+','AB-','O+','O-'], required: true },
  organs_available: { type: [String], default: [] },
  location: { type: String, required: true },
  contact: { type: String, required: true },
  updated_at: { type: String, required: true }
}, { versionKey: false });

const Donor = model('donors', DonorSchema);
module.exports = { Donor };
