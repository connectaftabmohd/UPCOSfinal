/**
 * Full-Site Static HTML Prerenderer & Sitemap Generator for UPCOS
 * - Reads live records from data/db.json (news, orders, departments, faqs)
 * - Syncs public/sitemap.xml and dist/sitemap.xml with zero broken/404 URLs
 * - Generates static SEO HTML (title, description, canonical, OpenGraph, Twitter, JSON-LD, semantic body)
 *   for every hub, article, government order, department, and policy page.
 */

import fs from 'fs';
import path from 'path';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
const PUBLIC_DIR = path.resolve(process.cwd(), 'public');
const BASE_HTML = path.join(DIST_DIR, 'index.html');
const DB_PATH = path.resolve(process.cwd(), 'data', 'db.json');
const DOMAIN = 'https://upcos.netlify.app';
const SITE_NAME = 'UPCOS – UP Outsource Seva Nigam';
const SITE_SHORT_NAME = 'UPCOS';

if (!fs.existsSync(BASE_HTML)) {
  console.log('Skipping prerender: dist/index.html does not exist yet.');
  process.exit(0);
}

const template = fs.readFileSync(BASE_HTML, 'utf-8');

const escapeHtmlAttr = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const escapeHtmlText = (str = '') =>
  String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

const resolveAbsoluteImageUrl = (img = '') => {
  const trimmed = String(img || '').trim();
  if (!trimmed) return `${DOMAIN}/og-banner.jpg`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `${DOMAIN}${trimmed.startsWith('/') ? '' : '/'}${trimmed}`;
};

const optimizePrerenderThumb = (img = '', width = 400) => {
  const src = String(img || '').trim();
  if (!src) return '/og-banner.webp';
  if (src.includes('images.unsplash.com')) {
    try {
      const parsed = new URL(src);
      parsed.searchParams.set('w', String(width));
      parsed.searchParams.set('q', width >= 800 ? '78' : '72');
      parsed.searchParams.set('fm', 'webp');
      parsed.searchParams.set('auto', 'format');
      parsed.searchParams.set('fit', 'crop');
      return parsed.toString();
    } catch {
      return src;
    }
  }
  if (width <= 760 && /^\/assets\/[^/]+\.jpg$/i.test(src)) {
    return src.replace(/\.jpg$/i, '-sm.webp');
  }
  return src;
};

const renderInlineFormatting = (text = '') =>
  escapeHtmlText(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

const renderFullContentHtml = (lines = []) => {
  if (!Array.isArray(lines) || lines.length === 0) return '';
  const chunks = [];
  let i = 0;

  while (i < lines.length) {
    const raw = String(lines[i] || '').trim();
    if (!raw) {
      i++;
      continue;
    }

    if (raw.startsWith('#### ')) {
      chunks.push(`<h4>${renderInlineFormatting(raw.slice(5))}</h4>`);
      i++;
    } else if (raw.startsWith('### ')) {
      chunks.push(`<h3>${renderInlineFormatting(raw.slice(4))}</h3>`);
      i++;
    } else if (raw.startsWith('## ')) {
      chunks.push(`<h2>${renderInlineFormatting(raw.slice(3))}</h2>`);
      i++;
    } else if (raw.startsWith('# ')) {
      chunks.push(`<h2>${renderInlineFormatting(raw.slice(2))}</h2>`);
      i++;
    } else if (raw.startsWith('> ')) {
      chunks.push(`<blockquote style="border-left:4px solid #f59e0b;padding-left:1rem;color:#334155;margin:1rem 0;">${renderInlineFormatting(raw.slice(2))}</blockquote>`);
      i++;
    } else if (raw.startsWith('|')) {
      const tableRows = [];
      while (i < lines.length && String(lines[i] || '').trim().startsWith('|')) {
        const rowStr = String(lines[i]).trim();
        const isSeparator = /^\|[\s\-:|]+\|$/.test(rowStr);
        if (!isSeparator) {
          const cells = rowStr
            .split('|')
            .slice(1, -1)
            .map((c) => c.trim());
          tableRows.push(cells);
        }
        i++;
      }
      if (tableRows.length > 0) {
        const [header, ...bodyRows] = tableRows;
        const thead = `<thead><tr>${header.map((h) => `<th>${renderInlineFormatting(h)}</th>`).join('')}</tr></thead>`;
        const tbody =
          bodyRows.length > 0
            ? `<tbody>${bodyRows.map((row) => `<tr>${row.map((c) => `<td>${renderInlineFormatting(c)}</td>`).join('')}</tr>`).join('')}</tbody>`
            : '';
        chunks.push(`<table>${thead}${tbody}</table>`);
      }
    } else if (raw.startsWith('- ') || raw.startsWith('* ') || raw.startsWith('• ')) {
      const listItems = [];
      while (i < lines.length) {
        const cur = String(lines[i] || '').trim();
        if (cur.startsWith('- ') || cur.startsWith('* ') || cur.startsWith('• ')) {
          listItems.push(`<li>${renderInlineFormatting(cur.slice(2))}</li>`);
          i++;
        } else {
          break;
        }
      }
      chunks.push(`<ul>${listItems.join('')}</ul>`);
    } else {
      chunks.push(`<p>${renderInlineFormatting(raw)}</p>`);
      i++;
    }
  }

  return chunks.join('\n');
};

let dbData = { news: [], orders: [], departments: [], faqs: [] };
if (fs.existsSync(DB_PATH)) {
  try {
    dbData = JSON.parse(fs.readFileSync(DB_PATH, 'utf-8'));
  } catch (err) {
    console.warn('Warning: Could not parse data/db.json:', err.message);
  }
}

const newsList = Array.isArray(dbData.news) ? dbData.news : [];
const ordersList = Array.isArray(dbData.orders) ? dbData.orders : [];
const departmentsList = Array.isArray(dbData.departments) ? dbData.departments : [];
const faqsList = Array.isArray(dbData.faqs) ? dbData.faqs : [];

const latestDate = newsList[0]?.publicationDate || '2026-12-03';

const SITE_HEADER = `
  <header role="banner" class="sticky top-0 z-40 bg-white/95 border-b border-slate-200 w-full">
    <div class="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3 flex flex-wrap items-center justify-between gap-4">
      <a href="/" class="flex items-center gap-2.5 shrink-0 no-underline text-slate-900 font-extrabold">
        <img src="/logo-sm.webp" alt="UPCOS – UP Outsource Seva Nigam Independent Portal Logo" width="46" height="46" decoding="async" class="w-11 h-11 rounded-full object-cover" />
        <span class="text-sm sm:text-base font-extrabold text-slate-900">UPCOS – उत्तर प्रदेश आउटसोर्स सेवा समाचार</span>
      </a>
      <nav aria-label="Primary Navigation" class="flex flex-wrap items-center gap-3 text-xs sm:text-sm font-bold text-slate-700">
        <a href="/news" class="hover:text-blue-900">ताज़ा खबरें</a>
        <a href="/shasanadesh" class="hover:text-blue-900">शासनादेश</a>
        <a href="/departments" class="hover:text-blue-900">विभाग</a>
        <a href="/employee-hub" class="hover:text-blue-900">कर्मचारी केंद्र</a>
        <a href="/employee-community" class="hover:text-blue-900">कर्मचारी संवाद</a>
        <a href="/contact-us" class="hover:text-blue-900">संपर्क करें</a>
      </nav>
    </div>
  </header>
`;

const NAV_LINKS = `
  <nav aria-label="Primary Portal Navigation" style="margin-top:1.5rem;padding-top:1rem;border-top:1px solid #e2e8f0;font-size:0.9rem;">
    <a href="/">मुख्य पृष्ठ (Home)</a> |
    <a href="/news">ताज़ा खबरें (News)</a> |
    <a href="/shasanadesh">शासनादेश (Orders)</a> |
    <a href="/departments">विभाग (Departments)</a> |
    <a href="/employee-hub">कर्मचारी हब (Employee Hub)</a> |
    <a href="/employee-community">कर्मचारी संवाद (Community)</a> |
    <a href="/about-us">हमारे बारे में (About Us)</a> |
    <a href="/contact-us">संपर्क करें (Contact)</a> |
    <a href="/privacy-policy">गोपनीयता नीति (Privacy Policy)</a> |
    <a href="/disclaimer">अस्वीकरण (Disclaimer)</a> |
    <a href="/terms-and-conditions">नियम एवं शर्तें (Terms)</a> |
    <a href="/sitemap">साइटमैप (Sitemap)</a>
  </nav>
`;

const SITE_FOOTER = `
  <footer role="contentinfo" style="background:#0f172a;color:#cbd5e1;padding:2rem 1rem;margin-top:2rem;border-top:1px solid #1e293b;font-family:sans-serif;font-size:0.9rem;line-height:1.7;">
    <div style="max-width:1100px;margin:0 auto;">
      <p><strong>UPCOS – UP Outsource Seva Nigam</strong> — उत्तर प्रदेश आउटसोर्स एवं संविदा कर्मचारियों के लिए स्वतंत्र समाचार, शासनादेश एवं सेवा सूचना मंच।</p>
      <p>
        <strong>सोशल मीडिया पर जुड़ें (Follow Us):</strong>
        <a href="https://www.facebook.com/people/UP-outsource-Seva-Nigam-News-and-Information/61580301641301/" target="_blank" rel="noopener noreferrer me" style="color:#93c5fd;">Facebook</a> |
        <a href="https://x.com/UPOutsource" target="_blank" rel="noopener noreferrer me" style="color:#93c5fd;">X (Twitter)</a> |
        <a href="https://t.me/UPOutsource" target="_blank" rel="noopener noreferrer me" style="color:#93c5fd;">Telegram</a> |
        <a href="https://www.youtube.com/@UPOutsource" target="_blank" rel="noopener noreferrer me" style="color:#93c5fd;">YouTube</a> |
        <a href="https://www.instagram.com/upoutsource" target="_blank" rel="noopener noreferrer me" style="color:#93c5fd;">Instagram</a> |
        <a href="https://whatsapp.com/channel/0029VaUPOutsource" target="_blank" rel="noopener noreferrer me" style="color:#93c5fd;">WhatsApp</a>
      </p>
      <p>
        <strong>नीति एवं वैधानिक पृष्ठ:</strong>
        <a href="/about-us" style="color:#fde68a;">About Us</a> |
        <a href="/contact-us" style="color:#fde68a;">Contact Us</a> |
        <a href="/privacy-policy" style="color:#fde68a;">Privacy Policy</a> |
        <a href="/disclaimer" style="color:#fde68a;">Disclaimer</a> |
        <a href="/terms-and-conditions" style="color:#fde68a;">Terms &amp; Conditions</a> |
        <a href="/editorial-policy" style="color:#fde68a;">Editorial Policy</a> |
        <a href="/fact-checking-policy" style="color:#fde68a;">Fact-Checking</a> |
        <a href="/correction-policy" style="color:#fde68a;">Corrections</a> |
        <a href="/copyright-policy" style="color:#fde68a;">Copyright</a> |
        <a href="/advertise" style="color:#fde68a;">Advertise</a> |
        <a href="/sitemap" style="color:#fde68a;">Sitemap</a>
      </p>
      <p>संपर्क ईमेल: <a href="mailto:contact@uposn.in" style="color:#93c5fd;">contact@uposn.in</a> | स्थान: लखनऊ, उत्तर प्रदेश</p>
      <p>© 2026 UPCOS – UP Outsource Seva Nigam. All Rights Reserved. यह उत्तर प्रदेश सरकार की आधिकारिक वेबसाइट नहीं है।</p>
    </div>
  </footer>
`;

const makeBreadcrumbList = (crumbs) => ({
  '@type': 'BreadcrumbList',
  itemListElement: crumbs.map((c, idx) => ({
    '@type': 'ListItem',
    position: idx + 1,
    name: c.name,
    item: c.url
  }))
});

const homeBodySnippet = `
  <div class="w-full bg-slate-50 text-slate-900">
    ${SITE_HEADER}
    <main class="w-full">
      <section class="w-full relative overflow-hidden bg-gradient-to-b from-[#fbf7ee] via-[#faf5eb] to-[#f8fafc]/50 pt-7 sm:pt-11 md:pt-14 pb-9 sm:pb-12 md:pb-16 border-b border-amber-100/70">
        <div class="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#fdf8ed] border border-[#ecd29b] text-[#874e14] text-xs sm:text-[13px] font-semibold mb-4 sm:mb-6">
            <span>स्वतंत्र राज्य स्तरीय आउटसोर्स कर्मचारी समाचार एवं सूचना मंच (गैर-सरकारी)</span>
          </div>
          <h1 class="max-w-4xl mx-auto text-2xl sm:text-4xl md:text-5xl lg:text-[52px] font-bold tracking-tight leading-[1.15] sm:leading-[1.12] text-[#0f172a]">
            उत्तर प्रदेश के आउटसोर्स कर्मचारियों का
            <span class="block mt-1 sm:mt-2 text-[#b85419]">स्वतंत्र सूचना एवं संवाद मंच</span>
          </h1>
          <p class="max-w-2xl sm:max-w-3xl mx-auto mt-4 sm:mt-5 text-sm sm:text-base md:text-[17px] text-[#4b5563] leading-relaxed font-normal px-2 sm:px-0">
            शासनादेशों का सरल विश्लेषण, सेवायोजन आउटसोर्स भर्ती अपडेट, ईपीएफ-ईएसआई नियम व वेतन कैलकुलेटर एक स्थान पर पढ़ें और प्रदेश भर के साथियों से संवाद करें।
          </p>
          <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3 sm:gap-4 mt-6 sm:mt-8 max-w-md sm:max-w-none mx-auto">
            <a href="/employee-community" class="min-h-[44px] px-6 sm:px-7 py-3 rounded-xl bg-[#ea580c] text-white font-bold text-sm sm:text-base flex items-center justify-center">कम्युनिटी फीड देखें</a>
            <a href="/shasanadesh" class="min-h-[44px] px-5 sm:px-6 py-3 rounded-xl bg-[#fffbf2] border border-[#edd5a4] text-[#78350f] font-bold text-sm sm:text-base flex items-center justify-center">शासनादेश एवं परिपत्र देखें</a>
          </div>
          <div class="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-5 max-w-4xl mx-auto mt-9 sm:mt-12 pt-7 sm:pt-9 border-t border-amber-200/50">
            <div class="p-3.5 sm:p-4 rounded-2xl bg-white/70 border border-amber-100"><div class="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#9a3412]">75</div><div class="text-xs text-[#6b7280] font-semibold mt-1">यूपी जनपद कवरेज</div></div>
            <div class="p-3.5 sm:p-4 rounded-2xl bg-white/70 border border-amber-100"><div class="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#9a3412]">10+</div><div class="text-xs text-[#6b7280] font-semibold mt-1">प्रमुख विभागीय अनुभाग</div></div>
            <div class="p-3.5 sm:p-4 rounded-2xl bg-white/70 border border-amber-100"><div class="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#9a3412]">25+</div><div class="text-xs text-[#6b7280] font-semibold mt-1">सत्यापित लेख एवं गाइड</div></div>
            <div class="p-3.5 sm:p-4 rounded-2xl bg-white/70 border border-amber-100"><div class="text-xl sm:text-2xl md:text-3xl font-extrabold text-[#9a3412]">100%</div><div class="text-xs text-[#6b7280] font-semibold mt-1">निःशुल्क एवं स्वतंत्र मंच</div></div>
          </div>
        </div>
      </section>
      <div class="max-w-5xl mx-auto px-4 py-8 space-y-8 text-sm leading-relaxed">
        <p class="text-xs text-slate-600">
          प्रकाशक: <strong>UPCOS Editorial Team</strong> |
          अद्यतन तिथि: <time datetime="${escapeHtmlAttr(latestDate)}T09:30:00+05:30">${escapeHtmlText(latestDate)}</time>
        </p>
        <section aria-label="प्रमुख पोर्टल अनुभाग (Portal Directory)">
          <h2 class="text-lg font-bold mb-2">प्रमुख अनुभाग एवं सेवाएं</h2>
          <ul class="list-disc pl-5 space-y-1">
            <li><a href="/shasanadesh"><strong>शासनादेश विश्लेषण</strong></a> — उत्तर प्रदेश शासन के कार्मिक, वित्त एवं सचिवालय विभाग द्वारा जारी आउटसोर्सिंग संबंधी शासनादेशों व परिपत्रों का सरल हिंदी विश्लेषण।</li>
            <li><a href="/news"><strong>नवीन सूचनाएं एवं ताज़ा खबरें</strong></a> — प्रदेश के सरकारी विभागों में आउटसोर्स मानदेय बढ़ोतरी, सेवायोजन भर्ती और महत्वपूर्ण आदेशों के ताज़ा अपडेट।</li>
            <li><a href="/departments"><strong>विभागवार सूचना</strong></a> — स्वास्थ्य, शिक्षा, पंचायती राज, समाज कल्याण, ऊर्जा व नगर निकाय सहित सभी प्रमुख विभागों की आउटसोर्सिंग जानकारी।</li>
            <li><a href="/employee-hub"><strong>कर्मचारी केंद्र एवं पूछताछ</strong></a> — वेतन श्रेणियां, ईपीएफ-ईएसआई वेतन कैलकुलेटर, अवकाश नियम और अक्सर पूछे जाने वाले प्रश्नों (FAQ) के उत्तर।</li>
            <li><a href="/employee-community"><strong>कर्मचारी संवाद व लॉगिन</strong></a> — 75 जनपदों के आउटसोर्स कर्मचारियों के लिए स्वतंत्र संवाद, प्रोफाइल एवं समस्या मार्गदर्शन मंच।</li>
            <li><a href="/contact-us"><strong>हमसे संपर्क करें</strong></a> — संपादकीय टीम से संपर्क करें, शासनादेश सत्यापन अनुरोध भेजें या अपनी समस्या व सुझाव साझा करें।</li>
          </ul>
        </section>
        <section>
          <h2 class="text-lg font-bold mb-3">नवीनतम समाचार एवं भर्ती अपडेट</h2>
          <ul class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            ${newsList
              .slice(0, 6)
              .map(
                (n) =>
                  `<li class="bg-white p-3 rounded-xl border border-slate-200">
                    <a href="/news/${escapeHtmlAttr(n.slug)}" class="block font-bold text-slate-900">
                      <img src="${escapeHtmlAttr(optimizePrerenderThumb(n.featuredImage || '/og-banner.webp', 360))}" alt="${escapeHtmlAttr(n.title)}" width="360" height="202" loading="lazy" decoding="async" class="w-full h-auto rounded-lg mb-2 object-cover" />
                      <strong>${escapeHtmlText(n.title)}</strong>
                    </a>
                    <span class="text-xs text-slate-500"><time datetime="${escapeHtmlAttr(n.publicationDate || latestDate)}">${escapeHtmlText(n.publicationDate || latestDate)}</time></span>
                  </li>`
              )
              .join('\n            ')}
          </ul>
        </section>
        <section>
          <h2 class="text-lg font-bold mb-2">प्रमुख शासनादेश (UP Government Orders)</h2>
          <ul class="list-disc pl-5 space-y-1">
            ${ordersList
              .slice(0, 5)
              .map(
                (o) =>
                  `<li><a href="/shasanadesh/${escapeHtmlAttr(o.slug)}">${escapeHtmlText(o.orderNumber)}: ${escapeHtmlText(o.title)}</a> (<time datetime="${escapeHtmlAttr(o.date || latestDate)}">${escapeHtmlText(o.date || latestDate)}</time>)</li>`
              )
              .join('\n            ')}
          </ul>
        </section>
        <section>
          <h2 class="text-lg font-bold mb-2">विभागीय सूचना केंद्र</h2>
          <ul class="list-disc pl-5 space-y-1">
            ${departmentsList
              .map(
                (d) =>
                  `<li><a href="/departments/${escapeHtmlAttr(d.id)}">${escapeHtmlText(d.name)} (${escapeHtmlText(d.englishName)})</a></li>`
              )
              .join('\n            ')}
          </ul>
        </section>
        <section>
          <h2 class="text-lg font-bold mb-2">कर्मचारी सूचना हब – अक्सर पूछे जाने वाले प्रश्न (FAQ)</h2>
          ${faqsList
            .map(
              (f) => `<div class="mb-2"><h3 class="font-bold">${escapeHtmlText(f.question)}</h3><p class="text-slate-700">${escapeHtmlText(f.answer)}</p></div>`
            )
            .join('\n          ')}
        </section>
        <section>
          <h2 class="text-lg font-bold mb-1">स्वतंत्र सूचना अस्वीकरण</h2>
          <p>यह एक स्वतंत्र सूचना और जन-जागरूकता पोर्टल है और उत्तर प्रदेश सरकार या किसी सरकारी विभाग की आधिकारिक वेबसाइट नहीं है। आधिकारिक सत्यापन हेतु सदैव shasanadesh.up.gov.in एवं sewayojan.up.nic.in का उपयोग करें।</p>
        </section>
        ${NAV_LINKS}
      </div>
    </main>
    ${SITE_FOOTER}
  </div>
`;

const staticRoutes = [
  {
    path: 'news',
    title: 'ताज़ा खबरें एवं विभागीय समाचार – UPCOS',
    description:
      'उत्तर प्रदेश आउटसोर्सिंग एवं संविदा कर्मचारियों से जुड़े नवीनतम समाचार, मानदेय वृद्धि एवं सेवायोजन भर्ती सूचनाएं।',
    changefreq: 'daily',
    priority: '0.95',
    lastmod: latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: 'ताज़ा खबरें एवं विभागीय समाचार – UPCOS',
          url: `${DOMAIN}/news`,
          inLanguage: 'hi-IN'
        },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'ताज़ा खबरें (News)', url: `${DOMAIN}/news` }
        ])
      ]
    },
    bodySnippet: `
      <main style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.7;">
        <h1>ताज़ा खबरें एवं विभागीय समाचार (Latest UP Outsource News)</h1>
        <p>उत्तर प्रदेश के विभिन्न विभागों में कार्यरत आउटसोर्स कर्मियों के वेतन, ईपीएफ, ईएसआई और सेवायोजन भर्ती से जुड़े नवीनतम अपडेट।</p>
        <ul>
          ${newsList
            .map(
              (n) =>
                `<li><a href="/news/${escapeHtmlAttr(n.slug)}">${escapeHtmlText(n.title)}</a></li>`
            )
            .join('\n          ')}
        </ul>
        ${NAV_LINKS}
      </main>
    `
  },
  {
    path: 'shasanadesh',
    title: 'शासनादेश एवं विधिक परिपत्र (Shasanadesh) – UPCOS',
    description:
      'उत्तर प्रदेश शासन के कार्मिक, वित्त एवं अन्य विभागों द्वारा जारी आउटसोर्सिंग संबंधी आधिकारिक शासनादेश।',
    changefreq: 'daily',
    priority: '0.95',
    lastmod: ordersList[0]?.date || latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: 'उत्तर प्रदेश आउटसोर्सिंग शासनादेश संग्रह',
          url: `${DOMAIN}/shasanadesh`,
          inLanguage: 'hi-IN'
        },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'शासनादेश (Shasanadesh)', url: `${DOMAIN}/shasanadesh` }
        ])
      ]
    },
    bodySnippet: `
      <main style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.7;">
        <h1>उत्तर प्रदेश आउटसोर्सिंग शासनादेश संग्रह (Government Orders)</h1>
        <p>शासकीय विभागों एवं सचिवालय प्रशासन द्वारा जारी आउटसोर्स कर्मचारियों से संबंधित महत्वपूर्ण आदेश व परिपत्र।</p>
        <ul>
          ${ordersList
            .map(
              (o) =>
                `<li><a href="/shasanadesh/${escapeHtmlAttr(o.slug)}">${escapeHtmlText(o.orderNumber)} – ${escapeHtmlText(o.title)}</a></li>`
            )
            .join('\n          ')}
        </ul>
        ${NAV_LINKS}
      </main>
    `
  },
  {
    path: 'departments',
    title: 'विभागीय मार्गदर्शिका एवं सूचना – UPCOS',
    description:
      'स्वास्थ्य, शिक्षा, पंचायती राज, ऊर्जा समेत उ.प्र. के सभी प्रमुख सरकारी विभागों के आउटसोर्स कर्मचारी आदेश।',
    changefreq: 'weekly',
    priority: '0.95',
    lastmod: latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          name: 'उत्तर प्रदेश विभागीय आउटसोर्स सूचना केंद्र',
          url: `${DOMAIN}/departments`,
          inLanguage: 'hi-IN'
        },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'विभाग (Departments)', url: `${DOMAIN}/departments` }
        ])
      ]
    },
    bodySnippet: `
      <main style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.7;">
        <h1>उत्तर प्रदेश विभागीय आउटसोर्स सूचना केंद्र</h1>
        <p>उ.प्र. के सभी प्रमुख सरकारी विभागों के आउटसोर्स कर्मचारियों से जुड़े समाचार व शासनादेश।</p>
        <ul>
          ${departmentsList
            .map(
              (d) =>
                `<li><a href="/departments/${escapeHtmlAttr(d.id)}">${escapeHtmlText(d.name)} (${escapeHtmlText(d.englishName)})</a> – ${escapeHtmlText(d.description)}</li>`
            )
            .join('\n          ')}
        </ul>
        ${NAV_LINKS}
      </main>
    `
  },
  {
    path: 'employee-hub',
    title: 'कर्मचारी सूचना हब एवं वेतन कैलकुलेटर – UPCOS',
    description:
      'वेतन श्रेणियां, ईपीएफ-ईएसआई कैलकुलेटर, अवकाश नियम और कर्मचारी अधिकार संबंधी विस्तृत जानकारी।',
    changefreq: 'weekly',
    priority: '0.95',
    lastmod: latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'FAQPage',
          mainEntity: faqsList.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: { '@type': 'Answer', text: f.answer }
          }))
        },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'कर्मचारी हब (Employee Hub)', url: `${DOMAIN}/employee-hub` }
        ])
      ]
    },
    bodySnippet: `
      <main style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.7;">
        <h1>कर्मचारी सूचना हब एवं वेतन कैलकुलेटर (Employee Hub)</h1>
        <p>आउटसोर्सिंग कर्मियों के लिए श्रेणीवार इन-हैंड वेतन गणना, EPF (12%) तथा ESI (0.75% / 3.25%) अंशदान व सामान्य प्रश्न उत्तर।</p>
        ${faqsList
          .map(
            (f) => `<section><h2>${escapeHtmlText(f.question)}</h2><p>${escapeHtmlText(f.answer)}</p></section>`
          )
          .join('\n        ')}
        ${NAV_LINKS}
      </main>
    `
  },
  {
    path: 'employee-community',
    title: 'कर्मचारी संवाद एवं विचार मंच – UPCOS',
    description:
      'उत्तर प्रदेश के 75 जनपदों के आउटसोर्स कर्मचारियों का स्वतंत्र संवाद, समस्या साझा एवं सहायता मंच।',
    changefreq: 'daily',
    priority: '0.90',
    lastmod: latestDate,
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'कर्मचारी संवाद (Community)', url: `${DOMAIN}/employee-community` }
      ])
    },
    bodySnippet: `
      <main style="max-width:800px;margin:2rem auto;padding:1rem;font-family:sans-serif;">
        <h1>उत्तर प्रदेश आउटसोर्स कर्मचारी संवाद मंच (Community Forum)</h1>
        <p>जनपदवार आउटसोर्स कर्मचारी अनुभव साझा करें, वेतन/पीएफ समस्याओं पर मार्गदर्शन पाएं और अन्य साथियों से जुड़ें।</p>
        ${NAV_LINKS}
      </main>
    `
  },
  {
    path: 'about-us',
    title: 'हमारे बारे में (About Us) – UPCOS',
    description:
      'UPCOS का परिचय, उद्देश्य, स्वतंत्र पहचान और उत्तर प्रदेश आउटसोर्सिंग कर्मचारियों के सशक्तिकरण का मिशन।',
    changefreq: 'monthly',
    priority: '0.85',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'AboutPage', name: 'About UPCOS', url: `${DOMAIN}/about-us`, inLanguage: 'hi-IN' },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'हमारे बारे में (About Us)', url: `${DOMAIN}/about-us` }
        ])
      ]
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>हमारे बारे में (About UPCOS Portal)</h1>
        <p><strong>UPCOS (UP Outsource Seva Nigam News &amp; Information)</strong> उत्तर प्रदेश राज्य के विभिन्न राजकीय विभागों, निदेशालयों, परिषदों, स्वायत्त निकायों एवं सार्वजनिक उपक्रमों में आउटसोर्सिंग व संविदा पर सेवारत लाखों कार्मिकों तथा रोजगार के इच्छुक युवाओं को समर्पित एक <em>स्वतंत्र, निष्पक्ष एवं गैर-सरकारी सूचना मंच</em> है।</p>
        <h2>1. हमारा विजन एवं मिशन (Mission &amp; Vision)</h2>
        <p>हमारा प्राथमिक उद्देश्य “आउटसोर्स कर्मचारियों की हर जरूरी खबर, एक जगह” के संकल्प को साकार करना है। स्वास्थ्य, बेसिक व माध्यमिक शिक्षा, पंचायती राज, नगर विकास, ऊर्जा (UPPCL), महिला एवं बाल विकास, व्यवसायिक शिक्षा और परिवहन विभाग में तैनात कर्मियों को अक्सर शासनादेशों, मानदेय संशोधन और ईपीएफ-ईएसआई अधिकारों की प्रामाणिक जानकारी समय पर नहीं मिल पाती। UPCOS इस डिजिटल अंतर को पाटने का कार्य करता है।</p>
        <h2>2. मंच द्वारा प्रदान की जाने वाली प्रमुख सुविधाएं</h2>
        <ul>
          <li>सत्यापित शासनादेशों (Shasanadesh) का सरल हिंदी भाषा में विश्लेषणात्मक सार-संक्षेप।</li>
          <li>न्यूनतम पारिश्रमिक, श्रेणीवार वेतन दरें तथा इन-हैंड सैलरी गणना गाइड (Salary &amp; EPF Calculator)।</li>
          <li>ईपीएफ (12%) व ईएसआई (0.75% + 3.25% नियोक्ता अंशदान) के नियम व पासबुक जांच प्रक्रिया।</li>
          <li>सेवायोजन पोर्टल (sewayojan.up.nic.in) व जेम (GeM) पोर्टल आउटसोर्सिंग भर्ती विज्ञप्तियों का संपूर्ण विश्लेषण।</li>
          <li>अनुबंध नवीनीकरण, सवेतन साप्ताहिक अवकाश, मातृत्व अवकाश व शिकायत निवारण (CM Helpline 1076) मार्गदर्शिका।</li>
        </ul>
        <h2>3. स्वतंत्र पहचान एवं संपादकीय जवाबदेही</h2>
        <p>UPCOS किसी भी सरकारी विभाग, मंत्रालय अथवा सेवा प्रदाता एजेंसी का आधिकारिक निकाय नहीं है। पोर्टल का संचालन <strong>UPCOS Editorial Desk (लखनऊ, उत्तर प्रदेश)</strong> द्वारा किया जाता है। किसी भी सुधार या सत्यापन हेतु <a href="mailto:contact@uposn.in">contact@uposn.in</a> पर संपर्क करें।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'contact-us',
    title: 'संपर्क सूत्र एवं संपादकीय डेस्क (Contact Us) – UPCOS',
    description:
      'संपादकीय टीम से संपर्क, शिकायत निवारण, सूचना सत्यापन एवं सुझाव प्रेषण प्रपत्र।',
    changefreq: 'monthly',
    priority: '0.90',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'ContactPage', name: 'Contact UPCOS', url: `${DOMAIN}/contact-us`, inLanguage: 'hi-IN' },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'संपर्क करें (Contact Us)', url: `${DOMAIN}/contact-us` }
        ])
      ]
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>संपर्क एवं सुझाव (Contact Us)</h1>
        <p>यदि आपके पास उत्तर प्रदेश के आउटसोर्स या संविदा कर्मचारियों से जुड़ी कोई प्रामाणिक खबर, शासनादेश संदर्भ, लेख में त्रुटि सुधार या सुझाव है, तो आप हमारी संपादकीय टीम से सीधे संपर्क कर सकते हैं।</p>
        <h2>संपादकीय संपर्क विवरण</h2>
        <ul>
          <li><strong>आधिकारिक ईमेल:</strong> <a href="mailto:contact@uposn.in">contact@uposn.in</a> (24–48 कार्यघंटों में उत्तर)</li>
          <li><strong>संपादकीय कार्यालय:</strong> लखनऊ, उत्तर प्रदेश (स्वतंत्र डिजिटल सूचना डेस्क)</li>
          <li><strong>वेबसाइट:</strong> <a href="${DOMAIN}/">${DOMAIN}</a></li>
        </ul>
        <h2>आधिकारिक सरकारी हेल्पलाइन संदर्भ (शिकायत निवारण हेतु)</h2>
        <p>ध्यान दें कि UPCOS कोई सरकारी पोर्टल नहीं है; किसी विभाग या एजेंसी के विरुद्ध आधिकारिक वेतन अथवा पीएफ शिकायत दर्ज कराने के लिए निम्नलिखित राजकीय हेल्पलाइन एवं पोर्टल का उपयोग करें:</p>
        <ul>
          <li><strong>मुख्यमंत्री हेल्पलाइन (UP CM Helpline):</strong> 1076</li>
          <li><strong>ईपीएफओ / श्रम शिकायत टोल-फ्री संदर्भ:</strong> 155214 / epfigms.gov.in</li>
          <li><strong>जनसुनवाई पोर्टल (IGRS UP):</strong> jansunwai.up.nic.in</li>
        </ul>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'privacy-policy',
    title: 'गोपनीयता नीति (Privacy Policy) – UPCOS',
    description: 'डेटा गोपनीयता, कुकीज, Google AdSense अनुपालन एवं उपयोगकर्ता अधिकारों का संपूर्ण विवरण।',
    changefreq: 'monthly',
    priority: '0.70',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'गोपनीयता नीति (Privacy Policy)', url: `${DOMAIN}/privacy-policy` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>गोपनीयता नीति (Privacy Policy)</h1>
        <p><em>अंतिम अद्यतन: 03 दिसम्बर 2026</em></p>
        <p><strong>UPCOS (UP Outsource Seva Nigam News &amp; Information)</strong> अपने पाठकों एवं उपयोगकर्ताओं की निजता का पूर्ण सम्मान करता है। यह नीति स्पष्ट करती है कि हमारी वेबसाइट (<a href="${DOMAIN}/">${DOMAIN}</a>) पर विज़िट के दौरान कौन सी सूचनाएं एकत्रित की जाती हैं, कुकीज़ का उपयोग कैसे किया जाता है और आपके डेटा संरक्षण अधिकार क्या हैं।</p>
        <h2>1. सूचना संकलन एवं उपयोग</h2>
        <p>हम उपयोगकर्ताओं से कभी भी कोई गोपनीय बैंक खाता विवरण, पिन, ओटीपी, आधार बायोमेट्रिक अथवा ईपीएफओ पासवर्ड नहीं मांगते। संपर्क फॉर्म या न्यूज़लेटर के माध्यम से स्वेच्छा से भेजा गया नाम, जनपद या ईमेल केवल संवाद, सुधार अनुरोध व अपडेट भेजने के लिए प्रयुक्त होता है। हम व्यक्तिगत डेटा को किसी तृतीय-पक्ष को बेचते या किराए पर नहीं देते।</p>
        <h2>2. कुकीज़ एवं Google AdSense विज्ञापन नीति</h2>
        <p>हमारी वेबसाइट पर निःशुल्क सूचना सेवाओं के संचालन हेतु <strong>Google AdSense</strong> का उपयोग किया जाता है। गूगल तथा उसके प्रमाणित विज्ञापन साझेदार कुकीज़ (जैसे DART व विज्ञापन कुकीज़) की सहायता से हमारी साइट व अन्य वेबसाइटों पर आपके पिछले विज़िट के आधार पर प्रासंगिक विज्ञापन प्रदर्शित कर सकते हैं।</p>
        <ul>
          <li>गूगल विज्ञापनों में डेटा उपयोग की विस्तृत जानकारी: <a href="https://policies.google.com/technologies/ads" target="_blank" rel="noopener noreferrer">Google Advertising Privacy &amp; Terms</a></li>
          <li>वैयक्तिकृत विज्ञापन बंद करने के लिए: <a href="https://www.google.com/settings/ads" target="_blank" rel="noopener noreferrer">Google Ads Settings</a> अथवा <a href="https://www.aboutads.info/choices/" target="_blank" rel="noopener noreferrer">aboutads.info</a></li>
        </ul>
        <h2>3. वेब एनालिटिक्स, बाह्य लिंक एवं डेटा अधिकार</h2>
        <p>पेज गति और तकनीकी सुरक्षा हेतु मानक सर्वर लॉग्स का गैर-पहचान योग्य विश्लेषण किया जाता है। सरकारी पोर्टलों (shasanadesh.up.gov.in, sewayojan.up.nic.in) की बाह्य लिंक नीतियों के लिए वे संबंधित विभाग उत्तरदायी हैं। DPDP Act 2023 व GDPR के तहत अपना संपर्क डेटा हटवाने हेतु <a href="mailto:contact@uposn.in">contact@uposn.in</a> पर ईमेल करें।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'disclaimer',
    title: 'अस्वीकरण एवं विधिक नीति (Disclaimer) – UPCOS',
    description: 'गैर-सरकारी स्पष्टीकरण, अनधिकृत सूचना निषेध एवं विधिक सूचना अस्वीकरण।',
    changefreq: 'monthly',
    priority: '0.70',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'अस्वीकरण (Disclaimer)', url: `${DOMAIN}/disclaimer` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>अस्वीकरण नीति (Legal Disclaimer &amp; Transparency)</h1>
        <p><strong>महत्वपूर्ण स्पष्टीकरण:</strong> “UPCOS (UP Outsource Seva Nigam News &amp; Information) एक स्वतंत्र समाचार एवं सूचना मंच है। यह उत्तर प्रदेश सरकार, किसी सरकारी विभाग, आयोग अथवा निगम की आधिकारिक वेबसाइट नहीं है।”</p>
        <h2>1. सूचना का शैक्षिक व मार्गदर्शक स्वरूप</h2>
        <p>इस वेबसाइट पर प्रकाशित समस्त समाचार, शासनादेश सारांश, ईपीएफ-ईएसआई नियम, श्रेणीवार मानदेय दरें और सेवायोजन भर्ती विश्लेषण केवल जन-जागरूकता, पारदर्शिता और कर्मचारी मार्गदर्शन के उद्देश्य से उपलब्ध कराए जाते हैं।</p>
        <h2>2. भर्ती या रोजगार की कोई गारंटी नहीं</h2>
        <p>UPCOS किसी भी पद पर नियुक्ति, भर्ती या चयन की कोई गारंटी अथवा दावा नहीं करता। उत्तर प्रदेश में आउटसोर्सिंग भर्तियां केवल आधिकारिक सेवायोजन पोर्टल (sewayojan.up.nic.in) व अधिकृत सेवा प्रदाता एजेंसियों के माध्यम से संपन्न होती हैं। किसी भी व्यक्ति या बिचौलिये को नौकरी के नाम पर धनराशि न दें।</p>
        <h2>3. मूल सरकारी अभिलेख सर्वोपरि</h2>
        <p>प्रत्येक आलेख से पूर्व तथ्यों की सावधानीपूर्वक जांच की जाती है; फिर भी किसी प्रशासनिक, वित्तीय या विधिक निर्णय से पूर्व संबंधित विभाग द्वारा जारी मूल हस्ताक्षरित शासनादेश (<a href="https://shasanadesh.up.gov.in" target="_blank" rel="noopener noreferrer">shasanadesh.up.gov.in</a>) ही अंतिम एवं मान्य होगा।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'terms-and-conditions',
    title: 'नियम एवं शर्तें (Terms & Conditions) – UPCOS',
    description: 'UPCOS वेबसाइट उपयोग की सामान्य शर्तें, बौद्धिक संपदा अधिकार एवं आचरण नियम।',
    changefreq: 'monthly',
    priority: '0.60',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'नियम एवं शर्तें (Terms & Conditions)', url: `${DOMAIN}/terms-and-conditions` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>नियम एवं शर्तें (Terms and Conditions)</h1>
        <p>UPCOS पोर्टल (<a href="${DOMAIN}/">${DOMAIN}</a>) का उपयोग करने पर आप निम्नलिखित नियमों एवं शर्तों से सहमत माने जाएंगे:</p>
        <h2>1. उपयोग की अनुमति</h2>
        <p>इस पोर्टल पर उपलब्ध समाचारों, तालिकाओं और मार्गदर्शिकाओं का उपयोग केवल व्यक्तिगत, शैक्षिक एवं गैर-व्यावसायिक सूचनात्मक उद्देश्य से किया जा सकता है। अनधिकृत स्वचालित स्क्रैपिंग, स्पैम या वेबसाइट की सुरक्षा को बाधित करने वाली गतिविधियां वर्जित हैं।</p>
        <h2>2. बौद्धिक संपदा अधिकार</h2>
        <p>वेबसाइट का डिज़ाइन, ब्रांड पहचान, व्याख्यात्मक हिंदी सार और संकलित डेटा संरचना UPCOS की बौद्धिक संपदा है। सार्वजनिक सरकारी परिपत्रों को छोड़कर हमारे मूल संपादकीय लेखों का पूर्ण पुनरुत्पादन स्रोत के स्पष्ट श्रेय (Attribution) के बिना वर्जित है।</p>
        <h2>3. उपयोगकर्ता आचरण एवं दायित्व सीमा</h2>
        <p>कम्युनिटी संवाद अथवा संपर्क फॉर्म में किसी भी प्रकार की अभद्र भाषा, भ्रामक अफवाह, द्वेषपूर्ण या अवैध सामग्री पोस्ट करना प्रतिबंधित है। उल्लंघन की स्थिति में संबंधित उपयोगकर्ता की पहुंच प्रतिबंधित की जा सकती है।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'editorial-policy',
    title: 'संपादकीय नीति (Editorial Policy) – UPCOS',
    description: 'स्वतंत्रता, निष्पक्षता, स्रोत प्रमाणिकता एवं पत्रकारिता सत्यनिष्ठा के मानक।',
    changefreq: 'monthly',
    priority: '0.60',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'संपादकीय नीति (Editorial Policy)', url: `${DOMAIN}/editorial-policy` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>संपादकीय नीति (Editorial Policy)</h1>
        <p>UPCOS उत्तर प्रदेश के आउटसोर्स व संविदा कर्मचारियों के हित में निष्पक्ष, तथ्य-आधारित और उत्तरदायी डिजिटल पत्रकारिता के उच्च मानकों का पालन करता है।</p>
        <h2>1. संपादकीय स्वतंत्रता</h2>
        <p>हमारी संपादकीय टीम किसी भी राजनीतिक दल, मैनपावर सेवा प्रदाता एजेंसी अथवा व्यावसायिक दबाव समूह से सर्वथा स्वतंत्र होकर कार्य करती है। विज्ञापन और संपादकीय सामग्री के बीच स्पष्ट विभाजन बनाए रखा जाता है।</p>
        <h2>2. प्राथमिक स्रोतों का स्पष्ट उल्लेख</h2>
        <p>प्रत्येक समाचार, भर्ती रिपोर्ट और शासनादेश विश्लेषण में मूल स्रोत (जैसे शासनादेश संख्या, जारीकर्ता विभाग, दिनांक एवं आधिकारिक पोर्टल लिंक) का स्पष्ट उल्लेख किया जाता है ताकि पाठक स्वयं सत्यापन कर सकें।</p>
        <h2>3. क्लिक-बेट एवं भ्रामक शीर्षकों से परहेज</h2>
        <p>हम सनसनीखेज या भ्रामक दावों (Clickbait) का विरोध करते हैं। केवल वही तथ्य प्रकाशित किए जाते हैं जो प्रामाणिक विभागीय परिपत्र या आधिकारिक सेवायोजन रिक्ति विवरण में दर्ज हों।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'fact-checking-policy',
    title: 'तथ्य-जांच नीति (Fact-Checking Policy) – UPCOS',
    description: 'शासनादेशों एवं सरकारी परिपत्रों के सत्यापन की कठोर तथ्य-जांच प्रक्रिया।',
    changefreq: 'monthly',
    priority: '0.60',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'तथ्य-जांच नीति (Fact-Checking Policy)', url: `${DOMAIN}/fact-checking-policy` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>तथ्य-जांच नीति (Fact-Checking Policy)</h1>
        <p>सोशल मीडिया पर आउटसोर्सिंग कर्मियों के वेतन, नियमितीकरण और भर्तियों से जुड़े अनेक अपुष्ट व फर्जी पत्र प्रसारित होते रहते हैं। UPCOS प्रकाशन से पूर्व तीन-स्तरीय तथ्य-जांच प्रक्रिया अपनाता है:</p>
        <h2>1. प्राथमिक सरकारी स्रोत से मिलान</h2>
        <p>किसी भी शासनादेश या भर्ती विज्ञप्ति को तब तक प्रकाशित नहीं किया जाता जब तक उसका मिलान आधिकारिक वेब पोर्टल (जैसे shasanadesh.up.gov.in, sewayojan.up.nic.in, epfindia.gov.in) पर पत्रांक, डिजिटल हस्ताक्षर अथवा क्यूआर कोड से न कर लिया जाए।</p>
        <h2>2. आंकड़ों व श्रेणियों का सत्यापन</h2>
        <p>मानदेय गणना, EPF/ESIC प्रतिशत और आयु/शैक्षिक योग्यता विवरण को मूल रिक्ति तालिका के साथ दोबारा जांचा जाता है ताकि किसी भी अंक या शर्त में त्रुटि न रहे।</p>
        <h2>3. भ्रामक सूचना का खंडन</h2>
        <p>यदि कोई संदिग्ध या जाली आदेश कर्मचारियों में भ्रम फैला रहा है, तो हमारी संपादकीय टीम प्रमाणों सहित उसका स्पष्टीकरण प्रकाशित करती है।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'correction-policy',
    title: 'संशोधन एवं अद्यतन नीति (Corrections Policy) – UPCOS',
    description: 'पारदर्शी त्रुटि सुधार, सुधार समय-सारिणी एवं पाठक फीडबैक तंत्र।',
    changefreq: 'monthly',
    priority: '0.60',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'संशोधन नीति (Corrections Policy)', url: `${DOMAIN}/correction-policy` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>संशोधन एवं अद्यतन नीति (Corrections Policy)</h1>
        <p>UPCOS अपनी संपादकीय गलतियों को पारदर्शी तरीके से स्वीकार करने और शीघ्र सुधार करने के लिए प्रतिबद्ध है।</p>
        <h2>1. 24 घंटे के भीतर सुधार समय-सीमा</h2>
        <p>यदि किसी प्रकाशित लेख, मानदेय तालिका, अंतिम तिथि अथवा पद संख्या में कोई लिपिकीय या तथ्यात्मक भूल पाई जाती है, तो पुष्टि के 24 घंटे के भीतर सुधार करके अद्यतन तिथि दर्ज की जाती है।</p>
        <h2>2. पाठक सुधार अनुरोध प्रक्रिया</h2>
        <p>पाठक किसी भी त्रुटि की सूचना <a href="/contact-us">Contact Us पृष्ठ</a> अथवा <a href="mailto:contact@uposn.in">contact@uposn.in</a> पर भेज सकते हैं, जिसमें लेख का लिंक व सही संदर्भ दस्तावेज संलग्न हो।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'copyright-policy',
    title: 'कॉपीराइट नीति (Copyright Policy) – UPCOS',
    description: 'सार्वजनिक शासकीय परिपत्र, उचित उपयोग (Fair Use) एवं कॉपीराइट सुरक्षा दिशानिर्देश।',
    changefreq: 'monthly',
    priority: '0.60',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'कॉपीराइट नीति (Copyright Policy)', url: `${DOMAIN}/copyright-policy` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>कॉपीराइट एवं बौद्धिक संपदा नीति (Copyright Policy)</h1>
        <p>सरकार द्वारा जारी गजट एवं सार्वजनिक शासनादेश जन-सूचना अभिलेख के अंतर्गत आते हैं। UPCOS इन दस्तावेजों के आधार पर मौलिक हिंदी विश्लेषण, तुलनात्मक तालिकाएं और कर्मचारी मार्गदर्शिकाएं तैयार करता है।</p>
        <h2>1. उचित उपयोग (Fair Use)</h2>
        <p>कर्मचारी जागरूकता के लिए हमारे संपादकीय सारांश का संदर्भ स्रोत (UPCOS लिंक) देते हुए सीमित उद्धरण किया जा सकता है, किंतु संपूर्ण लेखों की हूबहू नकल या व्यावसायिक पुनर्प्रकाशन अनुमति के बिना वर्जित है।</p>
        <h2>2. कॉपीराइट / सामग्री हटाने का अनुरोध (DMCA)</h2>
        <p>यदि किसी कॉपीराइट धारक को किसी सामग्री के उपयोग पर आपत्ति है, तो कृपया प्रमाण सहित <a href="mailto:contact@uposn.in">contact@uposn.in</a> पर सूचित करें; सत्यापन उपरांत त्वरित कार्यवाही की जाएगी।</p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'advertise',
    title: 'विज्ञापन नीति (Advertise With Us) – UPCOS',
    description: 'कर्मचारी हितैषी विज्ञापन दिशानिर्देश एवं Google AdSense अनुपालन नीति।',
    changefreq: 'monthly',
    priority: '0.60',
    lastmod: '2026-12-03',
    schema: {
      '@context': 'https://schema.org',
      ...makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'विज्ञापन नीति (Advertise)', url: `${DOMAIN}/advertise` }
      ])
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.8;">
        <h1>विज्ञापन दिशानिर्देश (Advertise With Us)</h1>
        <p>UPCOS उत्तर प्रदेश के आउटसोर्स एवं संविदा कार्मिकों के लिए समर्पित सूचना मंच है। हमारे पोर्टल पर प्रदर्शित सभी विज्ञापन <strong>Google AdSense कार्यक्रम नीतियों</strong> एवं उच्च नैतिक मानकों के अधीन होते हैं।</p>
        <h2>सख्त वर्जित विज्ञापन श्रेणियां</h2>
        <p>नौकरी या चयन के नाम पर शुल्क मांगने वाली अनधिकृत एजेंसियां, सट्टेबाजी, भ्रामक निवेश योजनाएं अथवा कर्मचारियों को गुमराह करने वाले विज्ञापन पोर्टल पर पूर्णतः प्रतिबंधित हैं।</p>
        <h2>स्वीकृत विज्ञापन श्रेणियां</h2>
        <ul>
          <li>कौशल विकास, कंप्यूटर एवं व्यावसायिक प्रशिक्षण संस्थान</li>
          <li>प्रतियोगी परीक्षा पुस्तकें, शैक्षिक पोर्टल एवं डिजिटल संसाधन</li>
          <li>कर्मचारी बीमा, स्वास्थ्य सुरक्षा एवं वित्तीय साक्षरता सेवाएं</li>
        </ul>
        <p>विज्ञापन पूछताछ के लिए संपर्क करें: <a href="mailto:contact@uposn.in">contact@uposn.in</a></p>
        ${NAV_LINKS}
      </article>
    `
  },
  {
    path: 'sitemap',
    title: 'साइटमैप (Sitemap) – UPCOS',
    description: 'UPCOS पोर्टल के सभी समाचार, शासनादेश, विभाग, भर्ती सूचनाएं एवं नीति पृष्ठों की संपूर्ण सूची।',
    changefreq: 'daily',
    priority: '0.60',
    lastmod: latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': 'CollectionPage', name: 'UPCOS Website Sitemap', url: `${DOMAIN}/sitemap`, inLanguage: 'hi-IN' },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'साइटमैप (Sitemap)', url: `${DOMAIN}/sitemap` }
        ])
      ]
    },
    bodySnippet: `
      <main style="max-width:900px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.7;">
        <h1>UPCOS वेबसाइट साइटमैप (Complete Sitemap)</h1>
        <p>ताज़ा समाचार, सेवायोजन भर्ती सूचनाएं, शासनादेश, विभाग और नीति पृष्ठों की संपूर्ण सूची (<a href="/sitemap.xml">XML Sitemap</a> | <a href="/news-sitemap.xml">Google News Sitemap</a>)।</p>
        <h2>नवीनतम समाचार एवं भर्ती अपडेट</h2>
        <ul>
          ${newsList
            .map((n) => `<li><a href="/news/${escapeHtmlAttr(n.slug)}">${escapeHtmlText(n.title)}</a> (${escapeHtmlText(n.publicationDate)})</li>`)
            .join('\n          ')}
        </ul>
        <h2>प्रमुख शासनादेश (Government Orders)</h2>
        <ul>
          ${ordersList
            .map((o) => `<li><a href="/shasanadesh/${escapeHtmlAttr(o.slug)}">${escapeHtmlText(o.orderNumber)}: ${escapeHtmlText(o.title)}</a></li>`)
            .join('\n          ')}
        </ul>
        <h2>सरकारी विभाग (Departments)</h2>
        <ul>
          ${departmentsList
            .map((d) => `<li><a href="/departments/${escapeHtmlAttr(d.id)}">${escapeHtmlText(d.name)} (${escapeHtmlText(d.englishName)})</a></li>`)
            .join('\n          ')}
        </ul>
        ${NAV_LINKS}
      </main>
    `
  }
];

// Dynamically build routes for all News Articles
const newsRoutes = newsList.map((article, idx) => {
  const canonicalUrl = `${DOMAIN}/news/${article.slug}`;
  const jobNodes = Array.isArray(article.jobPostings)
    ? article.jobPostings.map((job, jIdx) => {
        const hasRange =
          typeof job.salaryMinValue === 'number' &&
          typeof job.salaryMaxValue === 'number' &&
          job.salaryMaxValue > job.salaryMinValue;
        return {
          '@type': 'JobPosting',
          '@id': `${canonicalUrl}#job-${job.identifier || jIdx + 1}`,
          title: job.title,
          description: job.description,
          url: canonicalUrl,
          directApply: false,
          identifier: {
            '@type': 'PropertyValue',
            name: 'UP Sewayojan Outsource',
            value: job.identifier || `${article.id}-${jIdx + 1}`
          },
          datePosted: job.datePosted || article.publicationDate,
          validThrough: job.validThrough,
          employmentType: job.employmentType || 'CONTRACTOR',
          hiringOrganization: {
            '@type': 'Organization',
            name: job.hiringOrganization,
            sameAs: job.sameAs || article.sourceUrl || 'https://sewayojan.up.nic.in',
            logo: `${DOMAIN}/logo.png`
          },
          jobLocation: {
            '@type': 'Place',
            address: {
              '@type': 'PostalAddress',
              addressLocality: job.locality,
              addressRegion: job.region || 'Uttar Pradesh',
              addressCountry: job.country || 'IN'
            }
          },
          applicantLocationRequirements: {
            '@type': 'State',
            name: job.region || 'Uttar Pradesh'
          },
          baseSalary: {
            '@type': 'MonetaryAmount',
            currency: job.salaryCurrency || 'INR',
            value: hasRange
              ? {
                  '@type': 'QuantitativeValue',
                  minValue: job.salaryMinValue,
                  maxValue: job.salaryMaxValue,
                  unitText: job.salaryUnit || 'MONTH'
                }
              : {
                  '@type': 'QuantitativeValue',
                  value: job.salaryValue,
                  unitText: job.salaryUnit || 'MONTH'
                }
          },
          ...(job.qualifications ? { qualifications: job.qualifications } : {}),
          ...(job.experienceRequirements ? { experienceRequirements: job.experienceRequirements } : {})
        };
      })
    : [];

  const fullText = [article.shortDescription || '', ...(Array.isArray(article.fullContent) ? article.fullContent : [])].join(' ');
  const wordCount = fullText.trim().split(/\s+/).filter(Boolean).length;

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'NewsArticle',
        mainEntityOfPage: { '@type': 'WebPage', '@id': canonicalUrl },
        headline: article.title,
        alternativeHeadline: article.englishTitle || article.title,
        image: [resolveAbsoluteImageUrl(article.featuredImage)],
        datePublished: article.publicationDate,
        dateModified: article.publicationDate,
        inLanguage: 'hi-IN',
        isAccessibleForFree: true,
        articleSection: article.category,
        wordCount,
        keywords: Array.isArray(article.tags) ? article.tags.join(', ') : '',
        author: [{ '@type': 'Person', name: article.author, url: `${DOMAIN}/about-us` }],
        publisher: {
          '@type': 'NewsMediaOrganization',
          '@id': `${DOMAIN}/#organization`,
          name: 'UPCOS – UP Outsource Seva Nigam',
          url: DOMAIN,
          logo: { '@type': 'ImageObject', url: `${DOMAIN}/logo.png`, width: 1024, height: 1024 }
        },
        description: article.shortDescription
      },
      makeBreadcrumbList([
        { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
        { name: 'ताज़ा खबरें (News)', url: `${DOMAIN}/news` },
        { name: article.title, url: canonicalUrl }
      ]),
      ...jobNodes
    ]
  };

  const highlightsHtml = Array.isArray(article.keyHighlights)
    ? `<ul>${article.keyHighlights.map((h) => `<li>${escapeHtmlText(h)}</li>`).join('')}</ul>`
    : '';
  const bodyHtml = renderFullContentHtml(article.fullContent);

  return {
    path: `news/${article.slug}`,
    title: `${article.title} | UP Outsource Seva Nigam`,
    description: article.shortDescription,
    image: resolveAbsoluteImageUrl(article.featuredImage),
    ogType: 'article',
    publishedTime: article.publicationDate,
    section: article.category,
    changefreq: idx < 5 ? 'daily' : 'weekly',
    priority: idx < 3 ? '0.95' : '0.85',
    lastmod: article.publicationDate || latestDate,
    schema,
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.7;">
        <h1>${escapeHtmlText(article.title)}</h1>
        <p style="font-size:0.9rem;color:#475569;">
          लेखक: <strong>${escapeHtmlText(article.author || 'रोजगार डेस्क, UPCOS')}</strong> |
          प्रकाशन तिथि: <time datetime="${escapeHtmlAttr(article.publicationDate || latestDate)}">${escapeHtmlText(article.publicationDate || latestDate)}</time>
        </p>
        <figure style="margin:1rem 0;">
          <img src="${escapeHtmlAttr(optimizePrerenderThumb(article.featuredImage || '/og-banner.webp', 960))}" alt="${escapeHtmlAttr(article.title)}" width="960" height="540" fetchpriority="high" decoding="async" style="max-width:100%;height:auto;border-radius:10px;" />
        </figure>
        <p>${escapeHtmlText(article.shortDescription)}</p>
        ${highlightsHtml}
        ${bodyHtml}
        <p>स्रोत: ${escapeHtmlText(article.source)}</p>
        ${NAV_LINKS}
      </article>
    `
  };
});

// Dynamically build routes for all Government Orders
const orderRoutes = ordersList.map((order) => {
  const canonicalUrl = `${DOMAIN}/shasanadesh/${order.slug}`;
  const fullAnalysisHtml = order.fullText
    ? `<h2>विस्तृत संपादकीय विश्लेषण एवं कार्मिक प्रभाव</h2>${order.fullText
        .split('\n\n')
        .map((p) => `<p>${renderInlineFormatting(p.trim())}</p>`)
        .join('')}`
    : '';
  return {
    path: `shasanadesh/${order.slug}`,
    title: `${order.orderNumber}: ${order.title} – UPCOS शासनादेश`,
    description: order.summary,
    ogType: 'article',
    changefreq: 'monthly',
    priority: order.isImportant ? '0.90' : '0.80',
    lastmod: order.date || latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'DigitalDocument',
          '@id': `${canonicalUrl}#order`,
          name: order.title,
          identifier: order.orderNumber,
          datePublished: order.date,
          description: order.summary,
          inLanguage: 'hi-IN',
          url: canonicalUrl,
          publisher: {
            '@type': 'NewsMediaOrganization',
            '@id': `${DOMAIN}/#organization`,
            name: SITE_NAME,
            url: DOMAIN
          }
        },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'शासनादेश (Shasanadesh)', url: `${DOMAIN}/shasanadesh` },
          { name: order.orderNumber, url: canonicalUrl }
        ])
      ]
    },
    bodySnippet: `
      <article style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.75;">
        <h1>${escapeHtmlText(order.orderNumber)}: ${escapeHtmlText(order.title)}</h1>
        <p style="font-size:0.9rem;color:#475569;">
          विभाग: <strong>${escapeHtmlText(order.department)}</strong> |
          जारी दिनांक: <time datetime="${escapeHtmlAttr(order.date || latestDate)}">${escapeHtmlText(order.date || latestDate)}</time> |
          श्रेणी: ${escapeHtmlText(order.category)}
        </p>
        <h2>शासनादेश का सारांश</h2>
        <p>${escapeHtmlText(order.summary)}</p>
        <h2>मुख्य विधिक बिंदु व अनुपालन निर्देश</h2>
        <ul>${(order.keyPoints || []).map((k) => `<li>${escapeHtmlText(k)}</li>`).join('')}</ul>
        ${fullAnalysisHtml}
        <p style="font-size:0.9rem;color:#334155;">मूल आधिकारिक संदर्भ: <strong>${escapeHtmlText(order.officialSource)}</strong> (${escapeHtmlText(order.officialSourceUrl)})। किसी भी विधिक कार्यवाही से पूर्व कृपया <a href="https://shasanadesh.up.gov.in" target="_blank" rel="noopener noreferrer">shasanadesh.up.gov.in</a> पर मूल प्रति सत्यापित करें।</p>
        ${NAV_LINKS}
      </article>
    `
  };
});

// Dynamically build routes for all Departments
const deptRoutes = departmentsList.map((dept) => {
  const canonicalUrl = `${DOMAIN}/departments/${dept.id}`;
  const relatedNews = newsList.filter(
    (n) => n.departmentId === dept.id || (n.department && n.department.includes(dept.name.substring(0, 4)))
  );
  const relatedOrders = ordersList.filter(
    (o) => o.departmentId === dept.id || (o.department && o.department.includes(dept.name.substring(0, 4)))
  );
  return {
    path: `departments/${dept.id}`,
    title: `${dept.name} (${dept.englishName}) – आउटसोर्स समाचार व शासनादेश | UPCOS`,
    description: dept.description,
    changefreq: 'weekly',
    priority: '0.80',
    lastmod: latestDate,
    schema: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'CollectionPage',
          '@id': `${canonicalUrl}#collection`,
          name: dept.name,
          description: dept.description,
          url: canonicalUrl,
          inLanguage: 'hi-IN'
        },
        makeBreadcrumbList([
          { name: SITE_SHORT_NAME, url: `${DOMAIN}/` },
          { name: 'विभाग (Departments)', url: `${DOMAIN}/departments` },
          { name: dept.name, url: canonicalUrl }
        ])
      ]
    },
    bodySnippet: `
      <main style="max-width:850px;margin:2rem auto;padding:1rem;font-family:sans-serif;line-height:1.75;">
        <h1>${escapeHtmlText(dept.name)} (${escapeHtmlText(dept.englishName)})</h1>
        <p>${escapeHtmlText(dept.description)}</p>
        <h2>आउटसोर्सिंग कार्य एवं कार्मिक अधिकार मार्गदर्शन</h2>
        <p>उत्तर प्रदेश शासन के <strong>${escapeHtmlText(dept.name)}</strong> के अंतर्गत सेवा प्रदाता एजेंसियों एवं सेवायोजन पोर्टल के माध्यम से तैनात आउटसोर्स कार्मिकों को श्रेणीवार न्यूनतम मानदेय, सीधे बैंक खाते में (DBT) वेतन भुगतान, 12% ईपीएफ तथा ईएसआई (3.25% नियोक्ता + 0.75% कर्मचारी) सामाजिक सुरक्षा लाभ प्राप्त करने का अधिकार है। वेतन गणना, यूएएन पासबुक जांच एवं शिकायत निवारण (CM Helpline 1076) की विस्तृत मार्गदर्शिका हेतु हमारा <a href="/employee-hub">कर्मचारी सूचना हब</a> और <a href="/shasanadesh">शासनादेश संग्रह</a> देखें।</p>
        ${
          relatedNews.length > 0
            ? `<h2>विभागीय समाचार एवं भर्ती अपडेट</h2><ul>${relatedNews
                .map((n) => `<li><a href="/news/${escapeHtmlAttr(n.slug)}">${escapeHtmlText(n.title)}</a> — ${escapeHtmlText(n.shortDescription)}</li>`)
                .join('')}</ul>`
            : `<p>इस विभाग से संबंधित नवीनतम आउटसोर्सिंग अपडेट और भर्तियों के लिए <a href="/news">ताज़ा समाचार पृष्ठ</a> नियमित रूप से देखें।</p>`
        }
        ${
          relatedOrders.length > 0
            ? `<h2>संबंधित शासनादेश एवं परिपत्र</h2><ul>${relatedOrders
                .map((o) => `<li><a href="/shasanadesh/${escapeHtmlAttr(o.slug)}">${escapeHtmlText(o.orderNumber)}: ${escapeHtmlText(o.title)}</a></li>`)
                .join('')}</ul>`
            : `<p>सामान्य मानदेय एवं ईपीएफ अनुपालन हेतु प्रमुख <a href="/shasanadesh">शासनादेश</a> का अवलोकन करें।</p>`
        }
        ${NAV_LINKS}
      </main>
    `
  };
});

const allRoutes = [...staticRoutes, ...newsRoutes, ...orderRoutes, ...deptRoutes];

// Write updated root dist/index.html with crawlable homepage markup and EmployeeHub FAQPage JSON-LD
const homeFaqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': `${DOMAIN}/#faq`,
  url: `${DOMAIN}/`,
  inLanguage: 'hi-IN',
  name: 'कर्मचारी सूचना हब – अक्सर पूछे जाने वाले प्रश्न (FAQ)',
  mainEntity: faqsList.map((f) => ({
    '@type': 'Question',
    name: f.question,
    acceptedAnswer: { '@type': 'Answer', text: f.answer }
  }))
};
const rootHtml = template
  .replace(/<meta name="publish_date" content=".*?" \/>/i, `<meta name="publish_date" content="${escapeHtmlAttr(latestDate)}" />`)
  .replace(/<meta name="date" content=".*?" \/>/i, `<meta name="date" content="${escapeHtmlAttr(latestDate)}" />`)
  .replace(/<meta property="article:published_time" content=".*?" \/>/i, `<meta property="article:published_time" content="${escapeHtmlAttr(latestDate)}T09:30:00+05:30" />`)
  .replace(/<meta property="article:modified_time" content=".*?" \/>/i, `<meta property="article:modified_time" content="${escapeHtmlAttr(latestDate)}T09:30:00+05:30" />`)
  .replace(/<meta property="og:updated_time" content=".*?" \/>/i, `<meta property="og:updated_time" content="${escapeHtmlAttr(latestDate)}T09:30:00+05:30" />`)
  .replace(
    '</head>',
    `  <script id="jsonld-home-faq-schema" type="application/ld+json">${JSON.stringify(homeFaqSchema)}</script>\n</head>`
  )
  .replace('<div id="root"></div>', `<div id="root">${homeBodySnippet}</div>`);
fs.writeFileSync(BASE_HTML, rootHtml, 'utf-8');
console.log('Prerendered: /index.html');

const WEBSITE_NODE = {
  '@type': 'WebSite',
  '@id': `${DOMAIN}/#website`,
  url: `${DOMAIN}/`,
  name: SITE_SHORT_NAME,
  alternateName: [SITE_NAME, 'उत्तर प्रदेश आउटसोर्स सेवा निगम (UPCOS)', 'UP Outsource Seva Nigam', 'UPCOS Portal'],
  description: 'उत्तर प्रदेश आउटसोर्स सेवा निगम (UPCOS) समाचार एवं कर्मचारी पोर्टल — शासनादेश, सेवायोजन भर्ती, मानदेय अपडेट और ईपीएफ-ईएसआई जानकारी का स्वतंत्र मंच।',
  inLanguage: ['hi-IN', 'en-IN'],
  publisher: { '@id': `${DOMAIN}/#organization` },
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: `${DOMAIN}/search?q={search_term_string}`
    },
    'query-input': 'required name=search_term_string'
  }
};

const ORGANIZATION_NODE = {
  '@type': 'NewsMediaOrganization',
  '@id': `${DOMAIN}/#organization`,
  name: SITE_NAME,
  alternateName: [SITE_SHORT_NAME, 'UP Outsource Seva Nigam'],
  url: `${DOMAIN}/`,
  description: 'Independent information and awareness portal for Uttar Pradesh outsourced and contractual employees.',
  foundingLocation: 'Uttar Pradesh, India',
  logo: {
    '@type': 'ImageObject',
    url: `${DOMAIN}/logo.png`,
    width: 1024,
    height: 1024
  },
  sameAs: [
    'https://www.facebook.com/people/UP-outsource-Seva-Nigam-News-and-Information/61580301641301/',
    'https://x.com/UPOutsource',
    'https://t.me/UPOutsource',
    'https://www.youtube.com/@UPOutsource',
    'https://www.instagram.com/upoutsource'
  ],
  publishingPrinciples: `${DOMAIN}/editorial-policy`
};

// Prerender every route HTML file
allRoutes.forEach((r) => {
  const targetDir = path.join(DIST_DIR, r.path);
  if (!fs.existsSync(targetDir)) {
    fs.mkdirSync(targetDir, { recursive: true });
  }

  const canonicalUrl = `${DOMAIN}/${r.path}`;
  const safeTitle = escapeHtmlAttr(r.title);
  const safeTitleText = escapeHtmlText(r.title);
  const safeDesc = escapeHtmlAttr(r.description);
  const routeDate = r.publishedTime || r.lastmod || latestDate;
  const routeDateIso = routeDate.includes('T') ? routeDate : `${routeDate}T09:30:00+05:30`;
  const routeDateShort = routeDate.slice(0, 10);
  let html = template;

  html = html.replace(/<title>.*?<\/title>/i, `<title>${safeTitleText}</title>`);
  html = html.replace(/<meta name="title" content=".*?" \/>/i, `<meta name="title" content="${safeTitle}" />`);
  html = html.replace(/<meta name="application-name" content=".*?" \/>/i, `<meta name="application-name" content="${escapeHtmlAttr(SITE_SHORT_NAME)}" />`);
  html = html.replace(/<meta name="publisher" content=".*?" \/>/i, `<meta name="publisher" content="${escapeHtmlAttr(SITE_NAME)}" />`);
  html = html.replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${safeDesc}" />`);
  html = html.replace(/<meta name="publish_date" content=".*?" \/>/i, `<meta name="publish_date" content="${escapeHtmlAttr(routeDateShort)}" />`);
  html = html.replace(/<meta name="date" content=".*?" \/>/i, `<meta name="date" content="${escapeHtmlAttr(routeDateShort)}" />`);
  html = html.replace(/<meta property="article:published_time" content=".*?" \/>/i, `<meta property="article:published_time" content="${escapeHtmlAttr(routeDateIso)}" />`);
  html = html.replace(/<meta property="article:modified_time" content=".*?" \/>/i, `<meta property="article:modified_time" content="${escapeHtmlAttr(routeDateIso)}" />`);
  html = html.replace(/<meta property="og:updated_time" content=".*?" \/>/i, `<meta property="og:updated_time" content="${escapeHtmlAttr(routeDateIso)}" />`);
  html = html.replace(/<link rel="canonical" href=".*?" \/>/i, `<link rel="canonical" href="${canonicalUrl}" />`);
  html = html.replace(/<link rel="alternate" hreflang="hi-IN" href=".*?" \/>/i, `<link rel="alternate" hreflang="hi-IN" href="${canonicalUrl}" />`);
  html = html.replace(/<link rel="alternate" hreflang="x-default" href=".*?" \/>/i, `<link rel="alternate" hreflang="x-default" href="${canonicalUrl}" />`);
  html = html.replace(/<meta property="og:site_name" content=".*?" \/>/i, `<meta property="og:site_name" content="${escapeHtmlAttr(SITE_SHORT_NAME)}" />`);
  html = html.replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${safeTitle}" />`);
  html = html.replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${safeDesc}" />`);
  html = html.replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${canonicalUrl}" />`);
  html = html.replace(/<meta property="og:image:alt" content=".*?" \/>/i, `<meta property="og:image:alt" content="${safeTitle}" />`);
  html = html.replace(/<meta name="twitter:url" content=".*?" \/>/i, `<meta name="twitter:url" content="${canonicalUrl}" />`);
  html = html.replace(/<meta name="twitter:title" content=".*?" \/>/i, `<meta name="twitter:title" content="${safeTitle}" />`);
  html = html.replace(/<meta name="twitter:description" content=".*?" \/>/i, `<meta name="twitter:description" content="${safeDesc}" />`);
  html = html.replace(/<meta name="twitter:image:alt" content=".*?" \/>/i, `<meta name="twitter:image:alt" content="${safeTitle}" />`);

  if (r.ogType) {
    html = html.replace(/<meta property="og:type" content=".*?" \/>/i, `<meta property="og:type" content="${escapeHtmlAttr(r.ogType)}" />`);
  }

  const resolvedImg = resolveAbsoluteImageUrl(r.image);
  const safeImg = escapeHtmlAttr(resolvedImg);
  html = html.replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${safeImg}" />`);
  html = html.replace(/<meta property="og:image:secure_url" content=".*?" \/>/i, `<meta property="og:image:secure_url" content="${safeImg}" />`);
  html = html.replace(/<meta name="twitter:image" content=".*?" \/>/i, `<meta name="twitter:image" content="${safeImg}" />`);

  if (r.image && resolvedImg !== `${DOMAIN}/og-banner.jpg`) {
    // Remove default 1376x768 banner dimensions when an article uses its own photo
    html = html.replace(/\s*<meta property="og:image:type" content=".*?" \/>/i, '');
    html = html.replace(/\s*<meta property="og:image:width" content=".*?" \/>/i, '');
    html = html.replace(/\s*<meta property="og:image:height" content=".*?" \/>/i, '');
  }

  const routeWebPageNode = {
    '@type': 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: r.title,
    description: r.description,
    isPartOf: { '@id': `${DOMAIN}/#website` },
    about: { '@id': `${DOMAIN}/#organization` },
    datePublished: routeDateIso,
    dateModified: routeDateIso,
    inLanguage: 'hi-IN',
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: resolvedImg
    }
  };

  let routeExtraNodes = [];
  if (r.schema) {
    if (Array.isArray(r.schema['@graph'])) {
      routeExtraNodes = r.schema['@graph'];
    } else {
      const { ['@context']: _ctx, ...rest } = r.schema;
      routeExtraNodes = [rest];
    }
  }

  const unifiedPrimarySchema = {
    '@context': 'https://schema.org',
    '@graph': [WEBSITE_NODE, ORGANIZATION_NODE, routeWebPageNode, ...routeExtraNodes]
  };

  html = html.replace(
    /<script id="jsonld-primary-schema" type="application\/ld\+json">[\s\S]*?<\/script>/i,
    `<script id="jsonld-primary-schema" type="application/ld+json">${JSON.stringify(unifiedPrimarySchema)}</script>`
  );

  if (r.section) {
    html = html.replace('</head>', `  <meta property="article:section" content="${escapeHtmlAttr(r.section)}" />\n</head>`);
  }

  const breadcrumbNode = routeExtraNodes.find((n) => n && n['@type'] === 'BreadcrumbList');
  const breadcrumbHtml =
    breadcrumbNode && Array.isArray(breadcrumbNode.itemListElement)
      ? `<nav aria-label="Breadcrumb" style="max-width:850px;margin:1rem auto 0;padding:0 1rem;font-family:sans-serif;font-size:0.85rem;color:#475569;">${breadcrumbNode.itemListElement
          .map((item, idx) =>
            idx === breadcrumbNode.itemListElement.length - 1
              ? `<span>${escapeHtmlText(item.name)}</span>`
              : `<a href="${escapeHtmlAttr(item.item.replace(DOMAIN, '') || '/')}">${escapeHtmlText(item.name)}</a>`
          )
          .join(' &rsaquo; ')}</nav>`
      : '';

  const metaStrip = !r.bodySnippet.includes('<time ')
    ? `<div style="max-width:850px;margin:0.75rem auto 0;padding:0 1rem;font-family:sans-serif;font-size:0.85rem;color:#475569;">प्रकाशक: <strong>${escapeHtmlText(SITE_NAME)}</strong> | अद्यतन तिथि: <time datetime="${escapeHtmlAttr(routeDateIso)}">${escapeHtmlText(routeDateShort)}</time></div>`
    : '';
  const visualBanner = !r.bodySnippet.includes('<img ')
    ? `<div style="max-width:850px;margin:1rem auto 0;padding:0 1rem;"><img src="/og-banner.webp" alt="${safeTitle}" width="1376" height="768" loading="lazy" decoding="async" style="max-width:100%;height:auto;border-radius:10px;" /></div>`
    : '';

  html = html.replace(
    '<div id="root"></div>',
    `<div id="root">${SITE_HEADER}${breadcrumbHtml}${r.bodySnippet}${metaStrip}${visualBanner}${SITE_FOOTER}</div>`
  );

  fs.writeFileSync(path.join(targetDir, 'index.html'), html, 'utf-8');
});

console.log(`Prerendered ${allRoutes.length + 1} routes successfully.`);

// Generate synced XML Sitemap with zero broken URLs
const sitemapEntries = [
  { loc: `${DOMAIN}/`, lastmod: latestDate, changefreq: 'daily', priority: '1.0' },
  ...allRoutes.map((r) => ({
    loc: `${DOMAIN}/${r.path}`,
    lastmod: r.lastmod || latestDate,
    changefreq: r.changefreq || 'weekly',
    priority: r.priority || '0.8'
  }))
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapEntries
  .map(
    (u) => `  <url>
    <loc>${escapeHtmlText(u.loc)}</loc>
    <lastmod>${escapeHtmlText(u.lastmod)}</lastmod>
    <changefreq>${escapeHtmlText(u.changefreq)}</changefreq>
    <priority>${escapeHtmlText(u.priority)}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(PUBLIC_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');
fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemapXml, 'utf-8');
console.log(`Generated sitemap.xml with ${sitemapEntries.length} verified URLs.`);

// Generate Google News Sitemap (news-sitemap.xml)
const newsSitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${newsList
  .map((article) => {
    const pubDate = article.publicationDate || latestDate;
    const keywords = Array.isArray(article.tags) ? article.tags.slice(0, 8).join(', ') : '';
    return `  <url>
    <loc>${escapeHtmlText(`${DOMAIN}/news/${article.slug}`)}</loc>
    <news:news>
      <news:publication>
        <news:name>UPCOS – UP Outsource Seva Nigam</news:name>
        <news:language>hi</news:language>
      </news:publication>
      <news:publication_date>${escapeHtmlText(pubDate)}</news:publication_date>
      <news:title>${escapeHtmlText(article.title)}</news:title>${
        keywords ? `\n      <news:keywords>${escapeHtmlText(keywords)}</news:keywords>` : ''
      }
    </news:news>
  </url>`;
  })
  .join('\n')}
</urlset>
`;

fs.writeFileSync(path.join(PUBLIC_DIR, 'news-sitemap.xml'), newsSitemapXml, 'utf-8');
fs.writeFileSync(path.join(DIST_DIR, 'news-sitemap.xml'), newsSitemapXml, 'utf-8');
console.log(`Generated news-sitemap.xml with ${newsList.length} news articles.`);
