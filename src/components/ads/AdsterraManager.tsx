import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ADSTERRA_SETTINGS_EVENT,
  ADSTERRA_SETTINGS_STORAGE_KEY,
  ADSTERRA_UNITS,
  AdsterraSettings,
  AdsterraUnitId,
  DEFAULT_ADSTERRA_SETTINGS,
  isRouteAdExcluded,
  loadAdsterraSettings,
  normalizeAdsterraSettings,
  saveAdsterraSettings,
} from './adsterraConfig';

export type AdPlacementSection = keyof AdsterraSettings['placements'];

interface AdsterraContextValue {
  settings: AdsterraSettings;
  isMobileViewport: boolean;
  isExcludedRoute: boolean;
  updateSettings: (updater: (prev: AdsterraSettings) => AdsterraSettings) => void;
  resetSettings: () => void;
  canRenderUnit: (
    unitId: AdsterraUnitId,
    options?: {
      placement?: AdPlacementSection;
      device?: 'desktop' | 'mobile' | 'all';
    }
  ) => boolean;
}

const AdsterraContext = createContext<AdsterraContextValue>({
  settings: DEFAULT_ADSTERRA_SETTINGS,
  isMobileViewport: false,
  isExcludedRoute: false,
  updateSettings: () => {},
  resetSettings: () => {},
  canRenderUnit: () => false,
});

interface AdsterraManagerProps {
  currentPathname: string;
  children: React.ReactNode;
  globalAds?: React.ReactNode;
}

export const AdsterraManager: React.FC<AdsterraManagerProps> = ({
  currentPathname,
  children,
  globalAds,
}) => {
  const [settings, setSettings] = useState<AdsterraSettings>(() => loadAdsterraSettings());
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth < 768;
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setIsMobileViewport(mq.matches);
    onChange();
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onCustomUpdate = (evt: Event) => {
      const detail = (evt as CustomEvent<AdsterraSettings>).detail;
      if (detail) {
        setSettings(normalizeAdsterraSettings(detail));
      } else {
        setSettings(loadAdsterraSettings());
      }
    };
    const onStorage = (evt: StorageEvent) => {
      if (evt.key === ADSTERRA_SETTINGS_STORAGE_KEY) {
        setSettings(loadAdsterraSettings());
      }
    };
    window.addEventListener(ADSTERRA_SETTINGS_EVENT, onCustomUpdate);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(ADSTERRA_SETTINGS_EVENT, onCustomUpdate);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const isExcludedRoute = useMemo(() => isRouteAdExcluded(currentPathname), [currentPathname]);

  const updateSettings = useCallback((updater: (prev: AdsterraSettings) => AdsterraSettings) => {
    setSettings((prev) => {
      const next = saveAdsterraSettings(updater(prev));
      return next;
    });
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(saveAdsterraSettings(DEFAULT_ADSTERRA_SETTINGS));
  }, []);

  const canRenderUnit = useCallback(
    (
      unitId: AdsterraUnitId,
      options?: {
        placement?: AdPlacementSection;
        device?: 'desktop' | 'mobile' | 'all';
      }
    ) => {
      if (isExcludedRoute) return false;
      if (!settings.masterEnabled) return false;
      const unit = ADSTERRA_UNITS[unitId];
      if (!unit || !unit.hasCode || !unit.scriptSrc) return false;
      if (!settings.units[unitId]) return false;
      if (options?.placement && !settings.placements[options.placement]) return false;

      const requestedDevice = options?.device || unit.devices;
      if (requestedDevice === 'desktop' && (isMobileViewport || !settings.devices.desktop)) {
        return false;
      }
      if (requestedDevice === 'mobile' && (!isMobileViewport || !settings.devices.mobile)) {
        return false;
      }
      if (requestedDevice === 'all') {
        if (isMobileViewport && !settings.devices.mobile) return false;
        if (!isMobileViewport && !settings.devices.desktop) return false;
      }
      return true;
    },
    [isExcludedRoute, isMobileViewport, settings]
  );

  const value = useMemo<AdsterraContextValue>(
    () => ({
      settings,
      isMobileViewport,
      isExcludedRoute,
      updateSettings,
      resetSettings,
      canRenderUnit,
    }),
    [settings, isMobileViewport, isExcludedRoute, updateSettings, resetSettings, canRenderUnit]
  );

  return (
    <AdsterraContext.Provider value={value}>
      {children}
      {!isExcludedRoute && settings.masterEnabled && globalAds}
    </AdsterraContext.Provider>
  );
};

export function useAdsterra(): AdsterraContextValue {
  return useContext(AdsterraContext);
}
