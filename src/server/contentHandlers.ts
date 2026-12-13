/**
 * Shared Server Website Content & Supabase Database Handlers
 * Used identically by Express (server.ts) and Netlify Functions (netlify/functions/api.ts).
 */

import { dbService } from './dbService';
import { supabaseService } from './supabaseService';
import {
  checkRateLimit,
  extractSessionToken,
  isRequestOriginAllowed,
  validateSessionToken
} from './securityService';
import type { AdminSubscriberRecord } from '../types';
import type { AuthRouteRequest, AuthRouteResponse } from './authHandlers';

function requireAdminSession(req: AuthRouteRequest): AuthRouteResponse | null {
  const token = extractSessionToken(req.headers);
  const session = validateSessionToken(token);
  if (!session.valid || session.role !== 'admin') {
    return {
      status: 401,
      body: { success: false, error: 'प्रशासक प्रमाणीकरण आवश्यक है (Admin Unauthorized)।' }
    };
  }
  return null;
}

export async function handleContentBootstrap(): Promise<AuthRouteResponse> {
  const localNews = dbService.getNews();
  const localOrders = dbService.getOrders();
  const localDepartments = dbService.getDepartments();
  const localFaqs = dbService.getFaqs();
  const localTicker = dbService.getTickerItems();

  if (!supabaseService.isConfigured()) {
    return {
      status: 200,
      body: {
        source: 'local',
        news: localNews,
        orders: localOrders,
        departments: localDepartments,
        faqs: localFaqs,
        ticker: localTicker
      }
    };
  }

  const [sbNews, sbOrders, sbDepts, sbFaqs, sbTicker] = await Promise.all([
    supabaseService.getNews(),
    supabaseService.getOrders(),
    supabaseService.getDepartments(),
    supabaseService.getFaqs(),
    supabaseService.getTickerItems()
  ]);

  let source: 'supabase' | 'local' = 'local';

  // Auto-seed or merge newer local posts into Supabase tables when missing
  let finalNews = localNews;
  if (sbNews !== null) {
    source = 'supabase';
    if (sbNews.length > 0) {
      const sbIds = new Set(sbNews.map((item) => item.id));
      const missingLocal = localNews.filter((item) => !sbIds.has(item.id));
      if (missingLocal.length > 0) {
        finalNews = [...missingLocal, ...sbNews];
        if (supabaseService.hasServiceRoleKey()) {
          void supabaseService.syncNews(finalNews);
        }
      } else {
        finalNews = sbNews;
      }
    } else if (localNews.length > 0) {
      await supabaseService.syncNews(localNews);
    }
  }

  let finalOrders = localOrders;
  if (sbOrders !== null) {
    source = 'supabase';
    if (sbOrders.length > 0) {
      finalOrders = sbOrders;
    } else if (localOrders.length > 0) {
      await supabaseService.syncOrders(localOrders);
    }
  }

  let finalDepts = localDepartments;
  if (sbDepts !== null) {
    source = 'supabase';
    if (sbDepts.length > 0) {
      finalDepts = sbDepts;
    } else if (localDepartments.length > 0) {
      await supabaseService.syncDepartments(localDepartments);
    }
  }

  let finalFaqs = localFaqs;
  if (sbFaqs !== null) {
    source = 'supabase';
    if (sbFaqs.length > 0) {
      finalFaqs = sbFaqs;
    } else if (localFaqs.length > 0) {
      await supabaseService.syncFaqs(localFaqs);
    }
  }

  let finalTicker = localTicker;
  if (sbTicker !== null && sbTicker.length > 0) {
    source = 'supabase';
    const sbTickerSet = new Set(sbTicker);
    const missingTicker = localTicker.filter((t) => !sbTickerSet.has(t));
    finalTicker = missingTicker.length > 0 ? [...missingTicker, ...sbTicker] : sbTicker;
  } else if (source === 'supabase' && localTicker.length > 0) {
    await supabaseService.syncTickerItems(localTicker);
  }

  return {
    status: 200,
    body: {
      source,
      news: finalNews,
      orders: finalOrders,
      departments: finalDepts,
      faqs: finalFaqs,
      ticker: finalTicker
    }
  };
}

export async function handleGetNews(): Promise<AuthRouteResponse> {
  const localNews = dbService.getNews();
  if (supabaseService.isConfigured()) {
    const remote = await supabaseService.getNews();
    if (remote && remote.length > 0) {
      const remoteIds = new Set(remote.map((item) => item.id));
      const missingLocal = localNews.filter((item) => !remoteIds.has(item.id));
      const merged = missingLocal.length > 0 ? [...missingLocal, ...remote] : remote;
      return { status: 200, body: merged as unknown as Record<string, any> };
    }
  }
  return { status: 200, body: localNews as unknown as Record<string, any> };
}

export async function handleGetOrders(): Promise<AuthRouteResponse> {
  if (supabaseService.isConfigured()) {
    const remote = await supabaseService.getOrders();
    if (remote && remote.length > 0) {
      return { status: 200, body: remote as unknown as Record<string, any> };
    }
  }
  return { status: 200, body: dbService.getOrders() as unknown as Record<string, any> };
}

export async function handleGetCommunity(): Promise<AuthRouteResponse> {
  if (supabaseService.isConfigured()) {
    const remote = await supabaseService.getCommunityPosts();
    if (remote && remote.length > 0) {
      return { status: 200, body: remote as unknown as Record<string, any> };
    }
  }
  return { status: 200, body: dbService.getCommunityPosts() as unknown as Record<string, any> };
}

export async function handleCreateCommunityPost(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const { authorId, authorName, authorDistrict, authorDepartment, category, content } = req.body || {};
  if (typeof authorName !== 'string' || !authorName.trim() || typeof content !== 'string' || !content.trim()) {
    return { status: 400, body: { success: false, error: 'संदेश सामग्री रिक्त नहीं हो सकती।' } };
  }

  const created = dbService.createCommunityPost({
    authorId: typeof authorId === 'string' && authorId.trim() ? authorId.trim() : 'anon',
    authorName: authorName.trim().slice(0, 120),
    authorDistrict: typeof authorDistrict === 'string' && authorDistrict.trim() ? authorDistrict.trim() : 'उत्तर प्रदेश',
    authorDepartment:
      typeof authorDepartment === 'string' && authorDepartment.trim() ? authorDepartment.trim() : 'समस्त विभाग',
    category: typeof category === 'string' && category.trim() ? category.trim() : 'सामान्य',
    content: content.trim().slice(0, 4000)
  });

  if (supabaseService.isConfigured()) {
    await supabaseService.createCommunityPost(created);
  }

  return { status: 201, body: { success: true, post: created } };
}

export async function handleReportCommunityPost(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const postId = typeof req.body?.postId === 'string' ? req.body.postId.trim() : '';
  const localOk = dbService.reportCommunityPost(postId);
  let remoteOk = false;
  if (supabaseService.isConfigured()) {
    remoteOk = await supabaseService.reportCommunityPost(postId);
  }
  return { status: 200, body: { success: localOk || remoteOk } };
}

export async function handleAdminSupabaseStatus(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  const authErr = requireAdminSession(req);
  if (authErr) return authErr;

  const status = await supabaseService.getWebsiteDatabaseStatus();
  return {
    status: 200,
    body: {
      success: true,
      ...status
    }
  };
}

export async function handleAdminContentSync(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const authErr = requireAdminSession(req);
  if (authErr) return authErr;

  const { news, orders, departments, faqs, ticker } = req.body || {};

  if (Array.isArray(news)) dbService.replaceAllNews(news);
  if (Array.isArray(orders)) dbService.replaceAllOrders(orders);
  if (Array.isArray(departments)) dbService.saveDepartments(departments);
  if (Array.isArray(faqs)) dbService.saveFaqs(faqs);
  if (Array.isArray(ticker)) dbService.saveTickerItems(ticker);

  let supabaseSynced: Record<string, number> = {};
  let supabaseSuccess = false;

  if (supabaseService.isConfigured()) {
    const syncRes = await supabaseService.syncAllWebsiteData({
      news: Array.isArray(news) ? news : undefined,
      orders: Array.isArray(orders) ? orders : undefined,
      departments: Array.isArray(departments) ? departments : undefined,
      faqs: Array.isArray(faqs) ? faqs : undefined,
      ticker: Array.isArray(ticker) ? ticker : undefined
    });
    supabaseSuccess = syncRes.success;
    supabaseSynced = syncRes.synced;
  }

  return {
    status: 200,
    body: {
      success: true,
      supabaseConfigured: supabaseService.isConfigured(),
      supabaseSynced: supabaseSuccess,
      syncedCounts: supabaseSynced
    }
  };
}

export async function handleAdminSupabaseSeed(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const authErr = requireAdminSession(req);
  if (authErr) return authErr;

  if (!supabaseService.isConfigured()) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'Supabase एनवायरनमेंट वेरिएबल्स (SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY) अभी सर्वर पर सेट नहीं हैं।'
      }
    };
  }

  const body = req.body || {};
  const payload = {
    news: Array.isArray(body.news) ? body.news : dbService.getNews(),
    orders: Array.isArray(body.orders) ? body.orders : dbService.getOrders(),
    departments: Array.isArray(body.departments) ? body.departments : dbService.getDepartments(),
    faqs: Array.isArray(body.faqs) ? body.faqs : dbService.getFaqs(),
    ticker: Array.isArray(body.ticker) ? body.ticker : dbService.getTickerItems()
  };

  dbService.replaceAllNews(payload.news);
  dbService.replaceAllOrders(payload.orders);
  dbService.saveDepartments(payload.departments);
  dbService.saveFaqs(payload.faqs);
  dbService.saveTickerItems(payload.ticker);

  const result = await supabaseService.syncAllWebsiteData(payload);
  if (!result.success) {
    return {
      status: 500,
      body: {
        success: false,
        error:
          'Supabase डेटाबेस टेबल्स में डेटा सहेजने में त्रुटि आई। कृपया सुनिश्चित करें कि supabase/schema.sql आपके Supabase SQL Editor में चलाया जा चुका है और SUPABASE_SERVICE_ROLE_KEY सही है।'
      }
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      syncedCounts: result.synced
    }
  };
}

export async function handleNewsletterSubscribe(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const { email, honeypot } = req.body || {};
  if (honeypot) {
    return { status: 200, body: { success: true } };
  }

  const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
  if (!cleanEmail || cleanEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail)) {
    return { status: 400, body: { success: false, error: 'कृपया एक वैध ईमेल पता दर्ज करें।' } };
  }

  if (!checkRateLimit(`newsletter_sub:${cleanEmail}`, 5, 60 * 60 * 1000)) {
    return { status: 429, body: { success: false, error: 'कृपया थोड़ी देर बाद पुनः प्रयास करें।' } };
  }

  const { record, alreadyExists } = dbService.saveSubscriber(cleanEmail);
  if (!alreadyExists && supabaseService.isConfigured()) {
    await supabaseService.saveContact(record);
  }

  return {
    status: 200,
    body: {
      success: true,
      alreadyExists,
      subscriber: {
        id: record.id,
        email: cleanEmail,
        createdAt: record.createdAt
      }
    }
  };
}

export async function handleAdminGetSubscribers(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  const authErr = requireAdminSession(req);
  if (authErr) return authErr;

  const remoteSubscribers = supabaseService.isConfigured() ? await supabaseService.getSubscribers() : [];
  const localSubscribers = dbService.getSubscribers();

  const mergedMap = new Map<string, AdminSubscriberRecord>();

  for (const r of remoteSubscribers) {
    const cleanEmail = r.email.trim().toLowerCase();
    if (!cleanEmail) continue;
    mergedMap.set(cleanEmail, {
      id: r.id,
      email: cleanEmail,
      createdAt: r.createdAt,
      source: 'supabase'
    });
  }

  for (const l of localSubscribers) {
    const cleanEmail = l.email.trim().toLowerCase();
    if (!cleanEmail) continue;
    const existing = mergedMap.get(cleanEmail);
    if (existing) {
      mergedMap.set(cleanEmail, {
        ...existing,
        source: 'synced'
      });
    } else {
      mergedMap.set(cleanEmail, {
        id: l.id,
        email: cleanEmail,
        createdAt: l.createdAt,
        source: 'local'
      });
    }
  }

  const subscribers = Array.from(mergedMap.values()).sort((a, b) => {
    const timeA = Date.parse(a.createdAt || '') || 0;
    const timeB = Date.parse(b.createdAt || '') || 0;
    return timeB - timeA;
  });

  return {
    status: 200,
    body: {
      success: true,
      subscribers,
      stats: {
        total: subscribers.length,
        supabaseCount: subscribers.filter((s) => s.source === 'supabase' || s.source === 'synced').length,
        localCount: subscribers.filter((s) => s.source === 'local' || s.source === 'synced').length,
        hasServiceRoleKey: supabaseService.hasServiceRoleKey()
      }
    }
  };
}

export async function handleAdminDeleteSubscriber(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const authErr = requireAdminSession(req);
  if (authErr) return authErr;

  const target =
    typeof req.body?.idOrEmail === 'string'
      ? req.body.idOrEmail.trim()
      : typeof req.body?.email === 'string'
      ? req.body.email.trim()
      : typeof req.body?.id === 'string'
      ? req.body.id.trim()
      : '';

  if (!target) {
    return { status: 400, body: { success: false, error: 'Subscriber ID or email is required.' } };
  }

  const localDeleted = dbService.deleteSubscriber(target);
  const remoteDeleted = supabaseService.isConfigured() ? await supabaseService.deleteSubscriber(target) : false;

  if (!localDeleted && !remoteDeleted) {
    return { status: 404, body: { success: false, error: 'Subscriber not found.' } };
  }

  return {
    status: 200,
    body: { success: true }
  };
}
