import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ADSTERRA_UNITS, AdsterraUnitId } from './adsterraConfig';
import { AdPlacementSection, useAdsterra } from './AdsterraManager';

interface AdsterraBannerProps {
  unitId: Exclude<
    AdsterraUnitId,
    'popunder' | 'nativeBanner' | 'smartlink' | 'socialBar'
  >;
  placement: AdPlacementSection;
  lazy?: boolean;
  className?: string;
  showLabel?: boolean;
}

/**
 * Builds an isolated HTML document containing the exact Adsterra atOptions
 * banner snippet so simultaneous banners on the same page never overwrite
 * each other's global window.atOptions or trigger React document.write issues.
 */
function buildBannerSrcDoc(key: string, width: number, height: number, scriptSrc: string): string {
  const safeKey = key.replace(/[^a-zA-Z0-9]/g, '');
  const safeSrc = scriptSrc.replace(/"/g, '&quot;');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<style>
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    display: flex;
    align-items: center;
    justify-content: center;
    background: transparent;
  }
</style>
</head>
<body>
<script>
  atOptions = {
    'key' : '${safeKey}',
    'format' : 'iframe',
    'height' : ${height},
    'width' : ${width},
    'params' : {}
  };
</script>
<script data-cfasync="false" src="${safeSrc}"></script>
</body>
</html>`;
}

export const AdsterraBanner: React.FC<AdsterraBannerProps> = ({
  unitId,
  placement,
  lazy = true,
  className = '',
  showLabel = true,
}) => {
  const { canRenderUnit } = useAdsterra();
  const unit = ADSTERRA_UNITS[unitId];
  const eligible = canRenderUnit(unitId, { placement });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoad, setShouldLoad] = useState<boolean>(() => !lazy);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    if (!eligible || !lazy || shouldLoad) return;
    if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
      setShouldLoad(true);
      return;
    }
    const el = containerRef.current;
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
  }, [eligible, lazy, shouldLoad]);

  const srcDoc = useMemo(() => {
    if (!eligible || !unit.hasCode || !unit.key || !unit.width || !unit.height || !unit.scriptSrc) {
      return '';
    }
    return buildBannerSrcDoc(unit.key, unit.width, unit.height, unit.scriptSrc);
  }, [eligible, unit]);

  if (!eligible || !unit.width || !unit.height || !srcDoc || hasError) {
    return null;
  }

  return (
    <div
      ref={containerRef}
      data-adsterra-unit={unit.adUnitId}
      className={`w-full flex flex-col items-center justify-center overflow-hidden ${className}`}
      style={{ maxWidth: '100%' }}
    >
      {showLabel && (
        <span className="text-[10px] tracking-wider uppercase text-slate-400 font-semibold mb-1 select-none">
          Advertisement
        </span>
      )}
      <div
        className="flex items-center justify-center overflow-hidden max-w-full rounded-md bg-slate-100/60"
        style={{
          width: `min(100%, ${unit.width}px)`,
          height: `${unit.height}px`,
          minHeight: `${unit.height}px`,
        }}
      >
        {shouldLoad && (
          <iframe
            title={`Advertisement ${unit.label}`}
            width={unit.width}
            height={unit.height}
            srcDoc={srcDoc}
            scrolling="no"
            frameBorder="0"
            loading={lazy ? 'lazy' : 'eager'}
            referrerPolicy="no-referrer-when-downgrade"
            sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-top-navigation-by-user-activation"
            onError={() => setHasError(true)}
            style={{
              border: 0,
              overflow: 'hidden',
              width: `${unit.width}px`,
              maxWidth: '100%',
              height: `${unit.height}px`,
              display: 'block',
            }}
          />
        )}
      </div>
    </div>
  );
};

/**
 * Responsive Header Advertisement:
 * - Desktop (md+): Banner 728x90 (Unit 33072140)
 * - Mobile (<md): Banner 320x50 (Unit 33072139)
 */
export const AdsterraHeaderBanner: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { isMobileViewport, canRenderUnit } = useAdsterra();

  const unitId: 'banner728x90' | 'banner320x50' = isMobileViewport
    ? 'banner320x50'
    : 'banner728x90';

  if (!canRenderUnit(unitId, { placement: 'header' })) {
    return null;
  }

  return (
    <div className={`w-full bg-slate-50/90 border-b border-slate-200/80 ${className}`}>
      <div className="w-full max-w-7xl mx-auto px-2 sm:px-4 py-2 flex items-center justify-center overflow-hidden">
        <AdsterraBanner
          unitId={unitId}
          placement="header"
          lazy={false}
          showLabel={false}
        />
      </div>
    </div>
  );
};
