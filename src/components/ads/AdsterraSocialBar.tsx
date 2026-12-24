import React, { useEffect } from 'react';
import { ADSTERRA_UNITS } from './adsterraConfig';
import { useAdsterra } from './AdsterraManager';

const SOCIAL_BAR_ATTR = 'data-adsterra-socialbar-unit';

/**
 * Loads the official Adsterra Social Bar script strictly once on eligible
 * public pages. AdsterraManager unmounts this component on /admin, /login,
 * /register, /dashboard, /profile, and other restricted routes.
 */
export const AdsterraSocialBar: React.FC = () => {
  const { canRenderUnit } = useAdsterra();
  const unit = ADSTERRA_UNITS.socialBar;
  const eligible = canRenderUnit('socialBar');

  useEffect(() => {
    if (!eligible || !unit.hasCode || !unit.scriptSrc) return;
    if (typeof document === 'undefined') return;

    const alreadyLoaded = document.querySelector(
      `script[${SOCIAL_BAR_ATTR}="${unit.adUnitId}"]`
    );
    if (alreadyLoaded) return;

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute(SOCIAL_BAR_ATTR, unit.adUnitId);
    script.src = unit.scriptSrc;
    script.onerror = () => {
      // Fail gracefully without interrupting site navigation
    };

    document.body.appendChild(script);
  }, [eligible, unit]);

  return null;
};
