
const { Router } = require('express');
const { User } = require('../models/User');
const { requireAuth } = require('../middleware/auth');

const router = Router();

router.get('/:id', requireAuth, async (req, res) => {
  const { id } = req.params;
  const me = req.user;
  if (me.role !== 'admin' && me.id !== id) return res.status(403).json({ error: 'Forbidden' });

  const user = await User.findOne({ id });
  if (!user) return res.status(404).json({ error: 'User not found' });

  res.json(user.toClient());
});

module.exports = router;
