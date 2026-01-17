const cron = require('node-cron');
const { OrganRequest } = require('../models/OrganRequest');
const { Donor } = require('../models/Donor');
const { Match } = require('../models/Match');
const { v4: uuid } = require('uuid');

function calculateScore(request, donor) {
  let score = 70;

  if (donor.blood_group === request.blood_group) score += 15;
  if (donor.organs_available?.includes(request.organ_type)) score += 10;
  if (request.urgency_level === 'critical') score += 5;

  return Math.min(score, 100);
}

cron.schedule('*/2 * * * * *', async () => {
  console.log('[CRON] Generating matches (idempotent)');

  try {
    // 🔥 ALL REQUESTS (no status filter)
    const requests = await OrganRequest.find().lean();

    for (const request of requests) {
      const donors = await Donor.find({
        blood_group: request.blood_group,
        organs_available: request.organ_type
      }).lean();

      for (const donor of donors) {
        // ✅ Check if match already exists
        const exists = await Match.findOne({
          request_id: request.id,
          donor_id: donor.id
        });

        if (exists) continue;

        await Match.create({
          id: uuid(),
          request_id: request.id,
          donor_id: donor.id,
          match_score: calculateScore(request, donor),
          status: 'suggested', // initial state
          created_at: new Date().toISOString()
        });
      }
    }
  } catch (err) {
    console.error('[CRON] Match generation failed', err);
  }
});

module.exports = {};
