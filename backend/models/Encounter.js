const mongoose = require('mongoose');

const EncounterSchema = new mongoose.Schema({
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
