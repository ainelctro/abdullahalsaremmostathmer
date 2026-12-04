import React from 'react';
import { Clock, KeyRound, Mail } from 'lucide-react';
import { Language, LicenseInfo } from '../types';
import { MANAGER_EMAIL } from '../lib/license';

interface TrialBannerProps {
  lang: Language;
  license: LicenseInfo;
  onOpenActivation: () => void;
}

export const TrialBanner: React.FC<TrialBannerProps> = ({
  lang,
  license,
  onOpenActivation,
}) => {
  if (license.status !== 'trial') return null;

  const isAr = lang === 'ar';
  const total = Math.max(1, license.trialDaysTotal || 14);
  const remaining = Math.max(0, Math.min(total, license.daysRemaining));
  const usedPct = Math.round(((total - remaining) / total) * 100);
  const isUrgent = remaining <= 3;

  return (
    <div
      className={`mb-4 rounded-2xl border p-3.5 sm:px-5 sm:py-3.5 transition-colors ${
        isUrgent
          ? 'bg-amber-50 border-amber-300 text-amber-950'
          : 'bg-white border-[#e2e7e4] text-[#141a17]'
      }`}
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
              isUrgent
                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-emerald-50 text-[#0d3b2e] border border-emerald-200'
            }`}
          >
            <Clock className="w-5 h-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs sm:text-sm font-extrabold">
              <span className={isUrgent ? 'text-amber-900' : 'text-[#0d3b2e]'}>
                {isAr ? 'الفترة التجريبية المجانية' : 'Free Trial Period'}
              </span>
              <span aria-hidden="true" className="text-gray-400">·</span>
              <span className="font-mono tabular-nums">
                {isAr
                  ? `متبقي ${remaining} من ${total} يوم`
                  : `${remaining} of ${total} days left`}
              </span>
              <span aria-hidden="true" className="text-gray-400 hidden md:inline">·</span>
              <span className="text-xs font-medium text-gray-500 font-mono hidden md:inline" dir="ltr">
                {license.deviceId}
              </span>
            </div>

            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-xs text-gray-600">
              <span>
                {isAr
                  ? 'للتفعيل الدائم بعد تسديد الرسوم، تواصل مع مدير التطبيق:'
                  : 'For full activation after fee payment, contact the app manager:'}
              </span>
              <a
                href={`mailto:${MANAGER_EMAIL}`}
                className="inline-flex items-center gap-1 font-mono font-bold text-[#0d3b2e] hover:underline"
                dir="ltr"
              >
                <Mail className="w-3 h-3 text-[#c9a227]" />
                <span>{MANAGER_EMAIL}</span>
              </a>
            </div>

            {/* Subtle progress bar */}
            <div className="mt-2 h-1.5 w-full max-w-md rounded-full bg-gray-100 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  isUrgent ? 'bg-amber-600' : 'bg-[#0d3b2e]'
                }`}
                style={{ width: `${Math.max(8, 100 - usedPct)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenActivation}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black bg-[#0d3b2e] hover:bg-[#12503d] text-white transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5 text-[#c9a227]" />
            <span>{isAr ? 'تفعيل النسخة الكاملة' : 'Activate Full Version'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
