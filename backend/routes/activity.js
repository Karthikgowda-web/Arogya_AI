const express = require('express');
const router = express.Router();
const History = require('../models/History');

// GET /api/activity/log — Fetch all activity records, most recent first
router.get('/log', async (req, res) => {
  try {
    const { userId } = req.query;
    const currentUserId = userId || 'default_user';

    const records = await History.find({ userId: currentUserId })
      .sort({ exactTimestamp: -1 })
      .limit(100);

    res.status(200).json({ success: true, data: records });
  } catch (err) {
    console.error('History Fetch Error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch activity history.' });
  }
});

// POST /api/activity/log — Manually insert a new log entry (internal helper)
router.post('/log', async (req, res) => {
  try {
    const { userId, logType, title, metaDetails } = req.body;

    const entry = new History({
      userId: userId || 'default_user',
      logType,
      title,
      metaDetails: metaDetails || ''
    });
    await entry.save();

    res.status(201).json({ success: true, data: entry });
  } catch (err) {
    console.error('History Create Error:', err);
    res.status(500).json({ success: false, error: 'Failed to write activity log.' });
  }
});

// DELETE /api/activity/purge-empty
// One-time migration: remove stale history records that have no extractedItems data
// (records created before the extractedItems schema field was added)
router.delete('/purge-empty', async (req, res) => {
  try {
    const result = await History.deleteMany({
      logType: 'prescription_scanned',
      $or: [
        { extractedItems: { $exists: false } },
        { extractedItems: { $size: 0 } }
      ]
    });

    console.log(`[Activity] Purged ${result.deletedCount} stale history records with no extractedItems.`);
    res.status(200).json({
      success: true,
      message: `Purged ${result.deletedCount} stale records. Scan a new prescription to generate fresh history entries.`
    });
  } catch (err) {
    console.error('Purge Error:', err);
    res.status(500).json({ success: false, error: 'Purge failed.' });
  }
});

module.exports = router;
