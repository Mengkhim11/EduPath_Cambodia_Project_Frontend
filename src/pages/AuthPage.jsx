import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  GraduationCap,
  Loader2,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { GmailOAuthButton } from '../components/GmailOAuthButton';
import {
  loginWithEmail,
  registerWithEmail,
  requestPasswordReset,
} from '../services/authClient';

function evaluatePasswordStrength(password) {
  const checks = {
    length: password.length >= 8,
    mixedCase: /[a-z]/.test(password) && /[A-Z]/.test(password),
    number: /\d/.test(password),
    special: /[^A-Za-z0-9]/.test(password),
  };
  const score = Object.values(checks).filter(Boolean).length;

  let label = 'Too short';
  let color = 'bg-slate-200';
  let textColor = 'text-[#637b97]';

  if (password.length > 0) {
    if (score <= 1) {
      label = 'Weak';
      color = 'bg-red-500';
      textColor = 'text-red-600';
    } else if (score === 2) {
      label = 'Fair';
      color = 'bg-amber-500';
      textColor = 'text-amber-600';
    } else if (score === 3) {
      label = 'Good';
      color = 'bg-[#00a3b3]';
      textColor = 'text-[#008a99]';
    } else {
      label = 'Strong';
      color = 'bg-emerald-500';
      textColor = 'text-emerald-600';
    }
  }

  return { checks, score, label, color, textColor };
}

export function AuthPage() {
  const {
    currentPage,
    navigateTo,
    completeAuthLogin,
    authRedirectNotice,
    showToast,
  } = useApp();

  const mode =
    currentPage === 'signup'
      ? 'signup'
      : currentPage === 'forgot-password'
        ? 'forgot'
        : 'login';

  const [loginData, setLoginData] = useState({
    email: '',
    password: '',
    rememberMe: true,
  });

  const [signupData, setSignupData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    acceptTerms: false,
  });

  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotSent, setForgotSent] = useState(false);
  const [signupSuccessEmail, setSignupSuccessEmail] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formBanner, setFormBanner] = useState(null);

  useEffect(() => {
    setFieldErrors({});
    setFormBanner(null);
    setShowPassword(false);
    setShowConfirmPassword(false);
    if (mode !== 'forgot') {
      setForgotSent(false);
    }
    if (mode !== 'signup') {
      setSignupSuccessEmail('');
    }
  }, [mode]);

  const passwordStrength = useMemo(
    () => evaluatePasswordStrength(signupData.password),
    [signupData.password]
  );

  const switchMode = (target) => {
    navigateTo(target);
  };

  const handleOAuthSuccess = (authResponse) => {
    const user = authResponse?.user || {
      name: 'Google Student',
      email: '',
      role: 'student',
    };
    completeAuthLogin(
      { ...user, provider: 'google' },
      authResponse?.accessToken || null,
      `Welcome, ${user.name}!`
    );
  };

  const handleOAuthError = (message) => {
    setFormBanner({
      type: 'error',
      message: message || 'Google Sign-In failed. Please try again.',
    });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    const emailTrimmed = loginData.email.trim();

    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!loginData.password) {
      errors.password = 'Please enter your password.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setFormBanner(null);
    setSubmitting(true);

    try {
      const res = await loginWithEmail({
        email: emailTrimmed,
        password: loginData.password,
      });
      completeAuthLogin(
        { ...(res?.user || { email: emailTrimmed, name: emailTrimmed.split('@')[0] }), provider: 'email' },
        res?.accessToken || null,
        `Welcome back, ${res?.user?.name || 'Student'}!`
      );
    } catch (err) {
      setFormBanner({
        type: 'error',
        message: err.message || 'Unable to log in. Please check your credentials.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e) => {
    e.preventDefault();
    const errors = {};
    const nameTrimmed = signupData.name.trim();
    const emailTrimmed = signupData.email.trim();
    const phoneTrimmed = signupData.phone.trim();

    if (nameTrimmed.length < 2) {
      errors.name = 'Please enter your full name.';
    }
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      errors.email = 'Please enter a valid email address.';
    }
    if (!phoneTrimmed || phoneTrimmed.length < 8) {
      errors.phone = 'Please enter a valid phone number (at least 8 digits).';
    }
    if (signupData.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (signupData.password !== signupData.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!signupData.acceptTerms) {
      errors.acceptTerms = 'Please accept the Terms of Service and Privacy Policy.';
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setFieldErrors({});
    setFormBanner(null);
    setSubmitting(true);

    try {
      const res = await registerWithEmail({
        name: nameTrimmed,
        email: emailTrimmed,
        phone: phoneTrimmed,
        password: signupData.password,
      });
      setSignupSuccessEmail(emailTrimmed);
      setFormBanner({
        type: 'success',
        message:
          res?.user?.message ||
          res?.message ||
          'Account created! Please check your email to verify your account before logging in.',
      });
      showToast('Account created successfully!');
    } catch (err) {
      setFormBanner({
        type: 'error',
        message: err.message || 'Could not create account. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    const emailTrimmed = forgotEmail.trim();
    if (!emailTrimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrimmed)) {
      setFieldErrors({ forgotEmail: 'Please enter a valid email address.' });
      return;
    }

    setFieldErrors({});
    setFormBanner(null);
    setSubmitting(true);

    try {
      const res = await requestPasswordReset({ email: emailTrimmed });
      setForgotSent(true);
      setFormBanner({
        type: 'success',
        message:
          res?.message ||
          'If your email is registered, you will receive a password reset link shortly.',
      });
    } catch (err) {
      setFormBanner({
        type: 'error',
        message: err.message || 'Unable to process password reset request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const leftHeadline =
    mode === 'signup'
      ? 'Start your university & scholarship journey today.'
      : mode === 'forgot'
        ? 'Recover access to your student portal.'
        : 'Welcome back to your future pathway.';

  const leftSubtitle =
    mode === 'signup'
      ? 'Create a free student account to save universities, track scholarship deadlines, and chat with our bilingual AI guidance counselor.'
      : mode === 'forgot'
        ? 'Enter your registered email address and we will send secure instructions to reset your EduPath password.'
        : 'Sign in with Gmail or your email account to access your saved shortlist, event registrations, and AI major recommendations.';

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-[#f8fbfe]">
      {/* Left Brand Showcase Column */}
      <aside className="hidden lg:flex lg:w-[46%] xl:w-[44%] relative overflow-hidden bg-gradient-to-br from-[#071b38] via-[#0d2b46] to-[#0055c4] text-white p-10 xl:p-14 flex-col justify-between">
        {/* Subtle decorative skyline & glows */}
        <img
          src="/assets/cambodia-skyline.png"
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-cover opacity-10 mix-blend-luminosity pointer-events-none"
        />
        <div className="absolute -top-28 -left-24 size-80 rounded-full bg-[#006cf9]/25 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-20 size-96 rounded-full bg-[#00a3b3]/20 blur-3xl pointer-events-none" />

        {/* Top Logo & Badge */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-3 cursor-pointer text-left group"
          >
            <img
              src="/assets/edupath-footer-logo.png"
              alt="EduPath Cambodia"
              className="h-11 w-auto object-contain brightness-110 group-hover:opacity-90 transition-opacity"
            />
          </button>
          <span className="px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[12px] font-semibold text-cyan-200 backdrop-blur-sm">
            Student Portal
          </span>
        </div>

        {/* Center Hero Copy & Feature Highlights */}
        <div className="relative z-10 flex flex-col gap-8 my-auto py-10">
          <div className="flex flex-col gap-4">
            <h1 className="text-[34px] xl:text-[40px] font-extrabold leading-[1.15] tracking-tight text-white">
              {leftHeadline}
            </h1>
            <p className="text-[15px] leading-[24px] text-[#c2d1e0] max-w-[460px]">
              {leftSubtitle}
            </p>
          </div>

          <div className="flex flex-col gap-3.5 max-w-[460px]">
            {[
              {
                icon: GraduationCap,
                title: '14+ Cambodian Universities & 150+ Majors',
                desc: 'Compare tuition fees, locations, and degree requirements side by side.',
                accent: 'bg-[#006cf9]/25 text-blue-200',
              },
              {
                icon: Award,
                title: 'Scholarships & Open House Events',
                desc: 'Save deadlines and bookmark upcoming university seminars.',
                accent: 'bg-[#00a3b3]/25 text-cyan-200',
              },
              {
                icon: Sparkles,
                title: 'Bilingual AI Career Guidance',
                desc: 'Personalized major guidance in both English and Khmer.',
                accent: 'bg-amber-400/20 text-amber-200',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-start gap-3.5 p-4 rounded-14 bg-white/[0.06] border border-white/10 backdrop-blur-sm"
                >
                  <div
                    className={`size-10 rounded-10 flex items-center justify-center shrink-0 ${item.accent}`}
                  >
                    <Icon className="size-5" />
                  </div>
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-white leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-[13px] text-[#c2d1e0] leading-snug mt-0.5">{item.desc}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Campus Highlight Card */}
        <div className="relative z-10 flex items-center gap-3.5 p-3.5 rounded-14 bg-white/10 border border-white/15 backdrop-blur-md">
          <img
            src="/assets/rupp-campus.png"
            alt="Cambodia University Campus"
            className="size-12 rounded-10 object-cover shrink-0 border border-white/20"
          />
          <div className="flex-1 min-w-0">
            <p className="text-[13px] font-semibold text-white truncate">
              Trusted across 25 provinces in Cambodia
            </p>
            <div className="flex items-center gap-1.5 text-[12px] text-cyan-200 mt-0.5">
              <ShieldCheck className="size-3.5 shrink-0" />
              <span>Secured with Google OAuth 2.0 & JWT Authentication</span>
            </div>
          </div>
        </div>
      </aside>

      {/* Right Auth Form Column */}
      <div className="flex-1 flex flex-col justify-between p-5 sm:p-8 lg:p-12 overflow-y-auto">
        {/* Top Navigation Bar */}
        <div className="max-w-[460px] w-full mx-auto flex items-center justify-between gap-4 pb-6">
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
            className="lg:hidden cursor-pointer"
          >
            <img
              src="/assets/edupath-logo.png"
              alt="EduPath Cambodia"
              className="h-9 w-auto object-contain"
            />
          </button>
        </div>

        {/* Auth Card */}
        <div className="max-w-[460px] w-full mx-auto my-auto bg-white rounded-20 border border-[#e2ebf3] shadow-card p-6 sm:p-8">
          {/* Segmented Mode Tabs */}
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 rounded-12 bg-[#f1f6fb] border border-[#e2ebf3] mb-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`py-2.5 rounded-10 text-[14px] font-semibold transition-all cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-[#071b38] shadow-sm'
                    : 'text-[#637b97] hover:text-[#071b38]'
                }`}
              >
                Log In
              </button>
              <button
                type="button"
                onClick={() => switchMode('signup')}
                className={`py-2.5 rounded-10 text-[14px] font-semibold transition-all cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white text-[#071b38] shadow-sm'
                    : 'text-[#637b97] hover:text-[#071b38]'
                }`}
              >
                Sign Up
              </button>
            </div>
          )}

          {/* Header Copy */}
          <div className="mb-6">
            <h2 className="text-[24px] sm:text-[26px] font-bold text-[#071b38] tracking-tight leading-tight">
              {mode === 'login'
                ? 'Sign in to EduPath'
                : mode === 'signup'
                  ? 'Create your free account'
                  : 'Reset your password'}
            </h2>
            <p className="text-[14px] text-[#637b97] mt-1.5">
              {mode === 'login'
                ? 'Continue with your Gmail account or email credentials.'
                : mode === 'signup'
                  ? 'Join EduPath Cambodia in seconds with Gmail or email.'
                  : 'We will send a password reset link to your email.'}
            </p>
          </div>

          {/* Inline Status Banner */}
          {(formBanner || authRedirectNotice) && (
            <div
              role="alert"
              className={`mb-5 p-3.5 rounded-12 border flex items-start gap-2.5 text-[13.5px] leading-snug ${
                formBanner?.type === 'success'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : !formBanner || formBanner.type === 'info'
                    ? 'bg-[#eaf7ff] border-blue-200 text-[#071b38]'
                    : 'bg-red-50 border-red-200 text-red-700'
              }`}
            >
              {formBanner?.type === 'success' ? (
                <CheckCircle2 className="size-4 text-emerald-600 shrink-0 mt-0.5" />
              ) : !formBanner || formBanner.type === 'info' ? (
                <ShieldCheck className="size-4 text-[#006cf9] shrink-0 mt-0.5" />
              ) : (
                <AlertCircle className="size-4 shrink-0 mt-0.5" />
              )}
              <span>{formBanner?.message || authRedirectNotice}</span>
            </div>
          )}

          {/* Gmail OAuth Button (shown on Login & Sign Up) */}
          {mode !== 'forgot' && !signupSuccessEmail && (
            <>
              <GmailOAuthButton
                mode={mode}
                onOAuthSuccess={handleOAuthSuccess}
                onOAuthError={handleOAuthError}
                disabled={submitting}
              />

              <div className="relative flex items-center my-5">
                <div className="flex-grow border-t border-[#e2ebf3]" />
                <span className="px-3 text-[12px] font-semibold uppercase tracking-wider text-[#637b97]">
                  or continue with email
                </span>
                <div className="flex-grow border-t border-[#e2ebf3]" />
              </div>
            </>
          )}

          {/* ===================== LOGIN FORM ===================== */}
          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    placeholder="student@gmail.com"
                    value={loginData.email}
                    onChange={(e) => {
                      setLoginData({ ...loginData, email: e.target.value });
                      if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                    }}
                    className={`w-full border rounded-10 pl-10 pr-3.5 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] transition-all ${
                      fieldErrors.email ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3] bg-white'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-[12px] text-red-600 mt-1 font-medium">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-[13px] font-semibold text-[#071b38]"
                  >
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot-password')}
                    className="text-[12.5px] font-semibold text-[#006cf9] hover:text-[#005ad4] cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={loginData.password}
                    onChange={(e) => {
                      setLoginData({ ...loginData, password: e.target.value });
                      if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                    }}
                    className={`w-full border rounded-10 pl-10 pr-11 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] transition-all ${
                      fieldErrors.password
                        ? 'border-red-400 bg-red-50/30'
                        : 'border-[#e2ebf3] bg-white'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#637b97] hover:text-[#071b38] p-1 cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="text-[12px] text-red-600 mt-1 font-medium">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              <label className="inline-flex items-center gap-2.5 text-[13px] text-[#637b97] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={loginData.rememberMe}
                  onChange={(e) => setLoginData({ ...loginData, rememberMe: e.target.checked })}
                  className="size-4 rounded border-[#cbd5e1] text-[#006cf9] focus:ring-[#006cf9]"
                />
                <span>Keep me signed in on this device</span>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="w-full mt-1 inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] active:scale-[0.99] text-white font-semibold text-[15px] shadow-sm transition-all cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  <>
                    <span>Log In to EduPath</span>
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>

              <p className="text-center text-[13.5px] text-[#637b97] pt-2">
                New to EduPath Cambodia?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('signup')}
                  className="font-semibold text-[#006cf9] hover:text-[#005ad4] cursor-pointer"
                >
                  Create a free account
                </button>
              </p>
            </form>
          )}

          {/* ===================== SIGNUP FORM ===================== */}
          {mode === 'signup' &&
            (signupSuccessEmail ? (
              <div className="flex flex-col items-center text-center gap-4 py-4">
                <div className="size-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <Mail className="size-7" />
                </div>
                <div>
                  <h3 className="text-[19px] font-bold text-[#071b38]">Verify your email</h3>
                  <p className="text-[13.5px] text-[#637b97] mt-1.5 leading-relaxed">
                    We sent an activation link to{' '}
                    <span className="font-semibold text-[#071b38]">{signupSuccessEmail}</span>.
                    Verify your email, then log in to access your profile and saved shortlist.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setLoginData((prev) => ({ ...prev, email: signupSuccessEmail }));
                    switchMode('login');
                  }}
                  className="w-full py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[14.5px] cursor-pointer"
                >
                  Continue to Log In
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignupSubmit} noValidate className="flex flex-col gap-3.5">
                <div>
                  <label
                    htmlFor="signup-name"
                    className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                  >
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g. Sok Daro"
                      value={signupData.name}
                      onChange={(e) => {
                        setSignupData({ ...signupData, name: e.target.value });
                        if (fieldErrors.name) setFieldErrors({ ...fieldErrors, name: '' });
                      }}
                      className={`w-full border rounded-10 pl-10 pr-3.5 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                        fieldErrors.name ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3]'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-[12px] text-red-600 mt-1 font-medium">{fieldErrors.name}</p>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="signup-email"
                      className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                    >
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        placeholder="daro@gmail.com"
                        value={signupData.email}
                        onChange={(e) => {
                          setSignupData({ ...signupData, email: e.target.value });
                          if (fieldErrors.email) setFieldErrors({ ...fieldErrors, email: '' });
                        }}
                        className={`w-full border rounded-10 pl-10 pr-3 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                          fieldErrors.email ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3]'
                        }`}
                      />
                    </div>
                    {fieldErrors.email && (
                      <p className="text-[12px] text-red-600 mt-1 font-medium">
                        {fieldErrors.email}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="signup-phone"
                      className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                    >
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="signup-phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="012 345 678"
                        value={signupData.phone}
                        onChange={(e) => {
                          setSignupData({ ...signupData, phone: e.target.value });
                          if (fieldErrors.phone) setFieldErrors({ ...fieldErrors, phone: '' });
                        }}
                        className={`w-full border rounded-10 pl-10 pr-3 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                          fieldErrors.phone ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3]'
                        }`}
                      />
                    </div>
                    {fieldErrors.phone && (
                      <p className="text-[12px] text-red-600 mt-1 font-medium">
                        {fieldErrors.phone}
                      </p>
                    )}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="signup-password"
                    className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="At least 8 characters"
                      value={signupData.password}
                      onChange={(e) => {
                        setSignupData({ ...signupData, password: e.target.value });
                        if (fieldErrors.password) setFieldErrors({ ...fieldErrors, password: '' });
                      }}
                      className={`w-full border rounded-10 pl-10 pr-11 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                        fieldErrors.password ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3]'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#637b97] hover:text-[#071b38] p-1 cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  {signupData.password && (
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
                        <span className={`text-[11.5px] font-semibold ml-1 ${passwordStrength.textColor}`}>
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
                  {fieldErrors.password && (
                    <p className="text-[12px] text-red-600 mt-1 font-medium">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="signup-confirm-password"
                    className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                  >
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="signup-confirm-password"
                      type={showConfirmPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Re-enter your password"
                      value={signupData.confirmPassword}
                      onChange={(e) => {
                        setSignupData({ ...signupData, confirmPassword: e.target.value });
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
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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

                <div>
                  <label className="inline-flex items-start gap-2.5 text-[12.5px] text-[#637b97] cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={signupData.acceptTerms}
                      onChange={(e) => {
                        setSignupData({ ...signupData, acceptTerms: e.target.checked });
                        if (fieldErrors.acceptTerms) {
                          setFieldErrors({ ...fieldErrors, acceptTerms: '' });
                        }
                      }}
                      className="size-4 rounded border-[#cbd5e1] text-[#006cf9] focus:ring-[#006cf9] mt-0.5"
                    />
                    <span>
                      I agree to the{' '}
                      <span className="font-semibold text-[#071b38]">Terms of Service</span> and{' '}
                      <span className="font-semibold text-[#071b38]">Privacy Policy</span>.
                    </span>
                  </label>
                  {fieldErrors.acceptTerms && (
                    <p className="text-[12px] text-red-600 mt-1 font-medium">
                      {fieldErrors.acceptTerms}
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
                      <span>Creating account...</span>
                    </>
                  ) : (
                    <>
                      <span>Create Student Account</span>
                      <ArrowRight className="size-4" />
                    </>
                  )}
                </button>

                <p className="text-center text-[13.5px] text-[#637b97] pt-1">
                  Already have an account?{' '}
                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="font-semibold text-[#006cf9] hover:text-[#005ad4] cursor-pointer"
                  >
                    Log in
                  </button>
                </p>
              </form>
            ))}

          {/* ===================== FORGOT PASSWORD FORM ===================== */}
          {mode === 'forgot' && (
            <form onSubmit={handleForgotSubmit} noValidate className="flex flex-col gap-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-[13px] font-semibold text-[#071b38] mb-1.5"
                >
                  Registered Email Address
                </label>
                <div className="relative">
                  <Mail className="size-4 text-[#637b97] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    placeholder="student@gmail.com"
                    value={forgotEmail}
                    onChange={(e) => {
                      setForgotEmail(e.target.value);
                      if (fieldErrors.forgotEmail) {
                        setFieldErrors({ ...fieldErrors, forgotEmail: '' });
                      }
                    }}
                    className={`w-full border rounded-10 pl-10 pr-3.5 py-2.5 text-[14px] text-[#071b38] placeholder-[#637b97]/65 focus:outline-none focus:ring-2 focus:ring-[#006cf9] ${
                      fieldErrors.forgotEmail ? 'border-red-400 bg-red-50/30' : 'border-[#e2ebf3]'
                    }`}
                  />
                </div>
                {fieldErrors.forgotEmail && (
                  <p className="text-[12px] text-red-600 mt-1 font-medium">
                    {fieldErrors.forgotEmail}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting || forgotSent}
                className="w-full inline-flex items-center justify-center gap-2 py-3 px-5 rounded-12 bg-[#006cf9] hover:bg-[#005ad4] text-white font-semibold text-[15px] shadow-sm transition-all cursor-pointer disabled:bg-slate-300 disabled:cursor-not-allowed"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" />
                    <span>Sending reset link...</span>
                  </>
                ) : forgotSent ? (
                  <span>Reset Link Sent</span>
                ) : (
                  <>
                    <span>Send Reset Link</span>
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="inline-flex items-center justify-center gap-1.5 text-[13.5px] font-semibold text-[#637b97] hover:text-[#071b38] pt-1 cursor-pointer"
              >
                <ArrowLeft className="size-4" />
                <span>Back to Log In</span>
              </button>
            </form>
          )}
        </div>

        {/* Footer Micro-copy */}
        <p className="max-w-[460px] w-full mx-auto text-center text-[12px] text-[#637b97] pt-6">
          © 2026 EduPath Cambodia · Student Admission & Career Portal
        </p>
      </div>
    </div>
  );
}
