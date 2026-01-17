
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const rateLimit = require('express-rate-limit');

const { env } = require('./config/env');
const authRoutes = require('./routes/auth.routes');
const userRoutes = require('./routes/users.routes');
const donorRoutes = require('./routes/donors.routes');
const hospitalRoutes = require('./routes/hospitals.routes');
const requestRoutes = require('./routes/requests.routes');
const matchRoutes = require('./routes/matches.routes');
const adminRoutes = require('./routes/admin.routes');
const adminDashboardRoutes = require('./routes/admin.dashboard.routes');
const adminVerificationsRoutes = require('./routes/admin.verifications.routes');

const { notFound, errorHandler } = require('./middleware/errors');

const app = express();

app.use(helmet());
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(cors({ origin: env.ORIGIN, credentials: true }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 120 }));

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/hospitals', hospitalRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/matches', matchRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/admin/dashboard', adminDashboardRoutes);
app.use('/api/admin/verification', adminVerificationsRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
