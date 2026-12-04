export type Language = 'ar' | 'en';

export interface Investor {
  id: string;
  accountNo: string;
  nameAr: string;
  nameEn: string;
  phone: string;
  email: string;
  idNo: string;
  address: string;
  rate: number; // e.g. 45
  joinDate: string; // YYYY-MM-DD
  status: 'active' | 'inactive';
  notes: string;
  teamId?: string | null; // معرف الفريق المنتسب إليه
  isTeamLeader?: boolean; // هل هو قائد الفريق
  createdAt: string;
}

export interface Deposit {
  id: string;
  investorId: string;
  date: string; // YYYY-MM-DD
  amount: number;
  rate: number; // locked rate at deposit
  method: 'transfer' | 'cash' | 'cheque' | 'app';
  ref: string;
  note: string;
  receiptNo: string;
  settledDate: string | null; // last date profit was settled
  principalPaidDate: string | null; // date principal was returned if withdrawn
  createdAt: string;
}

export interface Payout {
  id: string;
  cycleId: string | null;
  investorId: string;
  date: string;
  profit: number;
  principal: number;
  principalFrom: string | null; // deposit id or ids
  method: 'transfer' | 'cash' | 'cheque' | 'app';
  ref: string;
  note: string;
  paymentNo: string;
  isUnrestricted?: boolean; // سند صرف غير مقيد بالمدة الزمنية
  createdAt: string;
}

export interface PayoutCycle {
  id: string;
  month: string; // YYYY-MM
  date: string; // YYYY-MM-DD
  label: string;
  no: string;
  createdAt: string;
  createdBy: string;
}

export interface NotificationItem {
  id: string;
  key: string;
  kind: 'payout' | 'mature' | 'cycle' | 'info';
  ico: string;
  titleAr: string;
  titleEn: string;
  textAr: string;
  textEn: string;
  date?: string;
  items?: { name: string; account: string; profit: number; principal: number; total: number }[];
  read: boolean;
  ts: string;
}

export interface AppSettings {
  companyAr: string;
  companyEn: string;
  taglineAr: string;
  taglineEn: string;
  addressAr: string;
  addressEn: string;
  phone: string;
  email: string;
  website: string;
  crn: string;
  logo: string | null; // dataURL or null
  logoUrl: string;
  defaultRate: number; // 45
  minRate: number; // 40
  maxRate: number; // 45
  payoutDay: number; // 1
  lockYears: number; // 1
  currency: string; // USD
  currencyAr: string; // $
  dayBasis: number; // 365
  autoNotify: boolean;
  notifyDaysBefore: number; // 1
  browserNotify: boolean;
}

export type UserRole = 'admin' | 'manager' | 'accountant' | 'auditor' | 'investor' | 'custom';

export interface UserPermissions {
  canManageUsers: boolean;       // إدارة المستخدمين ومنح وتعديل الصلاحيات (حصري لمسؤول النظام)
  canViewDashboard: boolean;     // استعراض لوحة التحكم والمؤشرات المالية
  canManageInvestors: boolean;   // إضافة وتعديل وحذف بيانات المستثمرين
  canManageDeposits: boolean;    // إصدار وتعديل سندات القبض والتوريدات
  canManagePayouts: boolean;     // اعتماد دورات الصرف الشهري وإصدار سندات الصرف
  canViewReports: boolean;       // استعراض وطباعة التقارير المالية وكشوف الحساب
  canEditSettings: boolean;      // تعديل إعدادات النظام والنسب المالية وشعار المؤسسة
  canExportBackup: boolean;      // تصدير واستيراد النسخ الاحتياطية للبيانات
  canPrintVouchers: boolean;     // طباعة السندات الرسمية وإيصالات الاستلام
  canAccessVoice: boolean;       // استخدام المساعد الصوتي المالي
  canManageTeams?: boolean;      // إدارة وتشكيل الفرق الاستثمارية ومنح صلاحيات القادة
}

export interface TeamLeaderPermissions {
  canViewTeamPortfolio: boolean;       // استعراض محفظة الفريق الإجمالية وأرباح الأعضاء
  canViewMemberStatements: boolean;    // الاطلاع على كشوف حساب أعضاء فريقه
  canRequestTeamPayouts: boolean;      // رفع واعتماد طلبات صرف الأرباح لأعضاء فريقه
  canRegisterTeamDeposits: boolean;    // تسجيل توريدات وسندات قبض لأعضاء فريقه
  canExportTeamReports: boolean;       // تصدير وطباعة تقارير الفريق المالية
}

export interface Team {
  id: string;
  nameAr: string;
  nameEn: string;
  code: string; // e.g. TEAM-01
  leaderId: string; // Investor ID of team leader
  memberIds: string[]; // Investor IDs of team members
  description?: string;
  leaderPermissions: TeamLeaderPermissions;
  createdAt: string;
  updatedAt?: string;
}

export interface AppUser {
  id: string;
  username: string;
  name: string;
  role: UserRole;
  pin: string; // PIN or passcode for authentication
  email?: string;
  phone?: string;
  status: 'active' | 'suspended';
  permissions: UserPermissions;
  avatarColor: string;
  investorId?: string; // Linked investor profile for investor portal accounts
  teamId?: string | null; // معرف الفريق المنتسب إليه
  isTeamLeader?: boolean; // هل هو قائد فريق بصلاحيات أعلى
  notes?: string;
  createdAt: string;
  lastLoginAt?: string | null;
}

export interface AppState {
  version: number;
  settings: AppSettings;
  investors: Investor[];
  deposits: Deposit[];
  payouts: Payout[];
  cycles: PayoutCycle[];
  teams: Team[]; // الفرق الاستثمارية
  notifications: NotificationItem[];
  users: AppUser[];
  currentUserId: string;
  counters: {
    account: number;
    receipt: number;
    payment: number;
    cycle: number;
    team?: number;
  };
  meta: {
    createdAt: string;
    updatedAt: string;
  };
}

export interface TrancheCalc {
  dep: Deposit;
  rate: number;
  lockUntil: string;
  mature: boolean;
  principalPaid: boolean;
  principalAvailable: number;
  principalLocked: number;
  daysAll: number;
  daysOpen: number;
  earnedAll: number;
  earnedOpen: number;
  from: string;
}

export interface InvestorSummary {
  investor: Investor;
  invested: number;
  earned: number;
  open: number;
  paidProfit: number;
  paidPrincipal: number;
  available: number;
  locked: number;
  principalBalance: number;
  effectiveRate: number;
  lockUntil: string | null;
  tranches: TrancheCalc[];
  count: number;
}

export interface PortfolioSummary {
  invested: number;
  earned: number;
  open: number;
  paidProfit: number;
  paidPrincipal: number;
  available: number;
  locked: number;
  count: number;
  active: number;
}

export interface EligibleInvestor {
  investor: Investor;
  profit: number;
  principal: number;
  total: number;
  matured: boolean;
  invested: number;
  rate: number;
  tranches: TrancheCalc[];
}

export interface StatementRow {
  date: string;
  type: 'deposit' | 'payout';
  desc: string;
  ref: string;
  method: string;
  debit: number;
  credit: number;
  principalBal: number;
  profitAccrued: number;
  profitPaid: number;
  profitBalance: number;
}

export type LicenseStatus = 'trial' | 'expired' | 'activated';
export type LicensePlan = 'trial' | 'monthly' | 'annual' | 'lifetime';

export interface LicenseInfo {
  deviceId: string;
  status: LicenseStatus;
  plan: LicensePlan;
  trialDaysTotal: number;
  trialStartedAt: string;
  trialExpiresAt: string;
  daysRemaining: number;
  activatedAt?: string | null;
  licenseExpiresAt?: string | null;
  activationCode?: string | null;
  payerName?: string | null;
  paymentRef?: string | null;
  lastCheckedAt: string;
}

export interface ActivationRequest {
  id: string;
  deviceId: string;
  companyName: string;
  payerName: string;
  paymentRef: string;
  contactEmail?: string;
  notes?: string;
  status: 'pending' | 'issued';
  issuedCode?: string;
  createdAt: string;
}

