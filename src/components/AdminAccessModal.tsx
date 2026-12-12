import React, { useState } from 'react';
import {
  X,
  ShieldCheck,
  KeyRound,
  Lock,
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff
} from 'lucide-react';
import { authService } from '../services/authService';
import { UserProfile, PageView } from '../types';

interface AdminAccessModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (adminUser: UserProfile) => void;
  onNavigate: (view: PageView) => void;
}

export const AdminAccessModal: React.FC<AdminAccessModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onNavigate
}) => {
  const [passkey, setPasskey] = useState('');
  const [confirmPasskey, setConfirmPasskey] = useState('');
  const [showPasskey, setShowPasskey] = useState(false);
  const [showConfirmPasskey, setShowConfirmPasskey] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setError('');
      setPasskey('');
      setConfirmPasskey('');
      setShowPasskey(false);
      setShowConfirmPasskey(false);
      authService.getAdminStatus().then((status) => {
        setNeedsSetup(Boolean(status.needsSetup));
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handlePasskeySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passkey.trim()) {
      setError('प्रशासक लॉगिन हेतु पासवर्ड दर्ज करना अनिवार्य है।');
      return;
    }

    if (needsSetup) {
      if (passkey.trim().length < 6) {
        setError('प्रशासक पासवर्ड कम से कम 6 अक्षरों/अंकों का होना चाहिए।');
        return;
      }
      if (passkey.trim() !== confirmPasskey.trim()) {
        setError('दोनों पासवर्ड मेल नहीं खाते। कृपया पुनः जांचें।');
        return;
      }
    }

    setError('');
    setIsLoading(true);

    try {
      const res = needsSetup
        ? await authService.setupAdminPassword('admin', passkey)
        : await authService.loginAdmin('admin', passkey);
      setIsLoading(false);
      if (res.success && res.user) {
        onSuccess(res.user);
        onClose();
        onNavigate({ type: 'admin' });
      } else {
        if ('needsSetup' in res && res.needsSetup) {
          setNeedsSetup(true);
        }
        setError(res.error || 'गलत पासवर्ड! कृपया सही व्यवस्थापक पासवर्ड प्रविष्ट करें।');
      }
    } catch {
      setIsLoading(false);
      setError('प्रमाणीकरण सर्वर से संपर्क नहीं हो सका।');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] bg-slate-950/70 backdrop-blur-xs flex items-start sm:items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl max-w-md w-full border border-slate-200 shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Minimal Security Header */}
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-indigo-950 text-white p-5 sm:p-6 relative border-b border-amber-500/30">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-white hover:bg-white/10 transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-black tracking-widest text-amber-400 uppercase">
                ADMIN ACCESS
              </span>
              <h3 className="font-bold text-base sm:text-lg text-white">
                प्रशासक लॉगिन (Admin Login)
              </h3>
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {/* Password Input Form Only */}
          <form onSubmit={handlePasskeySubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start gap-2 animate-in fade-in duration-150">
                <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="admin-access-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                {needsSetup ? 'नया एडमिन पासवर्ड बनाएं' : 'एडमिन पासवर्ड (Admin Password)'}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  id="admin-access-password"
                  type={showPasskey ? 'text' : 'password'}
                  value={passkey}
                  onChange={(e) => setPasskey(e.target.value)}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  placeholder={needsSetup ? 'नया पासवर्ड दर्ज करें' : 'पासवर्ड दर्ज करें'}
                  className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPasskey((prev) => !prev)}
                  aria-label={showPasskey ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                >
                  {showPasskey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div>
                <label htmlFor="admin-access-confirm-password" className="block text-xs font-bold text-slate-700 mb-1.5">
                  पासवर्ड की पुष्टि करें (Confirm Password)
                </label>
                <div className="relative">
                  <CheckCircle2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    id="admin-access-confirm-password"
                    type={showConfirmPasskey ? 'text' : 'password'}
                    value={confirmPasskey}
                    onChange={(e) => setConfirmPasskey(e.target.value)}
                    autoComplete="new-password"
                    placeholder="वही पासवर्ड दोबारा दर्ज करें"
                    className="w-full pl-10 pr-11 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-hidden focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPasskey((prev) => !prev)}
                    aria-label={showConfirmPasskey ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute inset-y-0 right-0 px-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showConfirmPasskey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:bg-slate-950 text-white font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-xs transition disabled:opacity-60"
            >
              <Lock className="w-4 h-4 text-amber-400" />
              <span>
                {isLoading
                  ? 'सत्यापित किया जा रहा है...'
                  : needsSetup
                  ? 'पासवर्ड सेट करें व लॉगिन करें'
                  : 'लॉगिन करें'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
