const express = require('express');
const router = express.Router();
const Reminder = require('../models/Reminder');
const History = require('../models/History');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { Groq } = require('groq-sdk');

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });

// Language code → full name map for the Groq prompt
const LANG_NAMES = { hi: 'Hindi', kn: 'Kannada', ta: 'Tamil', te: 'Telugu' };

function getTodayDateStr() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function deriveSlotLabel(hour) {
  if (hour < 12) return 'Morning';
  if (hour < 17) return 'Afternoon';
  if (hour < 21) return 'Evening';
  return 'Night';
}

/**
 * Parse either 24h ("09:00", "20:30") or 12h ("09:00 AM", "8:30 PM", "8 AM")
 * into canonical { hhmm, hour, minute, timeString12h, slotLabel }.
 */
function normalizeScheduleTime(rawTime) {
  if (!rawTime || typeof rawTime !== 'string') return null;
  const trimmed = rawTime.trim();

  // Match 12-hour format: "08:00 AM", "8 AM", "08:30 pm"
  const match12 = trimmed.match(/^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)$/i);
  if (match12) {
    let hour = parseInt(match12[1], 10);
    const minute = match12[2] !== undefined ? parseInt(match12[2], 10) : 0;
    const modifier = match12[3].toUpperCase();
    if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
    if (hour === 12) hour = 0;
    if (modifier === 'PM') hour += 12;

    const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const displayHour12 = hour % 12 === 0 ? 12 : hour % 12;
    const timeString12h = `${String(displayHour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
    return { hhmm, hour, minute, timeString12h, slotLabel: deriveSlotLabel(hour) };
  }

  // Match 24-hour format: "09:00", "9:05", "21:30"
  const match24 = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const hour = parseInt(match24[1], 10);
    const minute = parseInt(match24[2], 10);
    if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;

    const hhmm = `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
    const displayHour12 = hour % 12 === 0 ? 12 : hour % 12;
    const timeString12h = `${String(displayHour12).padStart(2, '0')}:${String(minute).padStart(2, '0')} ${hour >= 12 ? 'PM' : 'AM'}`;
    return { hhmm, hour, minute, timeString12h, slotLabel: deriveSlotLabel(hour) };
  }

  return null;
}

/**
 * Verify that reqUserId owns targetUserId (either self or one of their dependents).
 */
async function verifyTargetAccess(reqUserId, targetUserId) {
  const user = await User.findById(reqUserId);
  if (!user) return { authorized: false, user: null, status: 401, error: 'User unauthorized' };
  if (String(targetUserId) === String(reqUserId)) {
    return { authorized: true, user };
  }
  const isDependent = user.dependents.some(dep => dep._id.toString() === String(targetUserId));
  if (!isDependent) {
    return { authorized: false, user, status: 403, error: 'Access denied.' };
  }
  return { authorized: true, user };
}

// Translate a single string using the existing Groq LLM pipeline (medical-aware)
async function translateText(text, targetLang) {
  if (!text || targetLang === 'en') return text;
  const langName = LANG_NAMES[targetLang] || targetLang;
  const fallbackModels = ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'llama3-8b-8192'];
  for (const model of fallbackModels) {
    try {
      const res = await groq.chat.completions.create({
        model,
        messages: [
          { role: 'system', content: `You are a medical translator. Translate ONLY the value text into ${langName}. Do NOT translate drug names or dosages. Translate only timing/instruction words. Return ONLY the translated string.` },
          { role: 'user', content: text }
        ]
      });
      return res.choices[0].message.content.trim();
    } catch (err) {
      console.error(`[Translate] Model ${model} failed:`, err.message);
    }
  }
  return text; // Fallback to original if all models fail
}

// POST /api/reminders/activate
router.post('/activate', protect, async (req, res) => {
  try {
    const { medicationName, time, channels, phone, dependentId } = req.body;
    const currentUserId = dependentId || req.user.id;

    const access = await verifyTargetAccess(req.user.id, currentUserId);
    if (!access.authorized) {
      return res.status(access.status).json({ success: false, error: access.error });
    }
    
    if (!medicationName || !time) {
      return res.status(400).json({ success: false, error: "Medication name and time are required." });
    }

    if (channels?.sms && (!phone || phone.trim() === '')) {
      return res.status(400).json({ success: false, error: "A valid phone number is required for SMS alerts." });
    }

    const parsed = normalizeScheduleTime(time) || {
      hhmm: '09:00',
      hour: 9,
      timeString12h: '09:00 AM',
      slotLabel: 'Morning'
    };

    console.log(`[Reminders] Activating schedule for: ${medicationName} at ${parsed.hhmm}`);

    // Create or update the active reminder node in MongoDB
    const activeDoc = {
      userId: currentUserId,
      medicationName,
      timeString: parsed.timeString12h,
      scheduledTime: parsed.hhmm,
      slotLabel: parsed.slotLabel,
      hourTarget: parsed.hour,
      baseTimeString: parsed.timeString12h,
      baseScheduledTime: parsed.hhmm,
      baseHourTarget: parsed.hour,
      alertTime: parsed.hhmm,
      isPushActive: channels?.push !== false,
      isSmsActive: channels?.sms || false,
      phoneNumber: phone || '',
      status: 'active'
    };

    // Use updateOne with upsert to prevent duplicates if user hits 'Activate' multiple times
    await Reminder.updateOne(
      { userId: currentUserId, medicationName, scheduledTime: parsed.hhmm },
      { $set: activeDoc },
      { upsert: true }
    );

    res.status(200).json({
      success: true,
      data: {
        message: "Alert engines successfully initialized.",
        scheduledTime: parsed.hhmm,
        timeString: parsed.timeString12h
      }
    });

  } catch (err) {
    console.error("Reminder Activation Error:", err);
    res.status(500).json({ success: false, error: "Failed to initialize the reminder system." });
  }
});

// POST /api/reminders/bulk-schedule
router.post('/bulk-schedule', protect, async (req, res) => {
  try {
    const { prescriptionDate, medications, dependentId } = req.body;
    const currentUserId = dependentId || req.user.id;

    const access = await verifyTargetAccess(req.user.id, currentUserId);
    if (!access.authorized) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    if (!medications || !Array.isArray(medications)) {
      return res.status(400).json({ success: false, error: "Medications array is required." });
    }

    const reminderRecords = [];

    // Automatically flush previous unfulfilled schedules to prevent multiple prescription stacking
    await Reminder.deleteMany({ 
      userId: currentUserId, 
      status: { $in: ['pending', 'active'] } // Safely clear out future pending slots while preserving past historical execution logs
    });

    medications.forEach(med => {
      const freq = (med.frequency || '').toLowerCase();
      
      const parseFreq = (f) => {
        if (f.includes('twice') || f.includes('2') || f.includes('b.i.d') || f.includes('1-0-1')) {
          return [
            { time: '08:00 AM', hhmm: '08:00', hour: 8, slotLabel: 'Morning' },
            { time: '08:00 PM', hhmm: '20:00', hour: 20, slotLabel: 'Evening' }
          ];
        }
        if (f.includes('thrice') || f.includes('3') || f.includes('t.i.d') || f.includes('1-1-1')) {
          return [
            { time: '08:00 AM', hhmm: '08:00', hour: 8, slotLabel: 'Morning' },
            { time: '01:00 PM', hhmm: '13:00', hour: 13, slotLabel: 'Afternoon' },
            { time: '08:00 PM', hhmm: '20:00', hour: 20, slotLabel: 'Evening' }
          ];
        }
        if (f.includes('night') || f.includes('bed') || f.includes('0-0-1')) {
          return [{ time: '09:00 PM', hhmm: '21:00', hour: 21, slotLabel: 'Night' }];
        }
        return [{ time: '09:00 AM', hhmm: '09:00', hour: 9, slotLabel: 'Morning' }]; // Default once daily morning
      };

      // If medication carries an explicit custom scheduledTime, honor it for single-slot
      const customParsed = med.scheduledTime ? normalizeScheduleTime(med.scheduledTime) : null;
      const timeSlots = customParsed
        ? [{ time: customParsed.timeString12h, hhmm: customParsed.hhmm, hour: customParsed.hour, slotLabel: customParsed.slotLabel }]
        : parseFreq(freq);

      timeSlots.forEach(t => {
        reminderRecords.push({
          medicationName: med.name || 'Unknown Medication',
          dosage: med.dosage || 'As directed',
          timeString: t.time,
          scheduledTime: t.hhmm,
          slotLabel: t.slotLabel,
          hourTarget: t.hour,
          baseTimeString: t.time,
          baseScheduledTime: t.hhmm,
          baseHourTarget: t.hour,
          alertTime: t.hhmm,
          isPushActive: true,
          status: 'pending',
          prescriptionDate: prescriptionDate || getTodayDateStr(),
          userId: currentUserId
        });
      });
    });

    const inserted = await Reminder.insertMany(reminderRecords);

    // Write a real-time history log entry for this prescription scan event
    await History.create({
      userId: req.user.id,
      logType: 'prescription_scanned',
      title: 'Prescription Scan',
      metaDetails: `Extracted ${medications.length} medication${medications.length !== 1 ? 's' : ''}${dependentId ? ' for dependent' : ''}`,
      extractedItems: medications.map(m => ({
        name: m.name || 'Unknown',
        dosage: m.dosage || 'As directed',
        frequency: m.frequency || 'As directed'
      })),
      exactTimestamp: new Date()
    });

    res.status(200).json({
      success: true,
      message: `Successfully scheduled ${inserted.length} medication slots.`,
      data: inserted
    });

  } catch (err) {
    console.error("Bulk Scheduling Error:", err);
    res.status(500).json({ success: false, error: "Failed to schedule medications." });
  }
});

// POST /api/reminders/check — Mark a reminder as taken and log to history
router.post('/check', protect, async (req, res) => {
  try {
    const { reminderId } = req.body;

    if (!reminderId) {
      return res.status(400).json({ success: false, error: 'reminderId is required.' });
    }

    const reminder = await Reminder.findById(reminderId);

    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found.' });
    }

    // Verify ownership: reminder must belong to user or their dependent
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User unauthorized' });
    }

    const isOwner = reminder.userId.toString() === req.user.id;
    const isDependentOwner = user.dependents.some(dep => dep._id.toString() === reminder.userId.toString());

    if (!isOwner && !isDependentOwner) {
      return res.status(403).json({ success: false, error: 'Access denied: not your reminder.' });
    }

    reminder.status = 'taken';
    await reminder.save();

    // Write real-time history log for this checkmark event
    await History.create({
      userId: req.user.id,
      logType: 'medication_taken',
      title: reminder.medicationName,
      metaDetails: `${reminder.dosage} • Scheduled for ${reminder.timeString}`,
      exactTimestamp: new Date()
    });

    res.status(200).json({ success: true, message: 'Marked as taken.', data: reminder });
  } catch (err) {
    console.error('Reminder Check Error:', err);
    res.status(500).json({ success: false, error: 'Failed to check off reminder.' });
  }
});

// GET /api/reminders/today
router.get('/today', protect, async (req, res) => {
  try {
    const { dependentId, lang } = req.query;
    const currentUserId = dependentId || req.user.id;
    const targetLang = (lang || 'en').trim().toLowerCase();

    // Verify ownership access to dependent profile
    const access = await verifyTargetAccess(req.user.id, currentUserId);
    if (!access.authorized) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const todayStr = getTodayDateStr();
    const reminders = await Reminder.find({ userId: currentUserId });

    // Auto-revert any single-day ('today') reschedules from previous days back to their recurring base time
    for (const r of reminders) {
      if (r.rescheduleScope === 'today' && r.overrideDate && r.overrideDate !== todayStr) {
        if (r.baseScheduledTime && r.baseTimeString) {
          r.scheduledTime = r.baseScheduledTime;
          r.alertTime = r.baseScheduledTime;
          r.timeString = r.baseTimeString;
          r.hourTarget = r.baseHourTarget ?? r.hourTarget;
          r.slotLabel = deriveSlotLabel(r.hourTarget);
        }
        r.overrideDate = null;
        r.rescheduleScope = 'none';
        r.previousTime = null;
        await r.save();
      }
    }

    // Sort chronologically by canonical 24h scheduledTime (falling back to hourTarget)
    reminders.sort((a, b) => {
      const aTime = a.scheduledTime || a.alertTime || `${String(a.hourTarget).padStart(2, '0')}:00`;
      const bTime = b.scheduledTime || b.alertTime || `${String(b.hourTarget).padStart(2, '0')}:00`;
      return aTime.localeCompare(bTime);
    });

    // Map to frontend signature
    let mappedReminders = reminders.map(r => {
      const normalized = normalizeScheduleTime(r.scheduledTime || r.alertTime || r.timeString);
      return {
        id: r._id.toString(),
        name: r.medicationName,
        dosage: r.dosage,
        time: r.timeString,
        scheduledTime: r.scheduledTime || r.alertTime || normalized?.hhmm || `${String(r.hourTarget).padStart(2, '0')}:00`,
        slotLabel: r.slotLabel || deriveSlotLabel(r.hourTarget),
        hour: r.hourTarget,
        status: r.status,
        rescheduleScope: r.rescheduleScope || 'none',
        previousTime: r.previousTime || null,
        rescheduledAt: r.rescheduledAt || null,
        overrideDate: r.overrideDate || null
      };
    });

    // For non-English requests, translate dynamic DB strings via Groq LLM
    if (targetLang !== 'en' && mappedReminders.length > 0) {
      console.log(`[Reminders] Translating ${mappedReminders.length} items to: ${targetLang}`);
      mappedReminders = await Promise.all(mappedReminders.map(async (item) => {
        try {
          const [translatedDosage, translatedTime] = await Promise.all([
            translateText(item.dosage, targetLang),
            translateText(item.time, targetLang)
          ]);
          return { ...item, dosage: translatedDosage, time: translatedTime };
        } catch (err) {
          console.error(`[Reminders] Translation failed for ${item.name}, using original:`, err.message);
          return item; // Safe fallback: return raw item on individual failure
        }
      }));
    }

    res.status(200).json({ success: true, data: mappedReminders });
  } catch (err) {
    console.error('Fetch Today Schedule Error:', err);
    res.status(500).json({ success: false, error: "Failed to fetch today's schedule." });
  }
});

// PATCH /api/reminders/:reminderId/reschedule — Flexibly reschedule a dose time
router.patch('/:reminderId/reschedule', protect, async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { newTime, scope = 'ongoing' } = req.body;

    if (!newTime) {
      return res.status(400).json({ success: false, error: 'newTime is required (e.g. "09:00" or "09:00 AM").' });
    }

    if (!['today', 'ongoing'].includes(scope)) {
      return res.status(400).json({ success: false, error: 'scope must be "today" or "ongoing".' });
    }

    const parsed = normalizeScheduleTime(newTime);
    if (!parsed) {
      return res.status(400).json({ success: false, error: 'Invalid time format. Use HH:mm (24h) or hh:mm AM/PM.' });
    }

    const reminder = await Reminder.findById(reminderId);
    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found.' });
    }

    const access = await verifyTargetAccess(req.user.id, reminder.userId);
    if (!access.authorized) {
      return res.status(access.status).json({ success: false, error: access.error });
    }

    const todayStr = getTodayDateStr();
    const prevDisplay = reminder.timeString || reminder.scheduledTime || reminder.alertTime;

    // Preserve recurring base if switching to a single-day override for the first time
    if (scope === 'today') {
      if (!reminder.baseScheduledTime) {
        const baseNorm = normalizeScheduleTime(reminder.scheduledTime || reminder.alertTime || reminder.timeString);
        reminder.baseScheduledTime = baseNorm?.hhmm || `${String(reminder.hourTarget).padStart(2, '0')}:00`;
        reminder.baseTimeString = reminder.timeString;
        reminder.baseHourTarget = reminder.hourTarget;
      }
      reminder.overrideDate = todayStr;
    } else {
      // Ongoing: update the recurring base as well
      reminder.baseTimeString = parsed.timeString12h;
      reminder.baseScheduledTime = parsed.hhmm;
      reminder.baseHourTarget = parsed.hour;
      reminder.overrideDate = null;
    }

    reminder.previousTime = prevDisplay;
    reminder.rescheduledAt = new Date();
    reminder.rescheduleScope = scope;

    reminder.timeString = parsed.timeString12h;
    reminder.scheduledTime = parsed.hhmm;
    reminder.alertTime = parsed.hhmm;
    reminder.hourTarget = parsed.hour;
    reminder.slotLabel = parsed.slotLabel;

    // Reset dispatch guard if the new time differs from the last dispatched time today
    // so it triggers cleanly at the new time without duplicating
    if (reminder.lastDispatchedDate === todayStr && reminder.lastDispatchedTime !== parsed.hhmm) {
      reminder.lastDispatchedDate = null;
      reminder.lastDispatchedTime = null;
    }

    await reminder.save();

    res.status(200).json({
      success: true,
      message: `Dose rescheduled to ${parsed.timeString12h} (${scope === 'today' ? 'today only' : 'ongoing schedule'}).`,
      data: {
        id: reminder._id.toString(),
        name: reminder.medicationName,
        dosage: reminder.dosage,
        time: reminder.timeString,
        scheduledTime: reminder.scheduledTime,
        slotLabel: reminder.slotLabel,
        hour: reminder.hourTarget,
        status: reminder.status,
        rescheduleScope: reminder.rescheduleScope,
        previousTime: reminder.previousTime,
        rescheduledAt: reminder.rescheduledAt,
        overrideDate: reminder.overrideDate
      }
    });
  } catch (err) {
    console.error('Reschedule Reminder Error:', err);
    res.status(500).json({ success: false, error: 'Failed to reschedule dose time.' });
  }
});

// PATCH /api/reminders/:reminderId/status — Update medication status dynamically
router.patch('/:reminderId/status', protect, async (req, res) => {
  try {
    const { reminderId } = req.params;
    const { status } = req.body;
    const newStatus = (status || 'taken').toLowerCase();

    const reminder = await Reminder.findById(reminderId);

    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found.' });
    }

    // Verify ownership
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User unauthorized' });
    }

    const isOwner = reminder.userId.toString() === req.user.id;
    const isDependentOwner = user.dependents.some(dep => dep._id.toString() === reminder.userId.toString());

    if (!isOwner && !isDependentOwner) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }

    reminder.status = newStatus;
    await reminder.save();

    // Write real-time history log for this status update
    if (newStatus === 'taken' || newStatus === 'done') {
      await History.create({
        userId: req.user.id,
        logType: 'medication_taken',
        title: reminder.medicationName,
        metaDetails: `${reminder.dosage} • Scheduled for ${reminder.timeString}`,
        exactTimestamp: new Date()
      });
    }

    res.status(200).json({ success: true, message: 'Status updated successfully.', data: reminder });
  } catch (err) {
    console.error('Reminder Status Patch Error:', err);
    res.status(500).json({ success: false, error: 'Failed to update reminder status.' });
  }
});

// DELETE /api/reminders/item/:reminderId
router.delete('/item/:reminderId', protect, async (req, res) => {
  try {
    const { reminderId } = req.params;
    const reminder = await Reminder.findById(reminderId);

    if (!reminder) {
      return res.status(404).json({ success: false, error: 'Reminder not found.' });
    }

    // Verify ownership
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(401).json({ success: false, error: 'User unauthorized' });
    }

    const isOwner = reminder.userId.toString() === req.user.id;
    const isDependentOwner = user.dependents.some(dep => dep._id.toString() === reminder.userId.toString());

    if (!isOwner && !isDependentOwner) {
      return res.status(403).json({ success: false, error: 'Access denied.' });
    }

    await Reminder.findByIdAndDelete(reminderId);
    res.status(200).json({ success: true, message: "Schedule slot deleted successfully." });
  } catch (err) {
    console.error("Delete Reminder Error:", err);
    res.status(500).json({ success: false, error: "Failed to delete schedule item." });
  }
});

module.exports = router;
