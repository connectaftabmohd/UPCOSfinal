import React, { useEffect } from 'react';
import { ADSTERRA_UNITS } from './adsterraConfig';
import { useAdsterra } from './AdsterraManager';

const POPUNDER_ATTR = 'data-adsterra-popunder-unit';

/**
 * Prepared singleton shell for Adsterra Popunder (Unit 33072133).
 * Stays completely inactive until the publisher supplies the official
 * GET CODE script URL in adsterraConfig.ts. Never invents URLs or triggers.
 */
export const AdsterraPopunder: React.FC = () => {
  const { canRenderUnit } = useAdsterra();
  const unit = ADSTERRA_UNITS.popunder;
  const eligible = canRenderUnit('popunder');

  useEffect(() => {
    if (!eligible || !unit.hasCode || !unit.scriptSrc) return;
    if (typeof document === 'undefined') return;

    if (document.querySelector(`script[${POPUNDER_ATTR}="${unit.adUnitId}"]`)) {
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute(POPUNDER_ATTR, unit.adUnitId);
    script.src = unit.scriptSrc;
    script.onerror = () => {
      // Fail gracefully
    };
    document.body.appendChild(script);
  }, [eligible, unit]);

  return null;
};
