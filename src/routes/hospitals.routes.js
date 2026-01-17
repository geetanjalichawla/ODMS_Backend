const { Router } = require('express');
const { Hospital } = require('../models/Hospital');
const { requireAuth, requireRole } = require('../middleware/auth');
const { hospitalProfileSchema } = require('../utils/validators');
const { parsePhoneNumber } = require('libphonenumber-js');

const router = Router();

/**
 * Update / Create hospital profile
 */
router.put('/me', requireAuth, requireRole('hospital'), async (req, res) => {
  // 1️⃣ Zod validation
  const parsed = hospitalProfileSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.flatten() });
  }

  const me = req.user;
  const now = new Date().toISOString();

  const { hospital_name, registration_id, location, contact } = parsed.data;

  // 2️⃣ Phone number validation (IMPORTANT)
  let phone;
  try {
    phone = parsePhoneNumber(contact, 'IN'); // change country if needed
    if (!phone.isValid()) {
      return res.status(400).json({
        error: { contact: ['Invalid phone number'] }
      });
    }
  } catch (err) {
    return res.status(400).json({
      error: { contact: ['Invalid phone number format'] }
    });
  }

  // 3️⃣ Save normalized phone number
  const doc = await Hospital.findOneAndUpdate(
    { id: me.id },
    {
      id: me.id,
      hospital_name,
      registration_id,
      location,
      contact: phone.formatInternational(), // ✅ normalized
      updated_at: now
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  // 4️⃣ Return clean response
  res.json({
    id: doc.id,
    hospital_name: doc.hospital_name,
    registration_id: doc.registration_id,
    location: doc.location,
    contact: doc.contact,
    updated_at: doc.updated_at
  });
});

/**
 * Get hospital profile
 */
router.get('/me', requireAuth, requireRole('hospital'), async (req, res) => {
  const me = req.user;

  const doc = await Hospital.findOne({ id: me.id }).lean();
  if (!doc) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json({
    id: doc.id,
    hospital_name: doc.hospital_name,
    registration_id: doc.registration_id,
    location: doc.location,
    contact: doc.contact,
    updated_at: doc.updated_at
  });
});

module.exports = router;
