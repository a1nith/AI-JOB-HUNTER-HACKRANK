import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

interface AuthViewProps {
  initialMode?: 'login' | 'register';
  onBackToLanding: () => void;
}

export function AuthView({ initialMode = 'login', onBackToLanding }: AuthViewProps) {
  const {
    user,
    signInWithGoogle,
    signInEmail,
    registerEmail,
    resetPassword,
    resendVerification,
    refreshUserVerification,
    logout,
  } = useAuth();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const formatAuthError = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.includes('auth/operation-not-allowed')) {
      return 'Email/Password sign-in is not yet enabled in Firebase Console (Authentication > Sign-in method > Email/Password). You can sign in immediately with Google below or enable Email/Password in your Firebase Console.';
    }
    if (msg.includes('auth/email-already-in-use')) {
      return 'An account with this email already exists. Try signing in instead.';
    }
    if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password')) {
      return 'Invalid email or password. Please check your credentials or reset your password.';
    }
    if (msg.includes('auth/weak-password')) {
      return 'Password should be at least 6 characters long.';
    }
    if (msg.includes('auth/popup-closed-by-user')) {
      return 'Google sign-in popup was closed before completion.';
    }
    return msg.replace('Firebase: ', '');
  };

  const handleGoogle = async () => {
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      if (mode === 'login') {
        await signInEmail(email.trim(), password);
      } else if (mode === 'register') {
        if (!fullName.trim()) {
          throw new Error('Please enter your full name.');
        }
        await registerEmail(fullName.trim(), email.trim(), password);
        setNotice('Verification email sent! Please check your inbox and verify your email to continue.');
      } else {
        await resetPassword(email.trim());
        setNotice('Password reset instructions have been sent to your email.');
      }
    } catch (err) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  // Verification gate if signed in via Email/Password and not yet verified
  if (user && !user.emailVerified) {
    return (
      <div className="min-h-screen bg-[#F8F9FB] flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
          <div className="w-10 h-10 rounded-lg bg-blue-50 text-[#1E40AF] flex items-center justify-center mb-5">
            <Mail className="w-5 h-5" />
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 mb-2">
            Verify your email address
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed mb-6">
            We sent a verification link to <span className="font-medium text-slate-900">{user.email}</span>.
            Verify your email to unlock secure profile and application storage.
          </p>

          {error && (
            <div className="mb-4 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg">
              {error}
            </div>
          )}
          {notice && (
            <div className="mb-4 p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg">
              {notice}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                setError(null);
                try {
                  const verified = await refreshUserVerification();
                  if (!verified) {
                    setNotice('Not verified yet. Please click the link in your email inbox, then check again.');
                  }
                } catch (err) {
                  setError(formatAuthError(err));
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <CheckCircle2 className="w-4 h-4" />
              I&apos;ve Verified My Email — Continue
            </button>

            <button
              type="button"
              disabled={loading}
              onClick={async () => {
                setLoading(true);
                setError(null);
                try {
                  await resendVerification();
                  setNotice('Verification link resent to your inbox.');
                } catch (err) {
                  setError(formatAuthError(err));
                } finally {
                  setLoading(false);
                }
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
              Resend Verification Email
            </button>

            <button
              type="button"
              onClick={() => void logout()}
              className="w-full text-xs text-slate-500 hover:text-slate-900 py-2 cursor-pointer"
            >
              Sign out and use another account
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FB] flex flex-col justify-between p-6">
      <div className="max-w-[1100px] w-full mx-auto">
        <button
          type="button"
          onClick={onBackToLanding}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 py-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to AI Job Hunter
        </button>
      </div>

      <div className="max-w-md w-full mx-auto my-8 bg-white border border-slate-200 rounded-xl p-8">
        <div className="mb-6">
          <p className="font-display text-sm font-semibold text-[#1E40AF] mb-1">AI Job Hunter</p>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {mode === 'login' && 'Sign in to your workspace'}
            {mode === 'register' && 'Create your candidate account'}
            {mode === 'reset' && 'Reset your password'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {mode === 'login' && 'Access your saved jobs, resumes, and application pipeline.'}
            {mode === 'register' && 'Set up your profile for AI job matching and resume analysis.'}
            {mode === 'reset' && 'Enter your email address to receive a password reset link.'}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg leading-relaxed">
            {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg leading-relaxed">
            {notice}
          </div>
        )}

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              disabled={loading}
              onClick={handleGoogle}
              className="w-full flex items-center justify-center gap-3 px-4 py-2.5 text-sm font-medium text-slate-900 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              <ShieldCheck className="w-4 h-4 text-[#1E40AF]" />
              Continue with Google
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white px-3 text-slate-500">or use email and password</span>
              </div>
            </div>
          </>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g., Ananya Sharma"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF]"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF]"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-medium text-slate-700">Password</label>
                {mode === 'login' && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode('reset');
                      setError(null);
                      setNotice(null);
                    }}
                    className="text-xs text-[#1E40AF] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1E40AF]/20 focus:border-[#1E40AF]"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full px-4 py-2.5 text-sm font-medium text-white bg-[#1E40AF] hover:bg-blue-900 rounded-lg transition-colors cursor-pointer disabled:opacity-60"
          >
            {loading
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : mode === 'register'
                  ? 'Create Account'
                  : 'Send Reset Link'}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-100 text-center text-xs text-slate-600">
          {mode === 'login' && (
            <>
              New to AI Job Hunter?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                  setNotice(null);
                }}
                className="font-medium text-[#1E40AF] hover:underline cursor-pointer"
              >
                Create an account
              </button>
            </>
          )}
          {mode === 'register' && (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                  setNotice(null);
                }}
                className="font-medium text-[#1E40AF] hover:underline cursor-pointer"
              >
                Sign in
              </button>
            </>
          )}
          {mode === 'reset' && (
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
                setNotice(null);
              }}
              className="font-medium text-[#1E40AF] hover:underline cursor-pointer"
            >
              Return to Sign In
            </button>
          )}
        </div>
      </div>

      <div className="text-center text-xs text-slate-500">
        Your profile, resumes, and application records are stored privately per account.
      </div>
    </div>
  );
}
