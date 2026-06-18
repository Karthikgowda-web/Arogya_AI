const mongoose = require('mongoose');

const EncounterSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  originalTranscript: {
    type: String,
    required: true
  },
  detectedSymptoms: {
    type: String,
    required: true
  },
  aiSuggestion: {
    type: String,
    required: true
  },
  keywords: [String],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Encounter', EncounterSchema);
