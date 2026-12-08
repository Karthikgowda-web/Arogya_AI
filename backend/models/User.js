const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const UserSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phoneNumber: {
    type: String,
    required: true,
    trim: true,
    validate: {
      validator: function (v) {
        // Validates E.164 phone formats — e.g., +919876543210 or +14155552671
        return /^\+?[1-9]\d{1,14}$/.test(v);
      },
      message: props => `${props.value} is not a valid phone number. Use E.164 format (e.g., +919876543210).`
    }
  },
  password: { type: String, required: true, minlength: 6, select: false },
  healthPassport: {
    bloodGroup: { type: String, default: 'N/A' },
    age: { type: Number, default: null },
    weight: { type: Number, default: null },
    height: { type: Number, default: null },
    allergies: { type: String, default: 'None' },
    activeCondition: { type: String, default: 'None' },
    emergencyContact: {
      name: { type: String, default: '' },
      phoneNumber: { type: String, default: '' },
      relation: { type: String, default: 'Caregiver' }
    }
  },
  metrics: {
    totalScans: { type: Number, default: 0 },
    adherenceRate: { type: Number, default: 0 },
    dayStreak: { type: Number, default: 0 },
    labReportsCount: { type: Number, default: 0 },
    weeklyStreak: {
      type: [Boolean], // Array of 7 booleans: Mon–Sun adherence flags
      default: [false, false, false, false, false, false, false]
    }
  },
  preferences: {
    language: { type: String, enum: ['en', 'kn', 'hi'], default: 'en' },
    medicationReminders: { type: Boolean, default: true },
    smsReminders: { type: Boolean, default: true },
    darkMode: { type: Boolean, default: false }
  },
  security: {
    appLockEnabled: { type: Boolean, default: false }
  },
  resetPasswordOtpHash: { type: String, select: false },
  resetPasswordExpires: { type: Date, select: false },
  resetPasswordAttempts: { type: Number, default: 0, select: false },
  prescriptions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' }],
  dependents: [{
    name: { type: String, required: true },
    relation: { type: String, required: true },
    bloodGroup: { type: String, default: 'N/A' },
    allergies: [{ type: String }],
    prescriptions: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Prescription' }]
  }],
  abhaDetails: {
    abhaNumber: { type: String, default: null },
    abhaAddress: { type: String, default: null },
    isAbhaVerified: { type: Boolean, default: false },
    kycStatus: { type: String, default: 'PENDING' },
    gender: { type: String, default: null },
    dateOfBirth: { type: String, default: null },
    linkedAt: { type: Date, default: null }
  }
}, { timestamps: true });

// Pre-save hook: Hash password with bcrypt before writing to MongoDB
// Note: Mongoose v9+ uses pure async (no next() callback) for pre-save middleware
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method: Safely verify entered passwords against hashed DB entries
UserSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
