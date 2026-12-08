import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Eye, EyeOff, Loader2, AlertCircle, CheckCircle2, Heart, Shield, Phone } from 'lucide-react';
import axios from 'axios';
import { API_BASE_URL } from '../config';

const API_BASE = `${API_BASE_URL}/auth`;

// -----------------------------------------------------------
// Input Field Component
// -----------------------------------------------------------
const AuthInput = ({ id, label, type, value, onChange, placeholder, autoComplete, error, rightSlot }) => (
  <div className="auth-field">
    <label htmlFor={id} className="auth-label">{label}</label>
    <div className="auth-input-wrap">
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        className={`auth-input ${error ? 'auth-input--error' : ''}`}
      />
      {rightSlot && (
        <button type="button" className="auth-input-eye" tabIndex={-1} onClick={rightSlot.onClick}>
          {rightSlot.icon}
        </button>
      )}
    </div>
    <AnimatePresence>
      {error && (
        <motion.p
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          className="auth-field-error"
        >
          <AlertCircle size={12} /> {error}
        </motion.p>
      )}
    </AnimatePresence>
  </div>
);

// -----------------------------------------------------------
// Main AuthPage Component
// -----------------------------------------------------------
export default function AuthPage({ onAuthSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'forgot' | 'reset'
  const [showPassword, setShowPassword] = useState(false);
  const isSignUpMode = mode === 'register';
  const isForgotMode = mode === 'forgot';
  const isResetMode = mode === 'reset';

  // Form fields explicitly bound to a unified state object
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    rawPhone: '',
    otp: '',
    confirmPassword: ''
  });

  const handleChange = (e) => {
    const { id, value } = e.target;
    // Map AuthInput ids to formData keys
    const fieldMap = {
      'auth-name': 'name',
      'auth-email': 'email',
      'auth-password': 'password',
      'auth-phone': 'rawPhone',
      'auth-otp': 'otp',
      'auth-confirm-password': 'confirmPassword'
    };
    const fieldName = fieldMap[id];
    if (fieldName) {
      setFormData(prev => ({ ...prev, [fieldName]: value }));
      // Clear associated errors
      const errorMap = {
        name: 'name',
        email: 'email',
        password: 'password',
        rawPhone: 'phoneNumber',
        otp: 'otp',
        confirmPassword: 'confirmPassword'
      };
      setFieldErrors(f => ({ ...f, [errorMap[fieldName]]: '' }));
    }
  };

  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const switchMode = (newMode, preserveEmail = false) => {
    setMode(newMode);
    setFormData(prev => ({
      name: '',
      email: preserveEmail ? prev.email : '',
      password: '',
      rawPhone: '',
      otp: '',
      confirmPassword: ''
    }));
    setFieldErrors({});
    setServerError('');
    setSuccessMsg('');
    setShowPassword(false);
  };

  // --- Client-side validation ---
  const validate = () => {
    const errs = {};
    if (mode === 'register' && !formData.name.trim()) errs.name = 'Full name is required.';
    if (mode === 'register') {
      const fullPhone = `+91${formData.rawPhone.replace(/\s+/g, '')}`;
      if (!formData.rawPhone.trim()) {
        errs.phoneNumber = 'Mobile number is required.';
      } else if (!/^\+?[1-9]\d{1,14}$/.test(fullPhone)) {
        errs.phoneNumber = 'Enter a valid 10-digit mobile number.';
      }
    }
    if (!formData.email.trim()) errs.email = 'Email address is required.';
    else if (!/\S+@\S+\.\S+/.test(formData.email)) errs.email = 'Please enter a valid email.';

    if (mode === 'login' || mode === 'register' || mode === 'reset') {
      if (!formData.password) errs.password = 'Password is required.';
      else if (formData.password.length < 6) errs.password = 'Password must be at least 6 characters.';
    }

    if (mode === 'reset') {
      if (!formData.otp.trim() || formData.otp.trim().length < 6) {
        errs.otp = 'Enter the 6-digit recovery code.';
      }
      if (formData.confirmPassword !== formData.password) {
        errs.confirmPassword = 'Passwords do not match.';
      }
    }
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError('');
    setSuccessMsg('');

    const errs = validate();
    if (Object.keys(errs).length > 0) {
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    setIsLoading(true);

    try {
      if (isForgotMode) {
        const { data } = await axios.post(`${API_BASE}/forgot-password`, {
          email: formData.email.trim().toLowerCase()
        });
        setSuccessMsg(data.message || 'If an account with that email exists, a 6-digit recovery code has been sent.');
        setTimeout(() => {
          setMode('reset');
          setSuccessMsg(data.message || 'Enter the 6-digit code sent to your registered contact.');
        }, 600);
        return;
      }

      if (isResetMode) {
        const { data } = await axios.post(`${API_BASE}/reset-password`, {
          email: formData.email.trim().toLowerCase(),
          otp: formData.otp.trim(),
          newPassword: formData.password
        });
        setSuccessMsg(data.message || 'Password reset successfully! You can now log in.');
        setTimeout(() => {
          switchMode('login', true);
          setSuccessMsg('Password reset! Please log in with your new password.');
        }, 1200);
        return;
      }

      // Dynamic route target determination based on active tab state
      const endpointUrl = isSignUpMode 
        ? `${API_BASE_URL}/auth/register` 
        : `${API_BASE_URL}/auth/login`;

      const payload = isSignUpMode
        ? {
            name: formData.name,
            email: formData.email,
            password: formData.password,
            phoneNumber: `+91${formData.rawPhone.replace(/\s+/g, '')}` // Format cleanly before saving to database
          }
        : { email: formData.email.trim().toLowerCase(), password: formData.password };

      // Use the dynamic route variable in the Axios payload execution line
      const { data } = await axios.post(endpointUrl, payload);

      // Store token in localStorage for session persistence
      localStorage.setItem('aarogya_token', data.token);
      localStorage.setItem('aarogya_user', JSON.stringify(data.user));

      if (mode === 'register') {
        setSuccessMsg('Account created! Signing you in…');
      }

      // Brief pause on success message before handing off
      setTimeout(() => {
        onAuthSuccess(data.user, data.token);
      }, mode === 'register' ? 800 : 0);

    } catch (error) {
      console.error("Auth error footprint:", error);
      const errorMsg = error.response?.data?.message || error.response?.data?.error || "Something went wrong. Please try again.";
      setServerError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const isLogin = mode === 'login';

  return (
    <div className="auth-page">
      {/* Background decorative blobs */}
      <div className="auth-blob auth-blob--top" />
      <div className="auth-blob auth-blob--bottom" />

      <div className="auth-scroll-area">
        {/* ── Brand Header ── */}
        <motion.div
          className="auth-brand"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: 'easeOut' }}
        >
          <div className="auth-logo">
            <Heart size={28} strokeWidth={2.5} className="auth-logo-icon" fill="currentColor" />
          </div>
          <h1 className="auth-app-name">Aarogya AI</h1>
          <p className="auth-tagline">Your intelligent health companion</p>
        </motion.div>

        {/* ── Card ── */}
        <motion.div
          className="auth-card"
          initial={{ opacity: 0, y: 24, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: 'easeOut', delay: 0.1 }}
        >
          {/* Tab Switcher (hidden during forgot/reset recovery flow) */}
          {!isForgotMode && !isResetMode ? (
            <div className="auth-tabs" role="tablist">
              {['login', 'register'].map((tab) => (
                <button
                  key={tab}
                  role="tab"
                  aria-selected={mode === tab}
                  onClick={() => switchMode(tab)}
                  className={`auth-tab ${mode === tab ? 'auth-tab--active' : ''}`}
                >
                  {tab === 'login' ? 'Log In' : 'Sign Up'}
                </button>
              ))}
            </div>
          ) : (
            <div className="mb-5 pb-3 border-b border-[#E2EDE7]">
              <h2 className="text-[17px] font-bold text-[#063D28]">
                {isForgotMode ? 'Recover Password' : 'Set New Password'}
              </h2>
              <p className="text-[12px] text-[#6B7280] mt-1">
                {isForgotMode
                  ? 'Enter your registered email to receive a 6-digit recovery code.'
                  : 'Enter the 6-digit recovery code and choose a new password.'}
              </p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="auth-form">
            <AnimatePresence mode="wait">
              <motion.div
                key={mode}
                initial={{ opacity: 0, x: isLogin ? -16 : 16 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: isLogin ? 16 : -16 }}
                transition={{ duration: 0.22, ease: 'easeInOut' }}
                className="auth-fields"
              >
                {/* Name field — Sign Up only */}
                {mode === 'register' && (
                  <AuthInput
                    id="auth-name"
                    label="Full Name"
                    type="text"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="Rahul Kumar"
                    autoComplete="name"
                    error={fieldErrors.name}
                  />
                )}

                {/* Phone number field — Sign Up only */}
                {isSignUpMode && (
                  <div className="flex flex-col text-left mb-3">
                    <label className="text-gray-600 text-[13px] font-medium mb-1 pl-1">Mobile Number</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-4 text-gray-400 text-[15px] font-medium">+91</span>
                      <input 
                        id="auth-phone"
                        type="tel" 
                        placeholder="98765 43210"
                        value={formData.rawPhone}
                        onChange={handleChange}
                        className="border border-[#E2EDE7] rounded-xl pl-14 pr-4 py-3 bg-white w-full text-[15px] tracking-wide focus:outline-none focus:border-[#063D28]"
                        required
                      />
                    </div>
                    <AnimatePresence>
                      {fieldErrors.phoneNumber && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, y: -4 }}
                          className="auth-field-error"
                          style={{ marginTop: '4px' }}
                        >
                          <AlertCircle size={12} /> {fieldErrors.phoneNumber}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>
                )}

                <AuthInput
                  id="auth-email"
                  label="Email Address"
                  type="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="you@example.com"
                  autoComplete="email"
                  error={fieldErrors.email}
                />

                {isResetMode && (
                  <AuthInput
                    id="auth-otp"
                    label="6-Digit Recovery Code"
                    type="text"
                    value={formData.otp}
                    onChange={handleChange}
                    placeholder="Enter 6-digit code"
                    autoComplete="one-time-code"
                    error={fieldErrors.otp}
                  />
                )}

                {!isForgotMode && (
                  <AuthInput
                    id="auth-password"
                    label={isResetMode ? 'New Password' : 'Password'}
                    type={showPassword ? 'text' : 'password'}
                    value={formData.password}
                    onChange={handleChange}
                    placeholder={isLogin ? 'Enter your password' : 'Min. 6 characters'}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    error={fieldErrors.password}
                    rightSlot={{
                      onClick: () => setShowPassword(v => !v),
                      icon: showPassword
                        ? <EyeOff size={17} className="auth-eye-icon" />
                        : <Eye size={17} className="auth-eye-icon" />,
                    }}
                  />
                )}

                {isResetMode && (
                  <AuthInput
                    id="auth-confirm-password"
                    label="Confirm New Password"
                    type={showPassword ? 'text' : 'password'}
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    placeholder="Re-enter new password"
                    autoComplete="new-password"
                    error={fieldErrors.confirmPassword}
                  />
                )}

                {isLogin && (
                  <div className="flex justify-end -mt-1">
                    <button
                      type="button"
                      onClick={() => switchMode('forgot', true)}
                      className="text-[12.5px] font-semibold text-[#0F6E56] hover:underline bg-transparent border-none cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}
              </motion.div>
            </AnimatePresence>

            {/* Server Error */}
            <AnimatePresence>
              {serverError && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="auth-server-error"
                >
                  <AlertCircle size={15} />
                  <span>{serverError}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Success Message */}
            <AnimatePresence>
              {successMsg && (
                <motion.div
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="auth-success-msg"
                >
                  <CheckCircle2 size={15} />
                  <span>{successMsg}</span>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Submit Button */}
            <motion.button
              type="submit"
              disabled={isLoading}
              className="auth-submit-btn"
              whileTap={{ scale: 0.98 }}
            >
              {isLoading ? (
                <Loader2 size={20} className="auth-spinner" />
              ) : isForgotMode ? (
                'Send Recovery Code'
              ) : isResetMode ? (
                'Reset Password'
              ) : (
                isLogin ? 'Log In to Aarogya' : 'Create My Account'
              )}
            </motion.button>
          </form>

          {/* Footer Switch Prompt */}
          {isForgotMode || isResetMode ? (
            <p className="auth-switch-prompt">
              Remembered your password?{' '}
              <button
                type="button"
                onClick={() => switchMode('login', true)}
                className="auth-switch-link"
              >
                Back to Log In
              </button>
            </p>
          ) : (
            <p className="auth-switch-prompt">
              {isLogin ? "Don't have an account? " : 'Already have an account? '}
              <button
                type="button"
                onClick={() => switchMode(isLogin ? 'register' : 'login')}
                className="auth-switch-link"
              >
                {isLogin ? 'Sign Up' : 'Log In'}
              </button>
            </p>
          )}
        </motion.div>

        {/* Trust Badges */}
        <motion.div
          className="auth-trust"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
        >
          <Shield size={13} className="auth-trust-icon" />
          <span>End-to-end encrypted · HIPAA-aligned data practices</span>
        </motion.div>

        {/* Disclaimer */}
        <p className="auth-disclaimer">
          Aarogya AI is for informational purposes only.<br />
          Always consult a qualified doctor or pharmacist.
        </p>
      </div>

      <style>{`
        /* ── Auth Page Layout ── */
        .auth-page {
          position: fixed;
          inset: 0;
          background: #F7FAF8;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: flex-start;
          overflow: hidden;
          z-index: 200;
        }

        .auth-scroll-area {
          width: 100%;
          max-width: 420px;
          height: 100%;
          overflow-y: auto;
          padding: 40px 20px 40px;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 0;
        }

        /* ── Decorative Background Blobs ── */
        .auth-blob {
          position: absolute;
          border-radius: 50%;
          filter: blur(70px);
          pointer-events: none;
          z-index: 0;
        }
        .auth-blob--top {
          width: 340px;
          height: 340px;
          background: radial-gradient(circle, rgba(29, 158, 117, 0.14) 0%, transparent 70%);
          top: -120px;
          right: -80px;
        }
        .auth-blob--bottom {
          width: 280px;
          height: 280px;
          background: radial-gradient(circle, rgba(6, 61, 40, 0.10) 0%, transparent 70%);
          bottom: -80px;
          left: -60px;
        }

        /* ── Brand Header ── */
        .auth-brand {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
          margin-bottom: 28px;
          position: relative;
          z-index: 1;
        }
        .auth-logo {
          width: 62px;
          height: 62px;
          background: linear-gradient(135deg, #063D28 0%, #0F6E56 100%);
          border-radius: 18px;
          display: flex;
          align-items: center;
          justify-content: center;
          box-shadow: 0 8px 24px rgba(6, 61, 40, 0.28);
          margin-bottom: 4px;
        }
        .auth-logo-icon {
          color: #FFFFFF;
        }
        .auth-app-name {
          font-size: 26px;
          font-weight: 800;
          letter-spacing: -0.5px;
          color: #063D28;
          margin: 0;
        }
        .auth-tagline {
          font-size: 13px;
          color: #6B7280;
          margin: 0;
          font-weight: 400;
        }

        /* ── Card ── */
        .auth-card {
          background: #FFFFFF;
          border: 1px solid #E2EDE7;
          border-radius: 20px;
          padding: 24px 22px 20px;
          width: 100%;
          position: relative;
          z-index: 1;
          box-shadow: 0 4px 24px rgba(6, 61, 40, 0.07), 0 1px 4px rgba(0,0,0,0.04);
        }

        /* ── Tab Switcher ── */
        .auth-tabs {
          display: flex;
          background: #F7FAF8;
          border-radius: 10px;
          padding: 4px;
          margin-bottom: 22px;
          border: 1px solid #E2EDE7;
        }
        .auth-tab {
          flex: 1;
          padding: 9px 0;
          border-radius: 7px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          border: none;
          background: transparent;
          color: #6B7280;
          transition: all 0.2s ease;
        }
        .auth-tab--active {
          background: #063D28;
          color: #FFFFFF;
          box-shadow: 0 2px 8px rgba(6, 61, 40, 0.25);
        }

        /* ── Form ── */
        .auth-form {
          display: flex;
          flex-direction: column;
          gap: 0;
        }
        .auth-fields {
          display: flex;
          flex-direction: column;
          gap: 14px;
          margin-bottom: 16px;
        }

        /* ── Input Field ── */
        .auth-field {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }
        .auth-label {
          font-size: 12.5px;
          font-weight: 600;
          color: #374151;
          letter-spacing: 0.01em;
        }
        .auth-input-wrap {
          position: relative;
        }
        .auth-input {
          width: 100%;
          height: 46px;
          padding: 0 14px;
          background: #F7FAF8;
          border: 1.5px solid #E2EDE7;
          border-radius: 10px;
          font-size: 14.5px;
          color: #18181B;
          outline: none;
          transition: border-color 0.18s ease, box-shadow 0.18s ease;
          box-sizing: border-box;
          font-family: 'Inter', sans-serif;
        }
        .auth-input:focus {
          border-color: #0F6E56;
          background: #FFFFFF;
          box-shadow: 0 0 0 3px rgba(15, 110, 86, 0.10);
        }
        .auth-input--error {
          border-color: #DC2626;
          background: #FEF2F2;
        }
        .auth-input--error:focus {
          box-shadow: 0 0 0 3px rgba(220, 38, 38, 0.10);
        }
        .auth-input-eye {
          position: absolute;
          right: 13px;
          top: 50%;
          transform: translateY(-50%);
          background: none;
          border: none;
          cursor: pointer;
          padding: 2px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .auth-eye-icon {
          color: #9CA3AF;
        }
        .auth-input:has(~ .auth-input-eye) {
          padding-right: 40px;
        }
        /* Fallback for browsers not supporting :has() */
        .auth-input-wrap .auth-input {
          padding-right: 40px;
        }
        .auth-field-error {
          display: flex;
          align-items: center;
          gap: 4px;
          font-size: 11.5px;
          color: #DC2626;
          font-weight: 500;
          margin: 0;
          padding-top: 1px;
        }

        /* ── Server Error / Success ── */
        .auth-server-error,
        .auth-success-msg {
          display: flex;
          align-items: center;
          gap: 7px;
          padding: 10px 13px;
          border-radius: 9px;
          font-size: 13px;
          font-weight: 500;
          margin-bottom: 14px;
        }
        .auth-server-error {
          background: #FEF2F2;
          border: 1px solid #FECACA;
          color: #B91C1C;
        }
        .auth-success-msg {
          background: #F0FDF4;
          border: 1px solid #BBF7D0;
          color: #15803D;
        }

        /* ── Submit Button ── */
        .auth-submit-btn {
          width: 100%;
          height: 50px;
          background: linear-gradient(135deg, #063D28 0%, #0F6E56 100%);
          color: #FFFFFF;
          border: none;
          border-radius: 12px;
          font-size: 15.5px;
          font-weight: 700;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          letter-spacing: 0.01em;
          box-shadow: 0 4px 14px rgba(6, 61, 40, 0.3);
          transition: opacity 0.18s ease, box-shadow 0.18s ease;
          font-family: 'Inter', sans-serif;
          margin-top: 4px;
        }
        .auth-submit-btn:hover:not(:disabled) {
          opacity: 0.92;
          box-shadow: 0 6px 20px rgba(6, 61, 40, 0.38);
        }
        .auth-submit-btn:disabled {
          opacity: 0.65;
          cursor: not-allowed;
        }
        .auth-spinner {
          animation: auth-spin 0.8s linear infinite;
        }
        @keyframes auth-spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        /* ── Switch Prompt ── */
        .auth-switch-prompt {
          text-align: center;
          font-size: 13px;
          color: #6B7280;
          margin: 16px 0 0;
        }
        .auth-switch-link {
          color: #0F6E56;
          font-weight: 700;
          background: none;
          border: none;
          cursor: pointer;
          font-size: 13px;
          font-family: 'Inter', sans-serif;
          text-decoration: underline;
          text-underline-offset: 2px;
        }

        /* ── Trust & Disclaimer ── */
        .auth-trust {
          display: flex;
          align-items: center;
          gap: 5px;
          font-size: 11.5px;
          color: #9CA3AF;
          margin-top: 20px;
          position: relative;
          z-index: 1;
        }
        .auth-trust-icon {
          color: #6B7280;
          flex-shrink: 0;
        }
        .auth-disclaimer {
          font-size: 10.5px;
          color: #B0BAC5;
          text-align: center;
          line-height: 1.5;
          margin-top: 12px;
          padding-bottom: 10px;
          position: relative;
          z-index: 1;
        }

        /* ── Responsive ── */
        @media (max-height: 680px) {
          .auth-scroll-area { padding-top: 24px; }
          .auth-brand { margin-bottom: 18px; }
          .auth-logo { width: 50px; height: 50px; }
          .auth-app-name { font-size: 22px; }
        }
      `}</style>
    </div>
  );
}
