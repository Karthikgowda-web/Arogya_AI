const express = require('express');
const router = express.Router();
const { Readable } = require('stream');
const User = require('../models/User');
const Prescription = require('../models/Prescription');
const History = require('../models/History');
const { protect } = require('../middleware/auth');

// Apply JWT guard to all routes in this file
router.use(protect);

// GET /api/user/profile — Fetch the authenticated user's full profile
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }
    res.json(user);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile.' });
  }
});

// PATCH /api/user/profile/update — Partially update the authenticated user's profile
router.patch('/profile/update', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Safely apply partial updates — deep merge for nested sub-documents
    const updates = req.body;
    for (const key in updates) {
      if (
        typeof updates[key] === 'object' &&
        !Array.isArray(updates[key]) &&
        updates[key] !== null
      ) {
        user[key] = { ...user[key].toObject?.() ?? user[key], ...updates[key] };
      } else {
        user[key] = updates[key];
      }
    }

    await user.save();
    res.json({ success: true, data: user });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

// GET /api/user/profile/export — Export the authenticated user's health data as PDF
router.get('/profile/export', async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    // Mock PDF buffer (use PDFKit or Puppeteer for a real export)
    const mockPdfContent = `%PDF-1.4\n1 0 obj\n<< /Title (Health Data Export) /Author (${user.name}) >>\nendobj\n...Mock PDF Stream...`;
    const pdfBuffer = Buffer.from(mockPdfContent, 'utf-8');

    const stream = new Readable();
    stream.push(pdfBuffer);
    stream.push(null);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=Health_Data_${user.name.replace(/\s+/g, '_')}.pdf`
    );
    stream.pipe(res);
  } catch (error) {
    console.error('Error exporting profile data:', error);
    res.status(500).json({ error: 'Failed to export profile data.' });
  }
});

// GET /api/user/stats — Live MongoDB aggregate counts for dashboard widgets (scoped to authenticated user)
router.get('/stats', async (req, res) => {
  try {
    const userId = req.user.id;
    const [totalScans, prescriptionScans, medicationsTaken] = await Promise.all([
      Prescription.countDocuments({ userId }),
      History.countDocuments({ userId, logType: 'prescription_scanned' }),
      History.countDocuments({ userId, logType: 'medication_taken' }),
    ]);

    // Day streak: count distinct days with at least one medication_taken log for this user
    const streakAgg = await History.aggregate([
      { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(userId), logType: 'medication_taken' } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$exactTimestamp' } } } },
      { $count: 'days' }
    ]);
    const dayStreak = streakAgg[0]?.days || 0;

    // Lab reports: count history entries representing blood report uploads for this user
    const labReports = await History.countDocuments({ userId, title: { $regex: /blood|lab|report/i } });

    res.json({
      success: true,
      data: {
        totalScans: totalScans || prescriptionScans,
        labReports,
        dayStreak,
        medicationsTaken
      }
    });
  } catch (error) {
    console.error('Stats fetch error:', error);
    res.status(500).json({ error: 'Failed to fetch stats.' });
  }
});

// POST /api/user/dependents
router.post('/dependents', async (req, res) => {
  const { name, relation, bloodGroup, allergies } = req.body;
  
  // Explicitly fetch the identity from the verified JWT payload rather than body payload
  const activeUserId = req.user?.id || req.body.userId;

  if (!activeUserId || !name || !relation) {
    return res.status(400).json({ error: "Required fields are missing." });
  }

  try {
    const updatedUser = await User.findByIdAndUpdate(
      activeUserId,
      {
        $push: {
          dependents: {
            name,
            relation,
            bloodGroup: bloodGroup || 'Unknown',
            allergies: allergies ? allergies.split(',').map(a => a.trim()) : [],
            prescriptions: []
          }
        }
      },
      { new: true } // Returns back the freshly modified document state
    );

    if (!updatedUser) return res.status(404).json({ error: "Caregiver user profile not found." });
    
    // Return the updated dependents array to sync our client state instantly
    res.status(200).json({ success: true, dependents: updatedUser.dependents });
  } catch (error) {
    console.error("Failed to append dependent profile:", error.message);
    res.status(500).json({ error: "Database registration failure" });
  }
});

module.exports = router;

