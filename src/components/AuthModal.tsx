import React, { useState } from 'react';
import { Phone, Mail, X, ArrowLeft } from 'lucide-react';
import type { ConfirmationResult } from 'firebase/auth';
import { AdminAuthError, useStore } from '../context/StoreContext.tsx';
import { extractIndianDigits, isValidIndianMobile, toIndianE164 } from '../utils/phone.ts';

function formatFriendlyAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'auth/operation-not-allowed' || code === 'auth/configuration-not-found') {
    return 'This sign-in method is not enabled yet in Firebase Console. Please try Google Sign-In or contact the kitchen.';
  }
  if (code === 'auth/invalid-phone-number') {
    return 'Enter a valid 10-digit Indian mobile number.';
  }
  if (code === 'auth/invalid-verification-code') {
    return 'Incorrect OTP code. Please check the SMS and try again.';
  }
  if (code === 'auth/code-expired') {
    return 'This OTP has expired. Please request a new code.';
  }
  if (code === 'auth/too-many-requests') {
    return 'Too many attempts. Please wait a few minutes and try again.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Switch to Sign In.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid sign-in credentials.';
  }
  if (code === 'auth/weak-password') {
    return 'Choose a password of at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign-in popup was closed before completing.';
  }
  if (code === 'auth/captcha-check-failed' || code === 'auth/invalid-app-credential') {
    return 'Phone verification could not complete on this domain. Please use Google or Email sign-in.';
  }
  return err instanceof Error ? err.message : 'Unable to complete sign-in. Please try again.';
}

export const AuthModal: React.FC = () => {
  const {
    settings,
    authModalOpen,
    authModalReason,
    closeAuthModal,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    sendPhoneOtp,
    confirmPhoneOtp,
    loginAdmin,
    setupFirstAdmin,
  } = useStore();

  const [tab, setTab] = useState<'phone' | 'email'>('phone');
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');

  // Phone OTP state
  const [phoneDigits, setPhoneDigits] = useState('');
  const [phoneName, setPhoneName] = useState('');
  const [otpSent, setOtpSent] = useState<ConfirmationResult | null>(null);
  const [otpCode, setOtpCode] = useState('');

  // Email / ID state
  const [nameInput, setNameInput] = useState('');
  const [identityInput, setIdentityInput] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPassInput, setConfirmPassInput] = useState('');
  const [setupRequiredMode, setSetupRequiredMode] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const resetLocalState = () => {
    setError(null);
    setOtpSent(null);
    setOtpCode('');
    setPasswordInput('');
    setConfirmPassInput('');
    setSetupRequiredMode(false);
  };

  const handleClose = () => {
    resetLocalState();
    closeAuthModal();
  };

  const handleGoogle = async () => {
    setError(null);
    setLoading(true);
    try {
      await signInWithGoogle();
      resetLocalState();
    } catch (err) {
      setError(formatFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const digits = extractIndianDigits(phoneDigits);
    if (!isValidIndianMobile(digits)) {
      setError('Enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    setLoading(true);
    try {
      const confirmation = await sendPhoneOtp(toIndianE164(digits), 'ruchira-recaptcha-container');
      setOtpSent(confirmation);
    } catch (err) {
      setError(formatFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpSent) return;
    setError(null);
    const clean = otpCode.replace(/\D/g, '');
    if (clean.length < 4) {
      setError('Enter the OTP code sent to your phone.');
      return;
    }
    setLoading(true);
    try {
      await confirmPhoneOtp(otpSent, clean, phoneName.trim() || undefined);
      resetLocalState();
      setPhoneDigits('');
      setPhoneName('');
    } catch (err) {
      setError(formatFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleEmailOrIdSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanIdentity = identityInput.trim();
    if (!cleanIdentity || !passwordInput) {
      setError('Enter your email or ID and password.');
      return;
    }

    // Inline first-time setup continuation when server responded with HTTP 428 SETUP_REQUIRED
    if (setupRequiredMode) {
      if (passwordInput.length < 8) {
        setError('Choose a strong password of at least 8 characters.');
        return;
      }
      if (passwordInput !== confirmPassInput) {
        setError('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        await setupFirstAdmin(cleanIdentity, 'Kitchen Owner', passwordInput);
        resetLocalState();
        setIdentityInput('');
      } catch (err) {
        setError(formatFriendlyAuthError(err));
      } finally {
        setLoading(false);
      }
      return;
    }

    setLoading(true);
    try {
      // Silently verify non-email sign-in IDs server-side; no separate portal link appears on the site.
      if (emailMode === 'signin' && !cleanIdentity.includes('@')) {
        await loginAdmin(cleanIdentity, passwordInput);
        resetLocalState();
        setIdentityInput('');
        return;
      }

      if (emailMode === 'signup') {
        if (!cleanIdentity.includes('@')) {
          setError('Please enter a valid email address to create an account.');
          return;
        }
        await signUpWithEmail(nameInput.trim(), cleanIdentity, passwordInput);
      } else {
        await signInWithEmail(cleanIdentity, passwordInput);
      }
      resetLocalState();
      setIdentityInput('');
      setNameInput('');
    } catch (err) {
      if (err instanceof AdminAuthError && err.code === 'SETUP_REQUIRED') {
        setSetupRequiredMode(true);
        setConfirmPassInput('');
        setError('Set and confirm a password (8+ characters) to finish first-time setup.');
        return;
      }
      setError(formatFriendlyAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={handleClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sign in or create account"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-[#FAF9F6] text-[#1C1917] rounded-2xl border border-[#E7E5E0] shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 pt-5 pb-4 bg-white border-b border-[#E7E5E0] flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-[#C2410C]">{settings.brandName}</p>
            <h2 className="mt-0.5 font-display text-xl font-bold tracking-tight text-[#1C1917]">
              {tab === 'phone'
                ? 'Continue with Phone'
                : emailMode === 'signup'
                  ? 'Create Your Account'
                  : 'Sign In'}
            </h2>
            {authModalReason && (
              <p className="mt-1 text-xs text-[#57534E] leading-relaxed">{authModalReason}</p>
            )}
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close sign in dialog"
            className="w-8 h-8 rounded-lg hover:bg-[#F2F0EC] flex items-center justify-center text-[#57534E] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Primary Google Button */}
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleGoogle()}
            className="w-full h-11 rounded-xl bg-white border border-[#D6D3CD] hover:bg-[#F2F0EC] text-[#1C1917] text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            <span>Continue with Google</span>
          </button>

          <div className="flex items-center gap-3 text-[11px] text-[#78716C]">
            <div className="flex-1 h-px bg-[#E7E5E0]" />
            <span>OR</span>
            <div className="flex-1 h-px bg-[#E7E5E0]" />
          </div>

          {/* Method Switcher: Phone vs Email / ID */}
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#F2F0EC] rounded-xl">
            <button
              type="button"
              onClick={() => {
                setTab('phone');
                resetLocalState();
              }}
              className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'phone' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Phone className="w-3.5 h-3.5" />
              Phone (+91)
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('email');
                resetLocalState();
              }}
              className={`h-9 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'email' ? 'bg-white text-[#1C1917] shadow-sm' : 'text-[#57534E] hover:text-[#1C1917]'
              }`}
            >
              <Mail className="w-3.5 h-3.5" />
              Email / ID
            </button>
          </div>

          {/* Phone OTP Form */}
          {tab === 'phone' && (
            <>
              {!otpSent ? (
                <form onSubmit={(e) => void handleSendOtp(e)} className="space-y-3.5">
                  <div>
                    <label htmlFor="auth-phone-name" className="block text-xs font-medium text-[#44403C] mb-1">
                      Your Name (for new account)
                    </label>
                    <input
                      id="auth-phone-name"
                      type="text"
                      value={phoneName}
                      onChange={(e) => setPhoneName(e.target.value)}
                      placeholder="Full name"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#D6D3CD] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-phone" className="block text-xs font-medium text-[#44403C] mb-1">
                      Mobile Number
                    </label>
                    <div className="flex">
                      <span className="inline-flex items-center px-3 rounded-l-xl border border-r-0 border-[#D6D3CD] bg-[#F2F0EC] font-mono text-sm text-[#44403C]">
                        +91
                      </span>
                      <input
                        id="auth-phone"
                        type="tel"
                        inputMode="numeric"
                        maxLength={10}
                        required
                        value={phoneDigits}
                        onChange={(e) => setPhoneDigits(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="98XXXXXXXX"
                        className="flex-1 h-11 px-3.5 rounded-r-xl border border-[#D6D3CD] bg-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                      />
                    </div>
                  </div>

                  {error && (
                    <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? 'Sending OTP…' : 'Send OTP'}
                  </button>
                </form>
              ) : (
                <form onSubmit={(e) => void handleVerifyOtp(e)} className="space-y-3.5">
                  <button
                    type="button"
                    onClick={() => {
                      setOtpSent(null);
                      setOtpCode('');
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#57534E] hover:text-[#1C1917] cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Change +91 {phoneDigits}
                  </button>
                  <div>
                    <label htmlFor="auth-otp" className="block text-xs font-medium text-[#44403C] mb-1">
                      Enter 6-Digit OTP
                    </label>
                    <input
                      id="auth-otp"
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="••••••"
                      className="w-full h-11 px-3.5 rounded-xl border border-[#D6D3CD] bg-white font-mono text-base tracking-[0.35em] text-center focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                    />
                  </div>

                  {error && (
                    <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full h-11 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    {loading ? 'Verifying…' : 'Verify & Continue'}
                  </button>
                </form>
              )}
            </>
          )}

          {/* Email / ID Form */}
          {tab === 'email' && (
            <form onSubmit={(e) => void handleEmailOrIdSubmit(e)} className="space-y-3.5">
              {!setupRequiredMode && (
                <div className="flex items-center justify-end text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setEmailMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                      setError(null);
                    }}
                    className="font-medium text-[#C2410C] hover:underline cursor-pointer"
                  >
                    {emailMode === 'signin' ? 'New here? Create account' : 'Already have an account? Sign in'}
                  </button>
                </div>
              )}

              {emailMode === 'signup' && !setupRequiredMode && (
                <div>
                  <label htmlFor="auth-name" className="block text-xs font-medium text-[#44403C] mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    placeholder="Your name"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D6D3CD] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-identity" className="block text-xs font-medium text-[#44403C] mb-1">
                  {emailMode === 'signup' ? 'Email Address' : 'Email or ID'}
                </label>
                <input
                  id="auth-identity"
                  type="text"
                  required
                  autoComplete="username"
                  disabled={setupRequiredMode}
                  value={identityInput}
                  onChange={(e) => setIdentityInput(e.target.value)}
                  placeholder={emailMode === 'signup' ? 'you@example.com' : 'you@example.com'}
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D6D3CD] bg-white text-sm disabled:bg-[#F2F0EC] focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-xs font-medium text-[#44403C] mb-1">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  autoComplete={emailMode === 'signup' || setupRequiredMode ? 'new-password' : 'current-password'}
                  value={passwordInput}
                  onChange={(e) => setPasswordInput(e.target.value)}
                  placeholder="••••••••"
                  className="w-full h-11 px-3.5 rounded-xl border border-[#D6D3CD] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                />
              </div>

              {setupRequiredMode && (
                <div>
                  <label htmlFor="auth-password-confirm" className="block text-xs font-medium text-[#44403C] mb-1">
                    Confirm Password
                  </label>
                  <input
                    id="auth-password-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirmPassInput}
                    onChange={(e) => setConfirmPassInput(e.target.value)}
                    placeholder="Re-enter password"
                    className="w-full h-11 px-3.5 rounded-xl border border-[#D6D3CD] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C2410C]/25 focus:border-[#C2410C]"
                  />
                </div>
              )}

              {error && (
                <p role="alert" className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-xl bg-[#C2410C] hover:bg-[#9A3412] text-white text-sm font-semibold transition-colors disabled:opacity-60 cursor-pointer"
              >
                {loading
                  ? 'Please wait…'
                  : setupRequiredMode
                    ? 'Confirm & Sign In'
                    : emailMode === 'signup'
                      ? 'Create Account'
                      : 'Sign In'}
              </button>
            </form>
          )}
        </div>

        {/* Invisible reCAPTCHA mount for Firebase Phone Auth */}
        <div id="ruchira-recaptcha-container" />
      </div>
    </div>
  );
};
