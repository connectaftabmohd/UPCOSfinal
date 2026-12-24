import React from 'react';
import { ExternalLink } from 'lucide-react';
import { ADSTERRA_UNITS } from './adsterraConfig';
import { AdPlacementSection, useAdsterra } from './AdsterraManager';

interface AdsterraSmartlinkProps {
  placement: AdPlacementSection;
  label?: string;
  description?: string;
  className?: string;
}

/**
 * Optional promotional link component for Adsterra Smartlink (Unit 33072135).
 * Never auto-redirects visitors and renders nothing until the publisher
 * supplies the official Smartlink URL in adsterraConfig.ts.
 */
export const AdsterraSmartlink: React.FC<AdsterraSmartlinkProps> = ({
  placement,
  label = 'प्रायोजित संसाधन देखें (Sponsored)',
  description,
  className = '',
}) => {
  const { canRenderUnit } = useAdsterra();
  const unit = ADSTERRA_UNITS.smartlink;
  const eligible = canRenderUnit('smartlink', { placement });

  if (!eligible || !unit.hasCode || !unit.scriptSrc) {
    return null;
  }

  return (
    <div
      data-adsterra-unit={unit.adUnitId}
      className={`rounded-xl border border-slate-200 bg-slate-50 p-3.5 flex items-center justify-between gap-3 ${className}`}
    >
      <div className="min-w-0">
        <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold block">
          Sponsored Link
        </span>
        {description && <p className="text-xs text-slate-600 mt-0.5 truncate">{description}</p>}
      </div>
      <a
        href={unit.scriptSrc}
        target="_blank"
        rel="noopener noreferrer sponsored nofollow"
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 transition"
      >
        <span>{label}</span>
        <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};
