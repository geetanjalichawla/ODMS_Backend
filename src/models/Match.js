
const { Schema, model } = require('mongoose');

const MatchSchema = new Schema({
  id: { type: String, required: true, unique: true },
  request_id: { type: String, required: true , ref: 'organ_requests'},
  donor_id: { type: String, required: true  , ref: 'donors'},
  match_score: { type: Number, required: true },
  status: { type: String, enum: ['suggested','contacted','accepted','rejected'], default: 'suggested' },
  created_at: { type: String, required: true }
}, { versionKey: false });

const Match = model('matches', MatchSchema);
module.exports = { Match };
