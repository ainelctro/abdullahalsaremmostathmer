import {
  AppSettings,
  AppState,
  AppUser,
  Deposit,
  Investor,
  NotificationItem,
  Payout,
  PayoutCycle,
  Team,
} from '../types';
import { CalcUtil, InvestmentCalcEngine } from './calc';
import { INITIAL_USERS } from './permissions';

export const DEFAULT_SETTINGS: AppSettings = {
  companyAr: 'عبدالله الصارم الاستثمارية',
  companyEn: 'Abdullah Alsarem Investment',
  taglineAr: 'نظام حسابات المستثمرين',
  taglineEn: 'Investor Accounts System',
  addressAr: 'المملكة العربية السعودية — الرياض',
  addressEn: 'Kingdom of Saudi Arabia — Riyadh',
  phone: '+966 50 123 4567',
  email: 'info@abdullahsarem.com',
  website: 'https://abdullahsarem.com',
  crn: '1010889922',
  logo: null,
  logoUrl: '/assets/logo.svg',
  defaultRate: 45,
  minRate: 40,
  maxRate: 45,
  payoutDay: 1,
  lockYears: 1,
  currency: 'USD',
  currencyAr: '$',
  dayBasis: 365,
  autoNotify: true,
  notifyDaysBefore: 1,
  browserNotify: false,
};

const STORAGE_KEY = 'alsarem.investors.v1';

export function getInitialState(): AppState {
  const defaultState: AppState = {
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
    counters: {
      account: 1000,
      receipt: 100,
      payment: 100,
      cycle: 10,
      team: 1,
    },
    meta: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };

  if (typeof window === 'undefined') return defaultState;

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      // Seed default demo state on first launch
      return seedDemoState(defaultState);
    }
    const parsed = JSON.parse(raw);
    const loadedInvestors: Investor[] = parsed.investors || [];
    let loadedUsers = parsed.users && parsed.users.length > 0 ? parsed.users : [...INITIAL_USERS];

    // Ensure demo investor accounts are connected to an investor record and admin has alsarem username
    loadedUsers = loadedUsers.map((u: AppUser) => {
      if (u.id === 'user_admin_root') {
        return {
          ...u,
          username: u.username || 'alsarem',
          pin: u.pin && u.pin !== '1234' ? u.pin : 'Alsarem@2026',
        };
      }
      if (u.role === 'investor' && !u.investorId && loadedInvestors.length > 0) {
        const matchingInv = loadedInvestors.find((i) => i.nameAr.includes('فيصل') || (u.phone && i.phone === u.phone)) || loadedInvestors[0];
        return { ...u, investorId: matchingInv.id };
      }
      return u;
    });

    let loadedTeams: Team[] = parsed.teams;
    if (!loadedTeams || loadedTeams.length === 0) {
      if (loadedInvestors.length >= 2) {
        const leader = loadedInvestors[0];
        const member = loadedInvestors[1];
        leader.isTeamLeader = true;
        leader.teamId = 'team_initial_1';
        member.teamId = 'team_initial_1';
        loadedTeams = [
          {
            id: 'team_initial_1',
            code: 'TEAM-01',
            nameAr: 'فريق الصارم الاستثماري الأول',
            nameEn: 'Alsarem Premier Investment Team',
            leaderId: leader.id,
            memberIds: [member.id],
            description: 'فريق استثماري بقيادة أحد المستثمرين مع صلاحيات متقدمة لإدارة المحفظة ومتابعة السندات',
            leaderPermissions: {
              canViewTeamPortfolio: true,
              canViewMemberStatements: true,
              canRequestTeamPayouts: true,
              canRegisterTeamDeposits: true,
              canExportTeamReports: true,
            },
            createdAt: new Date().toISOString(),
          },
        ];
      } else {
        loadedTeams = [];
      }
    }

    const mergedSettings = {
      ...defaultState.settings,
      ...(parsed.settings || {}),
      currency: 'USD' as const,
      currencyAr: '$',
    };
    if (!mergedSettings.website || mergedSettings.website === 'https://abdullahalsarem.net') {
      mergedSettings.website = 'https://abdullahsarem.com';
    }
    if (!mergedSettings.email || mergedSettings.email === 'info@abdullahalsarem.net') {
      mergedSettings.email = 'info@abdullahsarem.com';
    }

    return {
      version: 1,
      settings: mergedSettings,
      investors: loadedInvestors,
      deposits: parsed.deposits || [],
      payouts: parsed.payouts || [],
      cycles: parsed.cycles || [],
      teams: loadedTeams,
      notifications: parsed.notifications || [],
      users: loadedUsers,
      currentUserId: parsed.currentUserId || INITIAL_USERS[0].id,
      counters: { ...defaultState.counters, ...(parsed.counters || {}) },
      meta: { ...defaultState.meta, ...(parsed.meta || {}) },
    };
  } catch (e) {
    console.error('Failed to load state from localStorage:', e);
    return defaultState;
  }
}

export function saveStateToStorage(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    state.meta.updatedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error('Failed to save state to localStorage:', e);
  }
}

export function seedDemoState(baseState: AppState = getInitialState()): AppState {
  const today = CalcUtil.today();
  const year = new Date().getFullYear();

  const samples = [
    {
      nameAr: 'محمد عبدالله الصارم',
      nameEn: 'Mohammed Abdullah Alsarem',
      phone: '0551000101',
      idNo: '1098765432',
      email: 'm.alsarem@example.com',
      amount: 250000,
      monthsAgo: 14,
      rate: 45,
    },
    {
      nameAr: 'سعد محمد القحطاني',
      nameEn: 'Saad Mohammed Alqahtani',
      phone: '0551000102',
      idNo: '1087654321',
      email: 'saad.q@example.com',
      amount: 500000,
      monthsAgo: 11,
      rate: 45,
    },
    {
      nameAr: 'عبدالعزيز ناصر الدوسري',
      nameEn: 'Abdulaziz Nasser Aldosari',
      phone: '0551000103',
      idNo: '1076543210',
      email: 'a.dosari@example.com',
      amount: 120000,
      monthsAgo: 9,
      rate: 42,
    },
    {
      nameAr: 'فيصل إبراهيم العتيبي',
      nameEn: 'Faisal Ibrahim Alotaibi',
      phone: '0551000104',
      idNo: '1065432109',
      email: 'f.otaibi@example.com',
      amount: 75000,
      monthsAgo: 6,
      rate: 40,
    },
    {
      nameAr: 'خالد بن عمر الشمري',
      nameEn: 'Khalid Bin Omar Alshammari',
      phone: '0551000105',
      idNo: '1054321098',
      email: 'kh.sham@example.com',
      amount: 300000,
      monthsAgo: 20,
      rate: 45,
    },
    {
      nameAr: 'منى صالح الحربي',
      nameEn: 'Mona Saleh Alharbi',
      phone: '0551000106',
      idNo: '1043210987',
      email: 'mona.h@example.com',
      amount: 60000,
      monthsAgo: 3,
      rate: 45,
    },
  ];

  const investors: Investor[] = [];
  const deposits: Deposit[] = [];
  let accCount = 1000;
  let rcvCount = 100;

  samples.forEach((s) => {
    accCount++;
    const invId = `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    const joinDate = CalcUtil.addMonths(today, -s.monthsAgo);

    investors.push({
      id: invId,
      accountNo: `AS-${accCount}`,
      nameAr: s.nameAr,
      nameEn: s.nameEn,
      phone: s.phone,
      email: s.email,
      idNo: s.idNo,
      address: 'المملكة العربية السعودية',
      rate: s.rate,
      joinDate,
      status: 'active',
      notes: 'عميل مستثمر ذو أولوية',
      createdAt: new Date().toISOString(),
    });

    rcvCount++;
    deposits.push({
      id: `dep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
      investorId: invId,
      date: joinDate,
      amount: s.amount,
      rate: s.rate,
      method: 'transfer',
      ref: `TRX-${200000 + Math.floor(Math.random() * 700000)}`,
      note: 'توريد رأس المال الأساسي (شريحة أولى)',
      receiptNo: `RCV-${year}-${String(rcvCount).padStart(4, '0')}`,
      settledDate: null,
      principalPaidDate: null,
      createdAt: new Date().toISOString(),
    });

    // Add a second tranche (doubling / addition) for long-term investors
    if (s.monthsAgo >= 9) {
      rcvCount++;
      const secondDate = CalcUtil.addMonths(today, -Math.floor(s.monthsAgo / 2));
      deposits.push({
        id: `dep_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        investorId: invId,
        date: secondDate,
        amount: Math.round(s.amount * 0.4),
        rate: s.rate,
        method: 'transfer',
        ref: `TRX-${300000 + Math.floor(Math.random() * 600000)}`,
        note: 'مضاعفة الاستثمار (شريحة إضافية)',
        receiptNo: `RCV-${year}-${String(rcvCount).padStart(4, '0')}`,
        settledDate: null,
        principalPaidDate: null,
        createdAt: new Date().toISOString(),
      });
    }
  });

  const nextPayout = CalcUtil.nextPayoutDate(today, baseState.settings.payoutDay);
  const daysToPayout = CalcUtil.daysBetween(today, nextPayout);

  const notifications: NotificationItem[] = [
    {
      id: 'notif_welcome',
      key: 'welcome',
      kind: 'info',
      ico: '🏢',
      titleAr: 'مرحباً بكم في نظام عبدالله الصارم الاستثمارية',
      titleEn: 'Welcome to Abdullah Alsarem Investment Accounts',
      textAr:
        'تم تهيئة النظام بنجاح وفق القواعد المحاسبية (أرباح 40%–45%، احتساب يومي Actual/365، صرف شهري، وقفل الأصل لسنة).',
      textEn:
        'System initialized with accounting rules: 40%–45% annual profit, daily Actual/365 accrual, monthly payout, 1-year lock.',
      read: false,
      ts: new Date().toISOString(),
    },
  ];

  if (daysToPayout <= 2) {
    notifications.unshift({
      id: 'notif_payout_imminent',
      key: `payout_${nextPayout}`,
      kind: 'payout',
      ico: '🔔',
      titleAr: `تنبيه: موعد دورة الصرف القادمة ${nextPayout}`,
      titleEn: `Upcoming Payout Cycle: ${nextPayout}`,
      textAr: `يتبقى ${daysToPayout} يوم على موعد الصرف الشهري. يرجى تجهيز كشف الصرف للمستحقين.`,
      textEn: `${daysToPayout} day(s) left until the monthly payout date. Please prepare the disbursement sheet.`,
      date: nextPayout,
      read: false,
      ts: new Date().toISOString(),
    });
  }

  const sampleTeams: Team[] = [];
  if (investors.length >= 2) {
    investors[0].isTeamLeader = true;
    investors[0].teamId = 'team_sample_1';
    investors[1].teamId = 'team_sample_1';
    sampleTeams.push({
      id: 'team_sample_1',
      code: 'TEAM-01',
      nameAr: 'فريق الصارم الاستثماري الأول',
      nameEn: 'Alsarem Premier Investment Team',
      leaderId: investors[0].id,
      memberIds: [investors[1].id],
      description: 'فريق استثماري بقيادة أحد المستثمرين مع صلاحيات متقدمة لإدارة المحفظة ومتابعة السندات',
      leaderPermissions: {
        canViewTeamPortfolio: true,
        canViewMemberStatements: true,
        canRequestTeamPayouts: true,
        canRegisterTeamDeposits: true,
        canExportTeamReports: true,
      },
      createdAt: new Date().toISOString(),
    });
  }

  const newState: AppState = {
    ...baseState,
    investors,
    deposits,
    payouts: [],
    cycles: [],
    teams: sampleTeams,
    notifications,
    users: baseState.users && baseState.users.length > 0 ? baseState.users : [...INITIAL_USERS],
    currentUserId: baseState.currentUserId || INITIAL_USERS[0].id,
    counters: {
      account: accCount,
      receipt: rcvCount,
      payment: 100,
      cycle: 10,
      team: 1,
    },
    meta: {
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  };

  saveStateToStorage(newState);
  return newState;
}

export function generateTeamCode(state: AppState): string {
  state.counters.team = (state.counters.team || 0) + 1;
  return `TEAM-${String(state.counters.team).padStart(2, '0')}`;
}

export function generateAccountNo(state: AppState): string {
  state.counters.account = (state.counters.account || 1000) + 1;
  return `AS-${state.counters.account}`;
}

export function generateVoucherNo(state: AppState, prefix: 'RCV' | 'PAY' | 'PC'): string {
  const year = new Date().getFullYear();
  if (prefix === 'RCV') {
    state.counters.receipt = (state.counters.receipt || 100) + 1;
    return `RCV-${year}-${String(state.counters.receipt).padStart(4, '0')}`;
  } else if (prefix === 'PAY') {
    state.counters.payment = (state.counters.payment || 100) + 1;
    return `PAY-${year}-${String(state.counters.payment).padStart(4, '0')}`;
  } else {
    state.counters.cycle = (state.counters.cycle || 10) + 1;
    return `PC-${year}-${String(state.counters.cycle).padStart(4, '0')}`;
  }
}
