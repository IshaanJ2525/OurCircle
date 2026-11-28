import React, { useState } from 'react';
import { Capacitor } from '@capacitor/core';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
} from 'firebase/auth';
import { Eye, EyeOff, Mail, Moon, Sun } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';
import { ThemeMode } from '../hooks/useTheme';
import { BrandLogo } from './BrandLogo';
import { PWAInstallButton } from './PWAInstallButton';

interface LoginViewProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code.includes('popup-closed-by-user') || code.includes('cancelled-popup-request')) {
    return '';
  }
  if (code.includes('operation-not-allowed') || code.includes('configuration-not-found')) {
    return 'This sign-in provider is not enabled yet in Firebase Console → Authentication → Sign-in method.';
  }
  if (code.includes('invalid-credential') || code.includes('wrong-password')) {
    return 'Incorrect email or password. Please check and try again.';
  }
  if (code.includes('email-already-in-use')) {
    return 'An account already exists with this email. Switch to Sign in instead.';
  }
  if (code.includes('weak-password')) {
    return 'Please use a password with at least 6 characters.';
  }
  return err instanceof Error ? err.message : 'Unable to sign in right now.';
}

export const LoginView: React.FC<LoginViewProps> = ({ theme, onToggleTheme }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [loadingProvider, setLoadingProvider] = useState<'google' | 'email' | null>(null);
  const [errorMsg, setErrorMsg] = useState('');

  const handleGoogleSignIn = async () => {
    setLoadingProvider('google');
    setErrorMsg('');
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = mapAuthError(err);
      if (msg) setErrorMsg(msg);
    } finally {
      setLoadingProvider(null);
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;
    setLoadingProvider('email');
    setErrorMsg('');
    try {
      if (emailMode === 'signin') {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      } else {
        await createUserWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err) {
      const msg = mapAuthError(err);
      if (msg) setErrorMsg(msg);
    } finally {
      setLoadingProvider(null);
    }
  };

  return (
    <div className="h-dvh overflow-hidden w-full max-w-[430px] mx-auto app-canvas md:border-x md:border-[#E6E6E4] dark:md:border-[#26272C] flex flex-col justify-between px-6 pt-5 pb-6 relative">
      {/* Top Bar */}
      <header className="shrink-0 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <BrandLogo size="md" />
          <span className="font-display font-semibold text-base text-[#1D1D1F] dark:text-[#F5F5F7]">
            OurCircle
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="min-h-[40px] min-w-[40px] rounded-full liquid-glass-pill text-[#1D1D1F] dark:text-[#F5F5F7] flex items-center justify-center tap-feedback cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Centered Editorial Welcome + Liquid Glass Auth Surface */}
      <main className="flex-1 min-h-0 overflow-y-auto flex flex-col justify-center py-4 space-y-6">
        <div className="space-y-2.5">
          <h1 className="font-display text-[32px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7] leading-[1.1] tracking-[-0.025em] [text-wrap:balance]">
            Your household, quietly in sync.
          </h1>
          <p className="text-[15px] text-[#6E6E73] dark:text-[#98989D] leading-relaxed">
            Schedules, live check-ins, lists, reminders, chat or private notes, and cards — built for friends, family, and solo life.
          </p>
        </div>

        {/* Clean Elevated Squircle Card */}
        <div className="bento-card squircle-card p-5 space-y-4">
            {/* Google popup sign-in is blocked inside native webviews; native uses email until a native Google plugin is added */}
            {!Capacitor.isNativePlatform() && (
            <>
            {/* Google OAuth Button */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={loadingProvider !== null}
              className="w-full min-h-[48px] px-4 squircle-control liquid-glass-subtle hover:bg-white/90 dark:hover:bg-[#25262B]/90 text-[#1D1D1F] dark:text-[#F5F5F7] text-sm font-medium flex items-center justify-center gap-2.5 tap-feedback disabled:opacity-60 cursor-pointer"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                />
              </svg>
              <span>
                {loadingProvider === 'google' ? 'Connecting...' : 'Continue with Google'}
              </span>
            </button>

            <div className="flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E6E6E4] dark:bg-[#26272B]" />
              <span className="text-[11px] font-medium text-[#6E6E73] dark:text-[#98989D]">
                or with email
              </span>
              <div className="h-px flex-1 bg-[#E6E6E4] dark:bg-[#26272B]" />
            </div>

            </>
            )}

            {/* Email & Password Form */}
            <form onSubmit={handleEmailSubmit} className="space-y-2.5">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                autoComplete="email"
                required
                className="w-full min-h-[46px] px-3.5 py-2 squircle-control input-surface text-sm placeholder:text-[#6E6E73] dark:placeholder:text-[#98989D]"
              />
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  autoComplete={emailMode === 'signin' ? 'current-password' : 'new-password'}
                  minLength={6}
                  required
                  className="w-full min-h-[46px] pl-3.5 pr-11 py-2 squircle-control input-surface text-sm placeholder:text-[#6E6E73] dark:placeholder:text-[#98989D]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[36px] min-w-[36px] squircle-mini text-[#6E6E73] dark:text-[#98989D] hover:text-[#1D1D1F] dark:hover:text-[#F5F5F7] flex items-center justify-center cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <button
                type="submit"
                disabled={loadingProvider !== null}
                className="w-full min-h-[48px] px-4 squircle-control bg-[#0066CC] hover:bg-[#0055B3] dark:bg-[#0071E3] dark:hover:bg-[#0077ED] text-white text-sm font-semibold flex items-center justify-center gap-2 tap-feedback disabled:opacity-60 cursor-pointer"
              >
                <Mail className="w-4 h-4" />
                <span>
                  {loadingProvider === 'email'
                    ? 'Please wait...'
                    : emailMode === 'signin'
                      ? 'Sign in with Email'
                      : 'Create Account'}
                </span>
              </button>

              <div className="flex items-center justify-between pt-1 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setEmailMode((m) => (m === 'signin' ? 'signup' : 'signin'));
                    setErrorMsg('');
                  }}
                  className="text-[#0066CC] dark:text-[#0A84FF] font-medium cursor-pointer"
                >
                  {emailMode === 'signin' ? 'New here? Create account' : 'Have an account? Sign in'}
                </button>
              </div>
            </form>

          {errorMsg && (
            <p
              role="alert"
              className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 squircle-icon px-3.5 py-2.5 leading-relaxed"
            >
              {errorMsg}
            </p>
          )}
        </div>
      </main>

      <footer className="shrink-0 text-center text-[11px] text-[#6E6E73] dark:text-[#98989D] pt-2 pb-safe">
        OurCircle · Friends, Family &amp; Solo · Works online &amp; offline
      </footer>
    </div>
  );
};
