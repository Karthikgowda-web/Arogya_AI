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
    
    if (!medicationName || !time) {
      return res.status(400).json({ success: false, error: "Medication name and time are required." });
    }

    if (channels?.sms && (!phone || phone.trim() === '')) {
      return res.status(400).json({ success: false, error: "A valid phone number is required for SMS alerts." });
    }

    // Parse 12-hour string (e.g. "09:00 PM") to 24-hour "HH:mm" string (e.g. "21:00")
    let alertTime = "09:00"; // Default
    try {
      const [timePart, modifier] = time.trim().split(' ');
      let [hours, minutes] = timePart.split(':');
      if (hours === '12') hours = '00';
      if (modifier.toUpperCase() === 'PM') {
        hours = parseInt(hours, 10) + 12;
      }
      alertTime = `${hours.toString().padStart(2, '0')}:${minutes}`;
    } catch (err) {
      console.error("Time parsing error fallback used.", err);
    }

    console.log(`[Reminders] Activating schedule for: ${medicationName} at ${alertTime}`);

    // Create or update the active reminder node in MongoDB
    const activeDoc = {
      userId: currentUserId,
      medicationName,
      alertTime,
      isPushActive: channels?.push || false,
      isSmsActive: channels?.sms || false,
      phoneNumber: phone || '',
      status: 'active'
    };

    // Use updateOne with upsert to prevent duplicates if user hits 'Activate' multiple times
    await Reminder.updateOne(
      { userId: currentUserId, medicationName, timeString: time },
      { $set: activeDoc },
      { upsert: true }
    );

    res.status(200).json({
      success: true,
      data: {
        message: "Alert engines successfully initialized."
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
        if (f.includes('twice') || f.includes('2') || f.includes('b.i.d')) return [{time: '08:00 AM', hour: 8}, {time: '08:00 PM', hour: 20}];
        if (f.includes('thrice') || f.includes('3') || f.includes('t.i.d')) return [{time: '08:00 AM', hour: 8}, {time: '01:00 PM', hour: 13}, {time: '08:00 PM', hour: 20}];
        if (f.includes('night') || f.includes('bed')) return [{time: '09:00 PM', hour: 21}];
        return [{time: '09:00 AM', hour: 9}]; // Default once daily morning
      };

      const timeSlots = parseFreq(freq);

      timeSlots.forEach(t => {
        reminderRecords.push({
          medicationName: med.name || 'Unknown Medication',
          dosage: med.dosage || 'As directed',
          timeString: t.time,
          hourTarget: t.hour,
          status: 'pending',
          prescriptionDate: prescriptionDate || new Date().toISOString().split('T')[0],
          userId: currentUserId
        });
      });
    });

    await Reminder.insertMany(reminderRecords);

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
      message: `Successfully scheduled ${reminderRecords.length} medication slots.`,
      data: reminderRecords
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
    if (currentUserId !== req.user.id) {
      const user = await User.findById(req.user.id);
      if (!user || !user.dependents.some(dep => dep._id.toString() === currentUserId.toString())) {
        return res.status(403).json({ success: false, error: 'Access denied.' });
      }
    }

    const reminders = await Reminder.find({ userId: currentUserId }).sort({ hourTarget: 1 });

    // Map to frontend signature
    let mappedReminders = reminders.map(r => ({
      id: r._id.toString(),
      name: r.medicationName,
      dosage: r.dosage,
      time: r.timeString,
      hour: r.hourTarget,
      status: r.status
    }));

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
