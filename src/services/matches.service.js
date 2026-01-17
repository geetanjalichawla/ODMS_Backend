const { v4: uuid } = require('uuid');
const { Match } = require('../models/Match');
const { Donor } = require('../models/Donor');

async function createMatchesForRequest(request) {
  const donors = await Donor.find({
    blood_group: request.blood_group,
    organs_available: request.organ_type
  }).lean();

  const now = new Date().toISOString();

  const matches = donors.map(d => ({
    id: uuid(),
    request_id: request.id,
    donor_id: d.id,
    match_score: calculateScore(request, d),
    status: 'suggested',
    created_at: now
  }));

  if (matches.length) {
    await Match.insertMany(matches);
  }

  return matches.length;
}

function calculateScore(request, donor) {
  let score = 60;
  if (donor.age < 40) score += 10;
  if (request.urgency_level === 'critical') score += 20;
  if(request.blood_group === donor.blood_group) score += 20;
  return Math.min(score, 100);
}

module.exports = { createMatchesForRequest };
