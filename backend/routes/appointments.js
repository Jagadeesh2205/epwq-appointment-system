const express = require('express');
const router = express.Router();
const supabase = require('../lib/supabase');
const { sendSMS, confirmationText, reminderText } = require('../lib/twilio');

// ─── POST /api/appointments ────────────────────────────────────────────────
// Create a new appointment, save to DB, send confirmation SMS
router.post('/', async (req, res) => {
  const { customer_name, phone_number, appointment_time } = req.body;

  // 1. Input validation
  if (!customer_name || !phone_number || !appointment_time) {
    return res.status(400).json({ error: 'All fields are required.' });
  }

  // Basic E.164 check — frontend should enforce this too
  if (!/^\+[1-9]\d{7,14}$/.test(phone_number)) {
    return res.status(400).json({
      error: 'Phone must be in E.164 format, e.g. +15551234567',
    });
  }

  try {
    // 2. Save to Supabase
    const { data, error: dbError } = await supabase
      .from('appointments')
      .insert([{ customer_name, phone_number, appointment_time }])
      .select()
      .single();

    if (dbError) throw dbError;

    // 3. Send Twilio confirmation WhatsApp
    let smsSent = false;
    try {
      await sendSMS(phone_number, confirmationText(customer_name, appointment_time));
      smsSent = true;

      // Mark confirmation_sent = true in DB
      await supabase
        .from('appointments')
        .update({ confirmation_sent: true })
        .eq('id', data.id);
    } catch (smsError) {
      // Log but don't fail the whole request — appointment is already saved
      console.error('[Twilio] Failed to send confirmation:', smsError.message);
    }

    return res.status(201).json({
      success: true,
      appointment: data,
      confirmation_sent: smsSent,
    });
  } catch (err) {
    console.error('[POST /appointments]', err.message);
    return res.status(500).json({ error: 'Server error. Please try again.' });
  }
});

// ─── BACKGROUND REMINDER CHECK ──────────────────────────────────────────────
// Piggybacks on GET requests to check & send reminders (works on Vercel Hobby)
async function checkAndSendReminders() {
  try {
    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);

    const { data: upcoming, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('reminder_sent', false)
      .gte('appointment_time', now.toISOString())
      .lte('appointment_time', inOneHour.toISOString());

    if (error || !upcoming || upcoming.length === 0) return;

    for (const appt of upcoming) {
      try {
        await sendSMS(
          appt.phone_number,
          reminderText(appt.customer_name, appt.appointment_time)
        );
        await supabase
          .from('appointments')
          .update({ reminder_sent: true })
          .eq('id', appt.id);
        console.log(`[Reminder] Sent → ${appt.customer_name}`);
      } catch (err) {
        console.error(`[Reminder] Failed for ${appt.id}:`, err.message);
      }
    }
  } catch (err) {
    console.error('[Reminder] Check error:', err.message);
  }
}

// ─── GET /api/appointments ────────────────────────────────────────────────
// Fetch all appointments, newest first
router.get('/', async (req, res) => {
  // Await reminder check — must complete before response on Vercel serverless
  await checkAndSendReminders();

  try {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('appointment_time', { ascending: true });

    if (error) throw error;

    return res.status(200).json({ appointments: data });
  } catch (err) {
    console.error('[GET /appointments]', err.message);
    return res.status(500).json({ error: 'Failed to fetch appointments.' });
  }
});

// ─── DELETE /api/appointments/:id ────────────────────────────────────────
// Remove an appointment by ID
router.delete('/:id', async (req, res) => {
  try {
    const { error } = await supabase
      .from('appointments')
      .delete()
      .eq('id', req.params.id);

    if (error) throw error;
    return res.status(200).json({ success: true });
  } catch (err) {
    console.error('[DELETE /appointments]', err.message);
    return res.status(500).json({ error: 'Failed to delete.' });
  }
});

module.exports = router;
