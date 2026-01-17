
const { Schema, model } = require('mongoose');
const { required } = require('zod/v4-mini');

const OrganRequestSchema = new Schema({
  id: { type: String, required: true, unique: true },
  hospital_id: { type: String, required: true },
  organ_type: { type: String, required: true },
  blood_group: { type: String, enum: ['A+','A-','B+','B-','AB+','AB-','O+','O-'], required: true },
  urgency_level: { type: String, enum: ['critical','high','medium','low'], default: 'medium' },
  status: { type: String, enum: ['pending','matched','fulfilled','cancelled'], default: 'pending' },
  patient_age: { type: Number, default: null },
  additional_notes: { type: String, default: null },
  created_at: { type: String, required: true },
  updated_at: { type: String, required: true },
  patient_name: { type: String, required: true }
}, { versionKey: false });

const OrganRequest = model('organ_requests', OrganRequestSchema);
module.exports = { OrganRequest };
