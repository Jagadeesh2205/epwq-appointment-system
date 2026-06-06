const supabase = require('../../lib/supabase');
const { sendSMS, reminderText } = require('../../lib/twilio');

/**
 * Vercel Cron handler — replaces node-cron for production.
 * Called every 5 minutes by Vercel Cron (defined in vercel.json).
 * Finds appointments within the next 60 minutes where reminder_sent = false,
 * sends a WhatsApp reminder, and marks reminder_sent = true.
 */
module.exports = async (req, res) => {

  console.log('[Cron] Checking for upcoming appointments...');

  const now = new Date();
  const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);

  try {
    const { data: upcoming, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('reminder_sent', false)
      .gte('appointment_time', now.toISOString())
      .lte('appointment_time', inOneHour.toISOString());

    if (error) {
      console.error('[Cron] DB query error:', error.message);
      return res.status(500).json({ error: error.message });
    }

    if (!upcoming || upcoming.length === 0) {
      console.log('[Cron] No upcoming reminders needed.');
      return res.status(200).json({ message: 'No reminders needed', count: 0 });
    }

    let sentCount = 0;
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

        console.log(`[Cron] Reminder sent → ${appt.customer_name} (${appt.phone_number})`);
        sentCount++;
      } catch (err) {
        console.error(`[Cron] Failed for ${appt.id}:`, err.message);
      }
    }

    return res.status(200).json({ message: `Sent ${sentCount} reminders`, count: sentCount });
  } catch (err) {
    console.error('[Cron] Error:', err.message);
    return res.status(500).json({ error: err.message });
  }
};
