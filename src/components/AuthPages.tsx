import React, { useMemo, useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Loader2, MailCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ENGINEERING_BRANCHES } from '../data/constants';
import type { PublicRoute } from '../types';

interface AuthPagesProps {
  route: Exclude<PublicRoute, 'landing'>;
  onNavigate: (route: PublicRoute) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getPasswordChecks(pw: string) {
  return {
    minLength: pw.length >= 8,
    hasUpper: /[A-Z]/.test(pw),
    hasLower: /[a-z]/.test(pw),
    hasNumber: /[0-9]/.test(pw),
  };
}

export const AuthPages: React.FC<AuthPagesProps> = ({ route, onNavigate }) => {
  const { registerStudent, loginStudent, requestPasswordReset } = useAuth();

  // Registration state
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState(ENGINEERING_BRANCHES[0]);
  const [semester, setSemester] = useState(1);
  const [usn, setUsn] = useState('');

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const pwChecks = useMemo(() => getPasswordChecks(password), [password]);
  const isPasswordStrong =
    pwChecks.minLength && pwChecks.hasUpper && pwChecks.hasLower && pwChecks.hasNumber;

  const switchRoute = (next: PublicRoute) => {
    setErrorMsg('');
    setSuccessMsg('');
    onNavigate(next);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (name.trim().length < 2) {
      setErrorMsg('Full name must be at least 2 characters.');
      return;
    }
    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!isPasswordStrong) {
      setErrorMsg(
        'Password must be at least 8 characters and include uppercase, lowercase, and a number.'
      );
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    if (college.trim().length < 2) {
      setErrorMsg('Please enter your college or university name.');
      return;
    }

    setIsSubmitting(true);
    try {
      await registerStudent({
        name: name.trim(),
        email: email.trim(),
        password,
        college: college.trim(),
        branch,
        semester,
        usn: usn.trim() || undefined,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setErrorMsg('Please enter your password.');
      return;
    }

    setIsSubmitting(true);
    try {
      await loginStudent(email.trim(), password);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!EMAIL_REGEX.test(email.trim())) {
      setErrorMsg('Please enter the registered email address for your account.');
      return;
    }

    setIsSubmitting(true);
    try {
      await requestPasswordReset(email.trim());
      setSuccessMsg(
        `Password reset instructions sent to ${email.trim().toLowerCase()}. Check your inbox and spam folder.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not send reset email.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#070D1D] text-slate-100 flex flex-col">
      <header className="h-16 px-4 sm:px-8 border-b border-slate-800/80 flex items-center justify-between">
        <button
          type="button"
          onClick={() => switchRoute('landing')}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to SkillForge AI</span>
        </button>

        <div className="flex items-center gap-4 text-xs sm:text-sm">
          {route !== 'login' && (
            <button
              type="button"
              onClick={() => switchRoute('login')}
              className="text-slate-300 hover:text-white font-medium"
            >
              Student Login
            </button>
          )}
          {route !== 'register' && (
            <button
              type="button"
              onClick={() => switchRoute('register')}
              className="px-3.5 py-1.5 rounded-lg font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500"
            >
              Register
            </button>
          )}
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-xl rounded-xl bg-[#0D152B] border border-slate-800/90 p-6 sm:p-8 space-y-6">
          {route === 'register' && (
            <>
              <div className="space-y-1.5 border-b border-slate-800 pb-4">
                <p className="text-xs font-medium text-blue-400">
                  Student-Only Registration · SkillForge AI
                </p>
                <h1 className="font-display text-2xl font-bold text-white">
                  Create Your Student Account
                </h1>
                <p className="text-xs text-slate-400">
                  Your private profile, AI skill assessments, roadmaps, and quiz records are stored exclusively for your account.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-name" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu"
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-college" className="block text-xs font-medium text-slate-300 mb-1.5">
                      College / University Name
                    </label>
                    <input
                      id="reg-college"
                      type="text"
                      required
                      value={college}
                      onChange={(e) => setCollege(e.target.value)}
                      placeholder="Your engineering college"
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="reg-usn" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Student USN (Optional)
                    </label>
                    <input
                      id="reg-usn"
                      type="text"
                      value={usn}
                      onChange={(e) => setUsn(e.target.value)}
                      placeholder="Optional university ID"
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-branch" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Engineering Branch
                    </label>
                    <select
                      id="reg-branch"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                    >
                      {ENGINEERING_BRANCHES.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="reg-sem" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Current Semester
                    </label>
                    <select
                      id="reg-sem"
                      value={semester}
                      onChange={(e) => setSemester(Number(e.target.value))}
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3 py-2.5 text-sm text-white focus:border-blue-500 focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                        <option key={s} value={s}>
                          Semester {s}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="reg-pw" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Password
                    </label>
                    <div className="relative">
                      <input
                        id="reg-pw"
                        type={showPassword ? 'text' : 'password'}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Min 8 characters"
                        className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="reg-confirm" className="block text-xs font-medium text-slate-300 mb-1.5">
                      Confirm Password
                    </label>
                    <input
                      id="reg-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Password Strength Criteria */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-1">
                  {[
                    { ok: pwChecks.minLength, label: '8+ characters' },
                    { ok: pwChecks.hasUpper, label: 'Uppercase letter' },
                    { ok: pwChecks.hasLower, label: 'Lowercase letter' },
                    { ok: pwChecks.hasNumber, label: 'At least 1 number' },
                  ].map((rule) => (
                    <div
                      key={rule.label}
                      className={`flex items-center gap-1.5 ${
                        rule.ok ? 'text-emerald-400' : 'text-slate-500'
                      }`}
                    >
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                      <span>{rule.label}</span>
                    </div>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Creating Student Account...</span>
                    </>
                  ) : (
                    <span>Register Student Account</span>
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800">
                Already registered?{' '}
                <button
                  type="button"
                  onClick={() => switchRoute('login')}
                  className="text-blue-400 hover:text-blue-300 font-medium"
                >
                  Sign in here
                </button>
              </p>
            </>
          )}

          {route === 'login' && (
            <>
              <div className="space-y-1.5 border-b border-slate-800 pb-4">
                <p className="text-xs font-medium text-blue-400">
                  Student Portal · SkillForge AI
                </p>
                <h1 className="font-display text-2xl font-bold text-white">
                  Sign In to Your Workspace
                </h1>
                <p className="text-xs text-slate-400">
                  Access your personal skill assessments, 30-day roadmap, and progress tracker.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label htmlFor="login-pw" className="text-xs font-medium text-slate-300">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => switchRoute('forgot-password')}
                      className="text-xs text-blue-400 hover:text-blue-300"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      id="login-pw"
                      type={showPassword ? 'text' : 'password'}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 pr-10 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Signing In...</span>
                    </>
                  ) : (
                    <span>Sign In</span>
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800">
                New engineering student?{' '}
                <button
                  type="button"
                  onClick={() => switchRoute('register')}
                  className="text-blue-400 hover:text-blue-300 font-medium"
                >
                  Create a fresh student account
                </button>
              </p>
            </>
          )}

          {route === 'forgot-password' && (
            <>
              <div className="space-y-1.5 border-b border-slate-800 pb-4">
                <p className="text-xs font-medium text-blue-400">
                  Account Recovery · SkillForge AI
                </p>
                <h1 className="font-display text-2xl font-bold text-white">
                  Reset Your Password
                </h1>
                <p className="text-xs text-slate-400">
                  Enter your registered student email address and we will send a Firebase password reset link.
                </p>
              </div>

              {errorMsg && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
                >
                  {errorMsg}
                </div>
              )}

              {successMsg && (
                <div
                  role="status"
                  className="rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-4 py-3 text-sm text-emerald-200 flex items-start gap-2.5"
                >
                  <MailCheck className="h-5 w-5 shrink-0 mt-0.5 text-emerald-400" />
                  <span>{successMsg}</span>
                </div>
              )}

              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <div>
                  <label htmlFor="reset-email" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Registered Email Address
                  </label>
                  <input
                    id="reset-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="student@college.edu"
                    className="w-full rounded-lg bg-[#080E1E] border border-slate-700 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-blue-500 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 disabled:opacity-60 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Sending Reset Link...</span>
                    </>
                  ) : (
                    <span>Send Password Reset Link</span>
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-slate-400 pt-2 border-t border-slate-800">
                Remembered your password?{' '}
                <button
                  type="button"
                  onClick={() => switchRoute('login')}
                  className="text-blue-400 hover:text-blue-300 font-medium"
                >
                  Return to Sign In
                </button>
              </p>
            </>
          )}
        </div>
      </main>
    </div>
  );
};
