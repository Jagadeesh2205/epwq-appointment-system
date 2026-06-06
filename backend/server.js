require('dotenv').config();
const express = require('express');
const cors = require('cors');
const appointmentRoutes = require('./routes/appointments');
const { startReminderCron } = require('./cron/reminder');

const app = express();
const PORT = process.env.PORT || 3001;

// ─── Middleware ────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.FRONTEND_ORIGIN || '*',
  methods: ['GET', 'POST', 'DELETE'],
}));
app.use(express.json());

// ─── Routes ────────────────────────────────────────────────────────────────
app.use('/api/appointments', appointmentRoutes);

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok' }));

// ─── Start Server + Cron ──────────────────────────────────────────────────
// Only listen when running locally (not on Vercel)
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`[Server] Running on http://localhost:${PORT}`);
    startReminderCron(); // BONUS: starts the reminder scheduler
  });
}

// Export for Vercel serverless
module.exports = app;
