import { AppState, AppUser, UserPermissions, UserRole } from '../types';

export const FULL_PERMISSIONS: UserPermissions = {
  canManageUsers: true,
  canViewDashboard: true,
  canManageInvestors: true,
  canManageDeposits: true,
  canManagePayouts: true,
  canViewReports: true,
  canEditSettings: true,
  canExportBackup: true,
  canPrintVouchers: true,
  canAccessVoice: true,
  canManageTeams: true,
};

export const DEFAULT_TEAM_LEADER_PERMISSIONS = {
  canViewTeamPortfolio: true,
  canViewMemberStatements: true,
  canRequestTeamPayouts: true,
  canRegisterTeamDeposits: true,
  canExportTeamReports: true,
};

export const ROLE_CONFIGS: Record<
  UserRole,
  {
    role: UserRole;
    labelAr: string;
    labelEn: string;
    badgeBg: string;
    badgeText: string;
    border: string;
    descAr: string;
    defaultPermissions: UserPermissions;
  }
> = {
  admin: {
    role: 'admin',
    labelAr: 'مسؤول عام (Admin)',
    labelEn: 'Super Administrator',
    badgeBg: 'bg-emerald-900/15',
    badgeText: 'text-[#0d3b2e]',
    border: 'border-emerald-300',
    descAr: 'صلاحيات كاملة وغير مقيدة تشمل إدارة المستخدمين وتعديل الصلاحيات وإعدادات النظام',
    defaultPermissions: { ...FULL_PERMISSIONS },
  },
  manager: {
    role: 'manager',
    labelAr: 'مدير استثمار (Manager)',
    labelEn: 'Investment Manager',
    badgeBg: 'bg-[#c9a227]/15',
    badgeText: 'text-[#8c6d12]',
    border: 'border-[#c9a227]/40',
    descAr: 'إدارة المستثمرين والتوريدات واعتماد الصرف وكشوف الحساب والتقارير',
    defaultPermissions: {
      canManageUsers: false,
      canViewDashboard: true,
      canManageInvestors: true,
      canManageDeposits: true,
      canManagePayouts: true,
      canViewReports: true,
      canEditSettings: false,
      canExportBackup: false,
      canPrintVouchers: true,
      canAccessVoice: true,
    },
  },
  accountant: {
    role: 'accountant',
    labelAr: 'محاسب مالي (Accountant)',
    labelEn: 'Financial Accountant',
    badgeBg: 'bg-blue-50',
    badgeText: 'text-blue-800',
    border: 'border-blue-200',
    descAr: 'تسجيل التوريدات وسندات القبض وإجراء دورات الصرف الشهري وطباعة السندات',
    defaultPermissions: {
      canManageUsers: false,
      canViewDashboard: true,
      canManageInvestors: true,
      canManageDeposits: true,
      canManagePayouts: true,
      canViewReports: true,
      canEditSettings: false,
      canExportBackup: false,
      canPrintVouchers: true,
      canAccessVoice: false,
    },
  },
  auditor: {
    role: 'auditor',
    labelAr: 'مدقق ومراجع (Auditor)',
    labelEn: 'Auditor & Observer',
    badgeBg: 'bg-purple-50',
    badgeText: 'text-purple-800',
    border: 'border-purple-200',
    descAr: 'استعراض البيانات وكشوف الحساب والتقارير دون إمكانية الإضافة أو التعديل أو الصرف',
    defaultPermissions: {
      canManageUsers: false,
      canViewDashboard: true,
      canManageInvestors: false,
      canManageDeposits: false,
      canManagePayouts: false,
      canViewReports: true,
      canEditSettings: false,
      canExportBackup: false,
      canPrintVouchers: true,
      canAccessVoice: false,
    },
  },
  investor: {
    role: 'investor',
    labelAr: 'حساب مستثمر (Investor)',
    labelEn: 'Investor Portal',
    badgeBg: 'bg-emerald-50',
    badgeText: 'text-emerald-800',
    border: 'border-emerald-300',
    descAr: 'بوابة المستثمر للاطلاع على محفظته الاستثمارية الخاصة، كشف حسابه، ومواعيد صرف أرباحه',
    defaultPermissions: {
      canManageUsers: false,
      canViewDashboard: true,
      canManageInvestors: false,
      canManageDeposits: false,
      canManagePayouts: false,
      canViewReports: true,
      canEditSettings: false,
      canExportBackup: false,
      canPrintVouchers: true,
      canAccessVoice: true,
    },
  },
  custom: {
    role: 'custom',
    labelAr: 'صلاحيات مخصصة (Custom)',
    labelEn: 'Custom Defined Role',
    badgeBg: 'bg-gray-100',
    badgeText: 'text-gray-800',
    border: 'border-gray-300',
    descAr: 'صلاحيات محددة يدوياً وتفصيلياً بواسطة مسؤول النظام حسب حاجة العمل',
    defaultPermissions: {
      canManageUsers: false,
      canViewDashboard: true,
      canManageInvestors: false,
      canManageDeposits: false,
      canManagePayouts: false,
      canViewReports: true,
      canEditSettings: false,
      canExportBackup: false,
      canPrintVouchers: false,
      canAccessVoice: false,
    },
  },
};

export const PERMISSION_DEFINITIONS: {
  key: keyof UserPermissions;
  titleAr: string;
  descAr: string;
  category: 'core' | 'financial' | 'admin';
}[] = [
  {
    key: 'canViewDashboard',
    titleAr: 'عرض لوحة التحكم والإحصائيات',
    descAr: 'استعراض إجمالي الاستثمارات، أرباح الشهر، مواعيد دورات الصرف، ومؤشرات الأداء',
    category: 'core',
  },
  {
    key: 'canManageInvestors',
    titleAr: 'إدارة المستثمرين',
    descAr: 'إضافة مستثمر جديد، تعديل البيانات الشخصية، وحذف المستثمرين غير المرتبطين بعمليات',
    category: 'core',
  },
  {
    key: 'canManageDeposits',
    titleAr: 'إدارة التوريدات وسندات القبض',
    descAr: 'إصدار سندات قبض جديدة، تسجيل المبالغ، وتحديد نسبة الأرباح وتاريخ القفل',
    category: 'financial',
  },
  {
    key: 'canManagePayouts',
    titleAr: 'تنفيذ وتأكيد دورات الصرف',
    descAr: 'اعتماد كشوف الاستحقاق، تنفيذ الصرف الشهري، وإصدار سندات الصرف',
    category: 'financial',
  },
  {
    key: 'canViewReports',
    titleAr: 'استعراض التقارير وكشوف الحساب',
    descAr: 'الاطلاع على الكشوف التفصيلية وسجلات الأرباح وحركات الحسابات',
    category: 'core',
  },
  {
    key: 'canPrintVouchers',
    titleAr: 'طباعة وتصدير السندات والعقود',
    descAr: 'طباعة السندات الرسمية وإيصالات الدفع وكشوف الحسابات كـ PDF',
    category: 'financial',
  },
  {
    key: 'canAccessVoice',
    titleAr: 'المساعد الصوتي الذكي',
    descAr: 'استخدام الأوامر الصوتية لإضافة المستثمرين أو الاستعلام المالي السريع',
    category: 'core',
  },
  {
    key: 'canManageUsers',
    titleAr: 'إدارة المستخدمين والصلاحيات (مسؤول فقط)',
    descAr: 'إنشاء وتعديل مستخدمي النظام، منح الصلاحيات، وإعادة تعيين رمز الدخول',
    category: 'admin',
  },
  {
    key: 'canEditSettings',
    titleAr: 'تعديل إعدادات النظام والشعار',
    descAr: 'تعديل اسم الشركة، نسب الأرباح، الشعار الرسمي، وسياسات الصرف المالي',
    category: 'admin',
  },
  {
    key: 'canExportBackup',
    titleAr: 'إدارة النسخ الاحتياطي وتصفير البيانات',
    descAr: 'تصدير نسخة كاملة للبيانات، استعادة نسخة، أو إعادة ضبط النظام',
    category: 'admin',
  },
];

export const INITIAL_USERS: AppUser[] = [
  {
    id: 'user_admin_root',
    username: 'alsarem',
    name: 'عبدالله الصارم (المسؤول العام)',
    role: 'admin',
    pin: 'Alsarem@2026',
    email: 'admin@abdullahalsarem.net',
    phone: '+966 50 123 4567',
    status: 'active',
    permissions: { ...FULL_PERMISSIONS },
    avatarColor: '#0d3b2e',
    createdAt: new Date().toISOString(),
    lastLoginAt: new Date().toISOString(),
  },
  {
    id: 'user_acc_ahmed',
    username: 'accountant',
    name: 'أحمد العلي (المحاسب المالي)',
    role: 'accountant',
    pin: '1122',
    email: 'ahmed.acc@alsarem.net',
    phone: '+966 55 112 2334',
    status: 'active',
    permissions: { ...ROLE_CONFIGS.accountant.defaultPermissions },
    avatarColor: '#c9a227',
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  },
  {
    id: 'user_audit_sara',
    username: 'auditor',
    name: 'سارة المنصور (مدقق الحسابات)',
    role: 'auditor',
    pin: '3344',
    email: 'sara.audit@alsarem.net',
    phone: '+966 56 778 8990',
    status: 'active',
    permissions: { ...ROLE_CONFIGS.auditor.defaultPermissions },
    avatarColor: '#1e40af',
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  },
  {
    id: 'user_inv_faisal',
    username: 'investor',
    name: 'فيصل العتيبي (حساب مستثمر)',
    role: 'investor',
    pin: '5566',
    email: 'faisal.inv@alsarem.net',
    phone: '+966 50 555 1234',
    status: 'active',
    permissions: { ...ROLE_CONFIGS.investor.defaultPermissions },
    avatarColor: '#059669',
    createdAt: new Date().toISOString(),
    lastLoginAt: null,
  },
];

export function getCurrentUser(state: AppState): AppUser {
  if (!state.users || state.users.length === 0) {
    return INITIAL_USERS[0];
  }
  const found = state.users.find((u) => u.id === state.currentUserId);
  if (found) return found;
  // Default to first active admin, or first user
  const admin = state.users.find((u) => u.role === 'admin' && u.status === 'active');
  return admin || state.users[0];
}

export function hasPermission(user: AppUser | null | undefined, permission: keyof UserPermissions): boolean {
  if (!user) return false;
  if (user.status === 'suspended') return false;
  if (user.role === 'admin') return true;
  return Boolean(user.permissions && user.permissions[permission]);
}

export function isSuperAdmin(user: AppUser | null | undefined): boolean {
  if (!user) return false;
  return user.role === 'admin' && user.id === 'user_admin_root';
}
