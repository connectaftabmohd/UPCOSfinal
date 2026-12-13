/**
 * Shared Server Authentication & OTP Route Handlers
 * Used identically by Express (server.ts) and Netlify Functions (netlify/functions/api.ts).
 */

import { dbService, StoredUserRecord } from './dbService';
import { supabaseService } from './supabaseService';
import type { AdminUserRecord } from '../types';
import {
  buildSessionCookieHeader,
  checkRateLimit,
  clearSessionCookieHeader,
  consumeGmailResetToken,
  createGmailResetBundle,
  createSessionToken,
  extractSessionToken,
  hashPassword,
  inspectGmailResetToken,
  invalidateSessionToken,
  isAdminIdentifier,
  isOtpGatewayConfigured,
  isRequestOriginAllowed,
  requestSecureOtp,
  validateSessionToken,
  validateVerificationToken,
  verifyAdminCredentialsAsync,
  verifyGmailResetOtpChallenge,
  verifyPassword,
  verifySecureOtp
} from './securityService';
import { isGmailSmtpConfigured, sendPasswordResetViaGmail } from './mailService';

export interface AuthRouteRequest {
  body: Record<string, any>;
  headers: Record<string, string | string[] | undefined>;
  isHttps: boolean;
}

export interface AuthRouteResponse {
  status: number;
  cookie?: string;
  body: Record<string, any>;
}

const ADMIN_PUBLIC_PROFILE = {
  id: 'admin-aftab',
  name: 'आफताब मोहम्मद (Admin)',
  email: process.env.ADMIN_EMAIL || 'aftab.mohd9@gmail.com',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
  role: 'admin' as const,
  isAdmin: true,
  isVerified: true,
  district: 'लखनऊ (Lucknow)',
  department: 'प्रशासनिक व संपादकीय सेल (UPOSN)',
  designation: 'मुख्य प्रशासक (Super Admin)',
  joinedDate: 'जनवरी 2024'
};

async function findUserAnyStore(identifier: string): Promise<StoredUserRecord | undefined> {
  if (supabaseService.isConfigured()) {
    const remote = await supabaseService.findUserByIdentifier(identifier);
    if (remote) return remote;
  }
  return dbService.findUserByIdentifier(identifier);
}

async function findUserByIdAnyStore(id: string): Promise<StoredUserRecord | undefined> {
  if (supabaseService.isConfigured()) {
    const remote = await supabaseService.findUserById(id);
    if (remote) return remote;
  }
  return dbService.findUserById(id);
}

async function createUserAnyStore(user: StoredUserRecord): Promise<StoredUserRecord> {
  dbService.createUser(user);
  if (supabaseService.isConfigured()) {
    await supabaseService.createUser(user);
  }
  return user;
}

async function updateUserAnyStore(
  id: string,
  updates: Partial<StoredUserRecord>
): Promise<StoredUserRecord | undefined> {
  const localUpdated = dbService.updateUser(id, updates);
  if (supabaseService.isConfigured()) {
    const remoteUpdated = await supabaseService.updateUser(id, updates);
    if (remoteUpdated) return remoteUpdated;
  }
  return localUpdated;
}

function recordUserLoginActivity(user: StoredUserRecord, method: string): void {
  const now = new Date().toISOString();
  try {
    dbService.upsertLocalUser({
      ...user,
      createdAt: user.createdAt || now,
      lastLoginAt: now,
      lastLoginMethod: method
    });
  } catch {
    // Non-fatal on read-only serverless fs
  }
  if (supabaseService.isConfigured()) {
    void supabaseService.touchUserActivity(user.id);
  }
}

export async function handleAdminStatus(): Promise<AuthRouteResponse> {
  return {
    status: 200,
    body: {
      needsSetup: false,
      otpConfigured: isOtpGatewayConfigured(),
      gmailResetConfigured: isGmailSmtpConfigured(),
      supabaseAuthConfigured: supabaseService.isConfigured(),
      supabaseConfig: supabaseService.getPublicClientConfig()
    }
  };
}

async function resolveAuthenticatedSession(req: AuthRouteRequest): Promise<{
  valid: boolean;
  token: string;
  userId?: string;
  role?: 'admin' | 'user';
  supabaseUser?: {
    supabaseUserId: string;
    email?: string;
    phone?: string;
    emailConfirmed: boolean;
    userMetadata: Record<string, any>;
  };
}> {
  const token = extractSessionToken(req.headers);
  if (!token) return { valid: false, token: '' };

  const hmacSession = validateSessionToken(token);
  if (hmacSession.valid && hmacSession.userId && hmacSession.role) {
    return {
      valid: true,
      token,
      userId: hmacSession.userId,
      role: hmacSession.role
    };
  }

  if (supabaseService.isConfigured()) {
    const sbUser = await supabaseService.getUserFromAccessToken(token);
    if (sbUser) {
      return {
        valid: true,
        token,
        userId: `sb-${sbUser.supabaseUserId}`,
        role: 'user',
        supabaseUser: sbUser
      };
    }
  }

  return { valid: false, token };
}

async function syncSupabaseUserRecord(sbUser: {
  supabaseUserId: string;
  email?: string;
  phone?: string;
  emailConfirmed: boolean;
  userMetadata: Record<string, any>;
}): Promise<StoredUserRecord> {
  const meta = sbUser.userMetadata || {};
  const sbId = `sb-${sbUser.supabaseUserId}`;
  const cleanEmail = sbUser.email ? sbUser.email.trim().toLowerCase() : undefined;
  const cleanMobile = (meta.mobile || sbUser.phone || '').toString().replace(/\D/g, '').slice(-10);

  let existing = await findUserByIdAnyStore(sbId);
  if (!existing && cleanEmail) {
    existing = await findUserAnyStore(cleanEmail);
  }
  if (!existing && cleanMobile.length === 10) {
    existing = await findUserAnyStore(cleanMobile);
  }

  if (existing) {
    const patch: Partial<StoredUserRecord> = {};
    if ((meta.full_name || meta.name) && (meta.full_name || meta.name) !== existing.name) {
      patch.name = String(meta.full_name || meta.name);
    }
    if (meta.district && meta.district !== existing.district) patch.district = String(meta.district);
    if (meta.department !== undefined && String(meta.department) !== existing.department) {
      patch.department = String(meta.department);
    }
    if ((meta.employee_type || meta.designation) && (meta.employee_type || meta.designation) !== existing.designation) {
      patch.designation = String(meta.employee_type || meta.designation);
    }
    if (cleanMobile.length === 10 && !existing.mobile) patch.mobile = cleanMobile;
    if (cleanEmail && !existing.email) patch.email = cleanEmail;
    if (sbUser.emailConfirmed && !existing.isVerified) patch.isVerified = true;

    if (Object.keys(patch).length > 0) {
      const updated = await updateUserAnyStore(existing.id, patch);
      if (updated) return updated;
    }
    return existing;
  }

  const newUser: StoredUserRecord = {
    id: sbId,
    name: meta.full_name || meta.name || (cleanEmail ? cleanEmail.split('@')[0] : 'कर्मचारी साथी'),
    mobile: cleanMobile,
    email: cleanEmail,
    district: meta.district || 'लखनऊ (Lucknow)',
    department: meta.department !== undefined ? String(meta.department) : '',
    designation: meta.employee_type || meta.designation || 'आउटसोर्सिंग कर्मचारी',
    avatar:
      meta.avatar ||
      'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    isVerified: Boolean(sbUser.emailConfirmed || meta.isVerified),
    role: 'user',
    joinedDate: meta.joinedDate || 'हाल ही में',
    createdAt: new Date().toISOString()
  };

  await createUserAnyStore(newUser);
  return newUser;
}

export async function handleSupabaseSessionSync(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  if (!supabaseService.isConfigured()) {
    return { status: 503, body: { success: false, error: 'Supabase Auth is not configured on the server.' } };
  }

  const bearerToken = extractSessionToken(req.headers);
  const accessToken = bearerToken || (typeof req.body?.accessToken === 'string' ? req.body.accessToken.trim() : '');
  if (!accessToken) {
    return { status: 401, body: { success: false, error: 'Supabase access token is required.' } };
  }

  const sbUser = await supabaseService.getUserFromAccessToken(accessToken);
  if (!sbUser) {
    return { status: 401, body: { success: false, error: 'Invalid or expired Supabase session.' } };
  }

  if (sbUser.email && isAdminIdentifier(sbUser.email)) {
    return { status: 403, body: { success: false, error: 'प्रशासक खाता मानक लॉगिन द्वारा ही अनुमत है।' } };
  }

  const userRecord = await syncSupabaseUserRecord(sbUser);
  recordUserLoginActivity(userRecord, 'supabase-auth');
  const sessionToken = createSessionToken(userRecord.id, userRecord.role || 'user');

  return {
    status: 200,
    cookie: buildSessionCookieHeader(sessionToken, req.isHttps),
    body: {
      success: true,
      token: sessionToken,
      user: dbService.toSafeUserProfile(userRecord)
    }
  };
}

export async function handleAdminSetup(_req: AuthRouteRequest): Promise<AuthRouteResponse> {
  return {
    status: 403,
    body: {
      success: false,
      error: 'प्रशासक पासवर्ड सेट या रीसेट करने की अनुमति नहीं है। कृपया केवल प्रशासक पासवर्ड से लॉगिन करें।'
    }
  };
}

export async function handleAdminLogin(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const { loginId, passkey } = req.body || {};
  const verifyRes = await verifyAdminCredentialsAsync(loginId || '', passkey || '');
  if (!verifyRes.success) {
    return {
      status: 401,
      body: {
        success: false,
        error: verifyRes.error
      }
    };
  }
  const token = createSessionToken('admin-aftab', 'admin');
  return {
    status: 200,
    cookie: buildSessionCookieHeader(token, req.isHttps),
    body: {
      success: true,
      token,
      user: ADMIN_PUBLIC_PROFILE
    }
  };
}

export function handleAdminVerify(req: AuthRouteRequest): AuthRouteResponse {
  const token = extractSessionToken(req.headers);
  const session = validateSessionToken(token);
  if (!session.valid || session.role !== 'admin') {
    return { status: 401, body: { valid: false, error: 'Unauthorized or expired session' } };
  }
  return {
    status: 200,
    body: {
      valid: true,
      token,
      user: ADMIN_PUBLIC_PROFILE
    }
  };
}

export async function handleAuthVerify(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  const session = await resolveAuthenticatedSession(req);
  if (!session.valid || !session.userId || !session.role) {
    return { status: 401, body: { valid: false, error: 'Unauthorized or expired session' } };
  }

  if (session.role === 'admin') {
    return {
      status: 200,
      body: {
        valid: true,
        token: session.token,
        user: ADMIN_PUBLIC_PROFILE
      }
    };
  }

  if (session.supabaseUser) {
    const synced = await syncSupabaseUserRecord(session.supabaseUser);
    return {
      status: 200,
      body: {
        valid: true,
        token: session.token,
        user: dbService.toSafeUserProfile(synced)
      }
    };
  }

  const stored = await findUserByIdAnyStore(session.userId);
  if (!stored) {
    return {
      status: 200,
      body: {
        valid: true,
        token: session.token,
        userId: session.userId,
        role: session.role
      }
    };
  }

  return {
    status: 200,
    body: {
      valid: true,
      token: session.token,
      user: dbService.toSafeUserProfile(stored)
    }
  };
}

export function handleLogout(req: AuthRouteRequest): AuthRouteResponse {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const token = extractSessionToken(req.headers);
  if (token) {
    invalidateSessionToken(token);
  }
  return {
    status: 200,
    cookie: clearSessionCookieHeader(req.isHttps),
    body: { success: true }
  };
}

export async function handleAuthRegister(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const {
    name,
    mobile,
    email,
    district,
    department,
    designation,
    password,
    supabaseUserId,
    skipSupabaseSignUp,
    requiresEmailConfirmation
  } = req.body || {};
  const cleanName = typeof name === 'string' ? name.trim() : '';
  const cleanMobile = typeof mobile === 'string' ? mobile.replace(/\D/g, '').slice(-10) : '';
  const cleanEmail = typeof email === 'string' && email.trim() ? email.trim().toLowerCase() : undefined;
  const cleanPassword = typeof password === 'string' ? password.trim() : '';
  const cleanSupabaseId =
    typeof supabaseUserId === 'string' && supabaseUserId.trim()
      ? supabaseUserId.trim().replace(/^sb-/, '')
      : '';

  if (cleanName.length < 2) {
    return { status: 400, body: { success: false, error: 'कृपया पूरा नाम दर्ज करें।' } };
  }
  if (cleanMobile.length !== 10) {
    return { status: 400, body: { success: false, error: 'कृपया 10 अंकों का मान्य मोबाइल नंबर दर्ज करें।' } };
  }
  if (cleanPassword.length < 4) {
    return { status: 400, body: { success: false, error: 'कृपया कम से कम 4 अक्षरों/अंकों का पासवर्ड बनाएं।' } };
  }
  if (isAdminIdentifier(cleanMobile) || (cleanEmail && isAdminIdentifier(cleanEmail))) {
    return { status: 400, body: { success: false, error: 'यह पहचानकर्ता आरक्षित है।' } };
  }

  if (await findUserAnyStore(cleanMobile)) {
    return { status: 409, body: { success: false, error: 'यह मोबाइल नंबर पहले से पंजीकृत है। कृपया लॉगिन करें।' } };
  }
  if (cleanEmail && (await findUserAnyStore(cleanEmail))) {
    return { status: 409, body: { success: false, error: 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।' } };
  }

  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(cleanPassword);
  const newUser: StoredUserRecord = {
    id: cleanSupabaseId ? `sb-${cleanSupabaseId}` : `usr-${Date.now()}`,
    name: cleanName,
    mobile: cleanMobile,
    email: cleanEmail,
    passwordHash: hash,
    salt,
    district: typeof district === 'string' && district.trim() ? district.trim() : 'लखनऊ (Lucknow)',
    department: typeof department === 'string' ? department.trim() : '',
    designation: typeof designation === 'string' && designation.trim() ? designation.trim() : 'आउटसोर्सिंग कर्मचारी',
    avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
    isVerified: Boolean(cleanSupabaseId && !requiresEmailConfirmation),
    role: 'user',
    joinedDate: 'हाल ही में',
    createdAt: now,
    lastLoginAt: requiresEmailConfirmation ? undefined : now,
    lastLoginMethod: requiresEmailConfirmation ? undefined : cleanEmail ? 'email-password' : 'mobile-password'
  };

  await createUserAnyStore(newUser);

  // Sync optional email+password registration with Supabase Auth if not already registered via browser client
  if (!skipSupabaseSignUp && cleanEmail && cleanPassword.length >= 6 && supabaseService.isConfigured()) {
    await supabaseService.signUpWithEmailPassword(cleanEmail, cleanPassword, {
      name: newUser.name,
      mobile: newUser.mobile,
      district: newUser.district,
      department: newUser.department,
      designation: newUser.designation
    });
  }

  if (requiresEmailConfirmation) {
    return {
      status: 201,
      body: {
        success: true,
        pendingConfirmation: true,
        user: dbService.toSafeUserProfile(newUser)
      }
    };
  }

  const token = createSessionToken(newUser.id, 'user');
  return {
    status: 201,
    cookie: buildSessionCookieHeader(token, req.isHttps),
    body: {
      success: true,
      token,
      user: dbService.toSafeUserProfile(newUser)
    }
  };
}

export async function handleAuthLogin(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const { identifier, password } = req.body || {};
  const cleanId = typeof identifier === 'string' ? identifier.trim().toLowerCase() : '';
  const cleanPass = typeof password === 'string' ? password.trim() : '';

  if (!cleanId) {
    return { status: 400, body: { success: false, error: 'कृपया पंजीकृत मोबाइल नंबर या ईमेल दर्ज करें।' } };
  }

  if (isAdminIdentifier(cleanId)) {
    return handleAdminLogin({
      body: { loginId: cleanId, passkey: cleanPass },
      headers: req.headers,
      isHttps: req.isHttps
    });
  }

  if (!checkRateLimit(`user_login:${cleanId}`, 10, 15 * 60 * 1000)) {
    return {
      status: 429,
      body: { success: false, error: 'अत्यधिक असफल प्रयास! कृपया कुछ मिनट बाद पुनः प्रयास करें।' }
    };
  }

  if (!cleanPass) {
    return {
      status: 400,
      body: { success: false, error: 'कृपया अपना पासवर्ड दर्ज करें।' }
    };
  }

  let found = await findUserAnyStore(cleanId);
  if (found) {
    let authenticated = false;

    if (found.id.startsWith('sb-') && found.email && supabaseService.isConfigured()) {
      const sbCheck = await supabaseService.signInWithEmailPassword(found.email, cleanPass);
      if (sbCheck.emailNotConfirmed) {
        return {
          status: 403,
          body: {
            success: false,
            error: 'आपका ईमेल अभी सत्यापित नहीं हुआ है। कृपया अपने ईमेल इनबॉक्स में भेजे गए सत्यापन लिंक की पुष्टि करें।'
          }
        };
      }
      if (sbCheck.success) {
        authenticated = true;
        if (!found.isVerified) {
          found = (await updateUserAnyStore(found.id, { isVerified: true })) || { ...found, isVerified: true };
        }
      }
    }

    if (!authenticated) {
      if (!found.passwordHash || !found.salt || !verifyPassword(cleanPass, found.passwordHash, found.salt)) {
        return {
          status: 401,
          body: { success: false, error: 'अमान्य पासवर्ड! कृपया सही पासवर्ड दर्ज करें।' }
        };
      }
    }

    recordUserLoginActivity(found, found.id.startsWith('sb-') ? 'supabase-password' : 'mobile-password');
    const token = createSessionToken(found.id, found.role || 'user');
    return {
      status: 200,
      cookie: buildSessionCookieHeader(token, req.isHttps),
      body: {
        success: true,
        token,
        user: dbService.toSafeUserProfile(found)
      }
    };
  }

  // Fallback: check Supabase Auth directly if identifier is an email
  if (cleanId.includes('@') && supabaseService.isConfigured()) {
    const sbAuth = await supabaseService.signInWithEmailPassword(cleanId, cleanPass);
    if (sbAuth.emailNotConfirmed) {
      return {
        status: 403,
        body: {
          success: false,
          error: 'आपका ईमेल अभी सत्यापित नहीं हुआ है। कृपया अपने ईमेल इनबॉक्स में भेजे गए सत्यापन लिंक की पुष्टि करें।'
        }
      };
    }
    if (sbAuth.success && sbAuth.supabaseUserId) {
      const meta = sbAuth.userMetadata || {};
      const now = new Date().toISOString();
      const { hash, salt } = hashPassword(cleanPass);
      const syncedUser: StoredUserRecord = {
        id: `sb-${sbAuth.supabaseUserId}`,
        name: meta.name || cleanId.split('@')[0],
        mobile: meta.mobile || '',
        email: sbAuth.email || cleanId,
        passwordHash: hash,
        salt,
        district: meta.district || 'लखनऊ (Lucknow)',
        department: meta.department || 'चिकित्सा स्वास्थ्य एवं परिवार कल्याण (Health Dept)',
        designation: meta.designation || 'आउटसोर्सिंग कर्मचारी',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
        isVerified: true,
        role: 'user',
        joinedDate: 'हाल ही में',
        createdAt: now,
        lastLoginAt: now,
        lastLoginMethod: 'supabase-password'
      };
      await createUserAnyStore(syncedUser);
      const token = createSessionToken(syncedUser.id, 'user');
      return {
        status: 200,
        cookie: buildSessionCookieHeader(token, req.isHttps),
        body: {
          success: true,
          token,
          user: dbService.toSafeUserProfile(syncedUser)
        }
      };
    }
  }

  return {
    status: 404,
    body: {
      success: false,
      notRegistered: true,
      error: 'यह खाता पंजीकृत नहीं है। कृपया पहले नया पंजीकरण करें।'
    }
  };
}

export async function handleEmailOtpRequest(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      status: 400,
      body: { success: false, message: 'कृपया एक मान्य ईमेल पता दर्ज करें।' }
    };
  }
  if (isAdminIdentifier(email)) {
    return {
      status: 403,
      body: { success: false, message: 'प्रशासक खाता ईमेल OTP लॉगिन के लिए अनुमत नहीं है।' }
    };
  }
  if (!checkRateLimit(`email_otp_req:${email}`, 5, 60 * 60 * 1000)) {
    return {
      status: 429,
      body: { success: false, message: 'OTP अनुरोध सीमा समाप्त। कृपया थोड़ी देर बाद प्रयास करें।' }
    };
  }
  if (!supabaseService.isConfigured()) {
    return {
      status: 503,
      body: {
        success: false,
        gatewayNotConfigured: true,
        message: 'Supabase ईमेल OTP सेवा अभी कॉन्फ़िगर नहीं है।'
      }
    };
  }

  const res = await supabaseService.sendEmailOtp(email);
  return {
    status: res.success ? 200 : 400,
    body: res
  };
}

export async function handleEmailOtpVerify(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim().replace(/\D/g, '') : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, body: { success: false, error: 'अमान्य ईमेल पता।' } };
  }
  if (isAdminIdentifier(email)) {
    return { status: 403, body: { success: false, error: 'प्रशासक खाता OTP लॉगिन के लिए अनुमत नहीं है।' } };
  }
  if (otp.length !== 6) {
    return { status: 400, body: { success: false, error: 'कृपया 6 अंकों का सही Email OTP दर्ज करें।' } };
  }

  const verified = await supabaseService.verifyEmailOtp(email, otp);
  if (!verified.success) {
    return { status: 400, body: { success: false, error: verified.error || 'Email OTP सत्यापन विफल।' } };
  }

  let userRecord = await findUserAnyStore(email);
  if (!userRecord) {
    const meta = verified.userMetadata || {};
    const now = new Date().toISOString();
    userRecord = {
      id: verified.supabaseUserId ? `sb-${verified.supabaseUserId}` : `usr-${Date.now()}`,
      name: meta.name || email.split('@')[0],
      mobile: meta.mobile || '',
      email,
      district: meta.district || 'लखनऊ (Lucknow)',
      department: meta.department || 'चिकित्सा स्वास्थ्य एवं परिवार कल्याण (Health Dept)',
      designation: meta.designation || 'आउटसोर्सिंग कर्मचारी',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      isVerified: true,
      role: 'user',
      joinedDate: 'हाल ही में',
      createdAt: now,
      lastLoginAt: now,
      lastLoginMethod: 'email-otp'
    };
    await createUserAnyStore(userRecord);
  } else if (!userRecord.isVerified) {
    userRecord = (await updateUserAnyStore(userRecord.id, { isVerified: true })) || userRecord;
  }

  recordUserLoginActivity(userRecord, 'email-otp');
  const token = createSessionToken(userRecord.id, 'user');
  return {
    status: 200,
    cookie: buildSessionCookieHeader(token, req.isHttps),
    body: {
      success: true,
      token,
      user: dbService.toSafeUserProfile(userRecord)
    }
  };
}

export async function handleAuthOtpLogin(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const { mobile, otp, otpChallenge } = req.body || {};
  const cleanMobile = typeof mobile === 'string' ? mobile.replace(/\D/g, '').slice(-10) : '';
  if (isAdminIdentifier(cleanMobile)) {
    return { status: 403, body: { success: false, error: 'प्रशासक खाता OTP लॉगिन के लिए अनुमत नहीं है।' } };
  }

  const verified = verifySecureOtp(cleanMobile, otp || '', otpChallenge);
  if (!verified.success || !verified.verificationToken) {
    return { status: 400, body: { success: false, error: verified.error || 'OTP सत्यापन विफल रहा।' } };
  }

  validateVerificationToken(verified.verificationToken, cleanMobile);

  let userRecord = await findUserAnyStore(cleanMobile);
  if (!userRecord) {
    const now = new Date().toISOString();
    userRecord = {
      id: `usr-${Date.now()}`,
      name: 'कर्मचारी साथी',
      mobile: cleanMobile,
      district: 'लखनऊ (Lucknow)',
      department: 'चिकित्सा स्वास्थ्य एवं परिवार कल्याण (Health Dept)',
      designation: 'आउटसोर्सिंग कर्मचारी',
      avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80',
      isVerified: true,
      role: 'user',
      joinedDate: 'हाल ही में',
      createdAt: now,
      lastLoginAt: now,
      lastLoginMethod: 'mobile-otp'
    };
    await createUserAnyStore(userRecord);
  } else if (!userRecord.isVerified) {
    userRecord = (await updateUserAnyStore(userRecord.id, { isVerified: true })) || userRecord;
  }

  recordUserLoginActivity(userRecord, 'mobile-otp');
  const token = createSessionToken(userRecord.id, 'user');
  return {
    status: 200,
    cookie: buildSessionCookieHeader(token, req.isHttps),
    body: {
      success: true,
      token,
      user: dbService.toSafeUserProfile(userRecord)
    }
  };
}

export async function handleAuthResetPassword(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const { mobile, verificationToken, newPassword } = req.body || {};
  const cleanMobile = typeof mobile === 'string' ? mobile.replace(/\D/g, '').slice(-10) : '';
  const cleanPass = typeof newPassword === 'string' ? newPassword.trim() : '';

  if (cleanMobile.length !== 10) {
    return { status: 400, body: { success: false, error: 'अमान्य मोबाइल नंबर।' } };
  }
  if (cleanPass.length < 4) {
    return { status: 400, body: { success: false, error: 'नया पासवर्ड कम से कम 4 अक्षरों/अंकों का होना चाहिए।' } };
  }
  if (!validateVerificationToken(verificationToken || '', cleanMobile)) {
    return {
      status: 401,
      body: { success: false, error: 'सत्यापन टोकन अमान्य या समाप्त हो चुका है। कृपया पुनः OTP सत्यापित करें।' }
    };
  }

  const { hash, salt } = hashPassword(cleanPass);
  const localUpdated = dbService.updateUserPasswordByMobile(cleanMobile, hash, salt);
  const remoteUpdated = supabaseService.isConfigured()
    ? await supabaseService.updateUserPasswordByMobile(cleanMobile, hash, salt)
    : null;

  if (!localUpdated && !remoteUpdated) {
    return {
      status: 404,
      body: { success: false, error: 'इस मोबाइल नंबर से कोई पंजीकृत खाता नहीं मिला।' }
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      message: 'पासवर्ड सफलतापूर्वक अपडेट कर दिया गया है।'
    }
  };
}

const gmailResetCooldowns = new Map<string, number>();

function resolveSafeResetOrigin(req: AuthRouteRequest): string {
  const canonicalFallback = (process.env.VITE_SITE_URL || 'https://upcos.netlify.app')
    .trim()
    .replace(/\/+$/, '');
  const host = ((req.headers['x-forwarded-host'] || req.headers['host'] || req.headers['Host'] || '') as string)
    .split(',')[0]
    .trim()
    .toLowerCase();
  const candidates = [
    typeof req.body?.redirectOrigin === 'string' ? req.body.redirectOrigin.trim() : '',
    typeof req.headers['origin'] === 'string' ? req.headers['origin'].trim() : '',
    typeof req.headers['Origin'] === 'string' ? req.headers['Origin'].trim() : '',
    host ? `${req.isHttps ? 'https' : 'http'}://${host}` : ''
  ].filter(Boolean);

  for (const raw of candidates) {
    try {
      const parsed = new URL(raw);
      const isHttps = parsed.protocol === 'https:';
      const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
      const matchesHost = Boolean(host && parsed.host.toLowerCase() === host);
      if (isHttps && !isLocal && (!host || matchesHost || parsed.hostname === 'upcos.netlify.app')) {
        return parsed.origin;
      }
    } catch {
      // Ignore malformed origin candidate
    }
  }

  return canonicalFallback;
}

export async function handleGmailResetRequest(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return {
      status: 400,
      body: { success: false, error: 'कृपया एक मान्य ईमेल पता दर्ज करें।' }
    };
  }

  if (!isGmailSmtpConfigured()) {
    return {
      status: 200,
      body: {
        success: false,
        gmailNotConfigured: true,
        message: 'Google Mail SMTP is not configured on the server.'
      }
    };
  }

  const neutralConfirmation =
    'यदि यह ईमेल पता हमारे सिस्टम में पंजीकृत है, तो Google Mail (Gmail) द्वारा पासवर्ड रीसेट लिंक व 6-अंकीय कोड भेज दिया गया है। कृपया अपना इनबॉक्स व स्पैम फ़ोल्डर जांचें।';

  if (isAdminIdentifier(email)) {
    return {
      status: 200,
      body: {
        success: true,
        channel: 'gmail',
        message: neutralConfirmation
      }
    };
  }

  const now = Date.now();
  const lastSentAt = gmailResetCooldowns.get(email) || 0;
  if (now - lastSentAt < 60 * 1000) {
    const waitSec = Math.ceil((60 * 1000 - (now - lastSentAt)) / 1000);
    return {
      status: 429,
      body: {
        success: false,
        error: `कृपया नया रीसेट ईमेल मांगने से पहले ${waitSec} सेकंड प्रतीक्षा करें।`
      }
    };
  }

  if (!checkRateLimit(`gmail_reset_req:${email}`, 5, 60 * 60 * 1000)) {
    return {
      status: 429,
      body: {
        success: false,
        error: 'पासवर्ड रीसेट अनुरोध सीमा समाप्त हो चुकी है। कृपया कुछ समय बाद पुनः प्रयास करें।'
      }
    };
  }

  const existingUser = await findUserAnyStore(email);
  const existingAuthUser =
    !existingUser && supabaseService.hasServiceRoleKey()
      ? await supabaseService.findAuthUserByEmail(email)
      : null;

  const bundle = createGmailResetBundle(email);
  const shouldSend = Boolean(existingUser || existingAuthUser);

  if (shouldSend) {
    const resetOrigin = resolveSafeResetOrigin(req);
    const resetUrl = `${resetOrigin}/reset-password?gmail_token=${encodeURIComponent(bundle.linkToken)}`;
    const sent = await sendPasswordResetViaGmail({
      toEmail: email,
      resetUrl,
      otpCode: bundle.rawOtp
    });

    if (!sent.success) {
      return {
        status: 500,
        body: {
          success: false,
          error: 'Google Mail से रीसेट ईमेल भेजने में तकनीकी त्रुटि आई। कृपया थोड़ी देर बाद पुनः प्रयास करें।'
        }
      };
    }
  }

  gmailResetCooldowns.set(email, now);

  return {
    status: 200,
    body: {
      success: true,
      channel: 'gmail',
      resetChallenge: bundle.otpChallenge,
      message: neutralConfirmation
    }
  };
}

export async function handleGmailResetVerifyOtp(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }

  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const otp = typeof req.body?.otp === 'string' ? req.body.otp.trim().replace(/\D/g, '') : '';
  const resetChallenge =
    typeof req.body?.resetChallenge === 'string' ? req.body.resetChallenge.trim() : '';

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    return { status: 400, body: { success: false, error: 'कृपया मान्य ईमेल पता दर्ज करें।' } };
  }
  if (!resetChallenge) {
    return {
      status: 400,
      body: { success: false, error: 'रीसेट सत्र उपलब्ध नहीं है। कृपया पुनः रीसेट ईमेल मंगाएं।' }
    };
  }

  const verified = verifyGmailResetOtpChallenge(email, otp, resetChallenge);
  if (!verified.success || !verified.resetToken) {
    return {
      status: 400,
      body: { success: false, error: verified.error || 'अमान्य अथवा समाप्त हो चुका रीसेट कोड।' }
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      email,
      resetToken: verified.resetToken
    }
  };
}

export function handleGmailResetVerifyLink(req: AuthRouteRequest): AuthRouteResponse {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { valid: false, error: 'Forbidden origin' } };
  }

  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  if (!token) {
    return { status: 400, body: { valid: false, error: 'रीसेट टोकन अनुपलब्ध है।' } };
  }

  const inspection = inspectGmailResetToken(token);
  if (!inspection.valid || !inspection.email) {
    return {
      status: 400,
      body: {
        valid: false,
        error: inspection.error || 'यह पासवर्ड रीसेट लिंक अमान्य अथवा समाप्त हो चुका है।'
      }
    };
  }

  return {
    status: 200,
    body: {
      valid: true,
      email: inspection.email
    }
  };
}

export async function handleGmailResetConfirm(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }

  const token = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  const hasMinSix = newPassword.length >= 6;
  const hasLetterAndNumber = /[a-zA-Z]/.test(newPassword) && /\d/.test(newPassword);
  const strongPassword = hasMinSix && (hasLetterAndNumber || newPassword.length >= 8);
  if (!strongPassword) {
    return {
      status: 400,
      body: {
        success: false,
        error: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए और इसमें अक्षर व अंक (या कम से कम 8 अक्षर) शामिल होने चाहिए।'
      }
    };
  }

  const inspected = inspectGmailResetToken(token);
  if (!inspected.valid || !inspected.email) {
    return {
      status: 401,
      body: {
        success: false,
        error: inspected.error || 'पासवर्ड रीसेट टोकन अमान्य अथवा समाप्त हो चुका है।'
      }
    };
  }

  const cleanEmail = inspected.email;
  if (isAdminIdentifier(cleanEmail)) {
    return {
      status: 403,
      body: { success: false, error: 'प्रशासक पासवर्ड यहाँ से परिवर्तित नहीं किया जा सकता।' }
    };
  }

  const consumed = consumeGmailResetToken(token);
  if (!consumed.valid) {
    return {
      status: 401,
      body: {
        success: false,
        error: consumed.error || 'पासवर्ड रीसेट टोकन अमान्य अथवा पहले ही उपयोग किया जा चुका है।'
      }
    };
  }

  const { hash, salt } = hashPassword(newPassword);
  const localUpdated = dbService.updateUserPasswordByEmail(cleanEmail, hash, salt);
  const remoteUpdated = supabaseService.isConfigured()
    ? await supabaseService.updateUserPasswordByEmail(cleanEmail, hash, salt)
    : null;
  const authUpdated = supabaseService.hasServiceRoleKey()
    ? await supabaseService.updateAuthUserPasswordByEmail(cleanEmail, newPassword)
    : false;

  if (!localUpdated && !remoteUpdated && !authUpdated) {
    return {
      status: 404,
      body: {
        success: false,
        error: 'इस ईमेल पते से कोई पंजीकृत खाता नहीं मिला।'
      }
    };
  }

  return {
    status: 200,
    body: {
      success: true,
      message: 'आपका पासवर्ड सफलतापूर्वक अपडेट कर दिया गया है।'
    }
  };
}

export async function handleAuthProfileUpdate(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const session = await resolveAuthenticatedSession(req);
  if (!session.valid || !session.userId) {
    return { status: 401, body: { success: false, error: 'कृपया पहले लॉगिन करें।' } };
  }

  if (session.role === 'admin') {
    return { status: 403, body: { success: false, error: 'प्रशासक प्रोफ़ाइल यहाँ से संशोधित नहीं की जा सकती।' } };
  }

  if (session.supabaseUser) {
    await syncSupabaseUserRecord(session.supabaseUser);
  }

  const { name, district, department, designation, employeeType, mobile, avatar, password } = req.body || {};
  const updates: Record<string, any> = {};
  if (typeof name === 'string' && name.trim().length >= 2) updates.name = name.trim();
  if (typeof district === 'string' && district.trim()) updates.district = district.trim();
  if (typeof department === 'string') updates.department = department.trim();
  if (typeof employeeType === 'string' && employeeType.trim()) updates.designation = employeeType.trim();
  else if (typeof designation === 'string' && designation.trim()) updates.designation = designation.trim();
  if (typeof avatar === 'string' && avatar.trim()) updates.avatar = avatar.trim();
  if (typeof mobile === 'string') {
    const cleanMobile = mobile.replace(/\D/g, '').slice(-10);
    if (cleanMobile.length === 10) updates.mobile = cleanMobile;
  }
  if (typeof password === 'string' && password.trim().length >= 4) {
    const { hash, salt } = hashPassword(password.trim());
    updates.passwordHash = hash;
    updates.salt = salt;
  }

  const updated = await updateUserAnyStore(session.userId, updates);
  if (!updated) {
    return { status: 404, body: { success: false, error: 'उपयोगकर्ता खाता नहीं मिला।' } };
  }

  if (supabaseService.isConfigured() && session.userId.startsWith('sb-')) {
    await supabaseService.updateAuthUserById(session.userId, {
      password: typeof password === 'string' && password.trim().length >= 6 ? password.trim() : undefined,
      userMetadata: {
        full_name: updated.name,
        name: updated.name,
        mobile: updated.mobile,
        district: updated.district,
        department: updated.department,
        employee_type: updated.designation,
        designation: updated.designation,
        avatar: updated.avatar
      }
    });
  }

  return {
    status: 200,
    body: {
      success: true,
      user: dbService.toSafeUserProfile(updated)
    }
  };
}

export async function handleRequestOtp(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  const { mobile } = req.body || {};
  const result = await requestSecureOtp(mobile || '');
  return {
    status: result.success ? 200 : result.gatewayNotConfigured ? 503 : 400,
    body: result
  };
}

export function handleVerifyOtp(req: AuthRouteRequest): AuthRouteResponse {
  const { mobile, otp, otpChallenge } = req.body || {};
  const result = verifySecureOtp(mobile || '', otp || '', otpChallenge);
  return {
    status: result.success ? 200 : 400,
    body: result
  };
}

/**
 * Admin-only Registered Users & Login Details Management
 */
export async function handleAdminGetUsers(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  const token = extractSessionToken(req.headers);
  const session = validateSessionToken(token);
  if (!session.valid || session.role !== 'admin') {
    return { status: 401, body: { success: false, error: 'Unauthorized: Admin access required' } };
  }

  const [portalUsers, authUsers] = supabaseService.isConfigured()
    ? await Promise.all([supabaseService.getAllUsers(), supabaseService.listAuthUsers()])
    : [[], []];
  const localUsers = dbService.getUsers();

  const mergedMap = new Map<string, AdminUserRecord>();

  const findExistingKey = (id: string, email?: string, mobile?: string): string | null => {
    if (mergedMap.has(id)) return id;
    const cleanEmail = email?.trim().toLowerCase();
    const cleanMobile = (mobile || '').replace(/\D/g, '').slice(-10);
    for (const [k, existing] of mergedMap.entries()) {
      if (cleanEmail && existing.email?.toLowerCase() === cleanEmail) return k;
      if (cleanMobile.length === 10 && existing.mobile === cleanMobile) return k;
    }
    return null;
  };

  // 1. Seed from Supabase relational portal_users
  for (const u of portalUsers) {
    const cleanMobile = (u.mobile || '').replace(/\D/g, '').slice(-10);
    mergedMap.set(u.id, {
      id: u.id,
      name: u.name,
      mobile: cleanMobile,
      email: u.email,
      district: u.district,
      department: u.department,
      designation: u.designation,
      avatar: u.avatar,
      role: u.role,
      isVerified: Boolean(u.isVerified),
      hasPassword: Boolean(u.hasPassword),
      authProvider: u.id.startsWith('sb-') ? 'Supabase Auth' : 'Portal Account',
      lastLoginMethod: undefined,
      joinedDate: u.joinedDate || 'हाल ही में',
      createdAt: u.createdAt,
      lastLoginAt: u.updatedAt && u.updatedAt !== u.createdAt ? u.updatedAt : u.createdAt,
      source: 'supabase'
    });
  }

  // 2. Merge Supabase Auth users (provides accurate createdAt, lastSignInAt, confirmation status & provider)
  for (const au of authUsers) {
    const sbId = `sb-${au.supabaseUserId}`;
    const meta = au.userMetadata || {};
    const cleanEmail = au.email?.trim().toLowerCase();
    const cleanMobile = (meta.mobile || au.phone || '').toString().replace(/\D/g, '').slice(-10);
    const matchKey = findExistingKey(sbId, cleanEmail, cleanMobile);

    const providerLabel =
      au.provider === 'google'
        ? 'Google / Supabase Auth'
        : au.provider === 'phone'
        ? 'Phone / Supabase Auth'
        : 'Supabase Email Auth';

    if (matchKey) {
      const existing = mergedMap.get(matchKey)!;
      mergedMap.set(matchKey, {
        ...existing,
        email: existing.email || cleanEmail,
        mobile: existing.mobile || cleanMobile,
        isVerified: existing.isVerified || au.emailConfirmed || au.phoneConfirmed,
        authProvider: providerLabel,
        createdAt: existing.createdAt || au.createdAt,
        lastLoginAt: au.lastSignInAt || existing.lastLoginAt,
        source: existing.source === 'local' ? 'synced' : existing.source
      });
    } else {
      mergedMap.set(sbId, {
        id: sbId,
        name: (meta.name || (cleanEmail ? cleanEmail.split('@')[0] : 'कर्मचारी साथी')).toString(),
        mobile: cleanMobile,
        email: cleanEmail,
        district: (meta.district || 'लखनऊ (Lucknow)').toString(),
        department: (meta.department || 'चिकित्सा स्वास्थ्य एवं परिवार कल्याण (Health Dept)').toString(),
        designation: (meta.designation || 'आउटसोर्सिंग कर्मचारी').toString(),
        avatar: meta.avatar ? String(meta.avatar) : undefined,
        role: 'user',
        isVerified: Boolean(au.emailConfirmed || au.phoneConfirmed),
        hasPassword: true,
        authProvider: providerLabel,
        lastLoginMethod: au.lastSignInAt ? 'supabase-auth' : undefined,
        joinedDate: (meta.joinedDate || 'हाल ही में').toString(),
        createdAt: au.createdAt,
        lastLoginAt: au.lastSignInAt || au.createdAt,
        source: 'supabase'
      });
    }
  }

  // 3. Merge local db.json users (adds local login timestamps, login method, and local-only users)
  for (const lu of localUsers) {
    const cleanMobile = (lu.mobile || '').replace(/\D/g, '').slice(-10);
    const matchKey = findExistingKey(lu.id, lu.email, cleanMobile);
    if (matchKey) {
      const existing = mergedMap.get(matchKey)!;
      const latestLogin =
        lu.lastLoginAt && (!existing.lastLoginAt || lu.lastLoginAt > existing.lastLoginAt)
          ? lu.lastLoginAt
          : existing.lastLoginAt;
      mergedMap.set(matchKey, {
        ...existing,
        mobile: existing.mobile || cleanMobile,
        email: existing.email || lu.email,
        isVerified: existing.isVerified || Boolean(lu.isVerified),
        hasPassword: existing.hasPassword || Boolean(lu.passwordHash),
        lastLoginMethod: lu.lastLoginMethod || existing.lastLoginMethod,
        createdAt: existing.createdAt || lu.createdAt,
        lastLoginAt: latestLogin,
        source: 'synced'
      });
    } else {
      mergedMap.set(lu.id, {
        id: lu.id,
        name: lu.name,
        mobile: cleanMobile,
        email: lu.email,
        district: lu.district,
        department: lu.department,
        designation: lu.designation,
        avatar: lu.avatar,
        role: lu.role,
        isVerified: Boolean(lu.isVerified),
        hasPassword: Boolean(lu.passwordHash),
        authProvider: lu.lastLoginMethod === 'mobile-otp'
          ? 'Mobile OTP'
          : lu.lastLoginMethod === 'email-otp'
          ? 'Email OTP'
          : lu.passwordHash
          ? 'Mobile / Email Password'
          : 'OTP Account',
        lastLoginMethod: lu.lastLoginMethod,
        joinedDate: lu.joinedDate || 'हाल ही में',
        createdAt: lu.createdAt,
        lastLoginAt: lu.lastLoginAt || lu.createdAt,
        source: 'local'
      });
    }
  }

  const users = Array.from(mergedMap.values()).sort((a, b) => {
    const timeA = Date.parse(a.lastLoginAt || a.createdAt || '') || 0;
    const timeB = Date.parse(b.lastLoginAt || b.createdAt || '') || 0;
    return timeB - timeA;
  });

  const stats = {
    total: users.length,
    verified: users.filter((u) => u.isVerified).length,
    withPassword: users.filter((u) => u.hasPassword).length,
    supabaseCount: users.filter((u) => u.source === 'supabase' || u.source === 'synced').length,
    localCount: users.filter((u) => u.source === 'local' || u.source === 'synced').length,
    hasServiceRoleKey: supabaseService.hasServiceRoleKey()
  };

  return {
    status: 200,
    body: {
      success: true,
      users,
      stats
    }
  };
}

export async function handleAdminToggleUserVerification(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const token = extractSessionToken(req.headers);
  const session = validateSessionToken(token);
  if (!session.valid || session.role !== 'admin') {
    return { status: 401, body: { success: false, error: 'Unauthorized: Admin access required' } };
  }

  const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
  const isVerified = Boolean(req.body?.isVerified);
  if (!userId) {
    return { status: 400, body: { success: false, error: 'userId is required' } };
  }

  const updated = await updateUserAnyStore(userId, { isVerified });
  if (!updated && !supabaseService.isConfigured()) {
    return { status: 404, body: { success: false, error: 'User not found' } };
  }

  return {
    status: 200,
    body: {
      success: true,
      userId,
      isVerified
    }
  };
}

export async function handleAdminDeleteUser(req: AuthRouteRequest): Promise<AuthRouteResponse> {
  if (!isRequestOriginAllowed(req.headers)) {
    return { status: 403, body: { success: false, error: 'Forbidden origin' } };
  }
  const token = extractSessionToken(req.headers);
  const session = validateSessionToken(token);
  if (!session.valid || session.role !== 'admin') {
    return { status: 401, body: { success: false, error: 'Unauthorized: Admin access required' } };
  }

  const userId = typeof req.body?.userId === 'string' ? req.body.userId.trim() : '';
  if (!userId) {
    return { status: 400, body: { success: false, error: 'userId is required' } };
  }
  if (userId === 'admin-aftab') {
    return { status: 403, body: { success: false, error: 'Admin account cannot be deleted' } };
  }

  const localDeleted = dbService.deleteUser(userId);
  const remoteDeleted = supabaseService.isConfigured() ? await supabaseService.deleteUser(userId) : false;

  if (!localDeleted && !remoteDeleted) {
    return { status: 404, body: { success: false, error: 'User not found in database' } };
  }

  return {
    status: 200,
    body: {
      success: true,
      userId
    }
  };
}
