const express = require('express');
const router = express.Router();
const User = require('../models/User');
const Prescription = require('../models/Prescription');
const { protect } = require('../middleware/auth');
const {
  requestAadhaarOtpMock,
  verifyAadhaarOtpMock,
  generateFhirHealthRecord
} = require('../services/mockAbdmService');

// Guard all ABHA routes with JWT authentication
router.use(protect);

/**
 * @route   POST /api/abha/generate-otp
 * @desc    Request Aadhaar OTP via ABDM Gateway Simulator
 * @access  Private
 */
router.post('/generate-otp', async (req, res) => {
  try {
    const { aadhaarNumber } = req.body;

    if (!aadhaarNumber) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a valid 12-digit Aadhaar number.'
      });
    }

    const response = await requestAadhaarOtpMock(aadhaarNumber);

    return res.status(200).json(response);
  } catch (error) {
    console.error('Error in /api/abha/generate-otp:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to generate Aadhaar OTP via ABDM Gateway'
    });
  }
});

/**
 * @route   POST /api/abha/verify-otp
 * @desc    Verify Aadhaar OTP, create ABHA profile, and persist to user document
 * @access  Private
 */
router.post('/verify-otp', async (req, res) => {
  try {
    const { txnId, otp } = req.body;

    if (!txnId || !otp) {
      return res.status(400).json({
        success: false,
        error: 'Transaction ID (txnId) and OTP are required.'
      });
    }

    const user = await User.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Authenticated user record not found.'
      });
    }

    // Verify OTP using ABDM Gateway Simulator
    const verificationResult = await verifyAadhaarOtpMock(txnId, otp, user);

    // Save ABHA metadata to User DB document
    user.abhaDetails = {
      abhaNumber: verificationResult.abhaDetails.abhaNumber,
      abhaAddress: verificationResult.abhaDetails.abhaAddress,
      isAbhaVerified: true,
      kycStatus: 'VERIFIED',
      gender: verificationResult.abhaDetails.gender,
      dateOfBirth: verificationResult.abhaDetails.dateOfBirth,
      linkedAt: verificationResult.abhaDetails.linkedAt || new Date()
    };

    await user.save();

    return res.status(200).json({
      success: true,
      message: 'ABHA ID generated and linked successfully to your Aarogya profile!',
      abhaDetails: user.abhaDetails,
      kycProfile: verificationResult.kycProfile
    });
  } catch (error) {
    console.error('Error in /api/abha/verify-otp:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Aadhaar OTP verification failed.'
    });
  }
});

/**
 * @route   GET /api/abha/profile
 * @desc    Get user's linked ABHA profile & verification status
 * @access  Private
 */
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id).select('name email phoneNumber abhaDetails healthPassport');
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.'
      });
    }

    const abhaDetails = user.abhaDetails || {};
    const isAbhaVerified = Boolean(abhaDetails.isAbhaVerified);

    return res.status(200).json({
      success: true,
      isAbhaVerified,
      abhaDetails: isAbhaVerified ? abhaDetails : null,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        bloodGroup: user.healthPassport?.bloodGroup,
        allergies: user.healthPassport?.allergies
      }
    });
  } catch (error) {
    console.error('Error in /api/abha/profile:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve ABHA profile details.'
    });
  }
});

/**
 * @route   POST /api/abha/export-fhir
 * @desc    Generate and export ABDM-compliant FHIR R4 Health Record Bundle
 * @access  Private
 */
router.post('/export-fhir', async (req, res) => {
  try {
    const user = await User.findById(req.user._id || req.user.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User not found.'
      });
    }

    let { diagnosis, medications, abhaAddress } = req.body;

    // Default ABHA Address from user profile if not provided
    const targetAbhaAddress = abhaAddress || user.abhaDetails?.abhaAddress || `${(user.name || 'patient').toLowerCase().replace(/\s+/g, '')}@abdm`;

    // If diagnosis or medications are omitted, fetch from latest stored prescription or health profile
    if (!diagnosis || !medications || (Array.isArray(medications) && medications.length === 0)) {
      try {
        const latestPrescription = await Prescription.findOne({ userId: user._id }).sort({ createdAt: -1 });
        if (latestPrescription) {
          if (!diagnosis && latestPrescription.diagnosis) {
            diagnosis = latestPrescription.diagnosis;
          }
          if ((!medications || medications.length === 0) && (latestPrescription.medicines?.length || latestPrescription.medications?.length)) {
            medications = latestPrescription.medicines?.length ? latestPrescription.medicines : latestPrescription.medications;
          }
        }
      } catch (dbErr) {
        console.warn('Could not pull prescriptions for FHIR bundle, using defaults:', dbErr.message);
      }
    }

    // Fallbacks
    if (!diagnosis) {
      diagnosis = user.healthPassport?.activeCondition && user.healthPassport.activeCondition !== 'None'
        ? user.healthPassport.activeCondition
        : 'Essential Hypertension & Metabolic Follow-up';
    }

    const patientDetails = {
      name: user.name,
      gender: user.abhaDetails?.gender || user.healthPassport?.gender || 'unknown',
      dateOfBirth: user.abhaDetails?.dateOfBirth || '1995-01-01'
    };

    const bundle = generateFhirHealthRecord(targetAbhaAddress, diagnosis, medications, patientDetails);

    return res.status(200).json({
      success: true,
      message: 'FHIR R4 Digital Health Locker Bundle generated successfully.',
      abhaAddress: targetAbhaAddress,
      bundle
    });
  } catch (error) {
    console.error('Error in /api/abha/export-fhir:', error.message);
    return res.status(error.statusCode || 500).json({
      success: false,
      error: error.message || 'Failed to export FHIR health record.'
    });
  }
});

module.exports = router;
