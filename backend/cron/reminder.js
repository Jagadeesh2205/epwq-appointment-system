const cron = require('node-cron');
const supabase = require('../lib/supabase');
const { sendSMS, reminderText } = require('../lib/twilio');

/**
 * Runs every 5 minutes.
 * Finds appointments within the next 60 minutes where reminder_sent = false.
 * Sends a reminder WhatsApp and marks reminder_sent = true.
 */
function startReminderCron() {
  cron.schedule('*/5 * * * *', async () => {
    console.log('[Cron] Checking for upcoming appointments...');

    const now = new Date();
    const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);

    const { data: upcoming, error } = await supabase
      .from('appointments')
      .select('*')
      .eq('reminder_sent', false)
      .gte('appointment_time', now.toISOString())
      .lte('appointment_time', inOneHour.toISOString());

    if (error) {
      console.error('[Cron] DB query error:', error.message);
      return;
    }

    if (!upcoming || upcoming.length === 0) {
      console.log('[Cron] No upcoming reminders needed.');
      return;
    }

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
      } catch (err) {
        console.error(`[Cron] Failed for ${appt.id}:`, err.message);
      }
    }
  });

  console.log('[Cron] Reminder scheduler started (runs every 5 min).');
}

module.exports = { startReminderCron };
