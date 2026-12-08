const mongoose = require('mongoose');

const ReminderSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  medicationName: { type: String, required: true },
  dosage: { type: String, default: 'As directed' },
  timeString: { type: String, required: true }, // e.g. "08:00 AM"
  scheduledTime: { type: String }, // Canonical 24h "HH:mm", e.g. "08:00"
  slotLabel: { type: String, default: 'Morning' }, // Morning | Afternoon | Evening | Night
  hourTarget: { type: Number, required: true }, // 0-23
  status: { type: String, enum: ['pending', 'active', 'taken', 'missed'], default: 'pending' },
  prescriptionDate: { type: String }, // e.g. "2026-05-22"

  // Rescheduling & Recurring Base Metadata
  baseTimeString: { type: String },
  baseScheduledTime: { type: String },
  baseHourTarget: { type: Number },
  overrideDate: { type: String, default: null }, // "YYYY-MM-DD" when scope === 'today'
  rescheduleScope: { type: String, enum: ['none', 'today', 'ongoing'], default: 'none' },
  previousTime: { type: String, default: null },
  rescheduledAt: { type: Date, default: null },

  // Active Alert & Deduplication Fields
  alertTime: { type: String }, // "HH:mm"
  isPushActive: { type: Boolean, default: true },
  isSmsActive: { type: Boolean, default: false },
  phoneNumber: { type: String },
  lastDispatchedDate: { type: String, default: null }, // "YYYY-MM-DD"
  lastDispatchedTime: { type: String, default: null }, // "HH:mm"
  
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Reminder', ReminderSchema);
