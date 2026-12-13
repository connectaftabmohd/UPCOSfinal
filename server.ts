import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import {
  handleAdminDeleteUser,
  handleAdminGetUsers,
  handleAdminLogin,
  handleAdminSetup,
  handleAdminStatus,
  handleAdminToggleUserVerification,
  handleAdminVerify,
  handleAuthLogin,
  handleAuthOtpLogin,
  handleAuthProfileUpdate,
  handleAuthRegister,
  handleAuthResetPassword,
  handleAuthVerify,
  handleEmailOtpRequest,
  handleEmailOtpVerify,
  handleGmailResetConfirm,
  handleGmailResetRequest,
  handleGmailResetVerifyLink,
  handleGmailResetVerifyOtp,
  handleLogout,
  handleRequestOtp,
  handleSupabaseSessionSync,
  handleVerifyOtp,
  AuthRouteResponse
} from "./src/server/authHandlers";
import {
  handleAdminContentSync,
  handleAdminDeleteSubscriber,
  handleAdminGetSubscribers,
  handleAdminSupabaseSeed,
  handleAdminSupabaseStatus,
  handleContentBootstrap,
  handleCreateCommunityPost,
  handleGetCommunity,
  handleGetNews,
  handleGetOrders,
  handleNewsletterSubscribe,
  handleReportCommunityPost
} from "./src/server/contentHandlers";
import { dbService } from "./src/server/dbService";
import { supabaseService } from "./src/server/supabaseService";

dotenv.config();

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.set("trust proxy", 1);
  app.use(express.json());

  const isReqHttps = (req: express.Request) => {
    const xfProto = (req.headers["x-forwarded-proto"] as string) || "";
    return req.secure || xfProto.split(",")[0].trim().toLowerCase() === "https";
  };

  const toAuthReq = (req: express.Request) => ({
    body: req.body || {},
    headers: req.headers as Record<string, string | string[] | undefined>,
    isHttps: isReqHttps(req)
  });

  const sendAuthRes = (res: express.Response, result: AuthRouteResponse) => {
    if (result.cookie) {
      res.setHeader("Set-Cookie", result.cookie);
    }
    return res.status(result.status).json(result.body);
  };

  // API Health Endpoint
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Google Search Console Site Verification Endpoint
  app.get("/google871fcd09be8827f9.html", (_req, res) => {
    res.type("text/html").send("google-site-verification: google871fcd09be8827f9.html\n");
  });

  // Google AdSense ads.txt Endpoint
  app.get(["/ads.txt", "/ads.txt/", "/app-ads.txt"], (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.send("google.com, pub-1591506487952599, DIRECT, f08c47fec0942fa0\n");
  });

  // Ensure API responses are never indexed by search engines
  app.use("/api", (_req, res, next) => {
    res.setHeader("X-Robots-Tag", "noindex, nofollow");
    next();
  });

  // robots.txt Endpoint
  app.get("/robots.txt", (_req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.sendFile(path.resolve(process.cwd(), "public/robots.txt"));
  });

  // sitemap.xml Endpoint
  app.get("/sitemap.xml", (_req, res) => {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.sendFile(path.resolve(process.cwd(), "public/sitemap.xml"));
  });

  // news-sitemap.xml Endpoint
  app.get("/news-sitemap.xml", (_req, res) => {
    res.setHeader("Content-Type", "application/xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.sendFile(path.resolve(process.cwd(), "public/news-sitemap.xml"));
  });

  // 1. Admin Authentication Endpoints
  app.get("/api/admin/status", async (_req, res) => sendAuthRes(res, await handleAdminStatus()));
  app.post("/api/admin/setup", async (req, res) => sendAuthRes(res, await handleAdminSetup(toAuthReq(req))));
  app.post("/api/admin/login", async (req, res) => sendAuthRes(res, await handleAdminLogin(toAuthReq(req))));
  app.get("/api/admin/verify", (req, res) => sendAuthRes(res, handleAdminVerify(toAuthReq(req))));
  app.get("/api/admin/users", async (req, res) => sendAuthRes(res, await handleAdminGetUsers(toAuthReq(req))));
  app.post("/api/admin/users/verify", async (req, res) =>
    sendAuthRes(res, await handleAdminToggleUserVerification(toAuthReq(req)))
  );
  app.post("/api/admin/users/delete", async (req, res) =>
    sendAuthRes(res, await handleAdminDeleteUser(toAuthReq(req)))
  );
  app.post("/api/admin/logout", (req, res) => sendAuthRes(res, handleLogout(toAuthReq(req))));

  // 2. Employee User Authentication Endpoints
  app.get("/api/auth/verify", async (req, res) => sendAuthRes(res, await handleAuthVerify(toAuthReq(req))));
  app.post("/api/auth/register", async (req, res) => sendAuthRes(res, await handleAuthRegister(toAuthReq(req))));
  app.post("/api/auth/login", async (req, res) => sendAuthRes(res, await handleAuthLogin(toAuthReq(req))));
  app.post("/api/auth/otp-login", async (req, res) => sendAuthRes(res, await handleAuthOtpLogin(toAuthReq(req))));
  app.post("/api/auth/email-otp/request", async (req, res) => sendAuthRes(res, await handleEmailOtpRequest(toAuthReq(req))));
  app.post("/api/auth/email-otp/verify", async (req, res) => sendAuthRes(res, await handleEmailOtpVerify(toAuthReq(req))));
  app.post("/api/auth/supabase-session", async (req, res) => sendAuthRes(res, await handleSupabaseSessionSync(toAuthReq(req))));
  app.post("/api/auth/reset-password", async (req, res) => sendAuthRes(res, await handleAuthResetPassword(toAuthReq(req))));
  app.post("/api/auth/gmail-reset/request", async (req, res) => sendAuthRes(res, await handleGmailResetRequest(toAuthReq(req))));
  app.post("/api/auth/gmail-reset/verify-otp", async (req, res) => sendAuthRes(res, await handleGmailResetVerifyOtp(toAuthReq(req))));
  app.post("/api/auth/gmail-reset/verify-link", (req, res) => sendAuthRes(res, handleGmailResetVerifyLink(toAuthReq(req))));
  app.post("/api/auth/gmail-reset/confirm", async (req, res) => sendAuthRes(res, await handleGmailResetConfirm(toAuthReq(req))));
  app.post("/api/auth/profile", async (req, res) => sendAuthRes(res, await handleAuthProfileUpdate(toAuthReq(req))));
  app.post("/api/auth/logout", (req, res) => sendAuthRes(res, handleLogout(toAuthReq(req))));

  // 3. Cryptographically Secure OTP Endpoints
  app.post("/api/request-otp", async (req, res) => sendAuthRes(res, await handleRequestOtp(toAuthReq(req))));
  app.post("/api/verify-otp", (req, res) => sendAuthRes(res, handleVerifyOtp(toAuthReq(req))));

  // 4. Contact Form & Newsletter Subscription Endpoints
  app.post("/api/newsletter/subscribe", async (req, res) => sendAuthRes(res, await handleNewsletterSubscribe(toAuthReq(req))));
  app.post("/api/contact", async (req, res) => {
    const { name, email, phone, subject, message, honeypot } = req.body;
    if (honeypot) {
      return res.json({ success: true });
    }
    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: "कृपया नाम, ईमेल और संदेश अवश्य भरें।" });
    }
    const record = dbService.saveContact({ name, email, phone, subject: subject || "सामान्य पूछताछ", message });
    if (supabaseService.isConfigured()) {
      await supabaseService.saveContact(record);
    }
    res.json({ success: true, id: record.id });
  });

  // 5. Website Content & Supabase Database APIs
  app.get("/api/content/bootstrap", async (_req, res) => sendAuthRes(res, await handleContentBootstrap()));
  app.get("/api/content/news", async (_req, res) => sendAuthRes(res, await handleGetNews()));
  app.get("/api/content/orders", async (_req, res) => sendAuthRes(res, await handleGetOrders()));
  app.get("/api/content/community", async (_req, res) => sendAuthRes(res, await handleGetCommunity()));
  app.post("/api/content/community", async (req, res) => sendAuthRes(res, await handleCreateCommunityPost(toAuthReq(req))));
  app.post("/api/content/community/report", async (req, res) => sendAuthRes(res, await handleReportCommunityPost(toAuthReq(req))));

  // 6. Admin Subscribers, Supabase Database Setup & Content Sync APIs
  app.get("/api/admin/subscribers", async (req, res) => sendAuthRes(res, await handleAdminGetSubscribers(toAuthReq(req))));
  app.post("/api/admin/subscribers/delete", async (req, res) => sendAuthRes(res, await handleAdminDeleteSubscriber(toAuthReq(req))));
  app.get("/api/admin/supabase-status", async (req, res) => sendAuthRes(res, await handleAdminSupabaseStatus(toAuthReq(req))));
  app.post("/api/admin/content/sync", async (req, res) => sendAuthRes(res, await handleAdminContentSync(toAuthReq(req))));
  app.post("/api/admin/supabase-seed", async (req, res) => sendAuthRes(res, await handleAdminSupabaseSeed(toAuthReq(req))));

  // Dynamic Social Link Preview (OpenGraph / Twitter Card) Meta Injection for Vite & Express routes
  const fs = await import("fs");
  const escapeAttr = (str = "") =>
    String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const resolveRequestOrigin = (req: express.Request) => {
    const proto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0] || req.protocol || "https";
    const host = (req.headers["x-forwarded-host"] as string) || req.get("host") || "upcos.netlify.app";
    return `${proto}://${host}`;
  };

  const SITE_NAME = "UPCOS – UP Outsource Seva Nigam";
  const SITE_SHORT_NAME = "UPCOS";

  const buildRouteSocialMeta = (pathname: string, origin: string) => {
    const cleanPath = pathname.split("?")[0].replace(/\/+$/, "") || "/";
    const defaultImg = `${origin}/og-banner.jpg`;
    const latestNewsDate = dbService.getNews()[0]?.publicationDate || "2026-11-26";
    const meta = {
      title: "उत्तर प्रदेश आउटसोर्स सेवा निगम समाचार (UPCOS) – शासनादेश एवं भर्ती पोर्टल",
      description:
        "उत्तर प्रदेश आउटसोर्स सेवा निगम (UPCOS) समाचार एवं कर्मचारी पोर्टल — शासनादेश, सेवायोजन भर्ती, मानदेय अपडेट और ईपीएफ-ईएसआई जानकारी का स्वतंत्र मंच।",
      image: defaultImg,
      defaultImage: defaultImg,
      url: `${origin}${cleanPath === "/" ? "/" : cleanPath}`,
      isHome: cleanPath === "/",
      ogType: "website" as "website" | "article",
      publishedDate: latestNewsDate,
      author: "UPCOS Editorial Team",
      statusCode: 200,
      noindex: false,
      robotsContent: "index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1",
      breadcrumbs: [{ name: SITE_SHORT_NAME, url: `${origin}/` }] as Array<{ name: string; url: string }>
    };

    const resolveImg = (img?: string) => {
      if (!img) return defaultImg;
      if (/^https?:\/\//i.test(img)) return img;
      return `${origin}${img.startsWith("/") ? "" : "/"}${img}`;
    };

    const staticPolicyMeta: Record<string, { title: string; description: string; label?: string }> = {
      "/": {
        title: "उत्तर प्रदेश आउटसोर्स सेवा निगम समाचार (UPCOS) – शासनादेश एवं भर्ती पोर्टल",
        description:
          "उत्तर प्रदेश आउटसोर्स सेवा निगम (UPCOS) समाचार एवं कर्मचारी पोर्टल — शासनादेश, सेवायोजन भर्ती, मानदेय अपडेट और ईपीएफ-ईएसआई जानकारी का स्वतंत्र मंच।"
      },
      "/news": {
        title: "ताज़ा खबरें एवं विभागीय समाचार – UPCOS",
        description:
          "उत्तर प्रदेश आउटसोर्सिंग एवं संविदा कर्मचारियों से जुड़े नवीनतम समाचार, मानदेय वृद्धि एवं सेवायोजन भर्ती सूचनाएं।",
        label: "ताज़ा खबरें (News)"
      },
      "/shasanadesh": {
        title: "शासनादेश एवं विधिक परिपत्र (Shasanadesh) – UPCOS",
        description:
          "उत्तर प्रदेश शासन के कार्मिक, वित्त एवं अन्य विभागों द्वारा जारी आउटसोर्सिंग संबंधी आधिकारिक शासनादेश।",
        label: "शासनादेश (Shasanadesh)"
      },
      "/departments": {
        title: "विभागीय मार्गदर्शिका एवं सूचना – UPCOS",
        description:
          "स्वास्थ्य, शिक्षा, पंचायती राज, ऊर्जा समेत उ.प्र. के सभी प्रमुख सरकारी विभागों के आउटसोर्स कर्मचारी आदेश।",
        label: "विभाग (Departments)"
      },
      "/employee-hub": {
        title: "कर्मचारी सूचना हब एवं वेतन कैलकुलेटर – UPCOS",
        description:
          "वेतन श्रेणियां, ईपीएफ-ईएसआई कैलकुलेटर, अवकाश नियम और कर्मचारी अधिकार संबंधी विस्तृत जानकारी।",
        label: "कर्मचारी हब (Employee Hub)"
      },
      "/employee-community": {
        title: "कर्मचारी संवाद एवं विचार मंच – UPCOS",
        description:
          "उत्तर प्रदेश के 75 जनपदों के आउटसोर्स कर्मचारियों का स्वतंत्र संवाद, समस्या साझा एवं सहायता मंच।",
        label: "कर्मचारी संवाद (Community)"
      },
      "/about-us": {
        title: "हमारे बारे में (About Us) – UPCOS",
        description:
          "UPCOS का परिचय, उद्देश्य, स्वतंत्र पहचान और उत्तर प्रदेश आउटसोर्सिंग कर्मचारियों के सशक्तिकरण का मिशन।",
        label: "हमारे बारे में (About Us)"
      },
      "/contact-us": {
        title: "संपर्क सूत्र एवं संपादकीय डेस्क (Contact Us) – UPCOS",
        description:
          "संपादकीय टीम से संपर्क, शिकायत निवारण, सूचना सत्यापन एवं सुझाव प्रेषण प्रपत्र।",
        label: "संपर्क करें (Contact Us)"
      },
      "/privacy-policy": {
        title: "गोपनीयता नीति (Privacy Policy) – UPCOS",
        description:
          "डेटा गोपनीयता, कुकीज, Google AdSense अनुपालन एवं उपयोगकर्ता अधिकारों का संपूर्ण विवरण।",
        label: "गोपनीयता नीति (Privacy Policy)"
      },
      "/disclaimer": {
        title: "अस्वीकरण एवं विधिक नीति (Disclaimer) – UPCOS",
        description:
          "गैर-सरकारी स्पष्टीकरण, अनधिकृत सूचना निषेध एवं विधिक सूचना अस्वीकरण।",
        label: "अस्वीकरण (Disclaimer)"
      },
      "/terms-and-conditions": {
        title: "नियम एवं शर्तें (Terms & Conditions) – UPCOS",
        description:
          "UPCOS वेबसाइट उपयोग की सामान्य शर्तें, बौद्धिक संपदा अधिकार एवं आचरण नियम।",
        label: "नियम एवं शर्तें (Terms & Conditions)"
      },
      "/editorial-policy": {
        title: "संपादकीय नीति (Editorial Policy) – UPCOS",
        description:
          "स्वतंत्रता, निष्पक्षता, स्रोत प्रमाणिकता एवं पत्रकारिता सत्यनिष्ठा के मानक।",
        label: "संपादकीय नीति (Editorial Policy)"
      },
      "/fact-checking-policy": {
        title: "तथ्य-जांच नीति (Fact-Checking Policy) – UPCOS",
        description:
          "शासनादेशों एवं सरकारी परिपत्रों के सत्यापन की कठोर तथ्य-जांच प्रक्रिया।",
        label: "तथ्य-जांच नीति (Fact-Checking Policy)"
      },
      "/correction-policy": {
        title: "संशोधन एवं अद्यतन नीति (Corrections Policy) – UPCOS",
        description:
          "पारदर्शी त्रुटि सुधार, सुधार समय-सारिणी एवं पाठक फीडबैक तंत्र।",
        label: "संशोधन नीति (Corrections Policy)"
      },
      "/copyright-policy": {
        title: "कॉपीराइट नीति (Copyright Policy) – UPCOS",
        description:
          "सार्वजनिक शासकीय परिपत्र, उचित उपयोग (Fair Use) एवं कॉपीराइट सुरक्षा दिशानिर्देश।",
        label: "कॉपीराइट नीति (Copyright Policy)"
      },
      "/advertise": {
        title: "विज्ञापन नीति (Advertise With Us) – UPCOS",
        description:
          "कर्मचारी हितैषी विज्ञापन दिशानिर्देश एवं Google AdSense अनुपालन नीति।",
        label: "विज्ञापन नीति (Advertise)"
      },
      "/sitemap": {
        title: "साइटमैप (Sitemap) – UPCOS",
        description:
          "UPCOS पोर्टल के सभी समाचार, शासनादेश, विभाग, भर्ती सूचनाएं एवं नीति पृष्ठों की संपूर्ण सूची।",
        label: "साइटमैप (Sitemap)"
      }
    };

    if (staticPolicyMeta[cleanPath]) {
      meta.title = staticPolicyMeta[cleanPath].title;
      meta.description = staticPolicyMeta[cleanPath].description;
      if (staticPolicyMeta[cleanPath].label) {
        meta.breadcrumbs = [
          { name: SITE_SHORT_NAME, url: `${origin}/` },
          { name: staticPolicyMeta[cleanPath].label!, url: meta.url }
        ];
      }
      return meta;
    }

    if (cleanPath === "/search") {
      meta.title = "खोज पृष्ठ (Search) – UPCOS";
      meta.description = "UPCOS पोर्टल पर समाचार, शासनादेश और विभागीय सूचना खोजें।";
      meta.noindex = true;
      meta.robotsContent = "noindex, follow";
      meta.breadcrumbs = [
        { name: SITE_SHORT_NAME, url: `${origin}/` },
        { name: "खोज (Search)", url: meta.url }
      ];
      return meta;
    }

    if (cleanPath === "/admin") {
      meta.title = "Admin CMS – UPCOS";
      meta.description = "संपादकीय प्रबंधन डैशबोर्ड";
      meta.noindex = true;
      meta.robotsContent = "noindex, nofollow";
      return meta;
    }

    if (cleanPath.startsWith("/news/")) {
      const slug = cleanPath.replace("/news/", "");
      const article = dbService.getNews().find((n) => n.slug === slug || n.id === slug);
      if (article) {
        meta.title = `${article.title} | UP Outsource Seva Nigam`;
        meta.description = article.shortDescription || meta.description;
        meta.image = resolveImg(article.featuredImage);
        meta.ogType = "article";
        meta.publishedDate = article.publicationDate || meta.publishedDate;
        meta.author = article.author || meta.author;
        meta.breadcrumbs = [
          { name: SITE_SHORT_NAME, url: `${origin}/` },
          { name: "ताज़ा खबरें (News)", url: `${origin}/news` },
          { name: article.title, url: meta.url }
        ];
        return meta;
      }
    } else if (cleanPath.startsWith("/shasanadesh/")) {
      const slug = cleanPath.replace("/shasanadesh/", "");
      const order = dbService.getOrders().find((o) => o.slug === slug || o.id === slug || o.orderNumber === slug);
      if (order) {
        meta.title = `${order.orderNumber}: ${order.title} – UPCOS शासनादेश`;
        meta.description = order.summary || meta.description;
        meta.ogType = "article";
        meta.publishedDate = order.date || meta.publishedDate;
        meta.breadcrumbs = [
          { name: SITE_SHORT_NAME, url: `${origin}/` },
          { name: "शासनादेश (Shasanadesh)", url: `${origin}/shasanadesh` },
          { name: order.orderNumber, url: meta.url }
        ];
        return meta;
      }
    } else if (cleanPath.startsWith("/departments/")) {
      const id = cleanPath.replace("/departments/", "");
      const dept = dbService.getDepartments().find((d) => d.id === id);
      if (dept) {
        meta.title = `${dept.name} (${dept.englishName}) – आउटसोर्स समाचार व शासनादेश | UPCOS`;
        meta.description = dept.description || meta.description;
        meta.breadcrumbs = [
          { name: SITE_SHORT_NAME, url: `${origin}/` },
          { name: "विभाग (Departments)", url: `${origin}/departments` },
          { name: dept.name, url: meta.url }
        ];
        return meta;
      }
    }

    // Any other unknown path -> HTTP 404 (prevents Google Soft 404 penalties)
    meta.statusCode = 404;
    meta.noindex = true;
    meta.robotsContent = "noindex, nofollow";
    meta.title = "पृष्ठ उपलब्ध नहीं है (404) – UPCOS";
    meta.description = "अनुरोधित पृष्ठ UPCOS पोर्टल पर उपलब्ध नहीं है।";
    return meta;
  };

  const applySocialMetaToHtml = (html: string, meta: ReturnType<typeof buildRouteSocialMeta>) => {
    const safeTitle = escapeAttr(meta.title);
    const safeDesc = escapeAttr(meta.description);
    const safeImg = escapeAttr(meta.image);
    const safeUrl = escapeAttr(meta.url);
    const safeRobots = escapeAttr(meta.robotsContent);
    const safeSiteName = escapeAttr(SITE_NAME);
    const safeShortName = escapeAttr(SITE_SHORT_NAME);
    const pubDateShort = escapeAttr((meta.publishedDate || "2026-11-26").slice(0, 10));
    const pubDateIso = escapeAttr(meta.publishedDate?.includes("T") ? meta.publishedDate : `${pubDateShort}T09:30:00+05:30`);
    const safeAuthor = escapeAttr(meta.author || "UPCOS Editorial Team");
    const origin = meta.url.replace(/^(https?:\/\/[^/]+).*$/, "$1");

    let output = html
      .replace(/<title>.*?<\/title>/i, `<title>${safeTitle}</title>`)
      .replace(/<meta name="title" content=".*?" \/>/i, `<meta name="title" content="${safeTitle}" />`)
      .replace(/<meta name="application-name" content=".*?" \/>/i, `<meta name="application-name" content="${safeShortName}" />`)
      .replace(/<meta name="publisher" content=".*?" \/>/i, `<meta name="publisher" content="${safeSiteName}" />`)
      .replace(/<meta name="description" content=".*?" \/>/i, `<meta name="description" content="${safeDesc}" />`)
      .replace(/<meta name="author" content=".*?" \/>/i, `<meta name="author" content="${safeAuthor}" />`)
      .replace(/<meta name="publish_date" content=".*?" \/>/i, `<meta name="publish_date" content="${pubDateShort}" />`)
      .replace(/<meta name="date" content=".*?" \/>/i, `<meta name="date" content="${pubDateShort}" />`)
      .replace(/<meta property="article:published_time" content=".*?" \/>/i, `<meta property="article:published_time" content="${pubDateIso}" />`)
      .replace(/<meta property="article:modified_time" content=".*?" \/>/i, `<meta property="article:modified_time" content="${pubDateIso}" />`)
      .replace(/<meta property="og:updated_time" content=".*?" \/>/i, `<meta property="og:updated_time" content="${pubDateIso}" />`)
      .replace(/<meta name="robots" content=".*?" \/>/i, `<meta name="robots" content="${safeRobots}" />`)
      .replace(/<meta name="googlebot" content=".*?" \/>/i, `<meta name="googlebot" content="${safeRobots}" />`)
      .replace(/<link rel="canonical" href=".*?" \/>/i, `<link rel="canonical" href="${safeUrl}" />`)
      .replace(/<link rel="alternate" hreflang="hi-IN" href=".*?" \/>/i, `<link rel="alternate" hreflang="hi-IN" href="${safeUrl}" />`)
      .replace(/<link rel="alternate" hreflang="x-default" href=".*?" \/>/i, `<link rel="alternate" hreflang="x-default" href="${safeUrl}" />`)
      .replace(/<meta property="og:type" content=".*?" \/>/i, `<meta property="og:type" content="${meta.ogType}" />`)
      .replace(/<meta property="og:site_name" content=".*?" \/>/i, `<meta property="og:site_name" content="${safeShortName}" />`)
      .replace(/<meta property="og:title" content=".*?" \/>/i, `<meta property="og:title" content="${safeTitle}" />`)
      .replace(/<meta property="og:description" content=".*?" \/>/i, `<meta property="og:description" content="${safeDesc}" />`)
      .replace(/<meta property="og:url" content=".*?" \/>/i, `<meta property="og:url" content="${safeUrl}" />`)
      .replace(/<meta property="og:image" content=".*?" \/>/i, `<meta property="og:image" content="${safeImg}" />`)
      .replace(/<meta property="og:image:secure_url" content=".*?" \/>/i, `<meta property="og:image:secure_url" content="${safeImg}" />`)
      .replace(/<meta property="og:image:alt" content=".*?" \/>/i, `<meta property="og:image:alt" content="${safeTitle}" />`)
      .replace(/<meta name="twitter:url" content=".*?" \/>/i, `<meta name="twitter:url" content="${safeUrl}" />`)
      .replace(/<meta name="twitter:title" content=".*?" \/>/i, `<meta name="twitter:title" content="${safeTitle}" />`)
      .replace(/<meta name="twitter:description" content=".*?" \/>/i, `<meta name="twitter:description" content="${safeDesc}" />`)
      .replace(/<meta name="twitter:image" content=".*?" \/>/i, `<meta name="twitter:image" content="${safeImg}" />`)
      .replace(/<meta name="twitter:image:alt" content=".*?" \/>/i, `<meta name="twitter:image:alt" content="${safeTitle}" />`);

    if (!meta.isHome) {
      const routeSchema = {
        "@context": "https://schema.org",
        "@graph": [
          {
            "@type": "WebSite",
            "@id": `${origin}/#website`,
            url: `${origin}/`,
            name: SITE_SHORT_NAME,
            alternateName: [SITE_NAME, "उत्तर प्रदेश आउटसोर्स सेवा निगम (UPCOS)", "UP Outsource Seva Nigam", "UPCOS Portal"],
            publisher: { "@id": `${origin}/#organization` }
          },
          {
            "@type": "NewsMediaOrganization",
            "@id": `${origin}/#organization`,
            name: SITE_NAME,
            alternateName: [SITE_SHORT_NAME, "UP Outsource Seva Nigam"],
            url: `${origin}/`,
            logo: { "@type": "ImageObject", url: `${origin}/logo.png`, width: 1024, height: 1024 }
          },
          {
            "@type": "WebPage",
            "@id": `${meta.url}#webpage`,
            url: meta.url,
            name: meta.title,
            description: meta.description,
            isPartOf: { "@id": `${origin}/#website` },
            about: { "@id": `${origin}/#organization` },
            datePublished: pubDateIso,
            dateModified: pubDateIso,
            inLanguage: "hi-IN",
            primaryImageOfPage: { "@type": "ImageObject", url: meta.image }
          },
          {
            "@type": "BreadcrumbList",
            itemListElement: meta.breadcrumbs.map((c, idx) => ({
              "@type": "ListItem",
              position: idx + 1,
              name: c.name,
              item: c.url
            }))
          }
        ]
      };
      output = output.replace(
        /<script id="jsonld-primary-schema" type="application\/ld\+json">[\s\S]*?<\/script>/i,
        `<script id="jsonld-primary-schema" type="application/ld+json">${JSON.stringify(routeSchema)}</script>`
      );
    }

    if (meta.image !== meta.defaultImage) {
      output = output
        .replace(/\s*<meta property="og:image:type" content=".*?" \/>/i, "")
        .replace(/\s*<meta property="og:image:width" content=".*?" \/>/i, "")
        .replace(/\s*<meta property="og:image:height" content=".*?" \/>/i, "");
    }
    if (meta.noindex) {
      output = output.replace(/\s*<link rel="canonical" href=".*?" \/>/i, "");
    }
    if (output.includes('<div id="root"></div>')) {
      const breadcrumbNav =
        meta.breadcrumbs.length > 1
          ? `<nav aria-label="Breadcrumb">${meta.breadcrumbs
              .map((c, idx) =>
                idx === meta.breadcrumbs.length - 1
                  ? `<span>${escapeAttr(c.name)}</span>`
                  : `<a href="${escapeAttr(c.url.replace(origin, "") || "/")}">${escapeAttr(c.name)}</a>`
              )
              .join(" &rsaquo; ")}</nav>`
          : "";
      const ssrShell = `<header role="banner"><a href="/"><img src="/logo.png" alt="UPCOS – UP Outsource Seva Nigam Logo" width="48" height="48" /><span>UPCOS – UP Outsource Seva Nigam</span></a><nav aria-label="Primary Navigation"><a href="/">Home</a> | <a href="/news">News</a> | <a href="/shasanadesh">Gov Orders</a> | <a href="/departments">Departments</a> | <a href="/employee-hub">Employee Hub</a> | <a href="/about-us">About Us</a> | <a href="/contact-us">Contact Us</a></nav></header>${breadcrumbNav}<main><h1>${safeTitle}</h1><p>${safeDesc}</p><p>Author: <strong>${safeAuthor}</strong> | Published: <time datetime="${pubDateIso}">${pubDateShort}</time></p><img src="${safeImg}" alt="${safeTitle}" width="1200" height="675" /></main><footer role="contentinfo"><p><a href="https://www.facebook.com/people/UP-outsource-Seva-Nigam-News-and-Information/61580301641301/" target="_blank" rel="noopener noreferrer me">Facebook</a> | <a href="https://x.com/UPOutsource" target="_blank" rel="noopener noreferrer me">X (Twitter)</a> | <a href="https://t.me/UPOutsource" target="_blank" rel="noopener noreferrer me">Telegram</a> | <a href="https://www.youtube.com/@UPOutsource" target="_blank" rel="noopener noreferrer me">YouTube</a> | <a href="https://www.instagram.com/upoutsource" target="_blank" rel="noopener noreferrer me">Instagram</a></p><p><a href="/privacy-policy">Privacy Policy</a> | <a href="/disclaimer">Disclaimer</a> | <a href="/terms-and-conditions">Terms</a> | <a href="/sitemap">Sitemap</a></p></footer>`;
      output = output.replace('<div id="root"></div>', `<div id="root">${ssrShell}</div>`);
    }
    return output;
  };

  const legacyDeptSlugs = new Set([
    "social-welfare",
    "health",
    "education",
    "panchayati-raj",
    "urban-dev",
    "energy-uppcl",
    "women-child",
    "revenue",
    "police-home",
    "transport"
  ]);
  app.use((req, res, next) => {
    const clean = req.path.replace(/\/+$/, "").replace(/^\//, "");
    if ((req.method === "GET" || req.method === "HEAD") && legacyDeptSlugs.has(clean)) {
      return res.redirect(301, `/departments/${clean}`);
    }
    next();
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });

    // Inject dynamic OpenGraph/Twitter tags for social link scrapers & browser navigation in dev/preview
    app.use(async (req, res, next) => {
      if (
        (req.method !== "GET" && req.method !== "HEAD") ||
        req.path.startsWith("/api/") ||
        req.path.startsWith("/@") ||
        req.path.startsWith("/src/") ||
        req.path.startsWith("/node_modules/") ||
        /\.[a-zA-Z0-9]+$/.test(req.path)
      ) {
        return next();
      }
      const accept = req.headers.accept || "";
      const ua = req.headers["user-agent"] || "";
      const isSocialBot = /WhatsApp|facebookexternalhit|Facebot|Twitterbot|TelegramBot|LinkedInBot|Slackbot|Discordbot|Pinterest|Googlebot|bingbot|Mediapartners-Google/i.test(ua);
      if (!accept.includes("text/html") && !isSocialBot) {
        return next();
      }
      try {
        let html = fs.readFileSync(path.resolve(process.cwd(), "index.html"), "utf-8");
        html = await vite.transformIndexHtml(req.originalUrl, html);
        const meta = buildRouteSocialMeta(req.path, resolveRequestOrigin(req));
        html = applySocialMetaToHtml(html, meta);
        if (meta.noindex) {
          res.setHeader("X-Robots-Tag", meta.robotsContent);
        }
        res.status(meta.statusCode).set({ "Content-Type": "text/html; charset=utf-8" }).end(html);
      } catch (e) {
        next(e);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      const cleanPath = req.path.split("?")[0].replace(/\/+$/, "").replace(/^\//, "");
      const prerenderedPath = cleanPath ? path.join(distPath, cleanPath, "index.html") : path.join(distPath, "index.html");
      if (fs.existsSync(prerenderedPath)) {
        return res.status(200).sendFile(prerenderedPath);
      }
      const indexHtml = fs.readFileSync(path.join(distPath, "index.html"), "utf-8");
      const meta = buildRouteSocialMeta(req.path, resolveRequestOrigin(req));
      if (meta.noindex) {
        res.setHeader("X-Robots-Tag", meta.robotsContent);
      }
      res.status(meta.statusCode).set({ "Content-Type": "text/html; charset=utf-8" }).end(applySocialMetaToHtml(indexHtml, meta));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
