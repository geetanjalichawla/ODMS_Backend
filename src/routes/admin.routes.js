
const { Router } = require('express');
const { requireAuth, requireRole } = require('../middleware/auth');
const { AdminLog } = require('../models/AdminLog');
const { v4: uuid } = require('uuid');

const router = Router();

router.post('/logs', requireAuth, requireRole('admin'), async (req, res) => {
  const me = req.user;
  const { action_type, target_user_id, details } = req.body || {};
  if (!action_type) return res.status(400).json({ error: 'action_type required' });

  const log = await AdminLog.create({
    id: uuid(),
    admin_id: me.id,
    action_type,
    target_user_id: target_user_id ?? null,
    details: details ?? {},
    created_at: new Date().toISOString()
  });

  res.status(201).json(log);
});

router.get('/logs', requireAuth, requireRole('admin'), async (_req, res) => {
  const items = await AdminLog.find().sort({ created_at: -1 }).limit(200);
  res.json(items);
});

module.exports = router;
