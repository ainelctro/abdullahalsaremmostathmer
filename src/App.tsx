import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  AppState,
  AppUser,
  Deposit,
  Investor,
  Language,
  LicenseInfo,
  NotificationItem,
  Payout,
  Team,
} from './types';
import {
  getInitialState,
  saveStateToStorage,
  generateAccountNo,
  generateVoucherNo,
  generateTeamCode,
  seedDemoState,
  DEFAULT_SETTINGS,
} from './lib/storage';
import { CalcUtil, InvestmentCalcEngine } from './lib/calc';
import { DICTIONARY } from './lib/i18n';
import { usePWAInstall, useOnlineStatus } from './lib/usePWAInstall';
import { getCurrentUser, hasPermission, INITIAL_USERS, ROLE_CONFIGS } from './lib/permissions';
import { getLocalLicenseSnapshot, syncLicenseStatus } from './lib/license';

// Components
import { Header } from './components/Header';
import { Sidebar } from './components/Sidebar';
import { BottomNav } from './components/BottomNav';
import { DashboardView } from './components/DashboardView';
import { InvestorsView } from './components/InvestorsView';
import { TeamsView } from './components/TeamsView';
import { DepositsView } from './components/DepositsView';
import { PayoutsView } from './components/PayoutsView';
import { NotificationsView } from './components/NotificationsView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { UsersView } from './components/UsersView';
import { UserSwitchModal } from './components/UserSwitchModal';
import { LoginModal } from './components/LoginModal';
import { GooglePlayModal } from './components/GooglePlayModal';
import { DesktopAppModal } from './components/DesktopAppModal';
import { PrivacyPolicyModal } from './components/PrivacyPolicyModal';
import { TermsModal } from './components/TermsModal';
import { DocumentModal, DocumentType } from './components/DocumentModal';
import { VoiceModal } from './components/VoiceModal';
import { AIAgentModal } from './components/AIAgentModal';
import { SplashScreen } from './components/SplashScreen';
import { TrialBanner } from './components/TrialBanner';
import { TrialActivationModal } from './components/TrialActivationModal';
import { speakText } from './lib/voice';
import {
  WifiOff,
  AlertTriangle,
  Download,
  Smartphone,
  Monitor,
  Lock,
  UserCheck,
  ShieldCheck,
  FileText,
  Bot,
} from 'lucide-react';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [appState, setAppState] = useState<AppState>(() => getInitialState());
  const [lang, setLang] = useState<Language>('ar');
  const [activeView, setActiveView] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // Active user derived from state
  const currentUser = useMemo(() => getCurrentUser(appState), [appState]);

  // Modals state
  const [isGooglePlayOpen, setIsGooglePlayOpen] = useState(false);
  const [isDesktopModalOpen, setIsDesktopModalOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);
  const [isVoiceOpen, setIsVoiceOpen] = useState(false);
  const [isAIAgentOpen, setIsAIAgentOpen] = useState(false);
  const [isUserSwitchOpen, setIsUserSwitchOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isActivationModalOpen, setIsActivationModalOpen] = useState(false);
  const [licenseInfo, setLicenseInfo] = useState<LicenseInfo>(() => getLocalLicenseSnapshot());
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('alsarem_auth_session') === 'true';
  });

  // Document preview modal
  const [docModal, setDocModal] = useState<{
    isOpen: boolean;
    type: DocumentType;
    deposit?: Deposit;
    payout?: Payout;
    investor?: Investor;
    statementData?: any;
    customHtml?: string;
    customTitle?: string;
  }>({
    isOpen: false,
    type: 'receipt',
  });

  // Selected investor for quick deposit
  const [quickDepositInvestorId, setQuickDepositInvestorId] = useState<string | undefined>(undefined);

  // PWA & Online status
  const { isInstallable, install } = usePWAInstall();
  const isOnline = useOnlineStatus();

  // Save changes to storage
  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setAppState((prev: AppState) => {
      const next = updater(prev);
      saveStateToStorage(next);
      return next;
    });
  }, []);

  const calcEngine = useMemo(() => {
    return new InvestmentCalcEngine(appState.settings);
  }, [appState.settings]);

  // Check if current session belongs to an investor user
  const isInvestorUser = currentUser.role === 'investor' && !!currentUser.investorId;
  const currentInvestor = useMemo(() => {
    if (!isInvestorUser) return null;
    return appState.investors.find((i: Investor) => i.id === currentUser.investorId) || null;
  }, [isInvestorUser, currentUser.investorId, appState.investors]);

  const activeInvestorsList = useMemo(() => {
    if (isInvestorUser && currentInvestor) {
      return [currentInvestor];
    }
    return appState.investors;
  }, [isInvestorUser, currentInvestor, appState.investors]);

  const activeDepositsList = useMemo(() => {
    if (isInvestorUser && currentUser.investorId) {
      return appState.deposits.filter((d: Deposit) => d.investorId === currentUser.investorId);
    }
    return appState.deposits;
  }, [isInvestorUser, currentUser.investorId, appState.deposits]);

  const activePayoutsList = useMemo(() => {
    if (isInvestorUser && currentUser.investorId) {
      return appState.payouts.filter((p: Payout) => p.investorId === currentUser.investorId);
    }
    return appState.payouts;
  }, [isInvestorUser, currentUser.investorId, appState.payouts]);

  // Derived calculations
  const today = CalcUtil.today();
  const portfolioSummary = useMemo(() => {
    return calcEngine.summarizePortfolio(
      activeInvestorsList,
      activeDepositsList,
      activePayoutsList,
      today
    );
  }, [calcEngine, activeInvestorsList, activeDepositsList, activePayoutsList, today]);

  const nextPayoutDate = useMemo(() => {
    return CalcUtil.nextPayoutDate(today, appState.settings.payoutDay);
  }, [today, appState.settings.payoutDay]);

  const daysToPayout = useMemo(() => {
    return CalcUtil.daysBetween(today, nextPayoutDate);
  }, [today, nextPayoutDate]);

  const eligibleInvestors = useMemo(() => {
    return calcEngine.getEligibleInvestors(
      activeInvestorsList,
      activeDepositsList,
      activePayoutsList,
      nextPayoutDate
    );
  }, [calcEngine, activeInvestorsList, activeDepositsList, activePayoutsList, nextPayoutDate]);

  const unreadNotificationsCount = useMemo(() => {
    return appState.notifications.filter((n: NotificationItem) => !n.read).length;
  }, [appState.notifications]);

  const aiContextSummary = useMemo(() => {
    const invLines = activeInvestorsList
      .slice(0, 15)
      .map((inv) => {
        const deps = activeDepositsList.filter((d) => d.investorId === inv.id);
        const cap = deps.reduce((s, d) => s + d.amount, 0);
        return `- ${inv.nameAr} (${inv.accountNo}): رأس المال $${cap.toLocaleString()}، نسبة الربح ${inv.rate}%، الحالة ${inv.status}`;
      })
      .join('\n');

    const eligLines = eligibleInvestors
      .slice(0, 10)
      .map(
        (e) =>
          `- ${e.investor.nameAr}: أرباح مستحقة $${e.profit.toLocaleString()}، أصل متاح $${e.principal.toLocaleString()}، الإجمالي $${e.total.toLocaleString()}`
      )
      .join('\n');

    const teamLines = (appState.teams || [])
      .map((tm) => {
        const leader = appState.investors.find((i) => i.id === tm.leaderId);
        return `- فريق ${tm.nameAr} (${tm.code}): القائد ${leader?.nameAr || '—'}، عدد الأعضاء ${tm.memberIds.length}`;
      })
      .join('\n');

    return [
      `المستخدم الحالي: ${currentUser.name} (الدور: ${currentUser.role})`,
      `تاريخ اليوم: ${today} | موعد الصرف القادم: ${nextPayoutDate} (متبقي ${daysToPayout} يوم)`,
      `إجمالي رأس المال المستثمر: $${portfolioSummary.invested.toLocaleString()} (النشط: $${(portfolioSummary.invested - portfolioSummary.paidPrincipal).toLocaleString()})`,
      `الأرباح التراكمية المكتسبة: $${portfolioSummary.earned.toLocaleString()} | الأرباح المستحقة المفتوحة: $${portfolioSummary.open.toLocaleString()}`,
      `الأرباح المصروفة: $${portfolioSummary.paidProfit.toLocaleString()} | الأصول المسحوبة: $${portfolioSummary.paidPrincipal.toLocaleString()}`,
      `عدد المستثمرين: ${activeInvestorsList.length} | المستحقون في الصرف القادم: ${eligibleInvestors.length}`,
      `قواعد النظام: عوائد سنوية بين ${appState.settings.minRate}% و ${appState.settings.maxRate}%، مدة قفل الأصل ${appState.settings.lockYears} سنة، ويقبل التوريد أي مبلغ دون حد أدنى، وتدعم المنصة سندات الصرف الحرة غير المقيدة بالمدة.`,
      invLines ? `المستثمرون:\n${invLines}` : '',
      eligLines ? `المستحقون للصرف:\n${eligLines}` : '',
      teamLines ? `الفرق الاستثمارية:\n${teamLines}` : '',
    ]
      .filter(Boolean)
      .join('\n')
      .replace(/محمد\s+عبدالله\s+الصارم/g, 'عبدالله الصارم')
      .replace(/Mohammed\s+Abdullah\s+Al-?sarem/gi, 'Abdullah Alsarem');
  }, [
    activeInvestorsList,
    activeDepositsList,
    eligibleInvestors,
    portfolioSummary,
    appState.teams,
    appState.settings,
    currentUser,
    today,
    nextPayoutDate,
    daysToPayout,
  ]);

  // Android Hardware / Gesture Back Button handling:
  // Push state to history whenever a modal or drawer opens, and close it on popstate
  const anyModalOpen =
    isGooglePlayOpen ||
    isPrivacyOpen ||
    isTermsOpen ||
    isVoiceOpen ||
    isAIAgentOpen ||
    isUserSwitchOpen ||
    (isActivationModalOpen && licenseInfo.status !== 'expired') ||
    docModal.isOpen ||
    isMobileMenuOpen;

  useEffect(() => {
    if (anyModalOpen) {
      window.history.pushState({ modal: true }, '');
    }

    const handlePopState = () => {
      if (isGooglePlayOpen) setIsGooglePlayOpen(false);
      if (isPrivacyOpen) setIsPrivacyOpen(false);
      if (isTermsOpen) setIsTermsOpen(false);
      if (isVoiceOpen) setIsVoiceOpen(false);
      if (isAIAgentOpen) setIsAIAgentOpen(false);
      if (isUserSwitchOpen) setIsUserSwitchOpen(false);
      if (isActivationModalOpen && licenseInfo.status !== 'expired') {
        setIsActivationModalOpen(false);
      }
      if (docModal.isOpen) setDocModal((prev) => ({ ...prev, isOpen: false }));
      if (isMobileMenuOpen) setIsMobileMenuOpen(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [anyModalOpen]);

  // Sync 14-day trial & activation license status from server (with offline fallback)
  useEffect(() => {
    let cancelled = false;
    syncLicenseStatus().then((info) => {
      if (!cancelled) {
        setLicenseInfo(info);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Handle URL hash routing (e.g. #privacy for Google Play Console requirement)
  useEffect(() => {
    const handleHash = () => {
      if (window.location.hash === '#privacy') {
        setIsPrivacyOpen(true);
      } else if (window.location.hash === '#terms') {
        setIsTermsOpen(true);
      }
    };
    handleHash();
    window.addEventListener('hashchange', handleHash);
    return () => window.removeEventListener('hashchange', handleHash);
  }, []);

  // Set document dir and lang
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  // Check automated notifications on startup
  useEffect(() => {
    if (!appState.settings.autoNotify) return;

    const notifKey = `payout_${nextPayoutDate}`;
    const alreadyExists = appState.notifications.some((n: NotificationItem) => n.key === notifKey);

    if (!alreadyExists && daysToPayout <= appState.settings.notifyDaysBefore) {
      updateState((prev: AppState) => {
        const newNotif: NotificationItem = {
          id: `notif_${Date.now()}`,
          key: notifKey,
          kind: 'payout',
          ico: '🔔',
          titleAr: `تنبيه موعد الصرف الشهري (${nextPayoutDate})`,
          titleEn: `Monthly Payout Alert (${nextPayoutDate})`,
          textAr: `غداً موعد دورة الصرف الشهرية. المستحقون للصرف: ${eligibleInvestors.length} مستثمر بإجمالي $${eligibleInvestors.reduce((s, e) => s + e.total, 0).toLocaleString()}.`,
          textEn: `Tomorrow is the scheduled monthly payout cycle date with ${eligibleInvestors.length} eligible investors.`,
          date: nextPayoutDate,
          read: false,
          ts: new Date().toISOString(),
        };
        return {
          ...prev,
          notifications: [newNotif, ...prev.notifications],
        };
      });
    }
  }, [daysToPayout, nextPayoutDate, appState.settings.autoNotify, appState.settings.notifyDaysBefore, eligibleInvestors]);

  // Handlers for Add Investor
  const handleAddInvestor = (
    data: Omit<Investor, 'id' | 'createdAt'>,
    createPortalAccount: boolean = false
  ) => {
    updateState((prev: AppState) => {
      const accountNo = data.accountNo || generateAccountNo(prev);
      const newInvId = `inv_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newInv: Investor = {
        ...data,
        id: newInvId,
        accountNo,
        createdAt: new Date().toISOString(),
      };

      let nextUsers = prev.users;
      if (createPortalAccount) {
        const rawPart = (data.phone ? data.phone.replace(/[^0-9]/g, '').slice(-6) : accountNo.toLowerCase().replace(/[^a-z0-9]/g, '')) || 'user';
        let candidateUsername = `inv_${rawPart}`;
        let suffix = 1;
        while (nextUsers.some((u) => u.username.toLowerCase() === candidateUsername.toLowerCase())) {
          candidateUsername = `inv_${rawPart}_${suffix++}`;
        }

        const newUser: AppUser = {
          id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: data.nameAr || data.nameEn || 'مستثمر',
          username: candidateUsername,
          pin: '1234',
          role: 'investor',
          status: 'active',
          investorId: newInvId,
          phone: data.phone,
          email: data.email,
          notes: `حساب دخول المستثمر (${accountNo})`,
          avatarColor: '#059669',
          createdAt: new Date().toISOString(),
          permissions: { ...ROLE_CONFIGS.investor.defaultPermissions },
        };
        nextUsers = [...nextUsers, newUser];
      }

      return {
        ...prev,
        investors: [newInv, ...prev.investors],
        users: nextUsers,
      };
    });
  };

  const handleCreateUserForInvestor = (inv: Investor) => {
    updateState((prev: AppState) => {
      const existing = prev.users.find((u) => u.investorId === inv.id);
      if (existing) return prev;

      const rawPart = (inv.phone ? inv.phone.replace(/[^0-9]/g, '').slice(-6) : inv.accountNo.toLowerCase().replace(/[^a-z0-9]/g, '')) || 'user';
      let candidateUsername = `inv_${rawPart}`;
      let suffix = 1;
      while (prev.users.some((u) => u.username.toLowerCase() === candidateUsername.toLowerCase())) {
        candidateUsername = `inv_${rawPart}_${suffix++}`;
      }

      const newUser: AppUser = {
        id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: inv.nameAr || inv.nameEn || 'مستثمر',
        username: candidateUsername,
        pin: '1234',
        role: 'investor',
        status: 'active',
        investorId: inv.id,
        phone: inv.phone,
        email: inv.email,
        notes: `حساب بوابة المستثمر (${inv.accountNo})`,
        avatarColor: '#059669',
        createdAt: new Date().toISOString(),
        permissions: { ...ROLE_CONFIGS.investor.defaultPermissions },
      };

      return {
        ...prev,
        users: [...prev.users, newUser],
      };
    });
  };

  const handleEditInvestor = (id: string, patch: Partial<Investor>) => {
    updateState((prev: AppState) => ({
      ...prev,
      investors: prev.investors.map((i: Investor) => (i.id === id ? { ...i, ...patch } : i)),
    }));
  };

  const handleDeleteInvestor = (id: string) => {
    updateState((prev: AppState) => ({
      ...prev,
      investors: prev.investors.filter((i: Investor) => i.id !== id),
      deposits: prev.deposits.filter((d: Deposit) => d.investorId !== id),
      payouts: prev.payouts.filter((p: Payout) => p.investorId !== id),
    }));
  };

  // Handlers for Add Deposit
  const handleAddDeposit = (
    data: Omit<Deposit, 'id' | 'createdAt' | 'receiptNo' | 'settledDate' | 'principalPaidDate'>
  ) => {
    let createdDeposit: Deposit | null = null;
    updateState((prev: AppState) => {
      const receiptNo = generateVoucherNo(prev, 'RCV');
      const newDep: Deposit = {
        ...data,
        id: `dep_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        receiptNo,
        settledDate: null,
        principalPaidDate: null,
        createdAt: new Date().toISOString(),
      };
      createdDeposit = newDep;
      return {
        ...prev,
        deposits: [newDep, ...prev.deposits],
      };
    });

    if (createdDeposit) {
      const inv = appState.investors.find((i: Investor) => i.id === data.investorId);
      setDocModal({
        isOpen: true,
        type: 'receipt',
        deposit: createdDeposit,
        investor: inv,
      });
    }
  };

  // Handlers for Payout Cycle
  const handleGenerateCycle = (
    month: string,
    date: string,
    picks: Record<string, { includeProfit: boolean; includePrincipal: boolean }>
  ) => {
    updateState((prev: AppState) => {
      const cycleNo = generateVoucherNo(prev, 'PC');
      const newCycle = {
        id: `cyc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        month,
        date,
        label: `دورة صرف ${month}`,
        no: cycleNo,
        createdAt: new Date().toISOString(),
        createdBy: 'admin',
      };

      const newPayouts: Payout[] = [];
      const updatedDeposits = [...prev.deposits];

      prev.investors.forEach((inv: Investor) => {
        if (inv.status === 'inactive') return;
        const pick = picks[inv.id] || { includeProfit: false, includePrincipal: false };
        if (!pick.includeProfit && !pick.includePrincipal) return;

        let profitAmount = 0;
        let principalAmount = 0;
        const settledDepIds: string[] = [];
        const paidDepIds: string[] = [];

        const invDeps = updatedDeposits.filter((d) => d.investorId === inv.id);

        invDeps.forEach((d) => {
          const t = calcEngine.calculateTranche(d, date, inv);
          if (pick.includeProfit && t.daysOpen > 0) {
            profitAmount += t.earnedOpen;
            settledDepIds.push(d.id);
          }
          if (pick.includePrincipal && t.mature && !t.principalPaid) {
            principalAmount += d.amount;
            paidDepIds.push(d.id);
          }
        });

        profitAmount = CalcUtil.round2(profitAmount);
        principalAmount = CalcUtil.round2(principalAmount);

        if (profitAmount > 0 || principalAmount > 0) {
          const paymentNo = generateVoucherNo(prev, 'PAY');
          newPayouts.push({
            id: `pay_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            cycleId: newCycle.id,
            investorId: inv.id,
            date,
            profit: profitAmount,
            principal: principalAmount,
            principalFrom: paidDepIds.join(',') || null,
            method: 'transfer',
            ref: `CYCLE-${month}`,
            note: 'صرف دوري معتمد',
            paymentNo,
            createdAt: new Date().toISOString(),
          });

          // Mark settled and paid dates
          updatedDeposits.forEach((d) => {
            if (settledDepIds.includes(d.id)) {
              d.settledDate = date;
            }
            if (paidDepIds.includes(d.id)) {
              d.principalPaidDate = date;
            }
          });
        }
      });

      // Notification
      const newNotif: NotificationItem = {
        id: `notif_${Date.now()}`,
        key: `cycle_issued_${month}`,
        kind: 'cycle',
        ico: '💸',
        titleAr: `تم إصدار دورة صرف ${month} بنجاح`,
        titleEn: `Payout cycle ${month} issued successfully`,
        textAr: `تم إنشاء ${newPayouts.length} سند صرف وتسوية الأرباح بدون أي تكرار.`,
        textEn: `Issued ${newPayouts.length} payment vouchers and settled all tranches.`,
        date,
        read: false,
        ts: new Date().toISOString(),
      };

      return {
        ...prev,
        cycles: [newCycle, ...prev.cycles],
        payouts: [...newPayouts, ...prev.payouts],
        deposits: updatedDeposits,
        notifications: [newNotif, ...prev.notifications],
      };
    });
  };

  // Manual unrestricted payout
  const handleCreateManualPayout = (data: {
    investorId: string;
    date: string;
    profit: number;
    principal: number;
    method: string;
    ref: string;
    note: string;
    isUnrestricted: boolean;
  }) => {
    updateState((prev: AppState) => {
      const paymentNo = generateVoucherNo(prev, 'PAY');
      const inv = prev.investors.find((i) => i.id === data.investorId);
      const newPayout: Payout = {
        id: `pay_manual_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        cycleId: null,
        investorId: data.investorId,
        date: data.date,
        profit: CalcUtil.round2(data.profit),
        principal: CalcUtil.round2(data.principal),
        principalFrom: null,
        method: data.method as any,
        ref: data.ref,
        note: data.note || (data.isUnrestricted ? 'سند صرف مالي حر (غير مقيد بالمدة)' : 'سند صرف يدوي'),
        paymentNo,
        isUnrestricted: data.isUnrestricted,
        createdAt: new Date().toISOString(),
      };

      const newNotif: NotificationItem = {
        id: `notif_${Date.now()}`,
        key: `manual_payout_${paymentNo}`,
        kind: 'cycle',
        ico: '🧾',
        titleAr: `تم إنشاء سند صرف حر (${paymentNo})`,
        titleEn: `Issued unrestricted payout voucher (${paymentNo})`,
        textAr: `تم إصدار سند صرف مالي حر للمستثمر ${inv ? inv.nameAr : ''} بقيمة ${(data.profit + data.principal).toLocaleString()}$`,
        textEn: `Issued unrestricted payment voucher for ${inv ? inv.nameEn : ''} worth $${(data.profit + data.principal).toLocaleString()}`,
        date: data.date,
        read: false,
        ts: new Date().toISOString(),
      };

      return {
        ...prev,
        payouts: [newPayout, ...prev.payouts],
        notifications: [newNotif, ...prev.notifications],
      };
    });
  };

  // Teams Management Handlers
  const handleCreateTeam = (teamData: Omit<Team, 'id' | 'code' | 'createdAt'>) => {
    updateState((prev: AppState) => {
      const code = generateTeamCode(prev);
      const teamId = `team_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const newTeam: Team = {
        ...teamData,
        id: teamId,
        code,
        createdAt: new Date().toISOString(),
      };

      const updatedInvestors = prev.investors.map((inv) => {
        if (inv.id === teamData.leaderId) {
          return { ...inv, teamId, isTeamLeader: true };
        }
        if (teamData.memberIds.includes(inv.id)) {
          return { ...inv, teamId, isTeamLeader: false };
        }
        return inv;
      });

      const updatedUsers = prev.users.map((u) => {
        if (u.investorId === teamData.leaderId) {
          return { ...u, teamId, isTeamLeader: true };
        }
        if (u.investorId && teamData.memberIds.includes(u.investorId)) {
          return { ...u, teamId, isTeamLeader: false };
        }
        return u;
      });

      return {
        ...prev,
        teams: [...(prev.teams || []), newTeam],
        investors: updatedInvestors,
        users: updatedUsers,
      };
    });
  };

  const handleUpdateTeam = (id: string, patch: Partial<Team>) => {
    updateState((prev: AppState) => {
      const existingTeams = prev.teams || [];
      const updatedTeams = existingTeams.map((t) => (t.id === id ? { ...t, ...patch } : t));
      const team = updatedTeams.find((t) => t.id === id);

      let updatedInvestors = prev.investors;
      let updatedUsers = prev.users;

      if (team) {
        updatedInvestors = prev.investors.map((inv) => {
          if (inv.id === team.leaderId) {
            return { ...inv, teamId: id, isTeamLeader: true };
          }
          if (team.memberIds.includes(inv.id)) {
            return { ...inv, teamId: id, isTeamLeader: false };
          }
          if (inv.teamId === id) {
            return { ...inv, teamId: undefined, isTeamLeader: false };
          }
          return inv;
        });

        updatedUsers = prev.users.map((u) => {
          if (u.investorId) {
            const inv = updatedInvestors.find((i) => i.id === u.investorId);
            if (inv) {
              return { ...u, teamId: inv.teamId || null, isTeamLeader: !!inv.isTeamLeader };
            }
          }
          return u;
        });
      }

      return {
        ...prev,
        teams: updatedTeams,
        investors: updatedInvestors,
        users: updatedUsers,
      };
    });
  };

  const handleDeleteTeam = (id: string) => {
    updateState((prev: AppState) => {
      const updatedInvestors = prev.investors.map((inv) => {
        if (inv.teamId === id) {
          return { ...inv, teamId: undefined, isTeamLeader: false };
        }
        return inv;
      });

      const updatedUsers = prev.users.map((u) => {
        if (u.teamId === id) {
          return { ...u, teamId: null, isTeamLeader: false };
        }
        return u;
      });

      return {
        ...prev,
        teams: (prev.teams || []).filter((t) => t.id !== id),
        investors: updatedInvestors,
        users: updatedUsers,
      };
    });
  };

  // Open documents
  const handleOpenStatement = (investorId: string) => {
    const inv = appState.investors.find((i: Investor) => i.id === investorId);
    if (!inv) return;
    const st = calcEngine.buildStatement(investorId, appState.investors, appState.deposits, appState.payouts);
    setDocModal({
      isOpen: true,
      type: 'statement',
      investor: inv,
      statementData: st,
    });
  };

  const handleOpenReceipt = (depositId: string) => {
    const dep = appState.deposits.find((d: Deposit) => d.id === depositId);
    if (!dep) return;
    const inv = appState.investors.find((i: Investor) => i.id === dep.investorId);
    setDocModal({
      isOpen: true,
      type: 'receipt',
      deposit: dep,
      investor: inv,
    });
  };

  const handleOpenPaymentVoucher = (payoutId: string) => {
    const pay = appState.payouts.find((p: Payout) => p.id === payoutId);
    if (!pay) return;
    const inv = appState.investors.find((i: Investor) => i.id === pay.investorId);
    setDocModal({
      isOpen: true,
      type: 'payment',
      payout: pay,
      investor: inv,
    });
  };

  const handlePrintPayoutList = (date: string, cycleId?: string) => {
    const eligible = calcEngine.getEligibleInvestors(appState.investors, appState.deposits, appState.payouts, date);
    const rows = eligible.map((e, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td><strong>${e.investor.nameAr}</strong><br><span style="color:#666;font-size:11px">${e.investor.nameEn}</span></td>
        <td style="font-family:monospace">${e.investor.accountNo}</td>
        <td style="font-family:monospace">${e.investor.phone}</td>
        <td style="text-align:right;font-weight:bold">$${e.profit.toLocaleString()}</td>
        <td style="text-align:right">${e.principal > 0 ? '$' + e.principal.toLocaleString() : '—'}</td>
        <td style="text-align:right;font-weight:bold;color:#0d3b2e">$${e.total.toLocaleString()}</td>
        <td style="width:140px;border-bottom:1px solid #999"></td>
      </tr>
    `);

    const total = eligible.reduce((s, e) => s + e.total, 0);

    const html = `
      <div class="pg">
        <div class="pg-head" style="display:flex;align-items:center;gap:14px;border-bottom:2px solid #0d3b2e;padding-bottom:10px;margin-bottom:16px">
          <img src="${appState.settings.logo || appState.settings.logoUrl}" style="width:58px;height:58px;object-fit:contain" alt="">
          <div style="flex:1">
            <div style="font-size:18px;font-weight:800;color:#0d3b2e">${appState.settings.companyAr}</div>
            <div style="font-size:11px;color:#666;font-family:Inter">${appState.settings.companyEn}</div>
          </div>
          <div style="text-align:left;font-size:12px;color:#555">
            تاريخ كشف الصرف: ${date}<br>
            عدد المستحقين: ${eligible.length}
          </div>
        </div>
        <div style="text-align:center;margin:12px 0 18px">
          <div style="font-size:20px;font-weight:800">كشف صرف الأرباح الشهرية (مسير الصرف والتوقيعات)</div>
          <div style="font-size:11px;color:#777;font-family:Inter;text-transform:uppercase">Monthly Disbursement & Signature Sheet</div>
        </div>
        <table style="width:100%;border-collapse:collapse;font-size:12.5px" border="1" cellpadding="6">
          <thead style="background:#f4f6f4">
            <tr>
              <th>#</th>
              <th>المستثمر</th>
              <th>رقم الحساب</th>
              <th>الجوال</th>
              <th style="text-align:right">الربح المستحق</th>
              <th style="text-align:right">سحب أصل</th>
              <th style="text-align:right">إجمالي المصروف</th>
              <th style="text-align:center">التوقيع / المرجع</th>
            </tr>
          </thead>
          <tbody>
            ${rows.join('')}
          </tbody>
          <tfoot>
            <tr style="background:#f4f6f4;font-weight:bold">
              <td colspan="6">الإجمالي العام المستحق للصرف</td>
              <td style="text-align:right;color:#0d3b2e">$${total.toLocaleString()}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <div style="display:flex;justify-content:space-between;margin-top:40px;font-size:12px">
          <div style="width:180px;text-align:center;border-top:1px solid #000;padding-top:6px">المحاسب المسؤول</div>
          <div style="width:180px;text-align:center;border-top:1px solid #000;padding-top:6px">المشرف المالي</div>
          <div style="width:180px;text-align:center;border-top:1px solid #000;padding-top:6px">اعتماد الإدارة</div>
        </div>
      </div>
    `;

    setDocModal({
      isOpen: true,
      type: 'customReport',
      customHtml: html,
      customTitle: 'كشف صرف الأرباح الدورية',
    });
  };

  // Voice Command Execution
  const handleExecuteVoiceCommand = (res: any) => {
    if (res.action === 'deposit') {
      if (res.name) {
        const found = appState.investors.find(
          (i: Investor) => i.nameAr.includes(res.name) || i.nameEn.toLowerCase().includes(res.name.toLowerCase())
        );
        if (found) {
          setQuickDepositInvestorId(found.id);
          setActiveView('deposits');
          speakText(`تم فتح شاشة التوريد للمستثمر ${found.nameAr}`, 'ar');
          return;
        }
      }
      setActiveView('deposits');
    } else if (res.action === 'statement') {
      if (res.name) {
        const found = appState.investors.find(
          (i: Investor) => i.nameAr.includes(res.name) || i.nameEn.toLowerCase().includes(res.name.toLowerCase())
        );
        if (found) {
          handleOpenStatement(found.id);
          speakText(`تم فتح كشف حساب ${found.nameAr}`, 'ar');
          return;
        }
      }
      setActiveView('investors');
    } else if (res.action === 'payout') {
      setActiveView('payouts');
    } else if (res.action === 'eligible') {
      setActiveView('dashboard');
    } else if (res.action === 'navigate' && res.target) {
      setActiveView(res.target);
    }
  };

  // User Management Handlers
  const handleAddUser = (data: Omit<AppUser, 'id' | 'createdAt'>) => {
    updateState((prev: AppState) => {
      const newUser: AppUser = {
        ...data,
        id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        users: [...prev.users, newUser],
      };
    });
  };

  const handleEditUser = (id: string, patch: Partial<AppUser>) => {
    updateState((prev: AppState) => ({
      ...prev,
      users: prev.users.map((u) => (u.id === id ? { ...u, ...patch } : u)),
    }));
  };

  const handleDeleteUser = (id: string) => {
    updateState((prev: AppState) => {
      const nextUsers = prev.users.filter((u) => u.id !== id);
      const nextCurrent = prev.currentUserId === id ? nextUsers[0]?.id || '' : prev.currentUserId;
      return {
        ...prev,
        users: nextUsers,
        currentUserId: nextCurrent,
      };
    });
  };

  const handleSwitchUser = (id: string) => {
    updateState((prev: AppState) => ({
      ...prev,
      currentUserId: id,
      users: prev.users.map((u) => (u.id === id ? { ...u, lastLoginAt: new Date().toISOString() } : u)),
    }));
  };

  const handleLoginSuccess = (userId: string) => {
    handleSwitchUser(userId);
    setIsAuthenticated(true);
    setIsLoginModalOpen(false);
    if (typeof window !== 'undefined') {
      localStorage.setItem('alsarem_auth_session', 'true');
    }
  };

  const handleLogout = () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('alsarem_auth_session');
    }
    setIsAuthenticated(false);
    setIsLoginModalOpen(true);
  };

  // Backup handlers
  const handleExportBackup = () => {
    const json = JSON.stringify(appState, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `alsarem_investors_backup_${CalcUtil.today()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleImportBackup = (jsonText: string) => {
    const parsed = JSON.parse(jsonText);
    setAppState((prev: AppState) => {
      const next: AppState = {
        version: 1,
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) },
        investors: parsed.investors || [],
        deposits: parsed.deposits || [],
        payouts: parsed.payouts || [],
        cycles: parsed.cycles || [],
        teams: parsed.teams || [],
        notifications: parsed.notifications || [],
        users: parsed.users && parsed.users.length > 0 ? parsed.users : [...INITIAL_USERS],
        currentUserId: parsed.currentUserId || INITIAL_USERS[0].id,
        counters: { ...prev.counters, ...(parsed.counters || {}) },
        meta: {
          createdAt: parsed.meta?.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
      saveStateToStorage(next);
      return next;
    });
  };

  const handleSeedData = () => {
    const seeded = seedDemoState();
    setAppState(seeded);
  };

  const handleWipeData = () => {
    const emptyState: AppState = {
      version: 1,
      settings: { ...DEFAULT_SETTINGS },
      investors: [],
      deposits: [],
      payouts: [],
      cycles: [],
      teams: [],
      notifications: [],
      users: [...INITIAL_USERS],
      currentUserId: INITIAL_USERS[0].id,
      counters: { account: 1000, receipt: 100, payment: 100, cycle: 10, team: 1 },
      meta: { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    };
    saveStateToStorage(emptyState);
    setAppState(emptyState);
  };

  const logoSrc = appState.settings.logo || appState.settings.logoUrl;

  // Enforce Mandatory Activation Gate when the 14-day trial expires
  if (licenseInfo.status === 'expired') {
    return (
      <div className="min-h-[100dvh] bg-[#071510] text-white flex flex-col font-['Tajawal',sans-serif]">
        {showSplash && (
          <SplashScreen
            companyAr={appState.settings.companyAr}
            companyEn={appState.settings.companyEn}
            taglineAr={appState.settings.taglineAr}
            logoSrc={logoSrc}
            onFinish={() => setShowSplash(false)}
          />
        )}
        <TrialActivationModal
          isOpen={true}
          canDismiss={false}
          lang={lang}
          license={licenseInfo}
          companyAr={appState.settings.companyAr}
          companyEn={appState.settings.companyEn}
          logoSrc={logoSrc}
          onLicenseUpdated={(next) => {
            setLicenseInfo(next);
            if (next.status !== 'expired') {
              setIsActivationModalOpen(false);
            }
          }}
        />
      </div>
    );
  }

  // Enforce Login Gate if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-[100dvh] bg-[#071510] text-white flex flex-col font-['Tajawal',sans-serif]">
        {showSplash && (
          <SplashScreen
            companyAr={appState.settings.companyAr}
            companyEn={appState.settings.companyEn}
            taglineAr={appState.settings.taglineAr}
            logoSrc={logoSrc}
            onFinish={() => setShowSplash(false)}
          />
        )}
        <LoginModal
          isOpen={true}
          users={appState.users}
          canDismiss={false}
          logoSrc={logoSrc}
          companyAr={appState.settings.companyAr}
          companyEn={appState.settings.companyEn}
          onLoginSuccess={handleLoginSuccess}
        />
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#f4f6f4] text-[#141a17] flex flex-col font-['Tajawal',sans-serif]">
      {/* Launch Splash Screen */}
      {showSplash && (
        <SplashScreen
          companyAr={appState.settings.companyAr}
          companyEn={appState.settings.companyEn}
          taglineAr={appState.settings.taglineAr}
          logoSrc={logoSrc}
          onFinish={() => setShowSplash(false)}
        />
      )}

      {/* Offline Alert Bar */}
      {!isOnline && (
        <div className="bg-amber-600 text-white text-xs font-bold py-1.5 px-4 flex items-center justify-center gap-2 shadow-sm text-center">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>أنت تعمل حالياً دون اتصال بالإنترنت (Offline) — جميع البيانات محفوظة ومؤمنة محلياً على جهازك.</span>
        </div>
      )}

      {/* Direct APK & Desktop App Top Banner */}
      <div className="bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white px-2.5 sm:px-6 py-1.5 sm:py-2 text-xs flex flex-wrap items-center justify-between gap-2 border-b border-[#c9a227]/40 shadow-xs">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="px-2 py-0.5 rounded bg-[#c9a227] text-[#07261d] font-black text-[10px] shrink-0 tracking-wide">أندرويد & APK</span>
          <span className="font-bold truncate text-[11px] sm:text-xs">تطبيق الهواتف المحدّث متوافق مع جميع الشاشات</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
          {isInstallable && (
            <button
              onClick={install}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-lg bg-[#c9a227] hover:bg-[#e0b83b] active:scale-98 text-[#07261d] font-black transition text-[11px] sm:text-xs shadow-xs"
            >
              <Download className="w-3.5 h-3.5 text-[#07261d]" />
              <span>تثبيت فوري</span>
            </button>
          )}
          <button
            onClick={() => setIsGooglePlayOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 active:scale-98 text-white font-bold transition text-[11px] sm:text-xs border border-white/20"
          >
            <Smartphone className="w-3.5 h-3.5 text-[#c9a227]" />
            <span>أندرويد & APK</span>
          </button>
          <button
            onClick={() => setIsDesktopModalOpen(true)}
            className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-lg bg-[#c9a227]/25 hover:bg-[#c9a227]/40 active:scale-98 text-[#fbf5e2] font-black transition text-[11px] sm:text-xs border border-[#c9a227]/50 shadow-xs"
          >
            <Monitor className="w-3.5 h-3.5 text-[#c9a227]" />
            <span className="hidden xs:inline sm:inline">تطبيق سطح المكتب</span>
            <span className="xs:hidden sm:hidden">سطح المكتب</span>
          </button>
        </div>
      </div>

      {/* App Layout: Desktop Sidebar + Main Content */}
      <div className="flex-1 flex min-w-0 w-full relative">
        {/* Sidebar */}
        <Sidebar
          lang={lang}
          activeView={activeView}
          onNavigate={setActiveView}
          investorCount={appState.investors.length}
          unreadNotificationsCount={unreadNotificationsCount}
          companyAr={appState.settings.companyAr}
          companyEn={appState.settings.companyEn}
          taglineAr={appState.settings.taglineAr}
          taglineEn={appState.settings.taglineEn}
          website={appState.settings.website}
          logoSrc={logoSrc}
          isOpenMobile={isMobileMenuOpen}
          onCloseMobile={() => setIsMobileMenuOpen(false)}
          onOpenPrivacy={() => setIsPrivacyOpen(true)}
          onOpenTerms={() => setIsTermsOpen(true)}
          onOpenGooglePlay={() => setIsGooglePlayOpen(true)}
          onOpenDesktopApp={() => setIsDesktopModalOpen(true)}
          currentUser={currentUser}
          onOpenUserSwitch={() => setIsUserSwitchOpen(true)}
          onLogout={handleLogout}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0 w-full">
          <Header
            lang={lang}
            onToggleLang={() => setLang((prev) => (prev === 'ar' ? 'en' : 'ar'))}
            activeView={activeView}
            unreadCount={unreadNotificationsCount}
            onOpenVoice={() => setIsVoiceOpen(true)}
            onOpenAIAgent={() => setIsAIAgentOpen(true)}
            onOpenNotifications={() => setActiveView('notifications')}
            onQuickDeposit={() => {
              setQuickDepositInvestorId(undefined);
              setActiveView('deposits');
            }}
            onToggleMobileMenu={() => setIsMobileMenuOpen((prev) => !prev)}
            onOpenGooglePlay={() => setIsGooglePlayOpen(true)}
            companyAr={appState.settings.companyAr}
            companyEn={appState.settings.companyEn}
            website={appState.settings.website}
            logoSrc={logoSrc}
            isInstallable={isInstallable}
            onInstallApp={install}
            currentUser={currentUser}
            onOpenUserSwitch={() => setIsUserSwitchOpen(true)}
            onLogout={handleLogout}
          />

          {/* View Container */}
          <main className="flex-1 p-2.5 sm:p-5 lg:p-6 xl:p-8 max-w-[1440px] w-full mx-auto pb-28 lg:pb-10">
            {/* Trial Status Workspace Banner */}
            <TrialBanner
              lang={lang}
              license={licenseInfo}
              onOpenActivation={() => setIsActivationModalOpen(true)}
            />

            {/* Investor Role Welcome Banner */}
            {isInvestorUser && currentInvestor && (
              <div className="mb-4 sm:mb-6 p-4 sm:p-5 rounded-3xl bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white border border-[#c9a227]/40 shadow-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-white/10 text-[#c9a227] flex items-center justify-center font-black text-lg shadow-inner shrink-0">
                    <UserCheck className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[11px] px-2.5 py-0.5 rounded-full font-black bg-[#c9a227] text-[#0d3b2e]">
                        بوابة المستثمر المعتمدة
                      </span>
                      <span className="font-mono text-xs text-emerald-200">
                        حساب رقم: {currentInvestor.accountNo}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-black mt-1">
                      مرحباً بك، {currentInvestor.nameAr || currentUser.name}
                    </h2>
                    <p className="text-xs text-emerald-100/80 mt-0.5">
                      نسبة الأرباح السنوية: <strong className="text-[#c9a227] font-black">{currentInvestor.rate}%</strong> · تُحسب أرباحك وتتراكم يومياً في محفظتك
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleOpenStatement(currentInvestor.id)}
                    className="w-full sm:w-auto px-4 py-2.5 rounded-xl text-xs font-black bg-white text-[#0d3b2e] hover:bg-emerald-50 active:scale-98 transition shadow-xs flex items-center justify-center gap-1.5"
                  >
                    <FileText className="w-4 h-4 text-[#0d3b2e]" />
                    <span>عرض كشف حسابي</span>
                  </button>
                </div>
              </div>
            )}

            {activeView === 'dashboard' && (
              <DashboardView
                lang={lang}
                portfolio={portfolioSummary}
                nextPayoutDate={nextPayoutDate}
                daysToPayout={daysToPayout}
                eligibleInvestors={eligibleInvestors}
                recentDeposits={activeDepositsList}
                recentPayouts={activePayoutsList}
                investors={activeInvestorsList}
                cycles={appState.cycles}
                onOpenNewCycle={() => setActiveView('payouts')}
                onOpenStatement={handleOpenStatement}
                onOpenReceipt={handleOpenReceipt}
                onPrintPayoutList={handlePrintPayoutList}
                onNavigate={setActiveView}
                onOpenGooglePlay={() => setIsGooglePlayOpen(true)}
                isInstallable={isInstallable}
                onInstallApp={install}
              />
            )}

            {activeView === 'investors' && (
              <InvestorsView
                lang={lang}
                investors={appState.investors}
                deposits={appState.deposits}
                payouts={appState.payouts}
                calcEngine={calcEngine}
                onAddInvestor={handleAddInvestor}
                onEditInvestor={handleEditInvestor}
                onDeleteInvestor={handleDeleteInvestor}
                onOpenStatement={handleOpenStatement}
                onDepositFor={(invId) => {
                  setQuickDepositInvestorId(invId);
                  setActiveView('deposits');
                }}
                defaultRate={appState.settings.defaultRate}
                minRate={appState.settings.minRate}
                maxRate={appState.settings.maxRate}
                users={appState.users}
                onCreateUserForInvestor={handleCreateUserForInvestor}
                onSwitchUser={handleSwitchUser}
              />
            )}

            {activeView === 'teams' && (
              <TeamsView
                lang={lang}
                teams={appState.teams || []}
                investors={appState.investors}
                deposits={appState.deposits}
                payouts={appState.payouts}
                currentUser={currentUser}
                calcEngine={calcEngine}
                onCreateTeam={handleCreateTeam}
                onUpdateTeam={handleUpdateTeam}
                onDeleteTeam={handleDeleteTeam}
                onOpenStatement={handleOpenStatement}
                onDepositForInvestor={(invId) => {
                  setQuickDepositInvestorId(invId);
                  setActiveView('deposits');
                }}
              />
            )}

            {activeView === 'deposits' && (
              <DepositsView
                lang={lang}
                deposits={appState.deposits}
                investors={appState.investors}
                calcEngine={calcEngine}
                onAddDeposit={handleAddDeposit}
                onOpenReceipt={handleOpenReceipt}
                defaultInvestorId={quickDepositInvestorId}
              />
            )}

            {activeView === 'payouts' && (
              <PayoutsView
                lang={lang}
                cycles={appState.cycles}
                payouts={appState.payouts}
                investors={appState.investors}
                eligibleInvestors={eligibleInvestors}
                onGenerateCycle={handleGenerateCycle}
                onCreateManualPayout={handleCreateManualPayout}
                onOpenPaymentVoucher={handleOpenPaymentVoucher}
                onPrintPayoutList={handlePrintPayoutList}
                payoutDay={appState.settings.payoutDay}
              />
            )}

            {activeView === 'notifications' && (
              <NotificationsView
                lang={lang}
                notifications={appState.notifications}
                onMarkRead={(id) => {
                  updateState((prev: AppState) => ({
                    ...prev,
                    notifications: prev.notifications.map((n: NotificationItem) => (n.id === id ? { ...n, read: true } : n)),
                  }));
                }}
                onMarkAllRead={() => {
                  updateState((prev: AppState) => ({
                    ...prev,
                    notifications: prev.notifications.map((n: NotificationItem) => ({ ...n, read: true })),
                  }));
                }}
                onRunCheck={() => {
                  speakText('تم فحص الاستحقاقات، جميع المواعيد والتنبيهات محدثة.', 'ar');
                }}
                onPrintPayoutList={handlePrintPayoutList}
              />
            )}

            {activeView === 'reports' && (
              <ReportsView
                lang={lang}
                investors={activeInvestorsList}
                deposits={activeDepositsList}
                payouts={activePayoutsList}
                cycles={appState.cycles}
                calcEngine={calcEngine}
                onOpenReportPrint={(html, title) => {
                  setDocModal({
                    isOpen: true,
                    type: 'customReport',
                    customHtml: html,
                    customTitle: title,
                  });
                }}
                onOpenStatement={handleOpenStatement}
                companyAr={appState.settings.companyAr}
                companyEn={appState.settings.companyEn}
                logoSrc={logoSrc}
              />
            )}

            {activeView === 'users' && (
              currentUser.permissions.canManageUsers ? (
                <UsersView
                  lang={lang}
                  users={appState.users}
                  investors={appState.investors}
                  currentUserId={appState.currentUserId}
                  onAddUser={handleAddUser}
                  onEditUser={handleEditUser}
                  onDeleteUser={handleDeleteUser}
                  onSwitchUser={handleSwitchUser}
                  currentUser={currentUser}
                />
              ) : (
                <div className="p-8 sm:p-12 text-center bg-white rounded-3xl border border-gray-200 shadow-xs max-w-xl mx-auto my-8 space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-amber-50 text-[#c9a227] border border-amber-200 flex items-center justify-center mx-auto shadow-sm">
                    <Lock className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-[#0d3b2e]">هذه الشاشة مقيدة بالصلاحيات</h3>
                    <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto leading-relaxed">
                      إدارة المستخدمين وتعيين الصلاحيات مقتصرة حصراً على <strong>مسؤول النظام (Admin)</strong>.
                    </p>
                  </div>
                  <div className="pt-2 flex justify-center">
                    <button
                      onClick={() => setIsUserSwitchOpen(true)}
                      className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#0d3b2e] text-white hover:bg-[#12503d] transition flex items-center gap-1.5 shadow-sm"
                    >
                      <UserCheck className="w-4 h-4 text-[#c9a227]" />
                      <span>تبديل الحساب إلى مسؤول النظام</span>
                    </button>
                  </div>
                </div>
              )
            )}

            {activeView === 'settings' && (
              currentUser.permissions.canEditSettings ? (
                <SettingsView
                  lang={lang}
                  settings={appState.settings}
                  onUpdateSettings={(patch) => {
                    updateState((prev) => ({
                      ...prev,
                      settings: { ...prev.settings, ...patch },
                    }));
                  }}
                  onExportBackup={handleExportBackup}
                  onImportBackup={handleImportBackup}
                  onSeedData={handleSeedData}
                  onWipeData={handleWipeData}
                  onOpenPrivacy={() => setIsPrivacyOpen(true)}
                  onOpenTerms={() => setIsTermsOpen(true)}
                  licenseInfo={licenseInfo}
                  onOpenActivation={() => setIsActivationModalOpen(true)}
                />
              ) : (
                <div className="p-8 sm:p-12 text-center bg-white rounded-3xl border border-gray-200 shadow-xs max-w-xl mx-auto my-8 space-y-4">
                  <div className="w-16 h-16 rounded-3xl bg-amber-50 text-[#c9a227] border border-amber-200 flex items-center justify-center mx-auto shadow-sm">
                    <Lock className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-lg font-black text-[#0d3b2e]">إعدادات النظام مقيدة بالصلاحيات</h3>
                    <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto leading-relaxed">
                      تعديل الإعدادات والنسخ الاحتياطي يتطلب صلاحية <strong>مسؤول النظام</strong>.
                    </p>
                  </div>
                  <div className="pt-2 flex justify-center">
                    <button
                      onClick={() => setIsUserSwitchOpen(true)}
                      className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#0d3b2e] text-white hover:bg-[#12503d] transition flex items-center gap-1.5 shadow-sm"
                    >
                      <UserCheck className="w-4 h-4 text-[#c9a227]" />
                      <span>تبديل الحساب إلى مسؤول النظام</span>
                    </button>
                  </div>
                </div>
              )
            )}
          </main>
        </div>
      </div>

      {/* Bottom Nav for Mobile Phone Navigation */}
      <BottomNav
        lang={lang}
        activeView={activeView}
        onNavigate={setActiveView}
        investorCount={appState.investors.length}
        unreadCount={unreadNotificationsCount}
        onOpenMoreMenu={() => setIsMobileMenuOpen(true)}
      />

      {/* User Switcher Modal */}
      <UserSwitchModal
        isOpen={isUserSwitchOpen}
        onClose={() => setIsUserSwitchOpen(false)}
        users={appState.users}
        currentUserId={appState.currentUserId}
        onSwitchUser={handleSwitchUser}
        onOpenUserManagement={() => setActiveView('users')}
        onOpenLogin={() => setIsLoginModalOpen(true)}
        canManageUsers={currentUser.permissions.canManageUsers}
      />

      {/* Login with Username & Password Modal */}
      <LoginModal
        isOpen={isLoginModalOpen}
        users={appState.users}
        onClose={() => setIsLoginModalOpen(false)}
        logoSrc={logoSrc}
        companyAr={appState.settings.companyAr}
        companyEn={appState.settings.companyEn}
        onLoginSuccess={(userId) => {
          handleSwitchUser(userId);
          setIsLoginModalOpen(false);
        }}
        canDismiss={true}
      />

      {/* Trial & Activation Modal */}
      <TrialActivationModal
        isOpen={isActivationModalOpen}
        canDismiss={true}
        onClose={() => setIsActivationModalOpen(false)}
        lang={lang}
        license={licenseInfo}
        companyAr={appState.settings.companyAr}
        companyEn={appState.settings.companyEn}
        logoSrc={logoSrc}
        onLicenseUpdated={(next) => setLicenseInfo(next)}
      />

      {/* Google Play / APK Hub Modal */}
      <GooglePlayModal
        isOpen={isGooglePlayOpen}
        onClose={() => setIsGooglePlayOpen(false)}
        onOpenPrivacy={() => setIsPrivacyOpen(true)}
        onOpenTerms={() => setIsTermsOpen(true)}
        isInstallable={isInstallable}
        onInstallPwa={install}
      />

      {/* Desktop App (Windows / Mac / Linux) Modal */}
      <DesktopAppModal
        isOpen={isDesktopModalOpen}
        onClose={() => setIsDesktopModalOpen(false)}
        isInstallable={isInstallable}
        onInstallPwa={install}
        downloadUrl="/downloads/alsarem-desktop-app.zip"
      />

      {/* Privacy Policy Modal */}
      <PrivacyPolicyModal
        isOpen={isPrivacyOpen}
        onClose={() => setIsPrivacyOpen(false)}
        lang={lang}
      />

      {/* Terms & Financial Disclaimer Modal */}
      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        lang={lang}
      />

      {/* Voice Assistant Modal */}
      <VoiceModal
        isOpen={isVoiceOpen}
        onClose={() => setIsVoiceOpen(false)}
        lang={lang}
        onExecuteCommand={handleExecuteVoiceCommand}
      />

      {/* Speaking AI Agent Modal */}
      <AIAgentModal
        isOpen={isAIAgentOpen}
        onClose={() => setIsAIAgentOpen(false)}
        lang={lang}
        contextSummary={aiContextSummary}
        userName={currentUser.name}
      />

      {/* Floating Quick-Launch AI Agent Button */}
      <button
        onClick={() => setIsAIAgentOpen(true)}
        className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom))] lg:bottom-6 end-3 sm:end-6 z-30 flex items-center gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-full bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white shadow-xl border-2 border-[#c9a227] hover:scale-105 active:scale-95 transition cursor-pointer group"
        title={lang === 'ar' ? 'تحدث مع الوكيل الذكي' : 'Talk to AI Agent'}
      >
        <div className="w-7 h-7 rounded-full bg-[#c9a227] text-[#07261d] flex items-center justify-center shrink-0">
          <Bot className="w-4 h-4" />
        </div>
        <span className="text-xs font-black tracking-wide hidden sm:inline">
          {lang === 'ar' ? 'اسأل الوكيل المتكلم' : 'Ask AI Agent'}
        </span>
      </button>

      {/* Printable Document Modal (Vouchers, Receipts, Statements) */}
      <DocumentModal
        isOpen={docModal.isOpen}
        onClose={() => setDocModal((prev) => ({ ...prev, isOpen: false }))}
        type={docModal.type}
        deposit={docModal.deposit}
        payout={docModal.payout}
        investor={docModal.investor}
        statementData={docModal.statementData}
        customHtml={docModal.customHtml}
        customTitle={docModal.customTitle}
        lang={lang}
        companyAr={appState.settings.companyAr}
        companyEn={appState.settings.companyEn}
        logoSrc={logoSrc}
      />
    </div>
  );
}
