const User = require('../models/User');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');

/**
 * Generate a signed JWT for a given user ID.
 * Expires in 7 days.
 */
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });
};

/**
 * @desc    Register a new user
 * @route   POST /api/auth/register
 * @access  Public
 */
const registerUser = async (req, res) => {
  const { name, email, password, phoneNumber } = req.body;

  // --- Input Validation ---
  if (!name || !email || !password || !phoneNumber) {
    return res.status(400).json({ message: "All fields, including mobile number, are mandatory." });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password must be at least 6 characters." });
  }
  // E.164 phone format validation (e.g., +919876543210)
  if (!/^\+?[1-9]\d{1,14}$/.test(phoneNumber.trim())) {
    return res.status(400).json({ message: "Invalid phone number. Use E.164 format, e.g. +919876543210." });
  }

  try {
    // --- Duplicate Check ---
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }

    // --- Create User (bcrypt hashing handled by pre-save hook in User.js) ---
    const newUser = new User({
      name,
      email,
      password,
      phoneNumber: phoneNumber.trim()
    });

    const user = await newUser.save();

    // --- Sign JWT and respond ---
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        healthPassport: user.healthPassport,
        metrics: user.metrics,
        preferences: user.preferences,
        security: user.security,
      },
    });
  } catch (err) {
    console.error('Registration error:', err);
    // Handle mongoose unique index race condition
    if (err.code === 11000) {
      return res.status(409).json({ message: "An account with this email already exists." });
    }
    // Mongoose validation error (e.g. bad phone number format)
    if (err.name === 'ValidationError') {
      const messages = Object.values(err.errors).map(e => e.message).join(' ');
      return res.status(400).json({ message: messages });
    }
    res.status(500).json({ message: "Server error during registration. Please try again." });
  }
};

/**
 * @desc    Log in an existing user
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res) => {
  const { email, password } = req.body;

  // --- Input Validation ---
  if (!email || !password) {
    return res.status(400).json({ error: 'Please provide email and password.' });
  }

  try {
    // Explicitly opt-in to select the password field (it has select: false in the schema)
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      // Generic message — don't reveal which field is wrong (security best practice)
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // --- Verify password using the schema instance method ---
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    // --- Sign JWT and respond ---
    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        phoneNumber: user.phoneNumber,
        healthPassport: user.healthPassport,
        metrics: user.metrics,
        preferences: user.preferences,
        security: user.security,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Server error during login. Please try again.' });
  }
};

/**
 * @desc    Request password reset OTP
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  if (!email) {
    return res.status(400).json({ error: 'Please provide an email address.' });
  }

  const genericMsg = 'If an account with that email exists, a 6-digit recovery code has been sent.';

  try {
    const user = await User.findOne({ email }).select('+resetPasswordOtpHash +resetPasswordExpires +resetPasswordAttempts');
    if (!user) {
      // Do not reveal whether the email exists
      return res.status(200).json({ success: true, message: genericMsg });
    }

    // Generate 6-digit numeric OTP using cryptographically secure randomInt
    const otp = String(crypto.randomInt(100000, 1000000));
    const salt = await bcrypt.genSalt(10);
    user.resetPasswordOtpHash = await bcrypt.hash(otp, salt);
    user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
    user.resetPasswordAttempts = 0;
    await user.save({ validateBeforeSave: false });

    // Log OTP in non-production environments for local testing; optionally send SMS if configured
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[AUTH] Password reset OTP for ${email}: ${otp} (expires in 15m)`);
    }

    if (user.phoneNumber) {
      try {
        const { sendSMSAlert } = require('../services/notificationService');
        await sendSMSAlert(
          user.phoneNumber,
          `[Aarogya AI] Your password recovery code is ${otp}. It expires in 15 minutes.`
        );
      } catch (smsErr) {
        console.warn('[AUTH] Optional SMS OTP dispatch skipped:', smsErr.message);
      }
    }

    return res.status(200).json({ success: true, message: genericMsg });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Unable to process password reset request.' });
  }
};

/**
 * @desc    Verify OTP and reset password
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = async (req, res) => {
  const email = (req.body.email || '').trim().toLowerCase();
  const otp = String(req.body.otp || '').trim();
  const newPassword = req.body.newPassword || '';

  if (!email || !otp || !newPassword) {
    return res.status(400).json({ error: 'Email, recovery code, and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  try {
    const user = await User.findOne({ email }).select('+password +resetPasswordOtpHash +resetPasswordExpires +resetPasswordAttempts');
    if (!user || !user.resetPasswordOtpHash || !user.resetPasswordExpires) {
      return res.status(400).json({ error: 'Invalid or expired recovery code.' });
    }

    if (user.resetPasswordExpires < new Date()) {
      user.resetPasswordOtpHash = undefined;
      user.resetPasswordExpires = undefined;
      user.resetPasswordAttempts = 0;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ error: 'Recovery code has expired. Please request a new one.' });
    }

    if (user.resetPasswordAttempts >= 5) {
      return res.status(429).json({ error: 'Too many invalid attempts. Please request a new recovery code.' });
    }

    const isOtpValid = await bcrypt.compare(otp, user.resetPasswordOtpHash);
    if (!isOtpValid) {
      user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;
      await user.save({ validateBeforeSave: false });
      return res.status(400).json({ error: 'Invalid or expired recovery code.' });
    }

    // Update password (UserSchema pre-save hook hashes it with bcryptjs)
    user.password = newPassword;
    user.resetPasswordOtpHash = undefined;
    user.resetPasswordExpires = undefined;
    user.resetPasswordAttempts = 0;
    await user.save();

    return res.status(200).json({ success: true, message: 'Password has been reset successfully. You can now log in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Server error while resetting password.' });
  }
};

/**
 * @desc    Change password for an authenticated user
 * @route   POST /api/auth/change-password
 * @access  Private (protect)
 */
const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Current password and new password are required.' });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ error: 'New password must be at least 6 characters.' });
  }
  if (currentPassword === newPassword) {
    return res.status(400).json({ error: 'New password must be different from your current password.' });
  }

  try {
    const user = await User.findById(req.user.id).select('+password');
    if (!user) {
      return res.status(404).json({ error: 'User not found.' });
    }

    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ success: true, message: 'Password updated successfully.' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Server error while updating password.' });
  }
};

module.exports = { registerUser, loginUser, forgotPassword, resetPassword, changePassword };
