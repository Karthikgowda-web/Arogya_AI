const cron = require('node-cron');
const Prescription = require('../models/Prescription');
const Reminder = require('../models/Reminder');
const User = require('../models/User');

// ─── Twilio SMS Dispatch ─────────────────────────────────────────────────────
// Gracefully initialises the Twilio client only when credentials are present.
// In development (no keys), SMS calls fall through to a detailed console stub
// so the rest of the scheduler keeps running without throwing.

let twilioClient = null;

const TWILIO_SID    = process.env.TWILIO_ACCOUNT_SID;
const TWILIO_TOKEN  = process.env.TWILIO_AUTH_TOKEN;
const TWILIO_FROM   = process.env.TWILIO_PHONE_NUMBER; // e.g. '+12015550123'

if (TWILIO_SID && TWILIO_TOKEN && TWILIO_FROM) {
  try {
    twilioClient = require('twilio')(TWILIO_SID, TWILIO_TOKEN);
    console.log('[SMS] Twilio client initialised — live SMS enabled.');
  } catch (e) {
    console.warn('[SMS] twilio package not found. Run: npm install twilio');
  }
} else {
  console.log('[SMS] Twilio credentials not configured — SMS will be logged to console only.');
}

/**
 * Send an SMS to a verified E.164 phone number.
 * Falls back to a structured console log when Twilio is unconfigured.
 */
async function sendSMS(to, body) {
  if (!to) return;

  if (twilioClient) {
    try {
      const msg = await twilioClient.messages.create({ from: TWILIO_FROM, to, body });
      console.log(`[SMS] ✅ Sent to ${to} — SID: ${msg.sid}`);
    } catch (err) {
      console.error(`[SMS] ❌ Twilio send failed to ${to}:`, err.message);
    }
  } else {
    // Dev-mode stub — shows exactly what would be sent
    console.log(`[SMS STUB] ──────────────────────────────`);
    console.log(`[SMS STUB]  TO  : ${to}`);
    console.log(`[SMS STUB]  FROM: ${TWILIO_FROM || '<TWILIO_PHONE_NUMBER>'}`);
    console.log(`[SMS STUB]  MSG : ${body}`);
    console.log(`[SMS STUB] ──────────────────────────────`);
  }
}

// ─── Frequency / Duration Helpers ────────────────────────────────────────────

/** Parse Indian prescription frequency codes into 24-hour slot targets. */
function parseFrequencyToHours(frequency) {
  if (!frequency) return [];
  const freq = frequency.toLowerCase();
  if (freq.includes('1-0-1')) return [8, 20];
  if (freq.includes('1-1-1')) return [8, 14, 20];
  if (freq.includes('1-0-0') || freq.includes('morning')) return [8];
  if (freq.includes('0-0-1') || freq.includes('night'))   return [21];
  if (freq.includes('0-1-0') || freq.includes('afternoon')) return [14];
  return [];
}

/** Convert a human-readable duration string to an integer day count. */
function parseDurationToDays(duration) {
  if (!duration) return 30;
  const dur = duration.toLowerCase();
  const match = dur.match(/(\d+)/);
  const number = match ? parseInt(match[1]) : 1;
  if (dur.includes('week'))  return number * 7;
  if (dur.includes('month')) return number * 30;
  if (dur.includes('day'))   return number;
  return 30;
}

// ─── Scheduler Bootstrap ─────────────────────────────────────────────────────

function startReminderScheduler(io) {

  // ── 1. Hourly prescription sweep ────────────────────────────────────────────
  // Scans all active prescriptions and fires WebSocket alerts to connected clients.
  cron.schedule('0 * * * *', async () => {
    try {
      const now = new Date();
      const currentHour = now.getHours();
      console.log(`[Scheduler] Running hourly prescription check for hour ${String(currentHour).padStart(2,'0')}:00...`);

      const prescriptions = await Prescription.find({});

      for (const rx of prescriptions) {
        const rxDate = new Date(rx.createdAt);

        for (const med of rx.medications) {
          const daysValid      = parseDurationToDays(med.duration);
          const expirationDate = new Date(rxDate);
          expirationDate.setDate(expirationDate.getDate() + daysValid);

          if (now <= expirationDate) {
            // Skip hardcoded frequency hours if user has explicit Reminder slots for this medication
            // (so rescheduled times are respected without firing at the old hardcoded hour)
            const hasExplicitReminder = await Reminder.exists({
              userId: rx.userId,
              medicationName: med.name
            });
            if (hasExplicitReminder) continue;

            const targetHours = parseFrequencyToHours(med.frequency);

            if (targetHours.includes(currentHour)) {
              console.log(`🔔 [Scheduler] Reminder: ${med.name} (${med.frequency})`);

              if (io) {
                io.emit('medication-reminder', {
                  medicationName: med.name,
                  frequency:      med.frequency,
                  instruction:    med.instruction,
                  doctorName:     rx.doctorDetails
                });
              }
            }
          }
        }
      }
    } catch (error) {
      console.error('[Scheduler] Hourly sweep error:', error);
    }
  });

  // ── 2. Every-minute active reminder cron ────────────────────────────────────
  // Matches Reminder documents to the current clock minute, then dispatches
  // WebSocket push-notification + SMS (Twilio) to the user's stored phone number.
  cron.schedule('* * * * *', async () => {
    try {
      const now = new Date();
      const yyyy = now.getFullYear();
      const mo = String(now.getMonth() + 1).padStart(2, '0');
      const dd = String(now.getDate()).padStart(2, '0');
      const todayStr = `${yyyy}-${mo}-${dd}`;

      const hh  = String(now.getHours()).padStart(2, '0');
      const mm  = String(now.getMinutes()).padStart(2, '0');
      const currentClock = `${hh}:${mm}`;

      // Auto-revert any expired single-day ('today') overrides from previous days
      const expiredOverrides = await Reminder.find({
        rescheduleScope: 'today',
        overrideDate: { $ne: null, $ne: todayStr }
      });
      for (const rem of expiredOverrides) {
        if (rem.baseScheduledTime && rem.baseTimeString) {
          rem.scheduledTime = rem.baseScheduledTime;
          rem.alertTime = rem.baseScheduledTime;
          rem.timeString = rem.baseTimeString;
          rem.hourTarget = rem.baseHourTarget ?? rem.hourTarget;
        }
        rem.overrideDate = null;
        rem.rescheduleScope = 'none';
        rem.previousTime = null;
        await rem.save();
      }

      const dueReminders = await Reminder.find({
        status: { $in: ['active', 'pending'] },
        $or: [
          { scheduledTime: currentClock },
          { alertTime: currentClock }
        ]
      });

      if (dueReminders.length === 0) return;

      for (const item of dueReminders) {
        // Deduplication guard: never fire twice for the same slot & clock minute on the same day
        if (item.lastDispatchedDate === todayStr && item.lastDispatchedTime === currentClock) {
          continue;
        }

        const effectiveTime = item.scheduledTime || item.alertTime || currentClock;

        // ── WebSocket push ───────────────────────────────────────────
        if (item.isPushActive !== false) {
          const wsPayload = {
            reminderId:     item._id.toString(),
            medicationName: item.medicationName,
            dosage:         item.dosage,
            alertTime:      effectiveTime,
            timeString:     item.timeString,
            message:        `🔔 Time to take your ${item.medicationName} (${item.dosage}).`
          };
          if (io) io.emit('push-notification', wsPayload);
        }

        // ── SMS dispatch ─────────────────────────────────────────────
        // Resolve phone number: first try to look up the User document,
        // then fall back to the number stored directly on the Reminder itself.
        let recipientPhone = item.phoneNumber || null;

        if (!recipientPhone && item.userId && item.userId !== 'default_user') {
          try {
            const user = await User.findById(item.userId).select('phoneNumber preferences');
            // Respect the user's SMS preference toggle
            if (user?.preferences?.smsReminders !== false) {
              recipientPhone = user?.phoneNumber || null;
            }
          } catch (_) { /* userId not a valid ObjectId — skip user lookup */ }
        }

        if (item.isSmsActive && recipientPhone) {
          const smsBody =
            `[Aarogya AI] 💊 Medication Alert\n` +
            `Time: ${item.timeString || effectiveTime}\n` +
            `Medicine: ${item.medicationName} — ${item.dosage}\n` +
            `Stay healthy! Reply STOP to unsubscribe.`;

          await sendSMS(recipientPhone, smsBody);
        } else {
          // Log why SMS was skipped (useful for debugging)
          if (!item.isSmsActive) {
            console.log(`[SMS] Skipped for "${item.medicationName}" — isSmsActive is false.`);
          } else if (!recipientPhone) {
            console.log(`[SMS] Skipped for "${item.medicationName}" — no phone number on file.`);
          }
        }

        // Record dispatch to prevent duplicate messages
        item.lastDispatchedDate = todayStr;
        item.lastDispatchedTime = currentClock;
        await item.save();
      }
    } catch (error) {
      console.error('[Scheduler] Every-minute cron error:', error);
    }
  });

  console.log('Medication reminder schedulers initialized (Hourly Prescriptions & Every-Minute Alerts).');
}

module.exports = {
  startReminderScheduler,
  parseFrequencyToHours,
  parseDurationToDays,
  sendSMS   // exported so routes can trigger on-demand SMS (e.g. test endpoint)
};
