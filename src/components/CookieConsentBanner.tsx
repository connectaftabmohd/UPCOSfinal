import React, { useEffect, useState } from 'react';
import { Cookie, ShieldCheck, X } from 'lucide-react';
import { PageView } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface CookieConsentBannerProps {
  onNavigate: (view: PageView) => void;
}

const CONSENT_STORAGE_KEY = 'upcos_cookie_consent_v1';

export const CookieConsentBanner: React.FC<CookieConsentBannerProps> = ({ onNavigate }) => {
  const [isVisible, setIsVisible] = useState(false);

  let isEnglish = false;
  try {
    const langCtx = useLanguage();
    isEnglish = langCtx.isEnglish;
  } catch {}

  useEffect(() => {
    try {
      const saved = localStorage.getItem(CONSENT_STORAGE_KEY);
      if (!saved) {
        const timer = setTimeout(() => setIsVisible(true), 700);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignore storage access restrictions
    }
  }, []);

  useEffect(() => {
    const openPreferences = () => setIsVisible(true);
    window.addEventListener('upcos-open-cookie-settings', openPreferences);
    return () => window.removeEventListener('upcos-open-cookie-settings', openPreferences);
  }, []);

  const saveChoice = (choice: 'all' | 'essential') => {
    try {
      localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ choice, updatedAt: new Date().toISOString() })
      );
    } catch {}
    setIsVisible(false);
  };

  if (!isVisible) return null;

  return (
    <div
      role="region"
      aria-label={isEnglish ? 'Cookie and Privacy Consent' : 'कुकी एवं गोपनीयता सहमति'}
      className="fixed bottom-20 lg:bottom-4 left-3 right-3 sm:left-6 sm:right-6 z-40 max-w-4xl mx-auto"
    >
      <div className="bg-slate-900/98 backdrop-blur-md text-slate-100 rounded-2xl border border-slate-700/80 shadow-2xl p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
            <Cookie className="w-4.5 h-4.5" />
          </div>
          <div className="text-xs leading-relaxed text-slate-300 space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-white text-xs sm:text-sm">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>
                {isEnglish ? 'Cookie & AdSense Privacy Notice' : 'कुकीज़ एवं गोपनीयता सूचना (Cookie Notice)'}
              </span>
            </div>
            <p>
              {isEnglish ? (
                <>
                  UPCOS uses essential cookies for smooth navigation and Google AdSense third-party cookies to display relevant, non-intrusive information. Review our{' '}
                  <a
                    href="/privacy-policy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate({ type: 'privacy' });
                    }}
                    className="text-amber-300 font-semibold underline hover:text-amber-200"
                  >
                    Privacy Policy
                  </a>{' '}
                  to learn how your data is protected.
                </>
              ) : (
                <>
                  UPCOS बेहतर उपयोगकर्ता अनुभव व Google AdSense के माध्यम से प्रासंगिक विज्ञापन दिखाने हेतु मानक कुकीज़ का उपयोग करता है। अधिक जानकारी के लिए हमारी{' '}
                  <a
                    href="/privacy-policy"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate({ type: 'privacy' });
                    }}
                    className="text-amber-300 font-semibold underline hover:text-amber-200"
                  >
                    गोपनीयता नीति (Privacy Policy)
                  </a>{' '}
                  पढ़ें।
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 justify-end">
          <button
            type="button"
            onClick={() => saveChoice('essential')}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-600 text-xs font-semibold transition cursor-pointer"
          >
            {isEnglish ? 'Essential Only' : 'केवल आवश्यक'}
          </button>
          <button
            type="button"
            onClick={() => saveChoice('all')}
            className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold transition shadow-xs cursor-pointer"
          >
            {isEnglish ? 'Accept All Cookies' : 'सभी स्वीकार करें'}
          </button>
          <button
            type="button"
            onClick={() => saveChoice('essential')}
            aria-label={isEnglish ? 'Close cookie notice' : 'कुकी सूचना बंद करें'}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
