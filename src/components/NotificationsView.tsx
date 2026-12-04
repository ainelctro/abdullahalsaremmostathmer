import React from 'react';
import {
  Bell,
  CheckCircle2,
  Volume2,
  RefreshCw,
  Printer,
  Calendar,
  AlertCircle,
  FileText,
} from 'lucide-react';
import {
  Language,
  NotificationItem,
} from '../types';
import { DICTIONARY, formatDate } from '../lib/i18n';
import { speakText } from '../lib/voice';

interface NotificationsViewProps {
  lang: Language;
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onRunCheck: () => void;
  onPrintPayoutList: (date: string) => void;
}

export const NotificationsView: React.FC<NotificationsViewProps> = ({
  lang,
  notifications,
  onMarkRead,
  onMarkAllRead,
  onRunCheck,
  onPrintPayoutList,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const handleSpeak = (n: NotificationItem) => {
    const text = lang === 'ar' ? `${n.titleAr}. ${n.textAr}` : `${n.titleEn}. ${n.textEn}`;
    speakText(text, lang);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div>
          <h2 className="font-extrabold text-[#0d3b2e] text-base sm:text-lg flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#c9a227]" />
            <span>{t('notif.title')}</span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            فحص تلقائي يومي واستباقي لمواعيد الصرف واستحقاق الأصول المقفلة
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={onMarkAllRead}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{t('action.markAllRead')}</span>
          </button>

          <button
            onClick={onRunCheck}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-xs"
          >
            <RefreshCw className="w-4 h-4 text-[#c9a227]" />
            <span>{t('action.runCheck')}</span>
          </button>
        </div>
      </div>

      {/* Notifications list */}
      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center text-gray-400 text-xs sm:text-sm border border-[#e2e7e4]">
            <AlertCircle className="w-10 h-10 mx-auto mb-2 text-gray-300" />
            <span>{t('notif.empty')}</span>
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`p-4 sm:p-5 rounded-2xl border transition-all ${
                n.read
                  ? 'bg-white border-gray-200/80 opacity-85'
                  : 'bg-emerald-50/40 border-emerald-300 shadow-xs'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="text-2xl shrink-0 p-2 rounded-xl bg-white shadow-xs border border-gray-100">
                    {n.ico || '🔔'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-sm sm:text-base text-[#0d3b2e]">
                        {lang === 'ar' ? n.titleAr : n.titleEn}
                      </h4>
                      {!n.read && (
                        <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse" />
                      )}
                    </div>
                    <p className="text-xs sm:text-sm text-gray-700 mt-1 leading-relaxed">
                      {lang === 'ar' ? n.textAr : n.textEn}
                    </p>
                    <div className="flex items-center gap-3 mt-2 text-[11px] text-gray-400">
                      <span>{new Date(n.ts).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</span>
                      {n.date && <span>موعد التنفيذ: {formatDate(n.date)}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => handleSpeak(n)}
                    className="p-2 rounded-xl bg-white hover:bg-gray-100 text-[#0d3b2e] border border-gray-200 transition shadow-xs"
                    title="قراءة صوتية بصوت مسموع"
                  >
                    <Volume2 className="w-4 h-4 text-[#c9a227]" />
                  </button>

                  {n.date && (
                    <button
                      onClick={() => onPrintPayoutList(n.date!)}
                      className="p-2 rounded-xl bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 transition shadow-xs"
                      title="طباعة كشف الصرف لهذا الموعد"
                    >
                      <Printer className="w-4 h-4 text-[#0d3b2e]" />
                    </button>
                  )}

                  {!n.read && (
                    <button
                      onClick={() => onMarkRead(n.id)}
                      className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-xs"
                    >
                      تمت الرؤية
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
