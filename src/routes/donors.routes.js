
const { Router } = require('express');
const { Donor } = require('../models/Donor');
const { requireAuth, requireRole } = require('../middleware/auth');
const { donorUpsertSchema } = require('../utils/validators');

const router = Router();

router.put('/me', requireAuth, requireRole('donor'), async (req, res) => {
  const parsed = donorUpsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const me = req.user;
  const now = new Date().toISOString();

  const doc = await Donor.findOneAndUpdate(
    { id: me.id },
    { ...parsed.data, id: me.id, updated_at: now },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
        
  res.json(doc);
});

router.get('/me', requireAuth, requireRole('donor'), async (req, res) => {
  const me = req.user;
  const doc = await Donor.find({ id: me.id });
  if (!doc) return res.status(404).json({ error: 'Profile not found' });
  res.json(doc);
});

router.get('/', requireAuth, async (req, res) => {
  const { blood_group, organ, location } = req.query;
  const q = {};
  if (blood_group) q.blood_group = blood_group;
  if (organ) q.organs_available = { $in: [organ] };
  if (location) q.location = { $regex: String(location), $options: 'i' };
  const donors = await Donor.find(q).limit(100);
  res.json(donors);
});

module.exports = router;
