import React from 'react';
import { 
  ShieldAlert, 
  Heart, 
  Send, 
  Share2, 
  ExternalLink, 
  ChevronRight, 
  Phone, 
  Mail, 
  MapPin, 
  Facebook, 
  Youtube, 
  Twitter, 
  Instagram, 
  MessageCircle, 
  Lock, 
  ShieldCheck,
  Home
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { Newsletter } from './Newsletter';
import { PageView, UserProfile } from '../types';
import { isAdminSessionUser } from '../services/authSessionHelpers';
import { useLanguage } from '../context/LanguageContext';

interface FooterProps {
  onNavigate: (view: PageView) => void;
  onOpenBloggerExport?: () => void;
  onOpenAdminAccess?: () => void;
  currentUser?: UserProfile | null;
}

export const Footer: React.FC<FooterProps> = ({ 
  onNavigate, 
  onOpenBloggerExport, 
  onOpenAdminAccess, 
  currentUser 
}) => {
  const isAdmin = isAdminSessionUser(currentUser);

  let isEnglish = false;
  let t = (k: string, fb?: string) => fb || k;
  try {
    const langCtx = useLanguage();
    isEnglish = langCtx.isEnglish;
    t = langCtx.t;
  } catch {}

  return (
    <footer className="w-full bg-slate-950 text-slate-300 pt-12 pb-28 lg:pb-8 border-t border-slate-800">
      <div className="w-full max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Weekly Newsletter Section */}
        <Newsletter className="mb-10" />

        {/* Main Footer Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 pb-10 border-b border-slate-800">
          {/* Brand & Purpose (Col 1-4) */}
          <div className="lg:col-span-4 space-y-4">
            <div className="flex items-center gap-3">
              <BrandLogo size={50} showText={false} />
              <div>
                <div className="text-white font-extrabold text-xl tracking-tight font-['Plus_Jakarta_Sans']">
                  UP Outsource <span className="text-red-500">Seva Nigam</span>
                  <span className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mt-0.5">News &amp; Information</span>
                </div>
                <div className="text-xs text-amber-400 font-medium">
                  {isEnglish ? 'Every vital update for UP outsource employees in one place' : 'आउटसोर्स कर्मचारियों की हर जरूरी खबर, एक जगह'}
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-400 leading-relaxed">
              {isEnglish
                ? 'An independent news and information network for outsourced and contractual workers across Uttar Pradesh government departments, directorates, and corporations.'
                : 'उत्तर प्रदेश राज्य सरकार के विभिन्न विभागों, निदेशालयों, परिषदों एवं निगमों में सेवा प्रदाता (मैनपावर एजेंसी) के माध्यम से कार्यरत समस्त आउटसोर्स कार्मिकों के लिए समर्पित स्वतंत्र समाचार, शासनादेश एवं सेवा सूचना मंच।'}
            </p>

            {/* Social Media Links */}
            <div className="pt-2">
              <span className="text-xs font-semibold text-slate-400 block mb-2.5">
                {isEnglish ? 'Follow Us on Social Media:' : 'सोशल मीडिया पर जुड़ें (Follow Us):'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {[
                  { 
                    name: 'Facebook', 
                    icon: Facebook, 
                    color: 'hover:bg-[#1877F2] hover:border-[#1877F2] text-slate-300 hover:text-white', 
                    url: 'https://www.facebook.com/people/UP-outsource-Seva-Nigam-News-and-Information/61580301641301/',
                    ariaLabel: 'Facebook - UP Outsource Seva Nigam News and Information'
                  },
                  { 
                    name: 'Telegram', 
                    icon: Send, 
                    color: 'hover:bg-[#229ED9] hover:border-[#229ED9] text-slate-300 hover:text-white', 
                    url: 'https://t.me/UPOutsource',
                    ariaLabel: 'Telegram Channel - @UPOutsource'
                  },
                  { 
                    name: 'WhatsApp', 
                    icon: MessageCircle, 
                    color: 'hover:bg-[#25D366] hover:border-[#25D366] text-slate-300 hover:text-white', 
                    url: 'https://whatsapp.com/channel/0029VaUPOutsource',
                    ariaLabel: 'WhatsApp Channel - UP Outsource Seva Nigam'
                  },
                  { 
                    name: 'YouTube', 
                    icon: Youtube, 
                    color: 'hover:bg-[#FF0000] hover:border-[#FF0000] text-slate-300 hover:text-white', 
                    url: 'https://www.youtube.com/@UPOutsource',
                    ariaLabel: 'YouTube - @UPOutsource'
                  },
                  { 
                    name: 'X (Twitter)', 
                    icon: Twitter, 
                    color: 'hover:bg-slate-700 hover:border-slate-600 text-slate-300 hover:text-white', 
                    url: 'https://x.com/UPOutsource',
                    ariaLabel: 'X (Twitter) - @UPOutsource'
                  },
                  { 
                    name: 'Instagram', 
                    icon: Instagram, 
                    color: 'hover:bg-pink-600 hover:border-pink-500 text-slate-300 hover:text-white', 
                    url: 'https://www.instagram.com/upoutsource',
                    ariaLabel: 'Instagram - @upoutsource'
                  },
                ].map((s) => {
                  const Icon = s.icon;
                  return (
                    <a
                      key={s.name}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer me"
                      title={s.name}
                      aria-label={s.ariaLabel}
                      className={`w-9 h-9 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-center transition-all duration-200 shadow-2xs hover:scale-110 ${s.color}`}
                    >
                      <Icon className="w-4.5 h-4.5" />
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Quick Navigation Links (Col 5-7) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wide uppercase">
              {isEnglish ? 'Quick Links' : 'त्वरित लिंक (Quick Links)'}
            </h4>
            <ul className="space-y-2 text-xs">
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'home' });
                  }}
                  className="hover:text-amber-300 text-amber-400 font-semibold transition flex items-center gap-1.5 cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  <span>{isEnglish ? 'Home Page' : 'मुख्य पृष्ठ (Home)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/news"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'news-list' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Latest News' : 'ताज़ा समाचार (Latest News)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/shasanadesh"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'gov-orders' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Gov Orders & Circulars' : 'शासनादेश व परिपत्र (Gov Orders)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/departments"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'departments' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Departments List' : 'विभागवार सूची (Departments)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/employee-hub"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'employee-hub' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Employee Hub & Salary Tool' : 'कर्मचारी जानकारी केंद्र (Employee Hub)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/employee-community"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'talk-corner' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 font-bold text-amber-300/95 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-amber-400" />
                  <span>{isEnglish ? 'Community Forum' : 'कम्युनिटी फोरम (Community Forum)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/sitemap"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'sitemap' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Sitemap (All Pages)' : 'साइटमैप (Sitemap)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'home' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'UPCOS Home Portal' : 'UPCOS – मुख्य पोर्टल (Home)'}</span>
                </a>
              </li>
            </ul>
          </div>

          {/* Legal, Policy & About (Col 8-10) */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wide uppercase">
              {isEnglish ? 'Legal & Compliance' : 'नीति एवं वैधानिक सूचना (Legal)'}
            </h4>
            <ul className="space-y-1.5 text-xs">
              <li>
                <a
                  href="/about-us"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'about' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'About Us' : 'हमारे बारे में (About Us)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/contact-us"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'contact' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Contact Us' : 'संपर्क एवं सुझाव (Contact Us)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/privacy-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'privacy' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Privacy Policy' : 'गोपनीयता नीति (Privacy Policy)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/disclaimer"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'disclaimer' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Disclaimer' : 'अस्वीकरण (Disclaimer)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/terms-and-conditions"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'terms' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Terms & Conditions' : 'नियम एवं शर्तें (Terms)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/editorial-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'editorial-policy' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Editorial Policy' : 'संपादकीय नीति (Editorial Policy)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/fact-checking-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'fact-checking' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Fact-Checking' : 'तथ्य-जांच नीति (Fact-Check)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/correction-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'corrections-policy' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Correction Policy' : 'संशोधन नीति (Corrections)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/copyright-policy"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'copyright-policy' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Copyright Policy' : 'कॉपीराइट नीति (Copyright)'}</span>
                </a>
              </li>
              <li>
                <a
                  href="/advertise"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate({ type: 'advertise' });
                  }}
                  className="hover:text-amber-400 transition flex items-center gap-1.5 cursor-pointer"
                >
                  <ChevronRight className="w-3 h-3 text-slate-600" />
                  <span>{isEnglish ? 'Advertise With Us' : 'विज्ञापन नीति (Advertise)'}</span>
                </a>
              </li>
              {isAdmin && (
                <li>
                  <button
                    onClick={() => onNavigate({ type: 'admin' })}
                    className="hover:text-amber-400 transition flex items-center gap-1.5 text-amber-400 font-semibold cursor-pointer pt-1"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isEnglish ? 'Editorial CMS (Admin)' : 'संपादकीय सीएमएस (Admin)'}</span>
                  </button>
                </li>
              )}
            </ul>
          </div>

          {/* Quick Helpline Contact Box (Col 11-12) */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-white font-bold text-sm tracking-wide uppercase">
              {isEnglish ? 'Helpline Support' : 'हेल्पलाइन सहायता'}
            </h4>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs space-y-2">
              <div className="flex items-center gap-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                <span>{isEnglish ? 'CM Helpline: 1076' : 'सीएम हेल्पलाइन: 1076'}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span className="truncate">contact@uposn.in</span>
              </div>
              <div className="flex items-start gap-2 text-slate-400 text-[11px] pt-1 border-t border-slate-800">
                <MapPin className="w-3.5 h-3.5 text-slate-500 shrink-0 mt-0.5" />
                <span>{isEnglish ? 'Lucknow, Uttar Pradesh' : 'लखनऊ, उत्तर प्रदेश (स्वतंत्र सूचना मंच)'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Mandatory Prominent Non-Government Disclaimer */}
        <div className="my-6 p-4 rounded-xl bg-slate-900/90 border border-amber-900/40 text-xs text-slate-300 space-y-1.5">
          <div className="flex items-center gap-2 font-bold text-amber-400">
            <ShieldAlert className="w-4 h-4" />
            <span>{isEnglish ? 'Mandatory Non-Government Disclaimer:' : 'महत्वपूर्ण अस्वीकरण (Mandatory Non-Government Disclaimer):'}</span>
          </div>
          <p className="leading-relaxed text-slate-300">
            {isEnglish
              ? '“UP Outsource Seva Nigam News & Information is an independent information and news portal. It is not an official website of the Government of Uttar Pradesh or any specific department. Published content is provided for employee public awareness, welfare, and legal information. For all official administrative decisions, please verify the original government orders at shasanadesh.up.gov.in or sewayojan.up.nic.in.”'
              : '“UP Outsource Seva Nigam News & Information एक स्वतंत्र समाचार एवं सूचना मंच है। यह उत्तर प्रदेश सरकार अथवा किसी सरकारी विभाग की आधिकारिक वेबसाइट नहीं है। यहाँ प्रकाशित सामग्री केवल जन-जागरूकता, कर्मचारियों के कल्याण एवं विधिक जानकारी के उद्देश्य से उपलब्ध कराई जाती है। इस पोर्टल पर किसी भी प्रकार की अनधिकृत, अपुष्ट अथवा गोपनीय सूचना का प्रकाशन पूर्णतः वर्जित है। किसी भी आधिकारिक निर्णय या विधिक कार्यवाही से पूर्व कृपया संबंधित विभाग के मूल शासनादेश (shasanadesh.up.gov.in) अथवा आधिकारिक पोर्टल का अवलोकन अवश्य करें।”'}
          </p>
        </div>

        {/* Bottom Bar: Copyright */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 pt-2">
          <div>
            © 2026 UP Outsource Seva Nigam News &amp; Information. All Rights Reserved.
          </div>
          <div className="flex flex-wrap items-center gap-3 text-slate-400">
            <span>{isEnglish ? 'Digital Empowerment • Objective Information' : 'डिजिटल सशक्तिकरण • निष्पक्ष सूचना'}</span>

            <button
              type="button"
              onClick={() => window.dispatchEvent(new Event('upcos-open-cookie-settings'))}
              className="text-[11px] text-slate-400 hover:text-amber-300 underline transition cursor-pointer"
            >
              {isEnglish ? 'Cookie Settings' : 'कुकी प्राथमिकताएं (Cookies)'}
            </button>
            
            <button
              onClick={onOpenAdminAccess}
              title={isEnglish ? 'Admin Access (Shortcut: Ctrl+Shift+A)' : 'व्यवस्थापक प्रवेश (Admin Access - शॉर्टकट: Ctrl+Shift+A)'}
              className="flex items-center gap-1.5 text-slate-500 hover:text-amber-400 transition-colors text-xs select-none cursor-pointer group px-2 py-1 rounded hover:bg-slate-900 border border-transparent hover:border-slate-800"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-400 transition-colors" />
              <span className="text-[11px] font-medium">{isEnglish ? 'Admin Access' : 'प्रशासक प्रवेश'}</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
