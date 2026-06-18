const mongoose = require('mongoose');

const HistorySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  logType: { 
    type: String, 
    enum: ['medication_taken', 'prescription_scanned'], 
    required: true 
  },
  title: { type: String, required: true },
  metaDetails: { type: String, default: '' },
  extractedItems: [
    {
      name: { type: String },
      dosage: { type: String },
      frequency: { type: String }
    }
  ],
  exactTimestamp: { type: Date, default: Date.now }
});

module.exports = mongoose.model('History', HistorySchema);
