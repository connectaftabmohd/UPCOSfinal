import { createClient, SupabaseClient, User as SupabaseUser } from '@supabase/supabase-js';
import { AdminSubscriberRecord, AdminUserRecord, UserProfile } from '../types';
import {
  STORAGE_KEY_USER,
  getInMemoryAuthToken,
  setInMemoryAuthToken,
  getStoredCurrentUser,
  isAdminSessionUser
} from './authSessionHelpers';

export const UP_DISTRICTS = [
  'लखनऊ (Lucknow)',
  'प्रयागराज (Prayagraj)',
  'वाराणसी (Varanasi)',
  'कानपुर नगर (Kanpur Nagar)',
  'गोरखपुर (Gorakhpur)',
  'आगरा (Agra)',
  'मेरठ (Meerut)',
  'बरेली (Bareilly)',
  'अलीगढ़ (Aligarh)',
  'मुरादाबाद (Moradabad)',
  'गाजियाबाद (Ghaziabad)',
  'गौतम बुद्ध नगर / नोएडा (Noida)',
  'अयोध्या (Ayodhya)',
  'झांसी (Jhansi)',
  'सहारनपुर (Saharanpur)',
  'मिर्जापुर (Mirzapur)',
  'बस्ती (Basti)',
  'आजमगढ़ (Azamgarh)',
  'गोंडा (Gonda)',
  'सीतापुर (Sitapur)',
  'उन्नाव (Unnao)',
  'हरदोई (Hardoi)',
  'रायबरेली (Raebareli)',
  'सुलतानपुर (Sultanpur)',
  'बुलंदशहर (Bulandshahr)',
  'मथुरा (Mathura)',
  'फिरोजाबाद (Firozabad)',
  'मुजफ्फरनगर (Muzaffarnagar)',
  'बिजनौर (Bijnor)',
  'रामपुर (Rampur)',
  'जौनपुर (Jaunpur)',
  'गाजीपुर (Ghazipur)',
  'बलिया (Ballia)',
  'देवरिया (Deoria)',
  'कुशीनगर (Kushinagar)',
  'लखीमपुर खीरी (Lakhimpur Kheri)',
  'बहराइच (Bahraich)',
  'श्रावस्ती (Shravasti)',
  'बलरामपुर (Balrampur)',
  'सिद्धार्थनगर (Siddharthnagar)',
  'अम्बेडकर नगर (Ambedkar Nagar)',
  'अमेठी (Amethi)',
  'बाराबंकी (Barabanki)',
  'फतेहपुर (Fatehpur)',
  'कौशाम्बी (Kaushambi)',
  'प्रतापगढ़ (Pratapgarh)',
  'बांदा (Banda)',
  'चित्रकूट (Chitrakoot)',
  'हमीरपुर (Hamirpur)',
  'महोबा (Mahoba)',
  'ललितपुर (Lalitpur)',
  'जालौन (Jalaun)',
  'इटावा (Etawah)',
  'औरैया (Auraiya)',
  'फर्रुखाबाद (Farrukhabad)',
  'कन्नौज (Kannauj)',
  'मैनपुरी (Mainpuri)',
  'कासगंज (Kasganj)',
  'एटा (Etah)',
  'हाथरस (Hathras)',
  'शाहजहांपुर (Shahjahanpur)',
  'पीलीभीत (Pilibhit)',
  'बदायूं (Budaun)',
  'संभल (Sambhal)',
  'अमरोहा (Amroha)',
  'हापुड़ (Hapur)',
  'बागपत (Baghpat)',
  'शामली (Shamli)',
  'चंदौली (Chandauli)',
  'सोनभद्र (Sonbhadra)',
  'भदोही (Bhadohi)',
  'मऊ (Mau)',
  'महाराजगंज (Maharajganj)',
  'संत कबीर नगर (Sant Kabir Nagar)'
];

export const UP_DEPARTMENTS = [
  'चिकित्सा स्वास्थ्य एवं परिवार कल्याण (Health Dept)',
  'बेसिक शिक्षा परिषद (Basic Education)',
  'माध्यमिक एवं उच्च शिक्षा विभाग (Higher Education)',
  'नगर विकास एवं स्थानीय निकाय (Urban Local Bodies)',
  'राजस्व एवं चकबंदी विभाग (Revenue Dept)',
  'ऊर्जा एवं यूपीपीसीएल (Energy / UPPCL)',
  'परिवहन एवं रोडवेज (UPSRTC / Transport)',
  'पंचायती राज एवं ग्राम्य विकास (Rural Development)',
  'महिला एवं बाल विकास (ICDS)',
  'पुलिस एवं गृह विभाग (Police & Home)',
  'कृषि एवं किसान कल्याण विभाग (Agriculture)',
  'लोक निर्माण विभाग (PWD)',
  'सिंचाई एवं जल संसाधन विभाग (Irrigation)',
  'श्रम एवं रोजगार विभाग (Labour / Sewayojan)',
  'समाज कल्याण एवं पिछड़ा वर्ग कल्याण (Social Welfare)',
  'खाद्य एवं रसद विभाग (Food & Civil Supplies)'
];

export const UP_EMPLOYEE_TYPES = [
  'आउटसोर्सिंग कर्मचारी (Outsourcing Employee)',
  'संविदा कर्मचारी (Contractual Employee)',
  'दैनिक वेतन भोगी (Daily Wage Worker)',
  'आईटीआई / तकनीकी अनुदेशक (ITI / Technical Instructor)',
  'कार्यालय / डाटा एंट्री कर्मी (Office / DEO Staff)',
  'सहायक / सुरक्षा / सफाई कर्मी (Support Staff)',
  'अभ्यर्थी / नवीन आवेदक (Job Applicant)',
  'अन्य (Other)'
];

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  valid: boolean;
  checks: {
    minLength: boolean;
    hasLetter: boolean;
    hasNumber: boolean;
    hasSpecialOrUpper: boolean;
  };
}

export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const pwd = password || '';
  const minLength = pwd.length >= 8;
  const hasMinSix = pwd.length >= 6;
  const hasLetter = /[a-zA-Z]/.test(pwd);
  const hasNumber = /\d/.test(pwd);
  const hasUpper = /[A-Z]/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);
  const hasSpecialOrUpper = hasUpper || hasSpecial;

  let scoreNum = 0;
  if (hasMinSix) scoreNum += 1;
  if (minLength) scoreNum += 1;
  if (hasLetter && hasNumber) scoreNum += 1;
  if (hasSpecialOrUpper) scoreNum += 1;

  const score = Math.min(4, Math.max(0, scoreNum)) as 0 | 1 | 2 | 3 | 4;
  const labels = ['Too Short', 'Weak', 'Fair', 'Good', 'Strong'];
  // Require at least 6 chars + both letter and number (or >= 8 chars) for solid registration/reset
  const valid = hasMinSix && ((hasLetter && hasNumber) || minLength);

  return {
    score,
    label: pwd.length === 0 ? 'Enter password' : labels[score],
    valid,
    checks: {
      minLength,
      hasLetter,
      hasNumber,
      hasSpecialOrUpper
    }
  };
}

const DEFAULT_AVATAR =
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80';

const STORAGE_KEY_SAVED_CREDS = 'uposn_saved_login_credentials';
const LEGACY_TOKEN_KEY = 'uposn_auth_token';
const LEGACY_USERS_KEY = 'up_portal_registered_users';

// Public client-safe Supabase project URL & publishable key (secrets remain strictly server-side)
const PUBLIC_SUPABASE_URL = 'https://yvnwigshvsmydurfygec.supabase.co';
const PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_CCX4zFLcr9Jp_KFCETsyJQ_65wintx0';

// Browser storage adapter for @supabase/supabase-js (falls back to memory in non-browser/SSR contexts)
const supabaseMemoryStore = new Map<string, string>();
const supabaseStorageAdapter = {
  getItem: (key: string): string | null => {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        return window.localStorage.getItem(key);
      }
    } catch {
      // Ignored (private browsing / restricted iframe)
    }
    return supabaseMemoryStore.get(key) ?? null;
  },
  setItem: (key: string, value: string): void => {
    supabaseMemoryStore.set(key, value);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(key, value);
      }
    } catch {
      // Ignored
    }
  },
  removeItem: (key: string): void => {
    supabaseMemoryStore.delete(key);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignored
    }
  }
};

let supabaseClient: SupabaseClient | null = null;
let supabaseConfigCache: { url: string; anonKey: string } | null = null;
let authStateListenerBound = false;
let pendingPasswordRecovery = false;
let pendingRecoveryError: string | null = null;
let pendingGmailResetToken: string | null = null;
let pendingGmailResetChallenge: string | null = null;
let pendingGmailResetEmail: string | null = null;
let recoveryUrlChecked = false;
let recoveryUrlCheckPromise: Promise<void> | null = null;
let initialUrlWasRecovery = false;

function getAuthRedirectOrigin(): string {
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const configuredSiteUrl = (viteEnv?.VITE_SITE_URL || 'https://upcos.netlify.app')
    .trim()
    .replace(/\/+$/, '');
  if (typeof window === 'undefined') return configuredSiteUrl;

  const { protocol, hostname, origin } = window.location;
  if (protocol === 'https:' && hostname !== 'localhost' && hostname !== '127.0.0.1') {
    return origin.replace(/\/+$/, '');
  }
  return configuredSiteUrl;
}

function detectInitialRecoveryContext(): {
  isRecovery: boolean;
  hasRecoveryToken: boolean;
  tokenHash: string | null;
  gmailToken: string | null;
  errorMsg: string | null;
} {
  if (typeof window === 'undefined') {
    return { isRecovery: false, hasRecoveryToken: false, tokenHash: null, gmailToken: null, errorMsg: null };
  }
  const searchParams = new URLSearchParams(window.location.search);
  const hashRaw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : window.location.hash;
  const hashParams = new URLSearchParams(hashRaw);

  const type = searchParams.get('type') || hashParams.get('type');
  const tokenHash = searchParams.get('token_hash');
  const gmailToken = searchParams.get('gmail_token');
  const codeParam = searchParams.get('code');
  const accessToken = hashParams.get('access_token');
  const errDesc = searchParams.get('error_description') || hashParams.get('error_description');
  const errCode = searchParams.get('error_code') || hashParams.get('error_code');
  const err = searchParams.get('error') || hashParams.get('error');
  const isResetPath = window.location.pathname === '/reset-password';

  let errorMsg: string | null = null;
  if (errDesc || err || errCode) {
    const raw = (errDesc || err || '').toLowerCase();
    if (errCode === 'otp_expired' || raw.includes('expired')) {
      errorMsg = 'पासवर्ड रीसेट लिंक की समय-सीमा समाप्त हो चुकी है। कृपया नीचे ईमेल दर्ज करके नया रीसेट लिंक मंगाएं।';
    } else if (raw.includes('invalid') || raw.includes('access_denied')) {
      errorMsg = 'यह पासवर्ड रीसेट लिंक अमान्य है या पहले ही उपयोग किया जा चुका है। कृपया नया रीसेट लिंक मंगाएं।';
    } else {
      errorMsg = errDesc || 'पासवर्ड रीसेट लिंक सत्यापित नहीं हो सका। कृपया नया लिंक मंगाएं।';
    }
  }

  const hasRecoveryToken = Boolean(
    type === 'recovery' ||
      tokenHash ||
      gmailToken ||
      (isResetPath && (accessToken || codeParam))
  );

  return {
    isRecovery: Boolean(hasRecoveryToken || isResetPath || errorMsg),
    hasRecoveryToken,
    tokenHash: type === 'recovery' && tokenHash ? tokenHash : null,
    gmailToken: gmailToken || null,
    errorMsg
  };
}

function cleanRecoveryUrlParams() {
  if (typeof window === 'undefined' || !window.history?.replaceState) return;
  try {
    const targetPath = window.location.pathname || '/';
    window.history.replaceState({}, document.title, targetPath);
  } catch {
    // Ignored
  }
}

// Clean up any legacy insecure storage keys on module init
try {
  localStorage.removeItem(LEGACY_TOKEN_KEY);
  sessionStorage.removeItem(LEGACY_TOKEN_KEY);
  localStorage.removeItem(LEGACY_USERS_KEY);
} catch {
  // Ignored
}

type AuthListener = (user: UserProfile | null) => void;
type RecoveryListener = (errorMsg?: string | null) => void;
const listeners: Set<AuthListener> = new Set();
const recoveryListeners: Set<RecoveryListener> = new Set();

function notifyListeners(user: UserProfile | null) {
  listeners.forEach((fn) => {
    try {
      fn(user);
    } catch (e) {
      console.error('Auth listener error:', e);
    }
  });
}

function notifyRecoveryListeners(errorMsg?: string | null) {
  if (errorMsg) {
    pendingRecoveryError = errorMsg;
    pendingPasswordRecovery = false;
  } else {
    pendingPasswordRecovery = true;
    pendingRecoveryError = null;
  }
  recoveryListeners.forEach((fn) => {
    try {
      fn(errorMsg || null);
    } catch (e) {
      console.error('Recovery listener error:', e);
    }
  });
}

function saveUserProfile(user: UserProfile | null) {
  try {
    if (user) {
      const { password: _omitted, ...safeProfile } = user;
      localStorage.setItem(STORAGE_KEY_USER, JSON.stringify(safeProfile));
    } else {
      localStorage.removeItem(STORAGE_KEY_USER);
    }
  } catch {
    // Ignored
  }
}

function getBuildTimeSupabaseConfig(): { url: string; anonKey: string } | null {
  const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
  const url = (viteEnv?.VITE_SUPABASE_URL || PUBLIC_SUPABASE_URL).trim();
  const anonKey = (viteEnv?.VITE_SUPABASE_ANON_KEY || PUBLIC_SUPABASE_PUBLISHABLE_KEY).trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

function mapSupabaseUserToProfile(sbUser: SupabaseUser, fallback?: Partial<UserProfile> | null): UserProfile {
  const meta = (sbUser.user_metadata || {}) as Record<string, any>;
  const email = sbUser.email || fallback?.email || undefined;
  const rawMobile = (meta.mobile ?? fallback?.mobile ?? sbUser.phone ?? '').toString().replace(/\D/g, '').slice(-10);
  const fullName = (
    fallback?.name ||
    meta.full_name ||
    meta.name ||
    (email ? email.split('@')[0] : 'कर्मचारी साथी')
  ).toString();
  const employeeType = (
    fallback?.employeeType ??
    meta.employee_type ??
    meta.employeeType ??
    fallback?.designation ??
    meta.designation ??
    ''
  ).toString();
  const departmentVal = (
    fallback?.department !== undefined
      ? fallback.department
      : meta.department !== undefined
      ? meta.department
      : ''
  ).toString();

  return {
    id: sbUser.id,
    name: fullName,
    mobile: rawMobile || undefined,
    email,
    district: (fallback?.district || meta.district || UP_DISTRICTS[0]).toString(),
    department: departmentVal,
    designation: (employeeType || fallback?.designation || meta.designation || 'आउटसोर्सिंग कर्मचारी').toString(),
    employeeType: employeeType || undefined,
    avatar: (fallback?.avatar || meta.avatar || DEFAULT_AVATAR).toString(),
    isVerified: Boolean(sbUser.email_confirmed_at || sbUser.phone_confirmed_at || meta.isVerified || fallback?.isVerified),
    isAdmin: false,
    role: 'user',
    joinedDate: (
      fallback?.joinedDate ||
      meta.joinedDate ||
      (sbUser.created_at ? new Date(sbUser.created_at).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : 'हाल ही में')
    ).toString(),
    createdAt: fallback?.createdAt || sbUser.created_at || undefined,
    updatedAt: fallback?.updatedAt || undefined,
    savedPostIds: Array.isArray(meta.savedPostIds) ? meta.savedPostIds : fallback?.savedPostIds || [],
    savedOrderIds: Array.isArray(meta.savedOrderIds) ? meta.savedOrderIds : fallback?.savedOrderIds || [],
    savedNewsIds: Array.isArray(meta.savedNewsIds) ? meta.savedNewsIds : fallback?.savedNewsIds || []
  };
}

function initSupabaseClientFromConfig(config: { url: string; anonKey: string } | null): SupabaseClient | null {
  if (!config?.url || !config?.anonKey) return null;
  if (supabaseClient) return supabaseClient;

  const initialRecovery = detectInitialRecoveryContext();
  if (initialRecovery.hasRecoveryToken && !initialRecovery.errorMsg) {
    initialUrlWasRecovery = true;
  }

  supabaseClient = createClient(config.url, config.anonKey, {
    auth: {
      storage: supabaseStorageAdapter,
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: typeof window !== 'undefined'
    }
  });

  if (!authStateListenerBound) {
    authStateListenerBound = true;
    supabaseClient.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && initialUrlWasRecovery)) {
        initialUrlWasRecovery = false;
        if (session?.access_token) {
          authService.setAuthToken(session.access_token);
        }
        cleanRecoveryUrlParams();
        notifyRecoveryListeners(null);
        return;
      }

      if (event === 'SIGNED_OUT') {
        const current = authService.getCurrentUser();
        if (current && !current.isAdmin) {
          authService.setAuthToken(null);
          saveUserProfile(null);
          notifyListeners(null);
        }
        return;
      }

      if (session?.user && (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED')) {
        authService.setAuthToken(session.access_token);
        const current = authService.getCurrentUser();
        const mapped = mapSupabaseUserToProfile(session.user, current);
        saveUserProfile(mapped);
        notifyListeners(mapped);
      }
    });
  }

  return supabaseClient;
}

async function processPendingRecoveryUrl(client?: SupabaseClient | null): Promise<void> {
  if (recoveryUrlCheckPromise) return recoveryUrlCheckPromise;
  if (recoveryUrlChecked || typeof window === 'undefined') return;

  recoveryUrlCheckPromise = (async () => {
    recoveryUrlChecked = true;
    const info = detectInitialRecoveryContext();

    if (info.errorMsg) {
      cleanRecoveryUrlParams();
      notifyRecoveryListeners(info.errorMsg);
      return;
    }

    if (info.gmailToken) {
      try {
        const res = await fetch('/api/auth/gmail-reset/verify-link', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: info.gmailToken })
        });
        const data = await res.json();
        cleanRecoveryUrlParams();
        if (!res.ok || !data.valid) {
          pendingGmailResetToken = null;
          pendingGmailResetEmail = null;
          notifyRecoveryListeners(
            data.error || 'यह पासवर्ड रीसेट लिंक अमान्य है या इसकी समय-सीमा समाप्त हो चुकी है। कृपया नया लिंक मंगाएं।'
          );
          return;
        }
        pendingGmailResetToken = info.gmailToken;
        pendingGmailResetEmail = data.email || null;
        initialUrlWasRecovery = false;
        notifyRecoveryListeners(null);
        return;
      } catch {
        cleanRecoveryUrlParams();
        pendingGmailResetToken = null;
        pendingGmailResetEmail = null;
        notifyRecoveryListeners('पासवर्ड रीसेट लिंक सत्यापित नहीं हो सका। कृपया नया लिंक मंगाएं।');
        return;
      }
    }

    if (info.tokenHash && client) {
      try {
        const { data, error } = await client.auth.verifyOtp({
          token_hash: info.tokenHash,
          type: 'recovery'
        });
        cleanRecoveryUrlParams();
        if (error || !data?.session) {
          notifyRecoveryListeners(
            error
              ? mapSupabaseAuthError(error.message)
              : 'पासवर्ड रीसेट लिंक अमान्य या समाप्त हो चुका है। कृपया नया लिंक मंगाएं।'
          );
          return;
        }
        authService.setAuthToken(data.session.access_token);
        initialUrlWasRecovery = false;
        notifyRecoveryListeners(null);
      } catch {
        cleanRecoveryUrlParams();
        notifyRecoveryListeners('पासवर्ड रीसेट लिंक सत्यापित नहीं हो सका। कृपया नया लिंक मंगाएं।');
      }
    }
  })().finally(() => {
    recoveryUrlCheckPromise = null;
  });

  return recoveryUrlCheckPromise;
}

async function ensureSupabaseClient(): Promise<SupabaseClient | null> {
  if (supabaseClient) {
    await processPendingRecoveryUrl(supabaseClient);
    return supabaseClient;
  }

  const buildCfg = getBuildTimeSupabaseConfig();
  if (buildCfg) {
    supabaseConfigCache = buildCfg;
    const client = initSupabaseClientFromConfig(buildCfg);
    if (client) await processPendingRecoveryUrl(client);
    return client;
  }

  if (supabaseConfigCache) {
    const client = initSupabaseClientFromConfig(supabaseConfigCache);
    if (client) await processPendingRecoveryUrl(client);
    return client;
  }

  try {
    const status = await authService.getAdminStatus();
    if (status.supabaseConfig?.url && status.supabaseConfig?.anonKey) {
      supabaseConfigCache = status.supabaseConfig;
      const client = initSupabaseClientFromConfig(supabaseConfigCache);
      if (client) await processPendingRecoveryUrl(client);
      return client;
    }
  } catch {
    // Fallback to server endpoints
  }

  return null;
}

async function fetchRelationalProfile(client: SupabaseClient, sbUser: SupabaseUser): Promise<Partial<UserProfile> | null> {
  // 1. Primary Supabase Auth linked table: public.profiles (keyed by auth.users.id UUID)
  try {
    const { data, error } = await client
      .from('profiles')
      .select('id, full_name, mobile, district, department, employee_type, avatar, created_at, updated_at')
      .eq('id', sbUser.id)
      .maybeSingle();

    if (!error && data) {
      return {
        name: data.full_name || undefined,
        mobile: data.mobile || undefined,
        district: data.district || undefined,
        department: data.department ?? '',
        employeeType: data.employee_type || undefined,
        designation: data.employee_type || undefined,
        avatar: data.avatar || undefined,
        createdAt: data.created_at || undefined,
        updatedAt: data.updated_at || undefined
      };
    }
  } catch {
    // Fall through to legacy portal_users check
  }

  // 2. Fallback to existing portal_users table if profiles migration has not been executed yet
  try {
    const sbId = `sb-${sbUser.id}`;
    const { data, error } = await client
      .from('portal_users')
      .select('id, name, mobile, email, district, department, designation, avatar, is_verified, joined_date, created_at, updated_at')
      .or(`id.eq.${sbId},id.eq.${sbUser.id}`)
      .limit(1)
      .maybeSingle();

    if (error || !data) return null;
    return {
      name: data.name || undefined,
      mobile: data.mobile || undefined,
      email: data.email || undefined,
      district: data.district || undefined,
      department: data.department ?? '',
      designation: data.designation || undefined,
      employeeType: data.designation || undefined,
      avatar: data.avatar || undefined,
      isVerified: Boolean(data.is_verified),
      joinedDate: data.joined_date || undefined,
      createdAt: data.created_at || undefined,
      updatedAt: data.updated_at || undefined
    };
  } catch {
    return null;
  }
}

async function upsertRelationalProfile(
  client: SupabaseClient,
  sbUserId: string,
  profile: UserProfile
): Promise<{ savedToProfiles: boolean }> {
  const cleanUuid = sbUserId.replace(/^sb-/, '');
  let savedToProfiles = false;

  // Never persist passwords or privileged role fields into public.profiles
  try {
    const { error } = await client.from('profiles').upsert(
      {
        id: cleanUuid,
        full_name: profile.name,
        mobile: profile.mobile || '',
        district: profile.district || '',
        department: profile.department || '',
        employee_type: profile.employeeType || profile.designation || '',
        avatar: profile.avatar || DEFAULT_AVATAR,
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
    if (!error) {
      savedToProfiles = true;
    }
  } catch {
    // profiles table may not exist yet in Supabase SQL Editor
  }

  // Also sync non-sensitive metadata into portal_users for existing admin directory compatibility
  try {
    await client.from('portal_users').upsert(
      {
        id: `sb-${cleanUuid}`,
        name: profile.name,
        mobile: profile.mobile || '',
        email: profile.email || null,
        district: profile.district || UP_DISTRICTS[0],
        department: profile.department || '',
        designation: profile.employeeType || profile.designation || 'आउटसोर्सिंग कर्मचारी',
        avatar: profile.avatar || DEFAULT_AVATAR,
        is_verified: Boolean(profile.isVerified),
        role: 'user',
        joined_date: profile.joinedDate || 'हाल ही में',
        updated_at: new Date().toISOString()
      },
      { onConflict: 'id' }
    );
  } catch {
    // Non-fatal
  }

  return { savedToProfiles };
}

async function syncSupabaseSessionWithServer(accessToken: string): Promise<UserProfile | null> {
  try {
    const res = await fetch('/api/auth/supabase-session', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`
      },
      body: JSON.stringify({})
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (data.success && data.user) {
      return data.user as UserProfile;
    }
  } catch {
    // Graceful degradation when server sync is unreachable
  }
  return null;
}

function mapSupabaseAuthError(message: string): string {
  const lower = (message || '').toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'अमान्य ईमेल या पासवर्ड! कृपया सही विवरण दर्ज करें।';
  }
  if (lower.includes('email not confirmed')) {
    return 'आपका ईमेल अभी सत्यापित नहीं हुआ है। कृपया अपने इनबॉक्स में भेजे गए लिंक या ईमेल OTP से सत्यापन करें।';
  }
  if (lower.includes('already registered') || lower.includes('already been registered')) {
    return 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें।';
  }
  if (lower.includes('password should be at least')) {
    return 'पासवर्ड कम से कम 6 अक्षरों/अंकों का होना चाहिए।';
  }
  if (lower.includes('new password should be different') || lower.includes('same password')) {
    return 'नया पासवर्ड आपके पुराने पासवर्ड से अलग होना चाहिए।';
  }
  if (lower.includes('token has expired') || lower.includes('otp_expired') || lower.includes('invalid token')) {
    return 'सत्यापन कोड/लिंक अमान्य है या इसकी समय-सीमा समाप्त हो चुकी है। कृपया नया रीसेट लिंक या कोड मंगाएं।';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('security purposes')) {
    return 'सुरक्षा कारणों से कृपया कुछ सेकंड प्रतीक्षा करके पुनः प्रयास करें।';
  }
  return message || 'प्रमाणीकरण विफल रहा।';
}

export const authService = {
  getDistricts(): string[] {
    return UP_DISTRICTS;
  },

  getDepartments(): string[] {
    return UP_DEPARTMENTS;
  },

  getSupabaseClient(): SupabaseClient | null {
    return initSupabaseClientFromConfig(getBuildTimeSupabaseConfig() || supabaseConfigCache);
  },

  getCurrentUser(): UserProfile | null {
    return getStoredCurrentUser();
  },

  getAuthToken(): string | null {
    return getInMemoryAuthToken();
  },

  setAuthToken(token: string | null): void {
    setInMemoryAuthToken(token);
  },

  async getAdminStatus(): Promise<{
    needsSetup: boolean;
    otpConfigured: boolean;
    gmailResetConfigured?: boolean;
    supabaseAuthConfigured: boolean;
    supabaseConfig?: { url: string; anonKey: string } | null;
  }> {
    try {
      const res = await fetch('/api/admin/status', { credentials: 'include' });
      if (res.ok) {
        const data = await res.json();
        if (data.supabaseConfig?.url && data.supabaseConfig?.anonKey) {
          supabaseConfigCache = data.supabaseConfig;
        }
        return data;
      }
    } catch {
      // Fallback
    }
    const buildCfg = getBuildTimeSupabaseConfig();
    return {
      needsSetup: false,
      otpConfigured: false,
      gmailResetConfigured: false,
      supabaseAuthConfigured: Boolean(buildCfg),
      supabaseConfig: buildCfg
    };
  },

  async verifyServerSession(): Promise<UserProfile | null> {
    const cachedUser = this.getCurrentUser();
    const client = await ensureSupabaseClient();

    // 1. Check active Supabase Auth session (including magic-link / confirmation URL callbacks)
    if (client) {
      try {
        const {
          data: { session }
        } = await client.auth.getSession();

        // Preserve password recovery flow: never treat a PASSWORD_RECOVERY link session as a normal login
        if (pendingPasswordRecovery || initialUrlWasRecovery || pendingGmailResetToken) {
          if (session?.access_token) {
            this.setAuthToken(session.access_token);
          }
          if (initialUrlWasRecovery && session?.user && !pendingPasswordRecovery) {
            initialUrlWasRecovery = false;
            cleanRecoveryUrlParams();
            notifyRecoveryListeners(null);
          }
          return null;
        }

        if (session?.user && session.access_token) {
          const {
            data: { user: verifiedSbUser }
          } = await client.auth.getUser(session.access_token);
          if (verifiedSbUser) {
            this.setAuthToken(session.access_token);
            const relProfile = await fetchRelationalProfile(client, verifiedSbUser);
            const serverProfile = await syncSupabaseSessionWithServer(session.access_token);
            const merged = mapSupabaseUserToProfile(verifiedSbUser, {
              ...cachedUser,
              ...serverProfile,
              ...relProfile
            });
            saveUserProfile(merged);
            notifyListeners(merged);
            return merged;
          }
        }
      } catch (e) {
        console.error('Supabase session verification error:', e);
      }
    }

    if (pendingPasswordRecovery || pendingGmailResetToken || pendingRecoveryError) {
      return null;
    }

    // 2. Verify server HttpOnly cookie / in-memory Bearer token
    const token = this.getAuthToken();
    try {
      const headers: Record<string, string> = {};
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }
      const res = await fetch('/api/auth/verify', {
        credentials: 'include',
        headers
      });
      if (res.ok) {
        const data = await res.json();
        if (data.valid) {
          if (data.token) {
            this.setAuthToken(data.token);
          }
          if (data.user) {
            saveUserProfile(data.user);
            notifyListeners(data.user);
            return data.user;
          }
          if (cachedUser && data.userId === cachedUser.id) {
            notifyListeners(cachedUser);
            return cachedUser;
          }
        }
      }
    } catch (e) {
      console.error('Session verification error:', e);
      return cachedUser;
    }

    // Session invalid or expired: clear local auth state cleanly
    if (token || cachedUser) {
      this.setAuthToken(null);
      saveUserProfile(null);
      notifyListeners(null);
    }
    return null;
  },

  async loginAdmin(
    loginId: string,
    passkey: string
  ): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loginId, passkey })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return {
          success: false,
          error: data.error || 'अमान्य प्रशासक क्रेडेंशियल्स।'
        };
      }

      this.setAuthToken(data.token || null);
      saveUserProfile(data.user);
      notifyListeners(data.user);
      return { success: true, user: data.user };
    } catch {
      return { success: false, error: 'प्रमाणीकरण सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  isAdminUser(user?: UserProfile | null): boolean {
    return isAdminSessionUser(user);
  },

  async login(
    identifier: string,
    password: string
  ): Promise<{
    success: boolean;
    user?: UserProfile;
    error?: string;
    notRegistered?: boolean;
  }> {
    const cleanId = identifier.trim();
    if (!cleanId) {
      return { success: false, error: 'कृपया पंजीकृत मोबाइल नंबर या ईमेल दर्ज करें।' };
    }

    let supabaseAuthErrorMsg: string | null = null;

    // Primary Supabase Auth flow for email + password user login
    if (cleanId.includes('@')) {
      const client = await ensureSupabaseClient();
      if (client) {
        try {
          const cleanEmail = cleanId.toLowerCase();
          const { data, error } = await client.auth.signInWithPassword({
            email: cleanEmail,
            password: password || ''
          });

          if (!error && data?.user && data?.session) {
            this.setAuthToken(data.session.access_token);
            const relProfile = await fetchRelationalProfile(client, data.user);
            const serverProfile = await syncSupabaseSessionWithServer(data.session.access_token);
            const userProfile = mapSupabaseUserToProfile(data.user, {
              ...serverProfile,
              ...relProfile
            });
            await upsertRelationalProfile(client, data.user.id, userProfile);
            saveUserProfile(userProfile);
            notifyListeners(userProfile);
            return { success: true, user: userProfile };
          }

          if (error) {
            if (!error.message.toLowerCase().includes('invalid login credentials')) {
              return {
                success: false,
                error: mapSupabaseAuthError(error.message)
              };
            }
            supabaseAuthErrorMsg = mapSupabaseAuthError(error.message);
          }
        } catch {
          // Fall through to server auth endpoint for fallback check
        }
      }
    }

    // Fallback / Mobile-number login via backend API (which also supports Supabase Auth fallback)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier: cleanId, password: password || '' })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (supabaseAuthErrorMsg && data.notRegistered) {
          return {
            success: false,
            notRegistered: true,
            error: supabaseAuthErrorMsg
          };
        }
        return {
          success: false,
          notRegistered: Boolean(data.notRegistered),
          error: data.error || supabaseAuthErrorMsg || 'लॉगिन विफल रहा।'
        };
      }

      this.setAuthToken(data.token || null);
      saveUserProfile(data.user);
      notifyListeners(data.user);
      return { success: true, user: data.user };
    } catch {
      return {
        success: false,
        notRegistered: Boolean(supabaseAuthErrorMsg),
        error: supabaseAuthErrorMsg || 'प्रमाणीकरण सर्वर से संपर्क नहीं हो सका।'
      };
    }
  },

  async register(userData: {
    name: string;
    mobile: string;
    email?: string;
    district: string;
    department?: string;
    employeeType?: string;
    designation?: string;
    password: string;
  }): Promise<{
    success: boolean;
    user?: UserProfile;
    error?: string;
    message?: string;
    requiresEmailConfirmation?: boolean;
  }> {
    const cleanEmail = userData.email?.trim().toLowerCase();
    const cleanMobile = userData.mobile.replace(/\D/g, '').slice(-10);
    const cleanPassword = userData.password.trim();
    const cleanDepartment = (userData.department || '').trim();
    const cleanEmployeeType = (userData.employeeType || userData.designation || '').trim();

    if (cleanEmail) {
      const client = await ensureSupabaseClient();
      if (client) {
        const strength = evaluatePasswordStrength(cleanPassword);
        if (!strength.valid) {
          return {
            success: false,
            error: 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए और इसमें अक्षर व अंक (या कम से कम 8 अक्षर) शामिल होने चाहिए।'
          };
        }

        try {
          const metadata = {
            full_name: userData.name.trim(),
            name: userData.name.trim(),
            mobile: cleanMobile,
            district: userData.district || UP_DISTRICTS[0],
            department: cleanDepartment,
            employee_type: cleanEmployeeType,
            designation: cleanEmployeeType || 'आउटसोर्सिंग कर्मचारी',
            avatar: DEFAULT_AVATAR,
            role: 'user' as const,
            joinedDate: 'हाल ही में'
          };

          const emailRedirectTo = `${getAuthRedirectOrigin()}/dashboard`;
          const { data, error } = await client.auth.signUp({
            email: cleanEmail,
            password: cleanPassword,
            options: {
              data: metadata,
              emailRedirectTo
            }
          });

          if (error) {
            return { success: false, error: mapSupabaseAuthError(error.message) };
          }

          // When Confirm Email is enabled, Supabase returns identities: [] for already-registered emails
          if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            return {
              success: false,
              error: 'यह ईमेल पहले से पंजीकृत है। कृपया लॉगिन करें। (This email is already registered.)'
            };
          }

          if (data?.user) {
            // Sync non-sensitive member directory record to backend without creating duplicate email errors on profiles
            try {
              await fetch('/api/auth/register', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  ...userData,
                  department: cleanDepartment,
                  designation: cleanEmployeeType || 'आउटसोर्सिंग कर्मचारी',
                  supabaseUserId: data.user.id,
                  skipSupabaseSignUp: true,
                  requiresEmailConfirmation: !data.session
                })
              });
            } catch {
              // Non-fatal; Supabase Auth user is created
            }
          }

          if (data?.user && data?.session) {
            this.setAuthToken(data.session.access_token);
            const userProfile = mapSupabaseUserToProfile(data.user, {
              name: metadata.full_name,
              mobile: cleanMobile,
              district: metadata.district,
              department: cleanDepartment,
              employeeType: cleanEmployeeType,
              designation: metadata.designation,
              avatar: DEFAULT_AVATAR,
              isVerified: Boolean(data.user.email_confirmed_at)
            });
            await upsertRelationalProfile(client, data.user.id, userProfile);
            const serverProfile = await syncSupabaseSessionWithServer(data.session.access_token);
            const finalProfile = serverProfile
              ? {
                  ...serverProfile,
                  ...userProfile,
                  id: data.user.id
                }
              : userProfile;
            saveUserProfile(finalProfile);
            notifyListeners(finalProfile);
            return { success: true, user: finalProfile };
          }

          if (data?.user && !data?.session) {
            return {
              success: false,
              requiresEmailConfirmation: true,
              message:
                'पंजीकरण सफल रहा! कृपया अपने ईमेल इनबॉक्स में भेजे गए सत्यापन लिंक की पुष्टि करें और फिर लॉगिन करें। (Verification email sent — please verify your email before signing in.)'
            };
          }
        } catch {
          return { success: false, error: 'Supabase पंजीकरण सेवा से संपर्क नहीं हो सका।' };
        }
      }
    }

    // Fallback for mobile-only registration or environments without client Supabase config
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(userData)
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'पंजीकरण विफल रहा।' };
      }

      this.setAuthToken(data.token || null);
      saveUserProfile(data.user);
      notifyListeners(data.user);
      return { success: true, user: data.user };
    } catch {
      return { success: false, error: 'पंजीकरण सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  async resendVerificationEmail(email: string): Promise<{ success: boolean; message: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const client = await ensureSupabaseClient();
    if (!client || !cleanEmail) {
      return { success: false, message: 'सत्यापन ईमेल पुनः भेजने हेतु मान्य ईमेल आवश्यक है।' };
    }
    try {
      const emailRedirectTo = `${getAuthRedirectOrigin()}/dashboard`;
      const { error } = await client.auth.resend({
        type: 'signup',
        email: cleanEmail,
        options: { emailRedirectTo }
      });
      if (error) {
        return { success: false, message: mapSupabaseAuthError(error.message) };
      }
      return {
        success: true,
        message: 'सत्यापन लिंक पुनः भेज दिया गया है। कृपया अपना इनबॉक्स व स्पैम फ़ोल्डर जांचें।'
      };
    } catch {
      return { success: false, message: 'सत्यापन ईमेल पुनः नहीं भेजा जा सका।' };
    }
  },

  async loginWithOtp(
    mobile: string,
    otp: string,
    otpChallenge?: string
  ): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
    try {
      const res = await fetch('/api/auth/otp-login', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, otp, otpChallenge })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'OTP लॉगिन विफल रहा।' };
      }

      this.setAuthToken(data.token || null);
      saveUserProfile(data.user);
      notifyListeners(data.user);
      return { success: true, user: data.user };
    } catch {
      return { success: false, error: 'सत्यापन सर्वर से संपर्क विफल रहा।' };
    }
  },

  async requestEmailOtp(email: string): Promise<{
    success: boolean;
    message: string;
    gatewayNotConfigured?: boolean;
  }> {
    const cleanEmail = email.trim().toLowerCase();
    const client = await ensureSupabaseClient();

    if (client) {
      try {
        const { error } = await client.auth.signInWithOtp({
          email: cleanEmail,
          options: { shouldCreateUser: true }
        });
        if (error) {
          return {
            success: false,
            message: mapSupabaseAuthError(error.message)
          };
        }
        return {
          success: true,
          message: `6-अंकीय सत्यापन OTP कोड आपके ईमेल (${cleanEmail}) पर भेज दिया गया है। कृपया अपना इनबॉक्स व स्पैम फ़ोल्डर जांचें।`
        };
      } catch {
        return { success: false, message: 'Supabase OTP सेवा से संपर्क नहीं हो सका।' };
      }
    }

    try {
      const res = await fetch('/api/auth/email-otp/request', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail })
      });
      const data = await res.json();
      return {
        success: Boolean(data.success),
        message: data.message || 'ईमेल OTP अनुरोध प्रेषित किया गया।',
        gatewayNotConfigured: Boolean(data.gatewayNotConfigured)
      };
    } catch {
      return { success: false, message: 'सर्वर से संपर्क विफल रहा।' };
    }
  },

  async verifyEmailOtp(
    email: string,
    otp: string
  ): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = otp.trim().replace(/\D/g, '');
    const client = await ensureSupabaseClient();

    if (client) {
      try {
        const { data, error } = await client.auth.verifyOtp({
          email: cleanEmail,
          token: cleanToken,
          type: 'email'
        });

        if (error || !data?.user || !data?.session) {
          return {
            success: false,
            error: error ? mapSupabaseAuthError(error.message) : 'अमान्य अथवा समाप्त हो चुका Email OTP।'
          };
        }

        this.setAuthToken(data.session.access_token);
        const relProfile = await fetchRelationalProfile(client, data.user);
        const serverProfile = await syncSupabaseSessionWithServer(data.session.access_token);
        const userProfile = mapSupabaseUserToProfile(data.user, {
          ...serverProfile,
          ...relProfile,
          isVerified: true
        });
        await upsertRelationalProfile(client, data.user.id, userProfile);
        saveUserProfile(userProfile);
        notifyListeners(userProfile);
        return { success: true, user: userProfile };
      } catch {
        return { success: false, error: 'Email OTP सत्यापन विफल रहा।' };
      }
    }

    try {
      const res = await fetch('/api/auth/email-otp/verify', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, otp: cleanToken })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'Email OTP लॉगिन विफल रहा।' };
      }

      this.setAuthToken(data.token || null);
      saveUserProfile(data.user);
      notifyListeners(data.user);
      return { success: true, user: data.user };
    } catch {
      return { success: false, error: 'सत्यापन सर्वर से संपर्क विफल रहा।' };
    }
  },

  async requestPasswordResetEmail(
    email: string
  ): Promise<{ success: boolean; message: string; channel?: 'gmail' | 'supabase' }> {
    const cleanEmail = email.trim().toLowerCase();

    // 1. Prefer Google Mail (Gmail SMTP) password reset when configured on server
    try {
      const redirectOrigin = getAuthRedirectOrigin();
      const res = await fetch('/api/auth/gmail-reset/request', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          redirectOrigin
        })
      });
      const data = await res.json();
      if (!data.gmailNotConfigured) {
        if (res.ok && data.success) {
          pendingGmailResetChallenge = data.resetChallenge || null;
          pendingGmailResetEmail = cleanEmail;
          return {
            success: true,
            message:
              data.message ||
              'यदि यह ईमेल पता हमारे सिस्टम में पंजीकृत है, तो Google Mail (Gmail) द्वारा पासवर्ड रीसेट लिंक व कोड भेज दिया गया है।',
            channel: 'gmail'
          };
        }
        return {
          success: false,
          message: data.error || data.message || 'Google Mail पासवर्ड रीसेट अनुरोध विफल रहा।'
        };
      }
    } catch {
      // Fall through cleanly to Supabase Auth password reset
    }

    pendingGmailResetChallenge = null;
    pendingGmailResetEmail = null;

    // 2. Automatic fallback to Supabase Auth built-in resetPasswordForEmail
    const client = await ensureSupabaseClient();
    if (!client) {
      return {
        success: false,
        message: 'ईमेल पासवर्ड रीसेट सेवा अभी सक्रिय नहीं है।'
      };
    }

    const neutralConfirmation =
      'यदि यह ईमेल पता हमारे सिस्टम में पंजीकृत है, तो पासवर्ड रीसेट लिंक भेज दिया गया है। कृपया अपना इनबॉक्स व स्पैम फ़ोल्डर जांचें। (If an account exists for this email, a reset link has been sent.)';

    try {
      const redirectTo = `${getAuthRedirectOrigin()}/reset-password`;
      const { error } = await client.auth.resetPasswordForEmail(cleanEmail, { redirectTo });
      if (error) {
        const lower = error.message.toLowerCase();
        // Only surface rate-limit errors; never leak whether email is registered
        if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('security purposes')) {
          return { success: false, message: mapSupabaseAuthError(error.message) };
        }
        return { success: true, message: neutralConfirmation, channel: 'supabase' };
      }
      return {
        success: true,
        message: neutralConfirmation,
        channel: 'supabase'
      };
    } catch {
      return { success: false, message: 'पासवर्ड रीसेट अनुरोध विफल रहा।' };
    }
  },

  async verifyPasswordResetOtp(
    email: string,
    token: string
  ): Promise<{ success: boolean; error?: string }> {
    const cleanEmail = email.trim().toLowerCase();
    const cleanToken = token.trim().replace(/\D/g, '');
    if (cleanToken.length < 6) {
      return { success: false, error: 'कृपया अपने ईमेल में प्राप्त 6-अंकीय रीसेट कोड दर्ज करें।' };
    }

    // 1. Verify Gmail SMTP OTP challenge when reset was initiated via Google Mail
    if (pendingGmailResetChallenge && (!pendingGmailResetEmail || pendingGmailResetEmail === cleanEmail)) {
      try {
        const res = await fetch('/api/auth/gmail-reset/verify-otp', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cleanEmail,
            otp: cleanToken,
            resetChallenge: pendingGmailResetChallenge
          })
        });
        const data = await res.json();
        if (!res.ok || !data.success || !data.resetToken) {
          return {
            success: false,
            error: data.error || 'अमान्य अथवा समाप्त हो चुका रीसेट कोड।'
          };
        }
        pendingGmailResetToken = data.resetToken;
        pendingGmailResetEmail = cleanEmail;
        pendingGmailResetChallenge = null;
        pendingPasswordRecovery = true;
        pendingRecoveryError = null;
        return { success: true };
      } catch {
        return { success: false, error: 'Google Mail रीसेट कोड सत्यापन विफल रहा।' };
      }
    }

    // 2. Fallback to Supabase recovery OTP verification
    const client = await ensureSupabaseClient();
    if (!client) {
      return { success: false, error: 'Supabase सेवा उपलब्ध नहीं है।' };
    }

    try {
      const { data, error } = await client.auth.verifyOtp({
        email: cleanEmail,
        token: cleanToken,
        type: 'recovery'
      });
      if (error || !data?.session) {
        return {
          success: false,
          error: error ? mapSupabaseAuthError(error.message) : 'अमान्य अथवा समाप्त हो चुका रिकवरी कोड।'
        };
      }
      this.setAuthToken(data.session.access_token);
      pendingPasswordRecovery = true;
      pendingRecoveryError = null;
      return { success: true };
    } catch {
      return { success: false, error: 'रिकवरी कोड सत्यापन विफल रहा।' };
    }
  },

  async hasActiveRecoverySession(): Promise<boolean> {
    const client = await ensureSupabaseClient();
    await processPendingRecoveryUrl(client);
    if (pendingGmailResetToken || pendingPasswordRecovery) return true;
    if (!client) return false;
    try {
      const {
        data: { session }
      } = await client.auth.getSession();
      return Boolean(session?.user);
    } catch {
      return false;
    }
  },

  async completePasswordRecovery(
    newPassword: string,
    options?: { signOutAfterReset?: boolean }
  ): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
    const cleanPass = newPassword.trim();
    const strength = evaluatePasswordStrength(cleanPass);
    if (!strength.valid) {
      return {
        success: false,
        error: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए और इसमें अक्षर व अंक (या कम से कम 8 अक्षर) शामिल होने चाहिए।'
      };
    }

    // 1. Complete Google Mail (Gmail SMTP) signed single-use token password reset
    if (pendingGmailResetToken) {
      try {
        const res = await fetch('/api/auth/gmail-reset/confirm', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            token: pendingGmailResetToken,
            newPassword: cleanPass
          })
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          return {
            success: false,
            error: data.error || 'पासवर्ड अपडेट करने में त्रुटि हुई।'
          };
        }

        pendingGmailResetToken = null;
        pendingGmailResetChallenge = null;
        pendingGmailResetEmail = null;
        pendingPasswordRecovery = false;
        pendingRecoveryError = null;
        initialUrlWasRecovery = false;
        cleanRecoveryUrlParams();

        if (options?.signOutAfterReset !== false) {
          const client = await ensureSupabaseClient();
          if (client) {
            try {
              await client.auth.signOut();
            } catch {
              // Ignored
            }
          }
          this.setAuthToken(null);
          saveUserProfile(null);
          notifyListeners(null);
        }

        return { success: true };
      } catch {
        return { success: false, error: 'पासवर्ड अपडेट सर्वर से संपर्क विफल रहा।' };
      }
    }

    // 2. Fallback to active Supabase Auth recovery session
    const client = await ensureSupabaseClient();
    if (!client) {
      return { success: false, error: 'Supabase सेवा उपलब्ध नहीं है।' };
    }
    try {
      const {
        data: { session }
      } = await client.auth.getSession();
      if (!session?.user) {
        return {
          success: false,
          error: 'पासवर्ड रीसेट सत्र समाप्त हो गया है। कृपया पुनः ईमेल रीसेट लिंक मंगाएं।'
        };
      }

      const { data, error } = await client.auth.updateUser({ password: cleanPass });
      if (error) {
        return { success: false, error: mapSupabaseAuthError(error.message) };
      }

      pendingPasswordRecovery = false;
      pendingRecoveryError = null;
      initialUrlWasRecovery = false;
      cleanRecoveryUrlParams();

      if (options?.signOutAfterReset !== false) {
        try {
          await client.auth.signOut();
        } catch {
          // Ignored
        }
        this.setAuthToken(null);
        saveUserProfile(null);
        notifyListeners(null);
        return { success: true };
      }

      const {
        data: { session: activeSession }
      } = await client.auth.getSession();
      const accessToken = activeSession?.access_token || session.access_token;
      if (accessToken) {
        this.setAuthToken(accessToken);
      }

      if (data?.user) {
        const relProfile = await fetchRelationalProfile(client, data.user);
        const mapped = mapSupabaseUserToProfile(data.user, {
          ...this.getCurrentUser(),
          ...relProfile,
          isVerified: true
        });
        await upsertRelationalProfile(client, data.user.id, mapped);
        saveUserProfile(mapped);
        notifyListeners(mapped);
        return { success: true, user: mapped };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'पासवर्ड अपडेट करने में त्रुटि हुई।' };
    }
  },

  async changePassword(newPassword: string): Promise<{ success: boolean; error?: string }> {
    const cleanPass = newPassword.trim();
    const strength = evaluatePasswordStrength(cleanPass);
    if (!strength.valid) {
      return {
        success: false,
        error: 'नया पासवर्ड कम से कम 6 अक्षरों का होना चाहिए और इसमें अक्षर व अंक (या कम से कम 8 अक्षर) शामिल होने चाहिए।'
      };
    }

    const client = await ensureSupabaseClient();
    if (client) {
      try {
        const {
          data: { session }
        } = await client.auth.getSession();
        if (session?.user) {
          const { error } = await client.auth.updateUser({ password: cleanPass });
          if (error) {
            return { success: false, error: mapSupabaseAuthError(error.message) };
          }
          return { success: true };
        }
      } catch {
        return { success: false, error: 'पासवर्ड अपडेट करने में त्रुटि हुई।' };
      }
    }

    // Fallback for non-Supabase mobile sessions
    const res = await this.updateProfile({ password: cleanPass });
    return { success: res.success, error: res.error };
  },

  consumePendingPasswordRecovery(): boolean {
    const val = pendingPasswordRecovery;
    pendingPasswordRecovery = false;
    return val;
  },

  getPendingRecoveryState(): { active: boolean; error: string | null } {
    return { active: pendingPasswordRecovery, error: pendingRecoveryError };
  },

  clearPendingRecoveryState(): void {
    pendingPasswordRecovery = false;
    pendingRecoveryError = null;
    pendingGmailResetToken = null;
    pendingGmailResetChallenge = null;
    pendingGmailResetEmail = null;
  },

  subscribePasswordRecovery(listener: RecoveryListener): () => void {
    recoveryListeners.add(listener);
    if (pendingPasswordRecovery || pendingRecoveryError) {
      try {
        listener(pendingRecoveryError);
      } catch {
        // Ignored
      }
    }
    return () => {
      recoveryListeners.delete(listener);
    };
  },

  async resetPasswordWithOtp(
    mobile: string,
    verificationToken: string,
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, verificationToken, newPassword })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'पासवर्ड अपडेट विफल रहा।' };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'सर्वर से संपर्क विफल रहा।' };
    }
  },

  async getProfile(): Promise<UserProfile | null> {
    const client = await ensureSupabaseClient();
    const current = this.getCurrentUser();

    if (client) {
      try {
        const {
          data: { session }
        } = await client.auth.getSession();
        if (session?.user) {
          const relProfile = await fetchRelationalProfile(client, session.user);
          const merged = mapSupabaseUserToProfile(session.user, { ...current, ...relProfile });
          saveUserProfile(merged);
          notifyListeners(merged);
          return merged;
        }
      } catch {
        // Fall through to server session check
      }
    }

    return this.verifyServerSession();
  },

  async updateProfile(updates: Partial<UserProfile>): Promise<{ success: boolean; user?: UserProfile; error?: string }> {
    const current = this.getCurrentUser();
    const client = await ensureSupabaseClient();
    let updatedViaSupabase = false;
    let supabaseProfile: UserProfile | null = null;

    if (client) {
      try {
        const {
          data: { session }
        } = await client.auth.getSession();

        if (session?.user) {
          if (updates.password && updates.password.trim().length < 6) {
            return {
              success: false,
              error: 'Supabase खाते के लिए नया पासवर्ड कम से कम 6 अक्षरों/अंकों का होना चाहिए।'
            };
          }

          const existingMeta = (session.user.user_metadata || {}) as Record<string, any>;
          const nextName = updates.name !== undefined ? updates.name.trim() : existingMeta.full_name || existingMeta.name || current?.name || '';
          const nextDistrict = updates.district !== undefined ? updates.district.trim() : existingMeta.district || current?.district || '';
          const nextDepartment = updates.department !== undefined ? updates.department.trim() : existingMeta.department ?? current?.department ?? '';
          const nextEmployeeType =
            updates.employeeType !== undefined
              ? updates.employeeType.trim()
              : updates.designation !== undefined
              ? updates.designation.trim()
              : existingMeta.employee_type ?? current?.employeeType ?? '';
          const nextMobile =
            updates.mobile !== undefined
              ? updates.mobile.replace(/\D/g, '').slice(-10)
              : existingMeta.mobile ?? current?.mobile ?? '';

          const nextMeta: Record<string, any> = {
            ...existingMeta,
            full_name: nextName,
            name: nextName,
            district: nextDistrict,
            department: nextDepartment,
            employee_type: nextEmployeeType,
            designation: nextEmployeeType || existingMeta.designation || 'आउटसोर्सिंग कर्मचारी',
            mobile: nextMobile,
            avatar: updates.avatar || existingMeta.avatar || current?.avatar,
            savedPostIds: updates.savedPostIds ?? existingMeta.savedPostIds ?? current?.savedPostIds,
            savedOrderIds: updates.savedOrderIds ?? existingMeta.savedOrderIds ?? current?.savedOrderIds,
            savedNewsIds: updates.savedNewsIds ?? existingMeta.savedNewsIds ?? current?.savedNewsIds
          };

          const authPatch: { data: Record<string, any>; password?: string } = { data: nextMeta };
          if (updates.password && updates.password.trim()) {
            authPatch.password = updates.password.trim();
          }

          const { data, error } = await client.auth.updateUser(authPatch);
          if (error) {
            return { success: false, error: mapSupabaseAuthError(error.message) };
          }

          if (data?.user) {
            updatedViaSupabase = true;
            supabaseProfile = mapSupabaseUserToProfile(data.user, {
              ...current,
              name: nextName,
              district: nextDistrict,
              department: nextDepartment,
              employeeType: nextEmployeeType || undefined,
              designation: nextEmployeeType || current?.designation || 'आउटसोर्सिंग कर्मचारी',
              mobile: nextMobile || undefined,
              avatar: nextMeta.avatar
            });
            await upsertRelationalProfile(client, data.user.id, supabaseProfile);
          }
        }
      } catch {
        return { success: false, error: 'Supabase प्रोफ़ाइल अपडेट विफल रहा।' };
      }
    }

    // Sync profile updates with backend server (never forward password if already updated via Supabase Auth)
    const token = this.getAuthToken();
    const { password: _omittedPwd, ...safeBackendPayload } = updates;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/auth/profile', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify(updatedViaSupabase ? safeBackendPayload : updates)
      });
      const data = await res.json();
      if (res.ok && data.success && data.user) {
        const mergedUser: UserProfile = {
          ...data.user,
          ...(supabaseProfile || {}),
          savedPostIds: updates.savedPostIds ?? supabaseProfile?.savedPostIds ?? data.user.savedPostIds,
          savedOrderIds: updates.savedOrderIds ?? supabaseProfile?.savedOrderIds ?? data.user.savedOrderIds,
          savedNewsIds: updates.savedNewsIds ?? supabaseProfile?.savedNewsIds ?? data.user.savedNewsIds
        };
        saveUserProfile(mergedUser);
        notifyListeners(mergedUser);
        return { success: true, user: mergedUser };
      }

      if (updatedViaSupabase && supabaseProfile) {
        saveUserProfile(supabaseProfile);
        notifyListeners(supabaseProfile);
        return { success: true, user: supabaseProfile };
      }

      return { success: false, error: data.error || 'प्रोफ़ाइल अपडेट विफल रहा।' };
    } catch {
      if (updatedViaSupabase && supabaseProfile) {
        saveUserProfile(supabaseProfile);
        notifyListeners(supabaseProfile);
        return { success: true, user: supabaseProfile };
      }
      return { success: false, error: 'सर्वर से संपर्क विफल रहा।' };
    }
  },

  getSavedCredentials(): { loginId: string; remember: boolean } | null {
    try {
      const data = localStorage.getItem(STORAGE_KEY_SAVED_CREDS);
      if (!data) return null;
      const parsed = JSON.parse(data);
      // Never retain any legacy saved password field
      if (parsed && typeof parsed === 'object') {
        return { loginId: parsed.loginId || '', remember: Boolean(parsed.remember) };
      }
      return null;
    } catch {
      return null;
    }
  },

  saveCredentials(loginId: string, remember: boolean = true): void {
    try {
      if (remember && loginId.trim()) {
        localStorage.setItem(
          STORAGE_KEY_SAVED_CREDS,
          JSON.stringify({
            loginId: loginId.trim(),
            remember: true
          })
        );
      } else {
        localStorage.removeItem(STORAGE_KEY_SAVED_CREDS);
      }
    } catch {
      // Ignored
    }
  },

  clearSavedCredentials(): void {
    try {
      localStorage.removeItem(STORAGE_KEY_SAVED_CREDS);
    } catch {
      // Ignored
    }
  },

  async requestOtp(mobile: string): Promise<{
    success: boolean;
    message: string;
    phoneMasked?: string;
    otpChallenge?: string;
    gatewayNotConfigured?: boolean;
  }> {
    try {
      const res = await fetch('/api/request-otp', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile })
      });
      const data = await res.json();
      return {
        success: Boolean(data.success),
        message: data.message || 'OTP अनुरोध प्रेषित किया गया।',
        phoneMasked: data.phoneMasked,
        otpChallenge: data.otpChallenge,
        gatewayNotConfigured: Boolean(data.gatewayNotConfigured)
      };
    } catch {
      return { success: false, message: 'OTP गेटवे से संपर्क विफल रहा।' };
    }
  },

  async verifyOtp(
    mobile: string,
    otp: string,
    otpChallenge?: string
  ): Promise<{ success: boolean; verificationToken?: string; error?: string }> {
    try {
      const res = await fetch('/api/verify-otp', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, otp, otpChallenge })
      });
      return await res.json();
    } catch {
      return { success: false, error: 'सत्यापन सर्वर से संपर्क विफल रहा।' };
    }
  },

  async logout(): Promise<void> {
    const client = await ensureSupabaseClient();
    if (client) {
      try {
        await client.auth.signOut();
      } catch {
        // Ignored
      }
    }

    const token = this.getAuthToken();
    try {
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
        headers
      });
    } catch {
      // Silently caught
    }

    this.setAuthToken(null);
    saveUserProfile(null);
    notifyListeners(null);
  },

  async getAdminUsers(): Promise<{
    success: boolean;
    users?: AdminUserRecord[];
    stats?: {
      total: number;
      verified: number;
      withPassword: number;
      supabaseCount: number;
      localCount: number;
      hasServiceRoleKey: boolean;
    };
    error?: string;
  }> {
    try {
      const token = this.getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/users', {
        credentials: 'include',
        headers
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'पंजीकृत सदस्यों की सूची लोड नहीं हो सकी।' };
      }
      return {
        success: true,
        users: Array.isArray(data.users) ? data.users : [],
        stats: data.stats
      };
    } catch {
      return { success: false, error: 'सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  async toggleAdminUserVerification(
    userId: string,
    isVerified: boolean
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const token = this.getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/users/verify', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ userId, isVerified })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'सत्यापन स्थिति अपडेट नहीं हो सकी।' };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  async deleteAdminUser(userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const token = this.getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/users/delete', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ userId })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'उपयोगकर्ता हटाया नहीं जा सका।' };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  async getAdminSubscribers(): Promise<{
    success: boolean;
    subscribers?: AdminSubscriberRecord[];
    stats?: {
      total: number;
      supabaseCount: number;
      localCount: number;
      hasServiceRoleKey: boolean;
    };
    error?: string;
  }> {
    try {
      const token = this.getAuthToken();
      const headers: Record<string, string> = {};
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/subscribers', {
        credentials: 'include',
        headers
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'सब्सक्राइबर ईमेल सूची लोड नहीं हो सकी।' };
      }
      return {
        success: true,
        subscribers: Array.isArray(data.subscribers) ? data.subscribers : [],
        stats: data.stats
      };
    } catch {
      return { success: false, error: 'सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  async deleteAdminSubscriber(idOrEmail: string): Promise<{ success: boolean; error?: string }> {
    try {
      const token = this.getAuthToken();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers.Authorization = `Bearer ${token}`;
      const res = await fetch('/api/admin/subscribers/delete', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ idOrEmail })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        return { success: false, error: data.error || 'सब्सक्राइबर ईमेल हटाया नहीं जा सका।' };
      }
      return { success: true };
    } catch {
      return { success: false, error: 'सर्वर से संपर्क नहीं हो सका।' };
    }
  },

  subscribe(listener: AuthListener): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }
};
