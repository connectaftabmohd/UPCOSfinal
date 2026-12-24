import React, { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  Monitor,
  Power,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  LayoutGrid,
  AlertCircle,
} from 'lucide-react';
import {
  ADSTERRA_PUBLISHER_WEBSITE_ID,
  ADSTERRA_UNIT_LIST,
  ADSTERRA_UNITS,
  AdsterraUnitId,
} from './adsterraConfig';
import { useAdsterra } from './AdsterraManager';

interface AdsterraAdminPanelProps {
  onNotify?: (msg: string) => void;
}

const ToggleSwitch: React.FC<{
  checked: boolean;
  disabled?: boolean;
  onChange: () => void;
  label: string;
}> = ({ checked, disabled = false, onChange, label }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    disabled={disabled}
    onClick={onChange}
    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border-2 border-transparent transition-colors focus:outline-none ${
      disabled
        ? 'bg-slate-200 cursor-not-allowed opacity-60'
        : checked
          ? 'bg-emerald-600 cursor-pointer'
          : 'bg-slate-300 cursor-pointer'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);

export const AdsterraAdminPanel: React.FC<AdsterraAdminPanelProps> = ({ onNotify }) => {
  const { settings, updateSettings, resetSettings } = useAdsterra();
  const [previewUnit, setPreviewUnit] = useState<AdsterraUnitId>('banner728x90');

  const activeCodeCount = ADSTERRA_UNIT_LIST.filter((u) => u.hasCode).length;
  const enabledCount = ADSTERRA_UNIT_LIST.filter(
    (u) => u.hasCode && settings.masterEnabled && settings.units[u.id]
  ).length;
  const missingCodeUnits = ADSTERRA_UNIT_LIST.filter((u) => !u.hasCode);

  const handleToggleMaster = () => {
    const nextState = !settings.masterEnabled;
    updateSettings((prev) => ({ ...prev, masterEnabled: nextState }));
    onNotify?.(
      nextState ? 'सभी Adsterra विज्ञापन सक्रिय कर दिए गए।' : 'सभी Adsterra विज्ञापन अस्थायी रूप से बंद कर दिए गए।'
    );
  };

  const handleToggleUnit = (unitId: AdsterraUnitId) => {
    const def = ADSTERRA_UNITS[unitId];
    if (!def.hasCode) return;
    updateSettings((prev) => ({
      ...prev,
      units: { ...prev.units, [unitId]: !prev.units[unitId] },
    }));
    onNotify?.(`${def.label} (${def.adUnitId}) स्थिति अपडेट हो गई।`);
  };

  const handleTogglePlacement = (key: keyof typeof settings.placements, label: string) => {
    updateSettings((prev) => ({
      ...prev,
      placements: { ...prev.placements, [key]: !prev.placements[key] },
    }));
    onNotify?.(`${label} प्लेसमेंट नियंत्रण अपडेट हो गया।`);
  };

  const handleToggleDevice = (device: 'desktop' | 'mobile') => {
    updateSettings((prev) => ({
      ...prev,
      devices: { ...prev.devices, [device]: !prev.devices[device] },
    }));
    onNotify?.(
      device === 'desktop'
        ? 'डेस्कटॉप विज्ञापन दृश्यता अपडेट हो गई।'
        : 'मोबाइल विज्ञापन दृश्यता अपडेट हो गई।'
    );
  };

  const handleReset = () => {
    resetSettings();
    onNotify?.('विज्ञापन सेटिंग्स डिफ़ॉल्ट पर रीसेट कर दी गईं।');
  };

  const selectedPreview = ADSTERRA_UNITS[previewUnit];

  return (
    <div className="space-y-6">
      {/* Top Overview & Master Switch */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-900 border border-blue-200">
                <ShieldCheck className="w-3.5 h-3.5" />
                Adsterra Website ID: {ADSTERRA_PUBLISHER_WEBSITE_ID}
              </span>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-md border ${
                  settings.masterEnabled
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-rose-50 text-rose-800 border-rose-200'
                }`}
              >
                {settings.masterEnabled ? 'सिस्टम सक्रिय (Live)' : 'सिस्टम बंद (Paused)'}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900">
              विज्ञापन प्रबंधन (Adsterra Advertisement Controls)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              यह सेटिंग्स वर्तमान ब्राउज़र में तुरंत लागू होती हैं और बिना पेज कोड बदले विज्ञापन नियंत्रित करती हैं।
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <Power
                className={`w-4 h-4 ${
                  settings.masterEnabled ? 'text-emerald-600' : 'text-slate-400'
                }`}
              />
              <span className="text-xs font-extrabold text-slate-800">
                मास्टर स्विच (सभी विज्ञापन)
              </span>
              <ToggleSwitch
                checked={settings.masterEnabled}
                onChange={handleToggleMaster}
                label="Enable or disable all advertisements"
              />
            </div>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>रीसेट</span>
            </button>
          </div>
        </div>

        {/* Summary Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-5">
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-[11px] font-semibold text-slate-500 block">कुल रजिस्टर्ड यूनिट</span>
            <span className="text-xl font-black text-slate-900">{ADSTERRA_UNIT_LIST.length}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200/80">
            <span className="text-[11px] font-semibold text-blue-800 block">कोड उपलब्ध यूनिट</span>
            <span className="text-xl font-black text-blue-950">{activeCodeCount}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
            <span className="text-[11px] font-semibold text-emerald-800 block">वर्तमान में सक्रिय</span>
            <span className="text-xl font-black text-emerald-950">{enabledCount}</span>
          </div>
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200/80">
            <span className="text-[11px] font-semibold text-amber-800 block">कोड प्रतीक्षित</span>
            <span className="text-xl font-black text-amber-950">{missingCodeUnits.length}</span>
          </div>
        </div>
      </div>

      {/* Placement & Device Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <LayoutGrid className="w-4 h-4 text-blue-900" />
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              पेज प्लेसमेंट नियंत्रण (Placement Controls)
            </h3>
          </div>

          <div className="divide-y divide-slate-100">
            {[
              {
                key: 'header' as const,
                title: 'हेडर विज्ञापन (Header Banner)',
                desc: 'डेस्कटॉप पर 728×90 और मोबाइल पर 320×50 — मुख्य नेविगेशन के ठीक नीचे।',
              },
              {
                key: 'homepage' as const,
                title: 'होमपेज विज्ञापन (Homepage)',
                desc: 'हीरो सेक्शन के नीचे Native Banner और विभाग अनुभाग के बाद 300×250।',
              },
              {
                key: 'jobListings' as const,
                title: 'भर्ती व समाचार सूची (Job / News Listing Pages)',
                desc: 'सूची के बीच Native Banner और पेजीनेशन से पहले 300×250।',
              },
              {
                key: 'articles' as const,
                title: 'समाचार व लेख पृष्ठ (Article Detail Pages)',
                desc: 'परिचय पैराग्राफ के बाद Native, लेख के मध्य व अंत में 300×250।',
              },
              {
                key: 'sidebar' as const,
                title: 'डेस्कटॉप साइडबार (Desktop Sidebar)',
                desc: 'केवल बड़ी स्क्रीन (lg+) पर साइडबार में बैनर (मोबाइल पर छिपा)।',
              },
            ].map((item) => (
              <div key={item.key} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                </div>
                <ToggleSwitch
                  checked={settings.placements[item.key]}
                  disabled={!settings.masterEnabled}
                  onChange={() => handleTogglePlacement(item.key, item.title)}
                  label={item.title}
                />
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <Monitor className="w-4 h-4 text-blue-900" />
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              डिवाइस नियंत्रण (Desktop &amp; Mobile)
            </h3>
          </div>

          <div className="space-y-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Monitor className="w-4 h-4 text-blue-900 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900">डेस्कटॉप / टैबलेट (≥768px)</p>
                  <p className="text-[11px] text-slate-500">728×90, 300×250, Native, Social Bar</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.devices.desktop}
                disabled={!settings.masterEnabled}
                onChange={() => handleToggleDevice('desktop')}
                label="Desktop ads toggle"
              />
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-4 h-4 text-blue-900 shrink-0" />
                <div>
                  <p className="text-xs sm:text-sm font-bold text-slate-900">मोबाइल फोन (&lt;768px)</p>
                  <p className="text-[11px] text-slate-500">320×50, 300×250, Native, Social Bar</p>
                </div>
              </div>
              <ToggleSwitch
                checked={settings.devices.mobile}
                disabled={!settings.masterEnabled}
                onChange={() => handleToggleDevice('mobile')}
                label="Mobile ads toggle"
              />
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-900 leading-relaxed flex items-start gap-2">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              <strong>सुरक्षा नियम:</strong> एडमिन पैनल, लॉगिन, रजिस्ट्रेशन, पासवर्ड रीसेट, यूज़र डैशबोर्ड और प्रोफ़ाइल पृष्ठों पर कोई भी विज्ञापन नहीं दिखाया जाता।
            </span>
          </div>
        </div>
      </div>

      {/* Individual Ad Units Status & Switches */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-sm sm:text-base font-black text-slate-900 pb-3 border-b border-slate-100">
          व्यक्तिगत विज्ञापन यूनिट नियंत्रण एवं स्थिति (All 10 Adsterra Units)
        </h3>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] uppercase text-slate-500">
                <th className="py-2.5 pr-3 font-bold">फॉर्मेट</th>
                <th className="py-2.5 px-3 font-bold">Unit ID</th>
                <th className="py-2.5 px-3 font-bold">डिवाइस</th>
                <th className="py-2.5 px-3 font-bold">कोड स्थिति</th>
                <th className="py-2.5 px-3 font-bold">पूर्वावलोकन</th>
                <th className="py-2.5 pl-3 font-bold text-right">सक्रिय / बंद</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {ADSTERRA_UNIT_LIST.map((unit) => {
                const isOn = settings.masterEnabled && unit.hasCode && settings.units[unit.id];
                return (
                  <tr key={unit.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3">
                      <p className="font-bold text-slate-900">{unit.label}</p>
                      <p className="text-[11px] text-slate-500">{unit.description}</p>
                    </td>
                    <td className="py-3 px-3 font-mono font-bold text-slate-700">
                      {unit.adUnitId}
                    </td>
                    <td className="py-3 px-3 text-slate-600 capitalize">{unit.devices}</td>
                    <td className="py-3 px-3">
                      {unit.hasCode ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold text-[11px]">
                          <CheckCircle2 className="w-3 h-3" />
                          कोड एकीकृत
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold text-[11px]">
                          <Clock className="w-3 h-3" />
                          कोड प्रतीक्षित
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => setPreviewUnit(unit.id)}
                        className="inline-flex items-center gap-1 text-blue-800 hover:text-blue-950 font-bold cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        <span>देखें</span>
                      </button>
                    </td>
                    <td className="py-3 pl-3 text-right">
                      <div className="inline-flex items-center gap-2">
                        <span
                          className={`text-[10px] font-bold ${
                            isOn ? 'text-emerald-700' : 'text-slate-400'
                          }`}
                        >
                          {isOn ? 'ON' : 'OFF'}
                        </span>
                        <ToggleSwitch
                          checked={unit.hasCode && settings.units[unit.id]}
                          disabled={!settings.masterEnabled || !unit.hasCode}
                          onChange={() => handleToggleUnit(unit.id)}
                          label={`Toggle ${unit.label}`}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Safe Dimension Wireframe Preview Area (Never loads live ad impressions in Admin) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <h3 className="text-sm sm:text-base font-black text-slate-900">
              सुरक्षित विज्ञापन लेआउट पूर्वावलोकन (Safe Ad Preview)
            </h3>
            <p className="text-[11px] text-slate-500">
              एडमिन पैनल में वास्तविक इम्प्रेशन नहीं चलाए जाते — यह केवल आरक्षित आकार और यूनिट विवरण दिखाता है।
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-slate-600 bg-slate-100 px-2.5 py-1 rounded">
            Unit #{selectedPreview.adUnitId}
          </span>
        </div>

        <div className="p-6 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex flex-col items-center justify-center min-h-[160px] overflow-x-auto">
          <div
            className="rounded-lg border border-blue-300 bg-blue-50/80 text-blue-950 flex flex-col items-center justify-center text-center p-3 shadow-2xs"
            style={{
              width: selectedPreview.width ? `${selectedPreview.width}px` : '100%',
              maxWidth: selectedPreview.width ? `${selectedPreview.width}px` : '640px',
              height: selectedPreview.height ? `${Math.min(selectedPreview.height, 300)}px` : '120px',
            }}
          >
            <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700">
              Adsterra Slot Preview • {selectedPreview.format}
            </span>
            <span className="text-sm font-black mt-1">{selectedPreview.label}</span>
            <span className="text-[11px] font-mono text-slate-600 mt-0.5">
              ID: {selectedPreview.adUnitId}
              {selectedPreview.width && selectedPreview.height
                ? ` • ${selectedPreview.width}×${selectedPreview.height}px`
                : ''}
            </span>
            <span className="text-[10px] text-slate-500 mt-1">
              {selectedPreview.hasCode
                ? 'आधिकारिक GET CODE स्क्रिप्ट एकीकृत'
                : 'आधिकारिक कोड जोड़ने के बाद सक्रिय होगा'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
