const express = require('express');
const router = express.Router();
const Prescription = require('../models/Prescription');
const User = require('../models/User');
const { protect } = require('../middleware/auth');

// Helper to estimate doses per day from frequency string
function getDosesPerDay(frequency) {
  if (!frequency) return 1;
  const lower = frequency.toLowerCase();
  if (lower.includes('twice') || lower.includes('two') || lower.includes('b.i.d') || lower.includes('bid')) return 2;
  if (lower.includes('thrice') || lower.includes('three') || lower.includes('t.i.d') || lower.includes('tid')) return 3;
  if (lower.includes('four') || lower.includes('q.i.d') || lower.includes('qid')) return 4;
  return 1; // Default fallback daily
}

// GET /api/prescriptions/active
router.get('/active', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, error: "User not found" });
    }

    let prescriptionIds = [];
    if (req.query.dependentId) {
      const dependent = user.dependents.id(req.query.dependentId);
      prescriptionIds = dependent ? dependent.prescriptions : [];
    } else {
      prescriptionIds = user.prescriptions || [];
    }

    const latestPrescription = await Prescription.findOne({
      _id: { $in: prescriptionIds },
      $or: [
        { "medications.0": { $exists: true } },
        { "medicines.0": { $exists: true } }
      ]
    }).sort({ createdAt: -1 });

    if (!latestPrescription) {
      return res.status(200).json({ success: true, data: [] });
    }

    const rawMeds = latestPrescription.medications && latestPrescription.medications.length > 0 
      ? latestPrescription.medications 
      : latestPrescription.medicines || [];

    const mappedMeds = rawMeds.map((med, index) => {
      // Robust duration parsing (e.g. "5 Days" -> 5)
      const durationStr = med.duration || "5";
      const durationMatch = durationStr.match(/\d+/);
      const totalDays = durationMatch ? parseInt(durationMatch[0], 10) : 5;

      const createdDate = new Date(latestPrescription.createdAt);
      const now = new Date();
      const diffTime = Math.abs(now - createdDate);
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      const daysRemaining = Math.max(0, totalDays - diffDays);
      const progressPercent = totalDays > 0 ? ((totalDays - daysRemaining) / totalDays) * 100 : 0;

      // Inventory capacity calculation
      const dosesPerDay = getDosesPerDay(med.frequency);
      const inventoryCount = daysRemaining * dosesPerDay;

      return {
        id: `med-${index}-${Date.now()}`,
        name: med.name || "Unknown Medication",
        frequency: med.frequency || "As directed",
        instruction: med.instruction || med.dosage || "Follow doctor's advice",
        durationText: durationStr,
        totalDays,
        daysRemaining,
        progressPercent,
        inventoryCount
      };
    });

    res.status(200).json({ success: true, data: mappedMeds });

  } catch (err) {
    console.error("Fetch Active Prescriptions Error:", err);
    res.status(500).json({ success: false, error: "Failed to fetch active medications." });
  }
});

module.exports = router;
