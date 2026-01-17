
const { Router } = require('express');
const { Match } = require('../models/Match');
const { Donor } = require('../models/Donor');
const { OrganRequest } = require('../models/OrganRequest');
const { requireAuth, requireRole } = require('../middleware/auth');
const { v4: uuid } = require('uuid');

const router = Router();

router.post('/suggest/:requestId', requireAuth, async (req, res) => {
  const { requestId } = req.params;
  const me = req.user;

  const request = await OrganRequest.findOne({ id: requestId });
  if (!request) return res.status(404).json({ error: 'Request not found' });

  if (me.role !== 'admin' && me.id !== request.hospital_id)
    return res.status(403).json({ error: 'Forbidden' });

  const donors = await Donor.find({ blood_group: request.blood_group }).limit(10);

  const now = new Date().toISOString();
  const matches = await Promise.all(
    donors.map((d, i) =>
      Match.create({
        id: uuid(),
        request_id: request.id,
        donor_id: d.id,
        match_score: 100 - i * 5,
        status: 'suggested',
        created_at: now
      })
    )
  );

  res.status(201).json(matches);
});

router.patch('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!['suggested','contacted','accepted','rejected'].includes(String(status)))
    return res.status(400).json({ error: 'Invalid status' });

  const match = await Match.findOne({ id });
  if (!match) return res.status(404).json({ error: 'Not found' });

  match.status = status;
  await match.save();
  res.json(match);
});


router.get(
  '/request/:requestId',
  requireAuth,
  requireRole('hospital'),
  async (req, res) => {
    const { requestId } = req.params;
    const me = req.user;

    // 1️⃣ Validate request belongs to hospital
    const request = await OrganRequest.findOne({ id: requestId }).lean();
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (request.hospital_id !== me.id) {
      return res.status(403).json({ error: 'Forbidden' });
    }

    // 2️⃣ Get matches for this request
    const matches = await Match.find({ request_id: requestId })
      .sort({ match_score: -1 })
      .lean();

    if (matches.length === 0) {
      return res.json([]);
    }

    // 3️⃣ Fetch donors in one query
    const donorIds = matches.map(m => m.donor_id);

    const donors = await Donor.find({
      id: { $in: donorIds }
    }).lean();

    // 4️⃣ Merge donor + match info
    const response = donors.map(d => {
      const match = matches.find(m => m.donor_id === d.id);

      return {
        id: d.id,
        age: d.age,
        bloodGroup: d.blood_group,
        location: d.location,
        contact: d.contact, // ⚠️ mask later if needed
        organsOffered: d.organs_available,
        matchPercentage: match.match_score,
        matchStatus: match.status
      };
    });

    res.json(response);
  }
);

router.patch(
  '/:id',
  requireAuth,
  async (req, res) => {
    const { id } = req.params;
    const { status } = req.body || {};
    const me = req.user;

    // 1️⃣ Validate status
    const allowedStatuses = ['accepted', 'rejected', 'contacted'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    // 2️⃣ Find match
    const match = await Match.findOne({ id });
    if (!match) {
      return res.status(404).json({ error: 'Match not found' });
    }

    // 3️⃣ Authorization rules
    // Donor can update ONLY their own match
    if (me.role === 'donor') {
      if (match.donor_id !== me.id) {
        return res.status(403).json({ error: 'Forbidden' });
      }

      // donor can only accept/reject from suggested
      if (match.status !== 'suggested') {
        return res.status(400).json({
          error: 'Match already processed'
        });
      }

      if (!['accepted', 'rejected'].includes(status)) {
        return res.status(400).json({
          error: 'Invalid action for donor'
        });
      }
    }

    // Hospital / admin can update if needed
    if (me.role === 'hospital' || me.role === 'admin') {
      const request = await OrganRequest.findOne({ id: match.request_id });
      if (!request || request.hospital_id !== me.id) {
        return res.status(403).json({ error: 'Forbidden' });
      }
    }

    // 4️⃣ Update
    match.status = status;
    await match.save();

    res.json({
      id: match.id,
      status: match.status
    });
  }
);

router.get(
  '/mine',
  requireAuth,
  requireRole('donor'),
  async (req, res) => {
    const me = req.user;

    const matches = await Match.find({ donor_id: me.id })
      .sort({ created_at: -1 })
      .lean();

    if (matches.length === 0) return res.json([]);

    const requestIds = matches.map(m => m.request_id);

    const requests = await OrganRequest.find({
      id: { $in: requestIds }
    }).lean();

    const response = matches.map(m => {
      const r = requests.find(req => req.id === m.request_id);

      return {
        matchId: m.id,
        matchScore: m.match_score,
        matchStatus: m.status,
        organType: r?.organ_type,
        bloodGroup: r?.blood_group,
        urgency: r?.urgency_level,
        patientName: r?.patient_name,
        createdAt: r?.created_at
      };
    });

    res.json(response);
  }
);




module.exports = router;
