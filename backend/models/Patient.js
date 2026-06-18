const mongoose = require('mongoose');

const PatientSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: true,
  },
  age: Number,
  gender: String,
  contact: String,
  medicalHistory: [
    {
      date: { type: Date, default: Date.now },
      diagnosis: String,
      medications: [String],
      notes: String,
    },
  ],
  prescriptions: [
    {
      imageUrl: String,
      parsedData: Object,
      date: { type: Date, default: Date.now },
    },
  ],
}, { timestamps: true });

module.exports = mongoose.model('Patient', PatientSchema);
