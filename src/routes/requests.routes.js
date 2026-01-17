
const { Router } = require('express');
const { OrganRequest } = require('../models/OrganRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const { v4: uuid } = require('uuid');
const { Match } = require('../models/Match');
const { createMatchesForRequest } = require('../services/matches.service');

const router = Router();

router.post('/', requireAuth, requireRole('hospital'), async (req, res) => {
  const me = req.user;
  const now = new Date().toISOString();
  const { organ_type, blood_group, urgency_level, patient_age, additional_notes , patient_name} = req.body || {};

  if (!organ_type || !blood_group)
    return res.status(400).json({ error: 'organ_type and blood_group are required' });

const doc = await OrganRequest.create({
  id: uuid(),
  hospital_id: me.id,
  organ_type,
  patient_name,
  blood_group,
  urgency_level: urgency_level || 'medium',
  status: 'pending',
  patient_age: patient_age ?? null,
  additional_notes: additional_notes ?? null,
  created_at: now,
  updated_at: now
});


res.status(201).json(doc);
});

router.patch('/:id/status', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!['pending','matched','fulfilled','cancelled'].includes(String(status)))
    return res.status(400).json({ error: 'Invalid status' });

  const me = req.user;
  const doc = await OrganRequest.findOne({ id });
  if (!doc) return res.status(404).json({ error: 'Not found' });

  if (me.role !== 'admin' && me.id !== doc.hospital_id) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  doc.status = status;
  doc.updated_at = new Date().toISOString();
  await doc.save();

  res.json(doc);
});
router.get(
  '/mine',
  requireAuth,
  requireRole('hospital'),
  async (req, res) => {
    const me = req.user;

    const items = await OrganRequest.aggregate([
      // 1️⃣ Only this hospital
      {
        $match: { hospital_id: me.id }
      },

      // 2️⃣ Join matches
      {
        $lookup: {
          from: 'matches',
          localField: 'id',
          foreignField: 'request_id',
          as: 'matches'
        }
      },

      // 3️⃣ Count matches
      {
        $addFields: {
          matchCount: { $size: '$matches' }
        }
      },

      // 4️⃣ Sort by update time
      {
        $sort: { updated_at: -1 }
      },

      // 5️⃣ Shape response for frontend
      {
        $project: {
          _id: 0,
          id: 1,
          patientName: '$patient_name',
          organType: '$organ_type',
          bloodGroup: '$blood_group',
          urgency: '$urgency_level',
          status: {
            $cond: [
              { $eq: ['$status', 'fulfilled'] },
              'completed',
              '$status'
            ]
          },
          createdAt: '$created_at',
          matchCount: 1
        }
      }
    ]);

    res.json(items);
  }
);

router.get('/', requireAuth, requireRole('admin'), async (_req, res) => {
  const items = await OrganRequest.find().limit(200).sort({ updated_at: -1 });
  res.json(items);
});

module.exports = router;
