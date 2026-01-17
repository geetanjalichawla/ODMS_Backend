const { Router } = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { User } = require('../models/User');
const { Donor } = require('../models/Donor');
const { Hospital } = require('../models/Hospital');
const { OrganRequest } = require('../models/OrganRequest');
const { AdminLog } = require('../models/AdminLog');
const { v4: uuid } = require('uuid');

const router = Router();

/* =========================================================
   GET ALL PENDING VERIFICATIONS
   - Users (donor + hospital) where verified_status = false
   - Organ requests where status = pending
   - Admins are ignored
========================================================= */
router.get(
  '/',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    try {
      /* ---------- USERS ---------- */
      const users = await User.find({
        verified_status: 'pending',
        role: { $in: ['donor', 'hospital'] }
      }).lean();

      const donorIds = users.filter(u => u.role === 'donor').map(u => u.id);
      const hospitalIds = users.filter(u => u.role === 'hospital').map(u => u.id);

      const donors = await Donor.find({ id: { $in: donorIds } }).lean();
      const hospitals = await Hospital.find({ id: { $in: hospitalIds } }).lean();

      const userItems = users.map(u => {
        if (u.role === 'donor') {
          const d = donors.find(x => x.id === u.id);
          return {
            id: u.id,
            entity: 'donor',
            name: u.full_name,
            email: u.email,
            location: d?.location || null,
            contact: d?.contact || null,
            additionalInfo: `Blood Group: ${d?.blood_group || '-'}, Age: ${d?.age || '-'}`,
            createdAt: u.created_at,
            status: 'pending'
          };
        }

        if (u.role === 'hospital') {
          const h = hospitals.find(x => x.id === u.id);
          return {
            id: u.id,
            entity: 'hospital',
            name: h?.hospital_name || u.full_name,
            email: u.email,
            location: h?.location || null,
            contact: h?.contact || null,
            additionalInfo: `Registration ID: ${h?.registration_id || '-'}`,
            createdAt: u.created_at,
            status: 'pending'
          };
        }

        return null;
      }).filter(Boolean);

      /* ---------- ORGAN REQUESTS ---------- */
      const requests = await OrganRequest.find({ status: 'pending' }).lean();

      const requestItems = requests.map(r => ({
        id: r.id,
        entity: 'request',
        name: r.patient_name,
        email: null,
        location: null,
        contact: null,
        additionalInfo: `Organ: ${r.organ_type}, Blood: ${r.blood_group}`,
        createdAt: r.created_at,
        status: 'pending'
      }));

      res.json([...userItems, ...requestItems]);
    } catch (err) {
      console.error('Verification fetch error:', err);
      res.status(500).json({ error: 'Failed to load verifications' });
    }
  }
);

/* =========================================================
   APPROVE / REJECT VERIFICATION
   - donor / hospital → update users.verified_status
   - request → approve = keep pending, reject = cancel
   - logs every action
========================================================= */
router.patch(
  '/:entity/:id',
  requireAuth,
  requireRole('admin'),
  async (req, res) => {
    const { entity, id } = req.params;
    const { action } = req.body; // approve | reject

    if (!['approve', 'reject'].includes(action)) {
      return res.status(400).json({ error: 'Invalid action' });
    }

    const now = new Date().toISOString();

    try {
      /* ---------- USER VERIFICATION ---------- */
      if (entity === 'donor' || entity === 'hospital') {
        if (action === 'approve') {
          const user = await User.findOneAndUpdate(
            { id, role: entity },
            { verified_status: 'verified' },
            { new: true }
          );

          if (!user) return res.status(404).json({ error: 'User not found' });
        } else {
          // reject → remove user completely
            const user = await User.findOneAndUpdate(
            { id, role: entity },
            { verified_status: 'rejected' },
            { new: true }
          );
        }

        await AdminLog.create({
          id: uuid(),
          admin_id: req.user.id,
          action_type: 'user_verification',
          target_user_id: id,
          details: {
            entity,
            action
          },
          created_at: now
        });
      }

      /* ---------- REQUEST VERIFICATION ---------- */
      if (entity === 'request') {
        const status = action === 'approve' ? 'pending' : 'cancelled';

        const request = await OrganRequest.findOneAndUpdate(
          { id },
          { status },
          { new: true }
        );

        if (!request) return res.status(404).json({ error: 'Request not found' });

        await AdminLog.create({
          id: uuid(),
          admin_id: req.user.id,
          action_type: 'request_verification',
          target_user_id: request.hospital_id,
          details: {
            request_id: id,
            action
          },
          created_at: now
        });
      }

      res.json({ success: true });
    } catch (err) {
      console.error('Verification action error:', err);
      res.status(500).json({ error: 'Verification failed' });
    }
  }
);

module.exports = router;
