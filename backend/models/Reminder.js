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
  hourTarget: { type: Number, required: true }, // 0-23
  status: { type: String, enum: ['pending', 'active', 'taken', 'missed'], default: 'pending' },
  prescriptionDate: { type: String }, // e.g. "2026-05-22"
  
  // Active Alert Fields
  alertTime: { type: String }, // "21:00"
  isPushActive: { type: Boolean, default: false },
  isSmsActive: { type: Boolean, default: false },
  phoneNumber: { type: String },
  
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Reminder', ReminderSchema);
