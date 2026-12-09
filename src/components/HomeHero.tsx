import React from 'react';
import { Calendar, Clock, ArrowRight, TrendingUp, Sparkles, ShieldAlert, MessageSquareQuote } from 'lucide-react';
import { NewsItem, PageView } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { NewsThumbnail } from './NewsThumbnail';

interface HomeHeroProps {
  featuredNews?: NewsItem;
  sidebarNews?: NewsItem[];
  allNews?: NewsItem[];
  onNavigate: (view: PageView) => void;
}

export const HomeHero: React.FC<HomeHeroProps> = ({
  featuredNews,
  sidebarNews,
  allNews,
  onNavigate,
}) => {
  const activeFeatured = featuredNews || (allNews && allNews[0]);
  const feedItems = sidebarNews || (allNews ? allNews.filter((n) => n.id !== activeFeatured?.id) : []);

  let isEnglish = false;
  let t = (k: string, fb?: string) => fb || k;
  try {
    const langCtx = useLanguage();
    isEnglish = langCtx.isEnglish;
    t = langCtx.t;
  } catch {}

  if (!activeFeatured) {
    return null;
  }

  const featuredTitle = isEnglish && activeFeatured.englishTitle ? activeFeatured.englishTitle : activeFeatured.title;

  return (
    <section className="w-full py-6 sm:py-8 bg-slate-50/50">
      <div className="w-full max-w-7xl 2xl:max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8">
        {/* Section Header with subtle styling */}
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-6 bg-blue-900 rounded-full" />
            <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              {t('home.featuredTitle', isEnglish ? 'Featured News & Vital Updates' : 'प्रमुख समाचार एवं मुख्य अपडेट')}
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-500 hidden sm:inline-flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            {t('home.bulletin', isEnglish ? 'Daily Verified Bulletin' : 'दैनिक प्रामाणिक बुलेटिन')}
          </span>
        </div>

        {/* Community Talk Corner Banner */}
        <div 
          onClick={() => onNavigate({ type: 'talk-corner' })}
          className="mb-5 p-3.5 sm:p-4 rounded-2xl bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-950 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer hover:shadow-md transition group border border-blue-800/60"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 font-bold shadow-xs">
              <MessageSquareQuote className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-black bg-amber-400 text-slate-950 px-2 py-0.5 rounded-full uppercase tracking-wider">
                  {isEnglish ? 'OPEN FORUM' : 'खुला संवाद मंच'}
                </span>
                <h3 className="font-bold text-xs sm:text-sm text-white">
                  {t('home.talkCornerBannerTitle', isEnglish ? 'Connect with Outsource Colleagues in Talk Corner' : 'टॉक कॉर्नर (Talk Corner) में प्रदेश भर के आउटसोर्स साथियों से जुड़ें')}
                </h3>
              </div>
              <p className="text-[11px] sm:text-xs text-blue-200 mt-0.5">
                {t('home.talkCornerBannerSub', isEnglish ? 'Discuss wages, EPF, contracts, and departmental policies. Ask questions and share advice.' : 'मानदेय, पीएफ, अनुबंध और विभागीय समस्याओं पर विचार रखें, सवाल पूछें, लाइक व कमेंट करें।')}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1 text-xs font-bold text-amber-300 group-hover:translate-x-1 transition self-end sm:self-auto shrink-0 bg-white/10 px-3 py-1.5 rounded-xl">
            <span>{isEnglish ? 'Join Conversation' : 'संवाद शुरू करें'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
        </div>

        {/* 2-Column Hero Grid: Left Featured Card (60%) + Right Vertical Feed (40%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Main Featured Card */}
          <div className="lg:col-span-7 xl:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden group hover:shadow-md transition duration-300 flex flex-col">
            <NewsThumbnail
              src={activeFeatured.featuredImage}
              alt={featuredTitle}
              priority={true}
              loading="eager"
              thumbWidth={960}
              width={960}
              height={540}
              containerClassName="relative overflow-hidden cursor-pointer aspect-16/9 sm:aspect-21/9 lg:aspect-16/9 bg-slate-200"
              portraitContainerClassName="relative overflow-hidden cursor-pointer aspect-16/9 sm:aspect-21/9 lg:aspect-16/9 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-2"
              landscapeImgClassName="w-full h-full object-cover object-top group-hover:scale-103 transition-transform duration-500"
              portraitImgClassName="w-full h-full object-contain rounded-md group-hover:scale-103 transition-transform duration-500"
              onClick={() => onNavigate({ type: 'news-detail', id: activeFeatured.id })}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-slate-950/20 to-transparent pointer-events-none" />
              
              {/* Floating Badges */}
              <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-2">
                <span className="bg-red-600 text-white font-bold text-xs px-2.5 py-1 rounded-md shadow-sm uppercase tracking-wide">
                  {activeFeatured.category}
                </span>
                <span className="bg-blue-950/80 text-blue-200 backdrop-blur-xs text-xs px-2.5 py-1 rounded-md font-medium">
                  {activeFeatured.department}
                </span>
              </div>

              {/* Bottom Quick Meta */}
              <div className="absolute bottom-3 left-3.5 right-3.5 flex items-center justify-between text-slate-200 text-xs">
                <span className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-3.5 h-3.5 text-amber-400" />
                  {activeFeatured.publicationDate} • {activeFeatured.publishedTime}
                </span>
                <span className="flex items-center gap-1 text-slate-300">
                  <Clock className="w-3.5 h-3.5" />
                  {activeFeatured.readTime}
                </span>
              </div>
            </NewsThumbnail>

            {/* Featured Content Body */}
            <div className="p-5 sm:p-6 flex-1">
              <div>
                <h3 className="text-lg sm:text-2xl font-bold text-slate-900 group-hover:text-blue-900 transition-colors leading-snug mb-3">
                  <a
                    href={`/news/${activeFeatured.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate({ type: 'news-detail', id: activeFeatured.id });
                    }}
                    className="hover:text-blue-900"
                  >
                    {featuredTitle}
                  </a>
                </h3>
                <p className="text-slate-600 text-sm sm:text-base leading-relaxed line-clamp-3">
                  {activeFeatured.shortDescription}
                </p>
              </div>
            </div>
          </div>

          {/* Right Vertical List of 4-5 items */}
          <div className="lg:col-span-5 xl:col-span-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 flex flex-col">
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-red-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  {isEnglish ? 'Top Important News' : 'महत्वपूर्ण शीर्ष समाचार'}
                </h3>
              </div>
              <a
                href="/news"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate({ type: 'news-list' });
                }}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {isEnglish ? 'View All →' : 'सभी देखें →'}
              </a>
            </div>

            <div className="divide-y divide-slate-100 space-y-3 pt-1">
              {(feedItems || []).slice(0, 4).map((item) => {
                const itemTitle = isEnglish && item.englishTitle ? item.englishTitle : item.title;
                return (
                  <a
                    key={item.id}
                    href={`/news/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate({ type: 'news-detail', id: item.id });
                    }}
                    className="pt-3 first:pt-0 cursor-pointer group flex items-start gap-3.5 hover:bg-slate-50/60 p-2 rounded-xl transition"
                  >
                    <NewsThumbnail
                      src={item.featuredImage}
                      alt={itemTitle}
                      thumbWidth={240}
                      width={80}
                      height={80}
                      containerClassName="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-slate-100"
                      portraitContainerClassName="w-20 h-20 rounded-lg overflow-hidden shrink-0 border border-slate-200 bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 flex items-center justify-center p-0.5"
                      landscapeImgClassName="w-full h-full object-cover"
                      portraitImgClassName="w-full h-full object-contain rounded-sm"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-800">
                          {item.category}
                        </span>
                        <span className="text-[10px] text-slate-500">
                          {item.publicationDate}
                        </span>
                      </div>
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-blue-800 transition line-clamp-2 leading-snug">
                        {itemTitle}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 flex items-center justify-between">
                        <span className="truncate">{item.department}</span>
                        <span className="text-blue-600 font-semibold group-hover:translate-x-0.5 transition shrink-0 ml-1">
                          →
                        </span>
                      </p>
                    </div>
                  </a>
                );
              })}
            </div>

            {/* UPCOS reference banner at bottom of sidebar */}
            <div className="mt-4 pt-3 border-t border-slate-100 bg-amber-50/60 rounded-xl p-3 text-xs text-amber-950 border border-amber-200/60 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block">
                  {isEnglish ? 'Independent Source Verification:' : 'स्वतंत्र एवं स्रोत-सत्यापित सूचना:'}
                </span>
                <span>
                  {isEnglish
                    ? 'UPCOS is an independent news & info portal (not a UP Government website). Orders are cross-checked with shasanadesh.up.gov.in & sewayojan.up.nic.in.'
                    : 'UPCOS एक स्वतंत्र सूचना पोर्टल है (सरकारी वेबसाइट नहीं)। समस्त आदेश shasanadesh.up.gov.in व sewayojan.up.nic.in से सत्यापित किए जाते हैं।'}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
