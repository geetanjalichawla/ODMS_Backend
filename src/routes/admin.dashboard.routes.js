const { Router } = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { Donor } = require('../models/Donor');
const { Hospital } = require('../models/Hospital');
const { OrganRequest } = require('../models/OrganRequest');
const { Match } = require('../models/Match');
const { AdminLog } = require('../models/AdminLog');

const router = Router();

/* =======================
   DASHBOARD STATS
======================= */
router.get(
  '/stats',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    const [
      donorCount,
      hospitalCount,
      requestCount,
      matchedRequests,
    ] = await Promise.all([
      Donor.countDocuments(),
      Hospital.countDocuments(),
      OrganRequest.countDocuments(),
      Match.distinct('request_id'),
    ]);

    res.json({
      totalUsers: donorCount + hospitalCount,
      pendingVerifications: 0, // add flag later if needed
      activeDonors: donorCount,
      activeHospitals: hospitalCount,
      totalRequests: requestCount,
      matchedRequests: matchedRequests.length,
    });
  }
);

/* =======================
   RECENT ACTIVITY
======================= */
router.get(
  '/activity',
  requireAuth,
  requireRole('admin'),
  async (_req, res) => {
    const logs = await AdminLog.find()
      .sort({ created_at: -1 })
      .limit(10)
      .lean();

    const mapped = logs.map((l) => ({
      id: l.id,
      type: l.action_type, // registration | request | match | verification
      user: l.details?.userName || 'System',
      description: l.details?.message || 'Activity recorded',
      timestamp: l.created_at,
      status: l.details?.status || 'completed',
    }));

    res.json(mapped);
  }
);

module.exports = router;
