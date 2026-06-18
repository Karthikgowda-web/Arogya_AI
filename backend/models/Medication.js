const mongoose = require('mongoose');

const MedicationSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  medicationName: { type: String, required: true },
  scheduledTime: { type: String, required: true }, // e.g. "20:00"
  isArchived: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Medication', MedicationSchema);
