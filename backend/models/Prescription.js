const mongoose = require('mongoose');

const PrescriptionSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  doctorName: String,
  doctorDetails: String,
  diagnosis: String,
  summarySentence: String,
  medicines: [{
    name: String,
    dosage: String,
    frequency: String
  }],
  medications: [{
    name: String,
    frequency: String,
    duration: String,
    instruction: String,
    time: String,
    status: { type: String, enum: ['Pending', 'Taken', 'Missed'], default: 'Pending' },
    lastCheckedDate: Date
  }],
  rawOcrResult: Object,
  imageUrl: String,
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Prescription', PrescriptionSchema);
