
const { Router } = require('express');
const bcrypt = require('bcrypt');
const { v4: uuid } = require('uuid');
const { User } = require('../models/User');
const { signUpSchema, signInSchema } = require('../utils/validators');
const { signJwt } = require('../middleware/auth');
const { env } = require('../config/env');

const router = Router();

router.post('/signup', async (req, res) => {
  const parsed = signUpSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password, fullName, role } = parsed.data;

  const existing = await User.findOne({ email });
  if (existing) return res.status(409).json({ error: 'Email already registered' });

  const id = uuid();
  const now = new Date().toISOString();
  const password_hash = await bcrypt.hash(password, 12);

  const created = await User.create({
    id,
    email,
    full_name: fullName,
    role,
    verified_status: 'pending',
    created_at: now,
    auth_local: { password_hash }
  });

  const token = signJwt({ id, role, email });
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.status(201).json({
    user: { id: created.id, email: created.email },
    profile: created.toClient()
  });
});

router.post('/signin', async (req, res) => {
  const parsed = signInSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { email, password } = parsed.data;
  const user = await User.findOne({ email });
  if (!user) return res.status(401).json({ error: 'Invalid credentials' });

  const ok = await bcrypt.compare(password, user.auth_local.password_hash);
  if (!ok) return res.status(401).json({ error: 'Invalid credentials' });

  const token = signJwt({ id: user.id, role: user.role, email: user.email });
  res.cookie(env.COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000
  });

  res.json({
    user: { id: user.id, email: user.email },
    profile: user.toClient()
  });
});

router.post('/signout', (req, res) => {
  res.clearCookie(env.COOKIE_NAME, { httpOnly: true, secure: env.COOKIE_SECURE, sameSite: 'lax' });
  res.status(204).end();
});

router.get('/session', async (req, res) => {
  const token = req.cookies?.[env.COOKIE_NAME];
  if (!token) return res.json({ user: null, profile: null });

  try {
    const payload = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    const user = await User.findOne({ id: payload.id });
    if (!user) return res.json({ user: null, profile: null });

    res.json({
      user: { id: user.id, email: user.email },
      profile: user.toClient()
    });
  } catch {
    res.json({ user: null, profile: null });
  }
});

module.exports = router;
