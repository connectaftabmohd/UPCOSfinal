import React, { useEffect, useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { authService } from '../services/authService';
import { UserProfile } from '../types';
import { BrandLogo } from './BrandLogo';
import { ForgotPassword } from './ForgotPassword';
import { LoginModal } from './LoginModal';
import { RegisterModal } from './RegisterModal';

interface AuthPageShellProps {
  mode: 'login' | 'register' | 'forgot' | 'reset';
  infoBanner?: string | null;
  recoveryMode?: boolean;
  recoveryError?: string | null;
  onSuccess: (user: UserProfile) => void;
  onNavigateAuth: (target: 'login' | 'register' | 'forgot', meta?: { resetSuccess?: boolean }) => void;
}

export const AuthPageShell: React.FC<AuthPageShellProps> = ({
  mode,
  infoBanner = null,
  recoveryMode = false,
  recoveryError = null,
  onSuccess,
  onNavigateAuth
}) => {
  const [sharedIdentifier, setSharedIdentifier] = useState('');
  const [otpConfigured, setOtpConfigured] = useState(false);
  const [supabaseAuthConfigured, setSupabaseAuthConfigured] = useState(true);
  const [verifiedRecoverySession, setVerifiedRecoverySession] = useState(recoveryMode);
  const [checkingRecovery, setCheckingRecovery] = useState(mode === 'reset' && !recoveryMode && !recoveryError);

  useEffect(() => {
    authService
      .getAdminStatus()
      .then((status) => {
        setOtpConfigured(Boolean(status.otpConfigured));
        setSupabaseAuthConfigured(Boolean(status.supabaseAuthConfigured));
      })
      .catch(() => {
        // Ignored
      });
  }, []);

  useEffect(() => {
    if (mode !== 'reset') {
      setCheckingRecovery(false);
      return;
    }
    if (recoveryMode) {
      setVerifiedRecoverySession(true);
      setCheckingRecovery(false);
      return;
    }
    if (recoveryError) {
      setCheckingRecovery(false);
      return;
    }
    let active = true;
    setCheckingRecovery(true);
    authService
      .hasActiveRecoverySession()
      .then((hasSession) => {
        if (active) setVerifiedRecoverySession(hasSession);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCheckingRecovery(false);
      });
    return () => {
      active = false;
    };
  }, [mode, recoveryMode, recoveryError]);

  const effectiveRecoveryError =
    mode === 'reset' && !checkingRecovery && !verifiedRecoverySession && !recoveryError
      ? 'No active password reset link session detected. Enter your email below to receive a fresh reset link.'
      : recoveryError;

  return (
    <section className="min-h-[72vh] bg-slate-100/70 py-8 sm:py-12 px-3 sm:px-6 flex items-center justify-center">
      <div className="w-full max-w-4xl bg-white rounded-2xl shadow-lg border border-slate-200/80 overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left UPCOS Institutional Branding Column */}
        <div className="md:col-span-5 bg-gradient-to-br from-slate-950 via-blue-950 to-blue-900 text-white p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10 space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo size={46} />
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                  UP COS Portal
                </p>
                <p className="text-sm font-bold text-white leading-tight">
                  UP Outsource Seva Nigam
                </p>
              </div>
            </div>

            <div className="pt-1 md:pt-3 space-y-2">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                {mode === 'register'
                  ? 'Join the UP Employee Portal'
                  : mode === 'forgot' || mode === 'reset'
                  ? 'Account Recovery'
                  : 'Welcome Back!'}
              </h2>
              <p className="text-sm font-semibold text-blue-200">
                Your Career Journey Starts Here.
              </p>
              <p className="text-xs sm:text-[13px] text-slate-300 leading-relaxed hidden sm:block">
                Access your protected employee dashboard, save government orders, track outsourcing recruitment updates, and manage your district profile.
              </p>
            </div>
          </div>

          <div className="relative z-10 mt-6 pt-4 border-t border-white/10 hidden md:flex items-center gap-2 text-[11px] text-blue-200/90">
            <ShieldCheck className="w-4 h-4 text-blue-300 shrink-0" />
            <span>Supabase Auth Protected • Official UP Outsourcing Updates</span>
          </div>
        </div>

        {/* Right Form Card */}
        <div className="md:col-span-7 bg-white p-6 sm:p-8">
          {mode === 'login' && (
            <LoginModal
              initialIdentifier={sharedIdentifier}
              infoBanner={infoBanner}
              otpConfigured={otpConfigured}
              supabaseAuthConfigured={supabaseAuthConfigured}
              onSuccess={onSuccess}
              onSwitchToRegister={(prefill) => {
                if (prefill !== undefined) setSharedIdentifier(prefill);
                onNavigateAuth('register');
              }}
              onSwitchToForgot={(prefill) => {
                if (prefill !== undefined) setSharedIdentifier(prefill);
                onNavigateAuth('forgot');
              }}
            />
          )}

          {mode === 'register' && (
            <RegisterModal
              initialIdentifier={sharedIdentifier}
              supabaseAuthConfigured={supabaseAuthConfigured}
              onSuccess={onSuccess}
              onSwitchToLogin={(prefill) => {
                if (prefill !== undefined) setSharedIdentifier(prefill);
                onNavigateAuth('login');
              }}
            />
          )}

          {(mode === 'forgot' || mode === 'reset') && checkingRecovery ? (
            <div className="py-12 text-center space-y-2">
              <div className="w-8 h-8 border-2 border-blue-800 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-slate-600 font-medium">Verifying password reset session...</p>
            </div>
          ) : (mode === 'forgot' || mode === 'reset') && (
            <ForgotPassword
              initialIdentifier={sharedIdentifier}
              recoveryMode={mode === 'reset' && verifiedRecoverySession}
              recoveryError={effectiveRecoveryError}
              onCompleteSignIn={() => onNavigateAuth('login', { resetSuccess: true })}
              onBackToLogin={(prefill) => {
                if (prefill !== undefined) setSharedIdentifier(prefill);
                onNavigateAuth('login');
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
};
