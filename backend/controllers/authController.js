const User = require('../models/User');
const jwt = require('jsonwebtoken');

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

module.exports = { registerUser, loginUser };
