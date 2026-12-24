export const ADSTERRA_PUBLISHER_WEBSITE_ID = '6310459';
export const ADSTERRA_SETTINGS_STORAGE_KEY = 'upcos_adsterra_settings_v1';
export const ADSTERRA_SETTINGS_EVENT = 'upcos-adsterra-settings-updated';

export type AdsterraUnitId =
  | 'popunder'
  | 'nativeBanner'
  | 'smartlink'
  | 'socialBar'
  | 'banner468x60'
  | 'banner160x300'
  | 'banner320x50'
  | 'banner728x90'
  | 'banner160x600'
  | 'banner300x250';

export type AdsterraFormatKind = 'popunder' | 'native' | 'smartlink' | 'socialBar' | 'banner';

export interface AdsterraUnitDefinition {
  id: AdsterraUnitId;
  adUnitId: string;
  label: string;
  format: AdsterraFormatKind;
  hasCode: boolean;
  defaultEnabled: boolean;
  description: string;
  /** Exact Adsterra script src URL supplied by publisher (never invent). */
  scriptSrc: string;
  /** Exact Adsterra banner key for atOptions scripts (empty if not supplied). */
  key?: string;
  /** Exact container element id for Native Banner scripts. */
  containerId?: string;
  /** Width in pixels for iframe banners. */
  width?: number;
  /** Height in pixels for iframe banners. */
  height?: number;
  /** Device scope hint. */
  devices: 'desktop' | 'mobile' | 'all';
}

/**
 * Publisher-approved Adsterra unit registry.
 * ONLY units whose exact GET CODE snippets were provided by the site owner
 * have hasCode: true. Missing units remain strictly empty & disabled.
 */
export const ADSTERRA_UNITS: Record<AdsterraUnitId, AdsterraUnitDefinition> = {
  popunder: {
    id: 'popunder',
    adUnitId: '33072133',
    label: 'Popunder',
    format: 'popunder',
    hasCode: false,
    defaultEnabled: false,
    description: 'सत्र में एक बार लोड होने वाला Popunder (आधिकारिक कोड प्रतीक्षित)।',
    scriptSrc: '',
    devices: 'all',
  },
  nativeBanner: {
    id: 'nativeBanner',
    adUnitId: '33072134',
    label: 'Native Banner',
    format: 'native',
    hasCode: true,
    defaultEnabled: true,
    description: 'होमपेज, समाचार सूची एवं लेख के भीतर सामग्री-अनुकूल Native Banner।',
    scriptSrc: 'https://bicea.org/21/fb4ce2a6beecdeaf4f54600dc0ecb277',
    containerId: 'container-fb4ce2a6beecdeaf4f54600dc0ecb277',
    devices: 'all',
  },
  smartlink: {
    id: 'smartlink',
    adUnitId: '33072135',
    label: 'Smartlink',
    format: 'smartlink',
    hasCode: false,
    defaultEnabled: false,
    description: 'वैकल्पिक प्रमोशनल लिंक (स्वचालित रीडायरेक्ट नहीं; आधिकारिक URL प्रतीक्षित)।',
    scriptSrc: '',
    devices: 'all',
  },
  socialBar: {
    id: 'socialBar',
    adUnitId: '33072136',
    label: 'Social Bar',
    format: 'socialBar',
    hasCode: true,
    defaultEnabled: true,
    description: 'गैर-अवरोधक Social Bar (एडमिन व लॉगिन पृष्ठों पर बंद)।',
    scriptSrc: 'https://bicea.org/14/f8f160ceffc63046e81a7cd8941e6ad3',
    devices: 'all',
  },
  banner468x60: {
    id: 'banner468x60',
    adUnitId: '33072137',
    label: 'Banner 468×60',
    format: 'banner',
    hasCode: false,
    defaultEnabled: false,
    description: 'मध्यम बैनर 468×60 (आधिकारिक कोड प्रतीक्षित)।',
    scriptSrc: '',
    key: '',
    width: 468,
    height: 60,
    devices: 'desktop',
  },
  banner160x300: {
    id: 'banner160x300',
    adUnitId: '33072138',
    label: 'Banner 160×300',
    format: 'banner',
    hasCode: false,
    defaultEnabled: false,
    description: 'डेस्कटॉप साइडबार बैनर 160×300 (आधिकारिक कोड प्रतीक्षित)।',
    scriptSrc: '',
    key: '',
    width: 160,
    height: 300,
    devices: 'desktop',
  },
  banner320x50: {
    id: 'banner320x50',
    adUnitId: '33072139',
    label: 'Banner 320×50',
    format: 'banner',
    hasCode: true,
    defaultEnabled: true,
    description: 'मोबाइल हेडर बैनर 320×50 (मुख्य नेविगेशन के ठीक नीचे)।',
    scriptSrc: 'https://bicea.org/22/390c5d5f0b7f444cb2cd14c687ea2583',
    key: '390c5d5f0b7f444cb2cd14c687ea2583',
    width: 320,
    height: 50,
    devices: 'mobile',
  },
  banner728x90: {
    id: 'banner728x90',
    adUnitId: '33072140',
    label: 'Banner 728×90',
    format: 'banner',
    hasCode: true,
    defaultEnabled: true,
    description: 'डेस्कटॉप हेडर लीडरबोर्ड 728×90 (मुख्य नेविगेशन के ठीक नीचे)।',
    scriptSrc: 'https://bicea.org/22/d8f0c4000c3e5a4fec27b58ce0d1157a',
    key: 'd8f0c4000c3e5a4fec27b58ce0d1157a',
    width: 728,
    height: 90,
    devices: 'desktop',
  },
  banner160x600: {
    id: 'banner160x600',
    adUnitId: '33072141',
    label: 'Banner 160×600',
    format: 'banner',
    hasCode: false,
    defaultEnabled: false,
    description: 'डेस्कटॉप स्काईस्क्रेपर 160×600 (आधिकारिक कोड प्रतीक्षित)।',
    scriptSrc: '',
    key: '',
    width: 160,
    height: 600,
    devices: 'desktop',
  },
  banner300x250: {
    id: 'banner300x250',
    adUnitId: '33072142',
    label: 'Banner 300×250',
    format: 'banner',
    hasCode: true,
    defaultEnabled: true,
    description: 'रेक्टेंगल बैनर 300×250 (होमपेज, लिस्टिंग, लेख मध्य/अंत एवं डेस्कटॉप साइडबार)।',
    scriptSrc: 'https://bicea.org/22/55126d383836429f6c2a74954fd98f80',
    key: '55126d383836429f6c2a74954fd98f80',
    width: 300,
    height: 250,
    devices: 'all',
  },
};

export const ADSTERRA_UNIT_LIST: AdsterraUnitDefinition[] = [
  ADSTERRA_UNITS.nativeBanner,
  ADSTERRA_UNITS.banner300x250,
  ADSTERRA_UNITS.banner728x90,
  ADSTERRA_UNITS.banner320x50,
  ADSTERRA_UNITS.socialBar,
  ADSTERRA_UNITS.popunder,
  ADSTERRA_UNITS.smartlink,
  ADSTERRA_UNITS.banner468x60,
  ADSTERRA_UNITS.banner160x300,
  ADSTERRA_UNITS.banner160x600,
];

export interface AdsterraSettings {
  masterEnabled: boolean;
  units: Record<AdsterraUnitId, boolean>;
  placements: {
    header: boolean;
    homepage: boolean;
    jobListings: boolean;
    articles: boolean;
    sidebar: boolean;
  };
  devices: {
    desktop: boolean;
    mobile: boolean;
  };
}

export const DEFAULT_ADSTERRA_SETTINGS: AdsterraSettings = {
  masterEnabled: true,
  units: {
    popunder: false,
    nativeBanner: true,
    smartlink: false,
    socialBar: true,
    banner468x60: false,
    banner160x300: false,
    banner320x50: true,
    banner728x90: true,
    banner160x600: false,
    banner300x250: true,
  },
  placements: {
    header: true,
    homepage: true,
    jobListings: true,
    articles: true,
    sidebar: true,
  },
  devices: {
    desktop: true,
    mobile: true,
  },
};

/** Routes where ads must NEVER appear so auth, admin, and user tools stay clean. */
export const EXCLUDED_AD_ROUTE_PREFIXES = [
  '/admin',
  '/login',
  '/register',
  '/forgot-password',
  '/reset-password',
  '/dashboard',
  '/profile',
  '/search',
];

export function isRouteAdExcluded(pathname: string): boolean {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  return EXCLUDED_AD_ROUTE_PREFIXES.some(
    (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
  );
}

/** Merge saved settings safely with defaults and force units without code off. */
export function normalizeAdsterraSettings(raw?: Partial<AdsterraSettings> | null): AdsterraSettings {
  const units: Record<AdsterraUnitId, boolean> = { ...DEFAULT_ADSTERRA_SETTINGS.units };
  for (const unit of ADSTERRA_UNIT_LIST) {
    if (!unit.hasCode) {
      units[unit.id] = false;
    } else if (raw?.units && typeof raw.units[unit.id] === 'boolean') {
      units[unit.id] = raw.units[unit.id];
    } else {
      units[unit.id] = unit.defaultEnabled;
    }
  }

  return {
    masterEnabled:
      typeof raw?.masterEnabled === 'boolean'
        ? raw.masterEnabled
        : DEFAULT_ADSTERRA_SETTINGS.masterEnabled,
    units,
    placements: {
      header:
        typeof raw?.placements?.header === 'boolean'
          ? raw.placements.header
          : DEFAULT_ADSTERRA_SETTINGS.placements.header,
      homepage:
        typeof raw?.placements?.homepage === 'boolean'
          ? raw.placements.homepage
          : DEFAULT_ADSTERRA_SETTINGS.placements.homepage,
      jobListings:
        typeof raw?.placements?.jobListings === 'boolean'
          ? raw.placements.jobListings
          : DEFAULT_ADSTERRA_SETTINGS.placements.jobListings,
      articles:
        typeof raw?.placements?.articles === 'boolean'
          ? raw.placements.articles
          : DEFAULT_ADSTERRA_SETTINGS.placements.articles,
      sidebar:
        typeof raw?.placements?.sidebar === 'boolean'
          ? raw.placements.sidebar
          : DEFAULT_ADSTERRA_SETTINGS.placements.sidebar,
    },
    devices: {
      desktop:
        typeof raw?.devices?.desktop === 'boolean'
          ? raw.devices.desktop
          : DEFAULT_ADSTERRA_SETTINGS.devices.desktop,
      mobile:
        typeof raw?.devices?.mobile === 'boolean'
          ? raw.devices.mobile
          : DEFAULT_ADSTERRA_SETTINGS.devices.mobile,
    },
  };
}

export function loadAdsterraSettings(): AdsterraSettings {
  if (typeof window === 'undefined') return DEFAULT_ADSTERRA_SETTINGS;
  try {
    const raw = window.localStorage.getItem(ADSTERRA_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_ADSTERRA_SETTINGS;
    return normalizeAdsterraSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_ADSTERRA_SETTINGS;
  }
}

export function saveAdsterraSettings(next: AdsterraSettings): AdsterraSettings {
  const normalized = normalizeAdsterraSettings(next);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(ADSTERRA_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
      window.dispatchEvent(new CustomEvent(ADSTERRA_SETTINGS_EVENT, { detail: normalized }));
    } catch {
      // Storage unavailable (e.g. private browsing restrictions)
    }
  }
  return normalized;
}
