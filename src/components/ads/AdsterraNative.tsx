import React, { useEffect, useRef, useState } from 'react';
import { ADSTERRA_UNITS } from './adsterraConfig';
import { AdPlacementSection, useAdsterra } from './AdsterraManager';

interface AdsterraNativeProps {
  placement: AdPlacementSection;
  lazy?: boolean;
  className?: string;
  showLabel?: boolean;
}

const NATIVE_SCRIPT_ATTR = 'data-adsterra-native-unit';

/** Tracks the currently mounted owner id so only one native container exists in the DOM. */
let activeNativeOwnerId: symbol | null = null;

export const AdsterraNative: React.FC<AdsterraNativeProps> = ({
  placement,
  lazy = true,
  className = '',
  showLabel = true,
}) => {
  const { canRenderUnit } = useAdsterra();
  const unit = ADSTERRA_UNITS.nativeBanner;
  const eligible = canRenderUnit('nativeBanner', { placement });

  const ownerRef = useRef<symbol>(Symbol('adsterra-native'));
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [isPrimaryOwner, setIsPrimaryOwner] = useState(false);
  const [shouldLoad, setShouldLoad] = useState<boolean>(() => !lazy);
  const [hasError, setHasError] = useState(false);

  // Claim singleton ownership for the single container-fb4ce2a6beecdeaf4f54600dc0ecb277 div
  useEffect(() => {
    if (!eligible || !unit.hasCode || !unit.containerId || !unit.scriptSrc) {
      setIsPrimaryOwner(false);
      return;
    }
    const owner = ownerRef.current;
    if (activeNativeOwnerId === null || activeNativeOwnerId === owner) {
      activeNativeOwnerId = owner;
      setIsPrimaryOwner(true);
    } else {
      setIsPrimaryOwner(false);
    }

    return () => {
      if (activeNativeOwnerId === owner) {
        activeNativeOwnerId = null;
      }
    };
  }, [eligible, unit]);

  // Optional lazy-load trigger for below-the-fold Native Banner placements
  useEffect(() => {
    if (!eligible || !isPrimaryOwner || !lazy || shouldLoad) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setShouldLoad(true);
      return;
    }
    const el = wrapperRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [eligible, isPrimaryOwner, lazy, shouldLoad]);

  // Load the exact Adsterra Native Banner script cleanly once per mounted container
  useEffect(() => {
    if (!eligible || !isPrimaryOwner || !shouldLoad || !unit.containerId || !unit.scriptSrc) {
      return;
    }
    if (typeof document === 'undefined') return;

    const containerEl = document.getElementById(unit.containerId);
    if (!containerEl) return;

    // Remove any stale script tag from an earlier route so navigation re-binds cleanly without duplicates
    const existingScript = document.querySelector(
      `script[${NATIVE_SCRIPT_ATTR}="${unit.adUnitId}"]`
    );
    if (existingScript) {
      existingScript.remove();
    }

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('fetchpriority', 'high');
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute(NATIVE_SCRIPT_ATTR, unit.adUnitId);
    script.src = unit.scriptSrc;
    script.onerror = () => setHasError(true);

    containerEl.innerHTML = '';
    containerEl.parentElement?.insertBefore(script, containerEl);

    return () => {
      script.remove();
      if (containerEl) {
        containerEl.innerHTML = '';
      }
    };
  }, [eligible, isPrimaryOwner, shouldLoad, unit]);

  if (!eligible || !unit.hasCode || !unit.containerId || hasError) {
    return null;
  }

  return (
    <div
      ref={wrapperRef}
      data-adsterra-unit={unit.adUnitId}
      className={`w-full overflow-hidden ${className}`}
    >
      {isPrimaryOwner && (
        <div className="w-full rounded-xl border border-slate-200/80 bg-white/90 px-3 py-2.5 shadow-2xs overflow-hidden">
          {showLabel && (
            <div className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold text-center mb-1.5 select-none">
              Sponsored
            </div>
          )}
          <div className="w-full min-h-[100px] overflow-hidden">
            <div id={unit.containerId} />
          </div>
        </div>
      )}
    </div>
  );
};
