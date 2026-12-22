import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Spinner } from '../components/Loading';
import { verifyEmailToken } from '../services/authClient';
import { extractTokenFromSearch } from '../routes/routeConfig';

export function VerifyEmailPage() {
  const { verifyToken, currentUser, navigateTo } = useApp();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');
  const [canRetry, setCanRetry] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const token =
    verifyToken ||
    (typeof window !== 'undefined' ? extractTokenFromSearch(window.location.search) : null);

  useEffect(() => {
    let active = true;

    if (!token) {
      setStatus('missing');
      setMessage('No verification token was found in this URL.');
      setCanRetry(false);
      return;
    }

    setStatus('loading');
    setMessage('');
    setCanRetry(false);

    verifyEmailToken(token, { force: retryCount > 0 })
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res?.message || 'Email verified successfully.');
      })
      .catch((error) => {
        if (!active) return;
        setStatus('error');
        setMessage(error?.message || 'Unable to verify your email address.');
        setCanRetry(Boolean(error?.isNetworkError || (error?.status && error.status >= 500)));
      });

    return () => {
      active = false;
    };
  }, [token, retryCount]);

  const lowerMsg = message.toLowerCase();
  const errorHeading = lowerMsg.includes('expired')
    ? 'Verification Link Expired'
    : lowerMsg.includes('invalid')
      ? 'Verification Link Invalid'
      : 'Email Verification Failed';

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

      {/* Main Verification Card */}
      <div className="max-w-[520px] w-full mx-auto my-auto py-8">
        <div className="bg-white rounded-20 border border-[#e2ebf3] shadow-card p-7 sm:p-10 text-center flex flex-col items-center gap-5">
          {status === 'loading' && (
            <>
              <div className="size-16 rounded-full bg-[#eaf7ff] text-[#006cf9] flex items-center justify-center">
                <Spinner className="size-8" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                  <span role="status">Verifying your email…</span>
                </h1>
                <p className="text-[14.5px] text-[#637b97] mt-2 leading-relaxed max-w-[380px]">
                  Please wait a moment while we confirm your verification link and activate your
                  EduPath Cambodia account.
                </p>
              </div>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="size-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="size-8" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                  Email Verified!
                </h1>
                <p className="text-[14.5px] font-medium text-emerald-700 mt-2">{message}</p>
                <p className="text-[14px] text-[#637b97] mt-2 leading-relaxed max-w-[400px]">
                  Your EduPath Cambodia student account is now active. You can sign in to save
                  universities, explore scholarships, and access AI Career Guidance.
                </p>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => navigateTo('home')}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                  >
                    <span>Explore EduPath</span>
                    <ArrowRight className="size-4" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateTo('login')}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                  >
                    <span>Continue to Log In</span>
                    <ArrowRight className="size-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigateTo('home')}
                  className="py-3 px-5 rounded-12 border border-[#e2ebf3] bg-white hover:bg-[#f8fbfe] text-[#071b38] font-semibold text-[14.5px] transition-all cursor-pointer"
                >
                  Back to Home
                </button>
              </div>
            </>
          )}

          {status === 'missing' && (
            <>
              <div className="size-16 rounded-full bg-[#eaf7ff] text-[#006cf9] flex items-center justify-center">
                <MailCheck className="size-8" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                  Verification Token Missing
                </h1>
                <p className="text-[14px] text-[#637b97] mt-2 leading-relaxed max-w-[400px]">
                  Please open the complete verification link sent to your email inbox so we can
                  activate your account.
                </p>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => navigateTo('login')}
                  className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                >
                  <span>Go to Log In</span>
                  <ArrowRight className="size-4" />
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('signup')}
                  className="py-3 px-5 rounded-12 border border-[#e2ebf3] bg-white hover:bg-[#f8fbfe] text-[#071b38] font-semibold text-[14.5px] transition-all cursor-pointer"
                >
                  Create Account
                </button>
              </div>
            </>
          )}

          {status === 'error' && (
            <>
              <div className="size-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                <AlertCircle className="size-8" />
              </div>
              <div>
                <h1 className="text-[24px] font-bold text-[#071b38] tracking-tight">
                  {errorHeading}
                </h1>
                <p className="text-[14px] font-medium text-red-600 mt-2">{message}</p>
                <p className="text-[13.5px] text-[#637b97] mt-2 leading-relaxed max-w-[400px]">
                  Verification links expire after 24 hours and can only be used once. If you already
                  verified your email, try logging in below.
                </p>
              </div>

              <div className="w-full flex flex-col sm:flex-row gap-3 pt-2">
                {canRetry ? (
                  <button
                    type="button"
                    onClick={() => setRetryCount((c) => c + 1)}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                  >
                    <RefreshCw className="size-4" />
                    <span>Try Again</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigateTo('login')}
                    className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] shadow-sm transition-all cursor-pointer"
                  >
                    <span>Go to Log In</span>
                    <ArrowRight className="size-4" />
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => navigateTo('signup')}
                  className="py-3 px-5 rounded-12 border border-[#e2ebf3] bg-white hover:bg-[#f8fbfe] text-[#071b38] font-semibold text-[14.5px] transition-all cursor-pointer"
                >
                  Sign Up Again
                </button>
              </div>
            </>
          )}

          <div className="w-full pt-4 mt-1 border-t border-[#e2ebf3] flex items-center justify-center gap-2 text-[12px] text-[#637b97]">
            <ShieldCheck className="size-4 text-[#00a3b3] shrink-0" />
            <span>EduPath Cambodia Account Verification</span>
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
