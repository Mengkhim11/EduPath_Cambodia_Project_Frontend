import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resetPassword } from '../services/authClient';
import { extractTokenFromSearch } from '../routes/routeConfig';
import { evaluatePasswordStrength } from '../utils/passwordStrength';

export function ResetPasswordPage() {
  const { resetToken, currentUser, logout, navigateTo, showToast } = useApp();

  const token =
    resetToken ||
    (typeof window !== 'undefined' ? extractTokenFromSearch(window.location.search) : null);

  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState('form');
  const [successMessage, setSuccessMessage] = useState('');

  const passwordStrength = useMemo(
    () => evaluatePasswordStrength(newPassword),
    [newPassword]
  );

  const goToAuthPage = async (targetPage) => {
    if (currentUser) {
      await logout();
    }
    navigateTo(targetPage);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errors = {};

    if (!newPassword) {
      errors.newPassword = 'Please enter a new password.';
    } else if (newPassword.length < 8) {
      errors.newPassword = 'Password must be at least 8 characters.';
    }

    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your new password.';
    } else if (newPassword !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setFormError('');
    setSubmitting(true);

    try {
      const res = await resetPassword({
        token,
        newPassword,
        confirmPassword,
      });
      setNewPassword('');
      setConfirmPassword('');
      setStatus('success');
      setSuccessMessage(res?.message || 'Password reset successfully');
      showToast('Password reset successfully!');
    } catch (err) {
      setFormError(err?.message || 'Unable to reset your password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const lowerError = formError.toLowerCase();
  const isTokenError =
    lowerError.includes('expired') ||
    lowerError.includes('invalid') ||
    lowerError.includes('token');

  return (
    <div className="min-h-screen w-full bg-[#f8fbfe] flex flex-col justify-between p-5 sm:p-8 lg:p-12">
      {/* Top Bar */}
      <div className="max-w-[520px] w-full mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="inline-flex items-center gap-2 text-[13.5px] font-semibold text-[#637b97] hover:text-[#071b38] px-3 py-1.5 rounded-10 hover:bg-white border border-transparent hover:border-[#e2ebf3] transition-all cursor-pointer"
        >
          <ArrowLeft className="size-4" />
          <span>Back to Home</span>
        </button>

        <button
          type="button"
          onClick={() => navigateTo('home')}
          className="cursor-pointer"
        >
          <img
            src="/assets/edupath-logo.png"
            alt="EduPath Cambodia"
            className="h-9 w-auto object-contain"
          />
        </button>
      </div>

      {/* Main Card */}
      <div className="max-w-[520px] w-full mx-auto my-auto py-8">
        <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card p-7 sm:p-10 flex flex-col gap-5">
          {!token && status !== 'success' && (
            <div className="text-center flex flex-col items-center gap-5">
              <div className="size-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                <AlertCircle className="size-8" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                  Reset Token Missing
                </h1>
                <p className="text-[14px] text-[#637b97] mt-2 leading-relaxed max-w-[400px]">
                  This password reset link is incomplete or missing its token. Please open the full
                  link from your email or request a new reset link.
                </p>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => goToAuthPage('forgot-password')}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                >
                  <span>Request New Reset Link</span>
                  <ArrowRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => goToAuthPage('login')}
                  className="py-3 px-5 rounded-12 border border-[#e2ebf3] bg-white hover:bg-[#f8fbfe] text-[#071b38] font-semibold text-[14.5px] transition-all cursor-pointer"
                >
                  Back to Log In
                </button>
              </div>
            </div>
          )}

          {token && status === 'form' && (
            <>
              <div className="text-center flex flex-col items-center gap-3">
                <div className="size-14 rounded-full bg-[#eaf7ff] text-[#006cf9] flex items-center justify-center">
                  <KeyRound className="size-7" />
                </div>
                <div>
                  <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                    Set a New Password
                  </h1>
                  <p className="text-[14px] text-[#637b97] mt-1.5 leading-relaxed max-w-[390px]">
                    Choose a strong new password for your EduPath Cambodia account. Reset links
                    expire after 15 minutes.
                  </p>
                </div>
              </div>

              {formError && (
                <div className="rounded-12 border border-red-200 bg-red-50 px-4 py-3 flex items-start gap-2.5 text-[13.5px] text-red-700">
                  <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-600" />
                  <div className="flex flex-col gap-1">
                    <span className="font-medium leading-snug">{formError}</span>
                    {isTokenError && (
                      <button
                        type="button"
                        onClick={() => goToAuthPage('forgot-password')}
                        className="text-left text-[12.5px] font-semibold text-red-700 underline hover:text-red-800 cursor-pointer"
                      >
                        Request a new password reset link
                      </button>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                  >
                    New Password
                  </label>
                  <div className="relative">
                    <Lock className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reset-new-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (fieldErrors.newPassword) {
                          setFieldErrors({ ...fieldErrors, newPassword: '' });
                        }
                      }}
                      className={`w-full border rounded-10 pl-10 pr-11 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                        fieldErrors.newPassword ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#637b97] hover:text-[#071b38] p-1 cursor-pointer"
                    >
                      {showNewPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {newPassword && (
                    <div className="mt-2 flex flex-col gap-1.5">
                      <div className="flex items-center gap-1.5">
                        {[1, 2, 3, 4].map((level) => (
                          <span
                            key={level}
                            className={`h-1.5 flex-1 rounded-full transition-colors ${
                              passwordStrength.score >= level
                                ? passwordStrength.color
                                : 'bg-slate-200'
                            }`}
                          />
                        ))}
                        <span
                          className={`text-[11.5px] font-semibold ml-1 ${passwordStrength.textColor}`}
                        >
                          {passwordStrength.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11.5px]">
                        {[
                          { ok: passwordStrength.checks.length, label: '8+ chars' },
                          { ok: passwordStrength.checks.mixedCase, label: 'Upper & lower case' },
                          { ok: passwordStrength.checks.number, label: 'Number' },
                        ].map((rule) => (
                          <span
                            key={rule.label}
                            className={`inline-flex items-center gap-1 ${
                              rule.ok ? 'text-emerald-600 font-medium' : 'text-[#637b97]'
                            }`}
                          >
                            <Check className="size-3" />
                            {rule.label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {fieldErrors.newPassword && (
                    <p className="text-[12px] text-red-600 mt-1 font-medium">
                      {fieldErrors.newPassword}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                  >
                    Confirm New Password
                  </label>
                  <div className="relative">
                    <Lock className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="reset-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (fieldErrors.confirmPassword) {
                          setFieldErrors({ ...fieldErrors, confirmPassword: '' });
                        }
                      }}
                      className={`w-full border rounded-10 pl-10 pr-11 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                        fieldErrors.confirmPassword
                          ? 'border-red-400 bg-red-50/30'
                          : 'border-[#e2ebf3]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword((prev) => !prev)}
                      aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#637b97] hover:text-[#071b38] p-1 cursor-pointer"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                  {fieldErrors.confirmPassword && (
                    <p className="text-[12px] text-red-600 mt-1 font-medium">
                      {fieldErrors.confirmPassword}
                    </p>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] active:scale-[0.99] text-white font-semibold text-[15px] shadow-sm transition-all cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      <span>Resetting password...</span>
                    </>
                  ) : (
                    <>
                      <span>Reset Password</span>
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => goToAuthPage('login')}
                  className="inline-flex items-center justify-center gap-1.5 text-[13.5px] font-semibold text-[#637b97] hover:text-[#071b38] pt-1 cursor-pointer"
                >
                  <ArrowLeft className="size-4" />
                  <span>Back to Log In</span>
                </button>
              </form>
            </>
          )}

          {status === 'success' && (
            <div className="text-center flex flex-col items-center gap-5">
              <div className="size-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="size-8" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                  Password Reset!
                </h1>
                <p className="text-[14.5px] font-medium text-emerald-700 mt-2">
                  {successMessage}
                </p>
                <p className="text-[14px] text-[#637b97] mt-2 leading-relaxed max-w-[400px]">
                  Your password has been updated. You can now log in to your EduPath Cambodia
                  account using your new password.
                </p>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => goToAuthPage('login')}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                >
                  <span>Continue to Log In</span>
                  <ArrowRight className="size-4" />
                </button>

                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="py-3 px-5 rounded-12 border border-[#e2ebf3] bg-white hover:bg-[#f8fbfe] text-[#071b38] font-semibold text-[14.5px] transition-all cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </div>
          )}

          <div className="w-full pt-4 mt-1 border-t border-[#e2ebf3] flex items-center justify-center gap-2 text-[12px] text-[#637b97]">
            <ShieldCheck className="size-4 text-[#00a3b3] shrink-0" />
            <span>EduPath Cambodia Password Recovery</span>
          </div>
        </div>
      </div>

      {/* Footer Micro-copy */}
      <p className="max-w-[520px] w-full mx-auto text-center text-[12px] text-[#637b97]">
        © 2026 EduPath Cambodia · Student Admission & Career Portal
      </p>
    </div>
  );
}
