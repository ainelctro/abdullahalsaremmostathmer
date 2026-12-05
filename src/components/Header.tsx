import React from 'react';
import {
  Mic,
  Bell,
  PlusCircle,
  Menu,
  Globe,
  Smartphone,
  Download,
  UserCheck,
  ShieldCheck,
  ExternalLink,
  LogOut,
  Bot,
} from 'lucide-react';
import { AppUser, Language } from '../types';
import { DICTIONARY } from '../lib/i18n';
import { ROLE_CONFIGS } from '../lib/permissions';

interface HeaderProps {
  lang: Language;
  onToggleLang: () => void;
  activeView: string;
  unreadCount: number;
  onOpenVoice: () => void;
  onOpenAIAgent?: () => void;
  onOpenNotifications: () => void;
  onQuickDeposit: () => void;
  onToggleMobileMenu: () => void;
  onOpenGooglePlay: () => void;
  companyAr: string;
  companyEn: string;
  website?: string;
  logoSrc: string;
  isInstallable: boolean;
  onInstallApp: () => void;
  currentUser?: AppUser;
  onOpenUserSwitch?: () => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  lang,
  onToggleLang,
  activeView,
  unreadCount,
  onOpenVoice,
  onOpenAIAgent,
  onOpenNotifications,
  onQuickDeposit,
  onToggleMobileMenu,
  onOpenGooglePlay,
  companyAr,
  companyEn,
  website = 'https://abdullahsarem.com',
  logoSrc,
  isInstallable,
  onInstallApp,
  currentUser,
  onOpenUserSwitch,
  onLogout,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;
  const domainLabel = website.replace(/^https?:\/\//i, '').replace(/\/+$/, '') || 'abdullahsarem.com';

  const viewTitles: Record<string, string> = {
    dashboard: t('nav.dashboard'),
    investors: t('nav.investors'),
    teams: lang === 'ar' ? 'الفرق الاستثمارية' : 'Teams',
    deposits: t('nav.deposits'),
    payouts: t('nav.payouts'),
    notifications: t('nav.notifications'),
    reports: t('nav.reports'),
    users: t('nav.users'),
    settings: t('nav.settings'),
    googlePlay: t('nav.googlePlay'),
  };

  const roleConfig = currentUser ? ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.custom : null;

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#e2e7e4] px-2.5 sm:px-6 py-2 sm:py-3 transition-all">
      <div className="flex items-center justify-between gap-1.5 sm:gap-4 max-w-[1440px] mx-auto">
        {/* Left / Start: Mobile menu button + Page title */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0 flex-1">
          <button
            onClick={onToggleMobileMenu}
            className="lg:hidden p-1.5 sm:p-2 rounded-xl text-emerald-950 hover:bg-emerald-50 active:bg-emerald-100 transition shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5 text-[#0d3b2e]" />
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <img
              src={logoSrc}
              alt="Logo"
              className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg shadow-sm border border-[#c9a227]/40 lg:hidden object-contain bg-[#0d3b2e] shrink-0"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-lg font-extrabold text-[#0d3b2e] truncate">
                {viewTitles[activeView] || t('nav.dashboard')}
              </h1>
              <p className="text-[11px] sm:text-xs text-gray-500 truncate hidden sm:block">
                {lang === 'ar' ? companyAr : companyEn}
              </p>
            </div>
          </div>
        </div>

        {/* Right / End: Actions & User Switcher */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* User Profile / Switcher Pill */}
          {currentUser && onOpenUserSwitch && (
            <button
              onClick={onOpenUserSwitch}
              className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1 rounded-xl bg-gray-50 hover:bg-gray-100 border border-gray-200 transition text-right group"
              title="تبديل المستخدم أو تعديل الصلاحيات"
            >
              <div
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-white font-black text-xs shadow-xs shrink-0"
                style={{ backgroundColor: currentUser.avatarColor || '#0d3b2e' }}
              >
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="hidden md:block min-w-0 text-right">
                <div className="text-xs font-extrabold text-gray-900 group-hover:text-[#0d3b2e] truncate max-w-[110px] leading-tight">
                  {currentUser.name}
                </div>
                <div className="text-[10px] text-emerald-800 font-bold truncate leading-tight mt-0.5">
                  {roleConfig?.labelAr.split(' ')[0] || 'مستخدم'}
                </div>
              </div>
            </button>
          )}

          {/* Logout Button */}
          {onLogout && (
            <button
              onClick={onLogout}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 hover:text-red-800 border border-red-200/80 transition text-xs font-bold shrink-0"
              title="تسجيل الخروج وقفل النظام"
            >
              <LogOut className="w-3.5 h-3.5 text-red-600" />
              <span className="hidden md:inline">خروج</span>
            </button>
          )}

          {/* Quick Deposit Button (only if canManageDeposits) */}
          {(!currentUser || currentUser.permissions.canManageDeposits) && (
            <button
              onClick={onQuickDeposit}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 sm:py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-sm border border-[#0d3b2e]"
            >
              <PlusCircle className="w-4 h-4 text-[#c9a227]" />
              <span>{t('action.deposit')}</span>
            </button>
          )}

          {/* Speaking AI Agent Button */}
          {onOpenAIAgent && (
            <button
              onClick={onOpenAIAgent}
              className="flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-black bg-gradient-to-r from-[#c9a227] to-[#dfb73c] text-[#07261d] hover:brightness-105 active:scale-98 transition shadow-xs border border-[#b18b1b]/50 shrink-0 cursor-pointer"
              title={lang === 'ar' ? 'الوكيل الذكي المتكلم' : 'Speaking AI Agent'}
            >
              <Bot className="w-4 h-4 text-[#07261d]" />
              <span className="hidden md:inline">{lang === 'ar' ? 'الوكيل الذكي' : 'AI Agent'}</span>
            </button>
          )}

          {/* Voice Input (only if canAccessVoice) */}
          {(!currentUser || currentUser.permissions.canAccessVoice) && (
            <button
              onClick={onOpenVoice}
              className="relative p-2 rounded-xl text-gray-700 hover:bg-emerald-50 hover:text-[#0d3b2e] border border-transparent hover:border-[#c9a227]/30 transition"
              title={t('voice.title')}
              aria-label="Voice input"
            >
              <Mic className="w-4 h-4 sm:w-5 sm:h-5 text-[#0d3b2e]" />
            </button>
          )}

          {/* Notifications bell */}
          <button
            onClick={onOpenNotifications}
            className="relative p-2 rounded-xl text-gray-700 hover:bg-emerald-50 hover:text-[#0d3b2e] border border-transparent hover:border-[#c9a227]/30 transition"
            title={t('nav.notifications')}
            aria-label="Notifications"
          >
            <Bell className="w-4 h-4 sm:w-5 sm:h-5 text-[#0d3b2e]" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 inset-inline-end-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white shadow-xs animate-pulse">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>

          {/* Language toggle */}
          <button
            onClick={onToggleLang}
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition border border-gray-200"
            title="Switch Language"
          >
            <Globe className="w-3.5 h-3.5 text-gray-500" />
            <span>{lang === 'ar' ? 'EN' : 'عربي'}</span>
          </button>

          {/* Official Domain Link */}
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 border border-emerald-200 transition shrink-0"
            title={`زيارة الموقع الرسمي: ${domainLabel}`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            <span className="font-mono text-[11px] font-bold">{domainLabel}</span>
            <ExternalLink className="w-3 h-3 text-[#c9a227]" />
          </a>
        </div>
      </div>
    </header>
  );
};
