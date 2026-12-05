import React from 'react';
import { 
  Users, 
  Building2, 
  MapPin, 
  HelpCircle, 
  Briefcase, 
  FileText, 
  CreditCard, 
  Bell, 
  ShieldCheck,
  ArrowRight
} from 'lucide-react';
import { PageView } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface WhyJoinSectionProps {
  onNavigate: (view: PageView) => void;
  onOpenDigitalId: () => void;
}

interface FeatureCard {
  id: string;
  titleHi: string;
  titleEn: string;
  descriptionHi: string;
  descriptionEn: string;
  icon: React.ComponentType<{ className?: string }>;
  iconBg: string;
  action: (props: WhyJoinSectionProps) => void;
}

const scrollToFeedOrNavigate = (props: WhyJoinSectionProps, category?: 'general' | 'official_order' | 'issue' | 'salary' | 'guidance') => {
  props.onNavigate({ type: 'talk-corner', category });
  setTimeout(() => {
    const el = document.getElementById('community-feed-section');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }, 60);
};

const features: FeatureCard[] = [
  {
    id: 'colleagues',
    titleHi: 'साथी कर्मचारियों से जुड़ें',
    titleEn: 'Connect with Colleagues',
    descriptionHi: 'प्रदेश के विभिन्न कार्यालयों व विभागों में कार्यरत आउटसोर्स और संविदा साथियों से सीधे संवाद करें।',
    descriptionEn: 'Communicate directly with contractual and outsourced staff across government offices and departments.',
    icon: Users,
    iconBg: 'bg-blue-600',
    action: (props) => scrollToFeedOrNavigate(props, 'general')
  },
  {
    id: 'departments',
    titleHi: 'विभागीय सूचनाएं व परिपत्र',
    titleEn: 'Share Departmental Updates',
    descriptionHi: 'अपने विभाग की नवीनतम सूचनाएं, रोस्टर नियम, मानदेय अपडेट एवं आदेश तुरंत प्राप्त करें।',
    descriptionEn: 'Stay updated with department-specific notices, roster rules and circulars instantly.',
    icon: Building2,
    iconBg: 'bg-[#ea580c]',
    action: (props) => props.onNavigate({ type: 'departments' })
  },
  {
    id: 'districts',
    titleHi: '75 जनपदों का संवाद मंच',
    titleEn: '75 District Communities',
    descriptionHi: 'लखनऊ, कानपुर, प्रयागराज, वाराणसी से लेकर बलिया तक सभी 75 जिलों के समर्पित फोरम।',
    descriptionEn: 'Dedicated district forums from Lucknow, Kanpur, Prayagraj, Varanasi to Ballia.',
    icon: MapPin,
    iconBg: 'bg-teal-600',
    action: (props) => scrollToFeedOrNavigate(props)
  },
  {
    id: 'qa',
    titleHi: 'सवाल पूछें व मार्गदर्शन पाएं',
    titleEn: 'Ask Questions & Get Answers',
    descriptionHi: 'वेतन में देरी, EPF/ESI कटौती, अवकाश नियम एवं एजेंसी समस्याओं पर सटीक मार्गदर्शन पाएं।',
    descriptionEn: 'Get peer advice on delayed salary, EPF/ESI queries, leave rules and agency grievances.',
    icon: HelpCircle,
    iconBg: 'bg-[#a21caf]',
    action: (props) => scrollToFeedOrNavigate(props, 'issue')
  },
  {
    id: 'jobs',
    titleHi: 'सेवायोजन भर्ती एवं अवसर',
    titleEn: 'Jobs & Opportunities',
    descriptionHi: 'नई आउटसोर्सिंग भर्तियों, वेतन कैलकुलेटर और प्रमाणित करियर मार्गदर्शन से अपडेट रहें।',
    descriptionEn: 'Track new outsourcing openings, skill certifications, and verified career resources.',
    icon: Briefcase,
    iconBg: 'bg-rose-600',
    action: (props) => props.onNavigate({ type: 'employee-hub' })
  },
  {
    id: 'documents',
    titleHi: 'शासनादेश व दस्तावेज संग्रह',
    titleEn: 'Documents & Circulars',
    descriptionHi: 'प्रमुख शासनादेशों का सार, शिकायत प्रार्थना पत्र प्रारूप और श्रम नियमों के संदर्भ पढ़ें।',
    descriptionEn: 'Read official Govt Order summaries, grievance application templates, and labour rules.',
    icon: FileText,
    iconBg: 'bg-sky-600',
    action: (props) => props.onNavigate({ type: 'gov-orders' })
  },
  {
    id: 'digital-id',
    titleHi: 'कम्युनिटी सदस्यता कार्ड',
    titleEn: 'Community Member Card',
    descriptionHi: 'फोटो, विभाग और जनपद विवरण के साथ अपना व्यक्तिगत कम्युनिटी सदस्य परिचय कार्ड बनाएं।',
    descriptionEn: 'Generate your personal community member card with photo, department, and district details.',
    icon: CreditCard,
    iconBg: 'bg-amber-500',
    action: (props) => props.onOpenDigitalId()
  },
  {
    id: 'alerts',
    titleHi: 'समयबद्ध भर्ती व मानदेय अलर्ट',
    titleEn: 'Timely Alerts & Notices',
    descriptionHi: 'न्यूनतम वेतन संशोधन, अवकाश तालिका और सेवायोजन भर्तियों की अंतिम तिथि कभी न चूकें।',
    descriptionEn: 'Never miss updates on minimum wages, holiday calendars, and recruitment deadlines.',
    icon: Bell,
    iconBg: 'bg-emerald-600',
    action: (props) => props.onNavigate({ type: 'news-list' })
  },
  {
    id: 'network',
    titleHi: 'सुरक्षित एवं गोपनीय मंच',
    titleEn: 'Statewide Employee Network',
    descriptionHi: 'कठोर गोपनीयता नियंत्रण आपकी निजी जानकारी और संपर्क विवरण को पूर्णतः सुरक्षित रखता है।',
    descriptionEn: 'Strict privacy controls ensure your phone number and private details stay confidential.',
    icon: ShieldCheck,
    iconBg: 'bg-indigo-600',
    action: (props) => scrollToFeedOrNavigate(props)
  }
];

export const WhyJoinSection: React.FC<WhyJoinSectionProps> = (props) => {
  let isEnglish = false;
  try {
    const langCtx = useLanguage();
    isEnglish = langCtx.isEnglish;
  } catch {}

  return (
    <section 
      id="why-join-uposn" 
      className="w-full py-5 sm:py-7 bg-slate-50/70 border-b border-slate-200/80"
    >
      <div className="w-full max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto mb-4 sm:mb-6">
          <h2 className="text-2xl sm:text-3xl md:text-[38px] font-bold font-['Newsreader','Playfair_Display',Georgia,serif] text-slate-900 tracking-tight leading-tight text-balance">
            {isEnglish ? (
              <>
                Why Join the <span className="text-[#b85419]">UPCOS Portal</span> &amp; Community
              </>
            ) : (
              <>
                यूपी आउटसोर्स <span className="text-[#b85419]">सूचना एवं संवाद मंच</span> की प्रमुख विशेषताएं
              </>
            )}
          </h2>
          <p className="mt-2 text-xs sm:text-[13px] text-slate-600 leading-relaxed font-normal">
            {isEnglish
              ? 'An independent, secure knowledge ecosystem built for clear guidance, official circulars, and peer support.'
              : 'उत्तर प्रदेश के आउटसोर्स एवं संविदा कर्मियों के लिए सटीक मार्गदर्शन, शासनादेश विश्लेषण व आपसी सहयोग का स्वतंत्र डिजिटल केंद्र।'}
          </p>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-2.5 sm:gap-3">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.id}
                id={`feature-card-${feature.id}`}
                onClick={() => feature.action(props)}
                className="bg-white rounded-xl border border-slate-200/90 p-3 sm:p-3.5 shadow-2xs hover:shadow-xs hover:border-slate-300 transition-all duration-150 flex flex-col justify-between group cursor-pointer"
              >
                <div>
                  <div className="flex items-center gap-2.5 mb-2">
                    <div 
                      className={`w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-white shadow-2xs shrink-0 group-hover:scale-105 transition-transform duration-150 ${feature.iconBg}`}
                    >
                      <Icon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    </div>

                    <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 leading-snug group-hover:text-amber-800 transition-colors">
                      {isEnglish ? feature.titleEn : feature.titleHi}
                    </h3>
                  </div>

                  <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed line-clamp-2">
                    {isEnglish ? feature.descriptionEn : feature.descriptionHi}
                  </p>
                </div>

                <div className="mt-2.5 pt-1.5 border-t border-slate-100/80 flex items-center justify-between text-[10px] sm:text-[11px] font-semibold text-slate-500 group-hover:text-amber-700 transition-colors">
                  <span>{isEnglish ? 'Explore' : 'विस्तार से देखें'}</span>
                  <ArrowRight className="w-3 h-3 -translate-x-0.5 group-hover:translate-x-0 transition-transform" />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
