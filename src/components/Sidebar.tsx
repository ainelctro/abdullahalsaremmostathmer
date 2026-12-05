import React from 'react';
import {
  LayoutDashboard,
  Users,
  UsersRound,
  ArrowDownCircle,
  Coins,
  Bell,
  FileSpreadsheet,
  Settings,
  Smartphone,
  Monitor,
  ShieldCheck,
  FileText,
  X,
  Lock,
  UserCheck,
  KeyRound,
  Globe,
  ExternalLink,
  LogOut,
} from 'lucide-react';
import { AppUser, Language, Team } from '../types';
import { DICTIONARY } from '../lib/i18n';
import { ROLE_CONFIGS } from '../lib/permissions';

interface SidebarProps {
  lang: Language;
  activeView: string;
  onNavigate: (view: string) => void;
  investorCount: number;
  unreadNotificationsCount: number;
  companyAr: string;
  companyEn: string;
  taglineAr: string;
  taglineEn: string;
  website?: string;
  logoSrc: string;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  onOpenGooglePlay: () => void;
  onOpenDesktopApp?: () => void;
  currentUser?: AppUser;
  ledTeam?: Team | null;
  onOpenUserSwitch?: () => void;
  onLogout?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  lang,
  activeView,
  onNavigate,
  investorCount,
  unreadNotificationsCount,
  companyAr,
  companyEn,
  taglineAr,
  taglineEn,
  website = 'https://abdullahsarem.com',
  logoSrc,
  isOpenMobile,
  onCloseMobile,
  onOpenPrivacy,
  onOpenTerms,
  onOpenGooglePlay,
  onOpenDesktopApp,
  currentUser,
  ledTeam,
  onOpenUserSwitch,
  onLogout,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;
  const domainLabel = website.replace(/^https?:\/\//i, '').replace(/\/+$/, '') || 'abdullahsarem.com';

  const roleConfig = currentUser ? ROLE_CONFIGS[currentUser.role] || ROLE_CONFIGS.custom : null;

  const navItems = [
    {
      id: 'dashboard',
      label: t('nav.dashboard'),
      icon: LayoutDashboard,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canViewDashboard,
    },
    {
      id: 'investors',
      label: t('nav.investors'),
      icon: Users,
      badge: investorCount,
      allowed: !currentUser || currentUser.permissions.canManageInvestors,
    },
    {
      id: 'teams',
      label: lang === 'ar' ? (ledTeam && !currentUser?.permissions.canManageTeams ? 'فريقي الاستثماري' : 'الفرق الاستثمارية') : 'Teams',
      icon: UsersRound,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canManageTeams || currentUser.role === 'admin' || currentUser.role === 'manager' || !!currentUser.isTeamLeader || !!ledTeam,
    },
    {
      id: 'deposits',
      label: t('nav.deposits'),
      icon: ArrowDownCircle,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canManageDeposits || !!ledTeam?.leaderPermissions.canRegisterTeamDeposits,
    },
    {
      id: 'payouts',
      label: t('nav.payouts'),
      icon: Coins,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canManagePayouts || !!ledTeam?.leaderPermissions.canRequestTeamPayouts,
    },
    {
      id: 'notifications',
      label: t('nav.notifications'),
      icon: Bell,
      badge: unreadNotificationsCount > 0 ? unreadNotificationsCount : null,
      allowed: true,
    },
    {
      id: 'reports',
      label: t('nav.reports'),
      icon: FileSpreadsheet,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canViewReports,
    },
    {
      id: 'users',
      label: t('nav.users'),
      icon: UserCheck,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canManageUsers,
      adminOnly: true,
    },
    {
      id: 'settings',
      label: t('nav.settings'),
      icon: Settings,
      badge: null,
      allowed: !currentUser || currentUser.permissions.canEditSettings,
      adminOnly: true,
    },
  ];

  const handleSelect = (id: string) => {
    onNavigate(id);
    onCloseMobile();
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-black/70 backdrop-blur-xs lg:hidden transition-opacity"
        />
      )}

      {/* Sidebar container */}
      <aside
        className={`flex flex-col bg-gradient-to-b from-[#0d3b2e] to-[#062019] text-[#e8f2ee] transition-all duration-300 ease-in-out lg:translate-x-0 overscroll-contain ${
          isOpenMobile
            ? 'fixed inset-y-0 z-50 w-[84vw] max-w-[300px] h-[100dvh] shadow-2xl flex ' +
              (lang === 'ar' ? 'right-0 translate-x-0' : 'left-0 translate-x-0')
            : 'hidden lg:flex lg:sticky lg:top-0 lg:h-[100dvh] lg:w-64 xl:w-72 lg:shadow-none shrink-0'
        }`}
      >
        {/* Brand Area */}
        <div className="flex items-center justify-between p-4 border-b border-white/10">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-10 h-10 shrink-0 rounded-xl overflow-hidden bg-white/10 border border-[#c9a227]/40 p-1 flex items-center justify-center shadow-md">
              <img src={logoSrc} alt="Alsarem Crest" className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <div className="font-black text-sm text-white leading-tight truncate">
                {lang === 'ar' ? companyAr : companyEn}
              </div>
              <div className="text-[10px] text-[#c9a227] font-semibold leading-tight truncate mt-0.5">
                {lang === 'ar' ? taglineAr : taglineEn}
              </div>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="lg:hidden px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition flex items-center gap-1"
            aria-label="Close menu"
          >
            <X className="w-4 h-4" />
            <span>إغلاق</span>
          </button>
        </div>

        {/* Current User Card in Sidebar */}
        {currentUser && (
          <div className="mx-3 mt-3 p-3 rounded-2xl bg-black/25 border border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0 shadow-md"
                style={{ backgroundColor: currentUser.avatarColor || '#0d3b2e' }}
              >
                {currentUser.name.slice(0, 2)}
              </div>
              <div className="min-w-0">
                <div className="font-bold text-xs text-white truncate">{currentUser.name}</div>
                <div className="text-[10px] text-[#c9a227] font-medium truncate mt-0.5">
                  {roleConfig?.labelAr || 'مستخدم'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {onOpenUserSwitch && (
                <button
                  type="button"
                  onClick={onOpenUserSwitch}
                  className="px-2 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[#c9a227] hover:text-white text-[10px] font-bold transition"
                  title="تبديل المستخدم"
                >
                  تبديل
                </button>
              )}
              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-2 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30 text-red-300 hover:text-white text-[10px] font-bold transition flex items-center gap-0.5"
                  title="تسجيل الخروج وقفل النظام"
                >
                  <LogOut className="w-3 h-3 text-red-400" />
                  <span>خروج</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Investment Rules Highlight Badge */}
        <div className="mx-3 mt-2 px-3 py-1.5 rounded-xl bg-emerald-900/60 border border-[#c9a227]/30 text-[10px] text-emerald-100 flex items-center gap-2">
          <Lock className="w-3 h-3 text-[#c9a227] shrink-0" />
          <span className="truncate">أرباح 40%–45% · صرف شهري · قفل 1 سنة</span>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            const isAllowed = item.allowed;

            return (
              <button
                key={item.id}
                onClick={() => handleSelect(item.id)}
                className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-[#c9a227] text-[#141a17] font-black shadow-md shadow-[#c9a227]/20 scale-[1.01]'
                    : isAllowed
                    ? 'text-white/80 hover:bg-white/8 hover:text-white'
                    : 'text-white/40 hover:bg-white/5 hover:text-white/60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#141a17]' : isAllowed ? 'text-[#c9a227]' : 'text-white/30'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {!isAllowed && (
                    <span title="مقيد بصلاحيات مسؤول التطبيق">
                      <Lock className="w-3.5 h-3.5 text-white/40" />
                    </span>
                  )}
                  {item.badge !== null && item.badge !== undefined && (
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        isActive ? 'bg-black/15 text-[#141a17]' : 'bg-white/15 text-white'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {/* Google Play / APK Dedicated Button */}
          <button
            onClick={() => {
              onOpenGooglePlay();
              onCloseMobile();
            }}
            className="w-full mt-2 flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-emerald-950/70 border border-[#c9a227]/40 text-[#fbf5e2] hover:bg-emerald-900/80 transition"
          >
            <Smartphone className="w-4 h-4 text-[#c9a227] shrink-0" />
            <span>{t('nav.googlePlay')}</span>
          </button>

          {/* Desktop App (Windows / Mac) Dedicated Button */}
          {onOpenDesktopApp && (
            <button
              onClick={() => {
                onOpenDesktopApp();
                onCloseMobile();
              }}
              className="w-full mt-2 flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-black/40 border border-[#c9a227]/40 text-[#fbf5e2] hover:bg-[#c9a227]/20 transition"
            >
              <Monitor className="w-4 h-4 text-[#c9a227] shrink-0" />
              <span>تطبيق سطح المكتب (Desktop)</span>
            </button>
          )}

          {/* Official Domain Link Button */}
          <a
            href={website}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full mt-2 p-2.5 rounded-xl bg-black/30 hover:bg-black/50 border border-[#c9a227]/30 text-white/90 hover:text-white transition flex items-center justify-between text-xs group"
            title={`الموقع الرسمي: ${domainLabel}`}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-emerald-800/80 flex items-center justify-center shrink-0">
                <Globe className="w-3.5 h-3.5 text-[#c9a227]" />
              </div>
              <div className="min-w-0 text-right">
                <div className="text-[10px] text-emerald-300 font-medium leading-none">الموقع الرسمي المعتمد</div>
                <div className="font-mono font-bold text-xs text-[#fbf5e2] group-hover:text-[#c9a227] transition truncate mt-1">
                  {domainLabel}
                </div>
              </div>
            </div>
            <ExternalLink className="w-3.5 h-3.5 text-[#c9a227] shrink-0 group-hover:translate-x-[-2px] transition-transform" />
          </a>
        </nav>

        {/* Footer info: Privacy, Terms, Version */}
        <div className="p-3.5 border-t border-white/10 text-[11px] text-white/60 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <button
              onClick={() => {
                onOpenPrivacy();
                onCloseMobile();
              }}
              className="flex items-center gap-1 hover:text-[#c9a227] transition"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('common.privacy')}</span>
            </button>
            <span className="text-white/20">|</span>
            <button
              onClick={() => {
                onOpenTerms();
                onCloseMobile();
              }}
              className="flex items-center gap-1 hover:text-[#c9a227] transition"
            >
              <FileText className="w-3.5 h-3.5 text-emerald-400" />
              <span>{t('common.terms')}</span>
            </button>
          </div>
          <div className="flex items-center justify-between text-[10px] text-white/40 pt-1">
            <span>إصدار PWA v1.0.0</span>
            <span>نظام الصلاحيات نشط</span>
          </div>
        </div>
      </aside>
    </>
  );
};
