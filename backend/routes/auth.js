const express = require('express');
const router = express.Router();
const {
  registerUser,
  loginUser,
  forgotPassword,
  resetPassword,
  changePassword
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

// POST /api/auth/register — Create a new account
router.post('/register', registerUser);

// POST /api/auth/login — Log into an existing account
router.post('/login', loginUser);

// POST /api/auth/forgot-password — Request password reset OTP
router.post('/forgot-password', forgotPassword);

// POST /api/auth/reset-password — Verify OTP and set new password
router.post('/reset-password', resetPassword);

// POST /api/auth/change-password — Update password for authenticated user
router.post('/change-password', protect, changePassword);

module.exports = router;
