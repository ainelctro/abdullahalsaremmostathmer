import { Language } from '../types';

const AR_UNITS = [
  '',
  'واحد',
  'اثنان',
  'ثلاثة',
  'أربعة',
  'خمسة',
  'ستة',
  'سبعة',
  'ثمانية',
  'تسعة',
  'عشرة',
  'أحد عشر',
  'اثنا عشر',
  'ثلاثة عشر',
  'أربعة عشر',
  'خمسة عشر',
  'ستة عشر',
  'سبعة عشر',
  'ثمانية عشر',
  'تسعة عشر',
];

const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const AR_HUND = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

function arBelow1000(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (h) parts.push(AR_HUND[h]);
  if (r > 0 && r < 20) {
    parts.push(AR_UNITS[r]);
  } else if (r >= 20) {
    const t = Math.floor(r / 10);
    const u = r % 10;
    const seg: string[] = [];
    if (u) seg.push(AR_UNITS[u]);
    seg.push(AR_TENS[t]);
    parts.push(seg.join(' و'));
  }
  return parts.join(' و');
}

export function arWords(num: number): string {
  let n = Math.floor(Math.abs(num));
  if (n === 0) return 'صفر';
  const groups = [
    { div: 1000000000, one: 'مليار', two: 'ملياران', many: 'مليارات', acc: 'ملياراً' },
    { div: 1000000, one: 'مليون', two: 'مليونان', many: 'ملايين', acc: 'مليوناً' },
    { div: 1000, one: 'ألف', two: 'ألفان', many: 'آلاف', acc: 'ألفاً' },
  ];
  const out: string[] = [];
  for (let g = 0; g < groups.length; g++) {
    const G = groups[g];
    const c = Math.floor(n / G.div);
    if (c > 0) {
      n = n % G.div;
      if (c === 1) out.push(G.one);
      else if (c === 2) out.push(G.two);
      else if (c >= 3 && c <= 10) out.push(arBelow1000(c) + ' ' + G.many);
      else if (c >= 11 && c <= 99) out.push(arBelow1000(c) + ' ' + G.acc);
      else out.push(arBelow1000(c) + ' ' + G.one);
      if (n === 0) break;
    }
  }
  if (n > 0) out.push(arBelow1000(n));
  return out.join(' و');
}

export function enWords(num: number): string {
  let n = Math.floor(Math.abs(num));
  if (n === 0) return 'Zero';
  const ones = [
    '',
    'One',
    'Two',
    'Three',
    'Four',
    'Five',
    'Six',
    'Seven',
    'Eight',
    'Nine',
    'Ten',
    'Eleven',
    'Twelve',
    'Thirteen',
    'Fourteen',
    'Fifteen',
    'Sixteen',
    'Seventeen',
    'Eighteen',
    'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const sc = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];

  function below1000(x: number) {
    const parts: string[] = [];
    if (x >= 100) {
      parts.push(ones[Math.floor(x / 100)] + ' Hundred');
      x %= 100;
      if (x) parts.push('and');
    }
    if (x < 20) {
      if (x) parts.push(ones[x]);
    } else {
      const t = tens[Math.floor(x / 10)];
      const u = x % 10;
      parts.push(u ? `${t}-${ones[u]}` : t);
    }
    return parts.join(' ');
  }

  const groups: number[] = [];
  while (n > 0) {
    groups.push(n % 1000);
    n = Math.floor(n / 1000);
  }
  const out: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (!groups[i]) continue;
    out.push(below1000(groups[i]) + (sc[i] ? ' ' + sc[i] : ''));
  }
  return out.join(' ');
}

export function tafqeetMoney(amount: number, lang: Language = 'ar', currencyAr = 'دولار أمريكي', currencyEn = 'US Dollars'): string {
  const v = Math.abs(Number(amount) || 0);
  const whole = Math.floor(v);
  const frac = Math.round((v - whole) * 100);

  if (lang === 'ar') {
    let s = `${arWords(whole)} ${currencyAr}`;
    if (frac > 0) s += ` و ${arWords(frac)} سنت`;
    return s + ' لا غير';
  } else {
    let s = `${enWords(whole)} ${currencyEn}`;
    if (frac > 0) s += ` and ${enWords(frac)} Cents`;
    return s + ' Only';
  }
}

export const DICTIONARY: Record<Language, Record<string, string>> = {
  ar: {
    'company.ar': 'عبدالله الصارم الاستثمارية',
    'company.en': 'Abdullah Alsarem Investment',
    'company.tagline': 'نظام حسابات المستثمرين',
    'company.tagline.en': 'Investor Accounts System',

    'nav.dashboard': 'لوحة التحكم',
    'nav.investors': 'المستثمرون',
    'nav.deposits': 'التوريدات',
    'nav.payouts': 'دورات الصرف',
    'nav.notifications': 'الإشعارات',
    'nav.reports': 'التقارير',
    'nav.users': 'إدارة المستخدمين',
    'nav.settings': 'الإعدادات',
    'nav.googlePlay': 'تطبيق أندرويد (APK / Play)',

    'action.deposit': 'توريد جديد',
    'action.addInvestor': 'مستثمر جديد',
    'action.newCycle': 'دورة صرف جديدة',
    'action.printList': 'طباعة كشف الصرف',
    'action.markAllRead': 'تعليم الكل كمقروء',
    'action.runCheck': 'تشغيل فحص الإشعارات',
    'action.save': 'حفظ البيانات',
    'action.cancel': 'إلغاء',
    'action.close': 'إغلاق',
    'action.print': 'طباعة / حفظ PDF',
    'action.edit': 'تعديل',
    'action.delete': 'حذف',
    'action.receipt': 'سند قبض',
    'action.payment': 'سند صرف',
    'action.statement': 'كشف حساب',
    'action.speak': 'قراءة صوتية',
    'action.exportTxt': 'تصدير نص',
    'action.exportCsv': 'تصدير CSV',
    'action.confirm': 'تأكيد',
    'action.install': 'تثبيت التطبيق',

    'search.investors': 'بحث بالاسم، رقم الحساب، أو الجوال…',
    'search.deposits': 'بحث بالمستثمر أو رقم السند…',

    'filter.all': 'جميع الحالات',
    'status.active': 'نشط',
    'status.matured': 'مستحق للسحب (أكثر من سنة)',
    'status.locked': 'مقفل (أقل من سنة)',
    'status.inactive': 'غير نشط',

    'dash.totalInvested': 'إجمالي المبالغ المُورّدة',
    'dash.totalProfit': 'أرباح مستحقة غير مصروفة',
    'dash.totalPaid': 'أرباح مصروفة فعلياً',
    'dash.investors': 'عدد المستثمرين النشطين',
    'dash.locked': 'أصول مقفلة (أقل من سنة)',
    'dash.available': 'أصول متاحة للسحب (مكتملة الحول)',
    'dash.nextCycle': 'دورة الصرف القادمة',
    'dash.eligibleSoon': 'المستحقون للصرف (خلال 30 يوم)',
    'dash.recent': 'آخر العمليات والتوريدات',
    'dash.noCycle': 'لا توجد دورة صرف مجدولة حالياً.',
    'dash.noEligible': 'لا يوجد مستحقون للصرف في هذا التاريخ.',
    'dash.daysLeft': 'متبقي',
    'dash.day': 'يوم',
    'dash.today': 'اليوم هو موعد الصرف!',

    'inv.name': 'اسم المستثمر بالعربية',
    'inv.nameEn': 'الاسم بالإنجليزية',
    'inv.account': 'رقم الحساب',
    'inv.phone': 'رقم الجوال',
    'inv.email': 'البريد الإلكتروني',
    'inv.idNo': 'رقم الهوية الوطنية / الإقامة',
    'inv.address': 'العنوان / المدينة',
    'inv.rate': 'نسبة الأرباح السنوية %',
    'inv.join': 'تاريخ الانضمام',
    'inv.notes': 'ملاحظات إضافية',
    'inv.status': 'حالة الحساب',
    'inv.invested': 'إجمالي التوريدات',
    'inv.profit': 'الأرباح المستحقة',
    'inv.paid': 'الأرباح المصروفة',
    'inv.balance': 'رصيد رأس المال الحالي',
    'inv.available': 'رأس مال متاح للسحب',
    'inv.lockedUntil': 'تاريخ فك قفل الأصل',
    'inv.newTitle': 'إضافة مستثمر جديد',
    'inv.editTitle': 'تعديل بيانات المستثمر',

    'dep.amount': 'المبلغ المُورَّد',
    'dep.date': 'تاريخ التوريد',
    'dep.method': 'طريقة التوريد',
    'dep.ref': 'رقم المرجع / الحوالة البنكية',
    'dep.note': 'ملاحظات التوريد',
    'dep.title': 'سند قبض وتوريد',
    'dep.addTitle': 'تسجيل توريد جديد (شريحة استثمارية)',
    'dep.investor': 'المستثمر',
    'dep.pickInvestor': '— اختر المستثمر —',
    'dep.cash': 'نقداً في الصندوق',
    'dep.transfer': 'تحويل بنكي مباشر',
    'dep.cheque': 'شيك مصرفي مصدق',
    'dep.app': 'تطبيق دفع إلكتروني',
    'dep.multipleNote': 'ملاحظة: كل توريد يعتبر شريحة مستقلة تُقفل لمدة سنة كاملة ويُحتسب ربحها يومياً من تاريخها.',

    'cyc.newTitle': 'إصدار دورة صرف أرباح شهرية',
    'cyc.month': 'شهر دورة الصرف',
    'cyc.date': 'تاريخ تنفيذ الصرف',
    'cyc.paidProfit': 'ربح مستحق',
    'cyc.paidPrincipal': 'سحب أصل (إن رغب)',
    'cyc.already': 'هذا الشهر تم إصدار دورة صرف له مسبقاً!',
    'cyc.none': 'لا يوجد مستثمرون مستحقون للصرف في هذا الموعد.',
    'cyc.generatedOk': 'تم إصدار دورة الصرف بنجاح وإنشاء السندات للمستحقين.',

    'notif.title': 'تنبيهات واستحقاقات الصرف',
    'notif.empty': 'لا توجد تنبيهات حالية.',
    'notif.payoutAlert': 'تنبيه موعد صرف قادم',
    'notif.payoutAlertDesc': 'غداً موعد دورة الصرف الشهرية! يرجى مراجعة كشف الصرف واعتماده.',

    'voice.title': 'الأوامر والإدخال الصوتي الذكي',
    'voice.listening': 'جاري الاستماع الآن… تكلّم بوضوح',
    'voice.hint': 'يمكنك قول: «توريد محمد أحمد مائة ألف ريال» أو «كشف حساب سعد» أو «صرف أرباح هذا الشهر».',
    'voice.start': 'بدء الاستماع 🎙️',
    'voice.stop': 'إيقاف الاستماع ⏹️',
    'voice.speakAloud': 'قراءة صوتية 🔊',

    'set.company': 'بيانات المنشأة الرسمية',
    'set.finance': 'المحددات المحاسبية ونسب الأرباح',
    'set.logo': 'الشعار وهوية التطبيق',
    'set.data': 'النسخ الاحتياطي وقاعدة البيانات',
    'set.rateRule': 'أرباح 40%–45% سنوياً تحتسب يومياً Actual/365 والصرف شهري مع قفل الأصل لمدة سنة كاملة.',
    'set.exportJson': 'تصدير نسخة احتياطية كاملة (JSON)',
    'set.importJson': 'استيراد نسخة احتياطية من ملف (JSON)',
    'set.seedData': 'تحميل بيانات تجريبية واقعية',
    'set.wipeData': 'مسح جميع السجلات والبدء من جديد',

    'common.sar': '$',
    'common.total': 'الإجمالي',
    'common.all': 'الكل',
    'common.saved': 'تم الحفظ بنجاح',
    'common.deleted': 'تم الحذف بنجاح',
    'common.search': 'بحث…',
    'common.date': 'التاريخ',
    'common.details': 'التفاصيل',
    'common.actions': 'إجراءات',
    'common.privacy': 'سياسة الخصوصية',
    'common.terms': 'شروط الاستخدام وإخلاء المسؤولية',
  },
  en: {
    'company.ar': 'عبدالله الصارم الاستثمارية',
    'company.en': 'Abdullah Alsarem Investment',
    'company.tagline': 'Investor Accounts System',
    'company.tagline.en': 'Investor Accounts System',

    'nav.dashboard': 'Dashboard',
    'nav.investors': 'Investors',
    'nav.deposits': 'Deposits',
    'nav.payouts': 'Payout Cycles',
    'nav.notifications': 'Notifications',
    'nav.reports': 'Reports',
    'nav.users': 'User Management',
    'nav.settings': 'Settings',
    'nav.googlePlay': 'Android App (APK / Play)',

    'action.deposit': 'New Deposit',
    'action.addInvestor': 'New Investor',
    'action.newCycle': 'New Payout Cycle',
    'action.printList': 'Print Payout Sheet',
    'action.markAllRead': 'Mark all as read',
    'action.runCheck': 'Run notification check',
    'action.save': 'Save Changes',
    'action.cancel': 'Cancel',
    'action.close': 'Close',
    'action.print': 'Print / Save PDF',
    'action.edit': 'Edit',
    'action.delete': 'Delete',
    'action.receipt': 'Receipt Voucher',
    'action.payment': 'Payment Voucher',
    'action.statement': 'Account Statement',
    'action.speak': 'Read Aloud',
    'action.exportTxt': 'Export Text',
    'action.exportCsv': 'Export CSV',
    'action.confirm': 'Confirm',
    'action.install': 'Install Application',

    'search.investors': 'Search by name, account number, or phone…',
    'search.deposits': 'Search by investor or receipt number…',

    'filter.all': 'All Statuses',
    'status.active': 'Active',
    'status.matured': 'Matured (> 1 Year)',
    'status.locked': 'Locked (< 1 Year)',
    'status.inactive': 'Inactive',

    'dash.totalInvested': 'Total Invested Capital',
    'dash.totalProfit': 'Accrued Unpaid Profits',
    'dash.totalPaid': 'Total Paid Profits',
    'dash.investors': 'Active Investors',
    'dash.locked': 'Locked Capital (< 1 yr)',
    'dash.available': 'Available Capital (> 1 yr)',
    'dash.nextCycle': 'Next Payout Cycle',
    'dash.eligibleSoon': 'Eligible Investors (Next 30 Days)',
    'dash.recent': 'Recent Activity & Deposits',
    'dash.noCycle': 'No payout cycle scheduled yet.',
    'dash.noEligible': 'No investors eligible for payout on this date.',
    'dash.daysLeft': 'Remaining',
    'dash.day': 'days',
    'dash.today': 'Payout day is today!',

    'inv.name': 'Investor Name (Arabic)',
    'inv.nameEn': 'Investor Name (English)',
    'inv.account': 'Account Number',
    'inv.phone': 'Mobile Phone',
    'inv.email': 'Email Address',
    'inv.idNo': 'National ID / Iqama',
    'inv.address': 'Address / City',
    'inv.rate': 'Annual Profit Rate %',
    'inv.join': 'Joining Date',
    'inv.notes': 'Additional Notes',
    'inv.status': 'Account Status',
    'inv.invested': 'Total Invested',
    'inv.profit': 'Accrued Profit',
    'inv.paid': 'Paid Profit',
    'inv.balance': 'Current Principal Balance',
    'inv.available': 'Principal Available for Withdrawal',
    'inv.lockedUntil': 'Lock Expiry Date',
    'inv.newTitle': 'Add New Investor',
    'inv.editTitle': 'Edit Investor Information',

    'dep.amount': 'Deposit Amount',
    'dep.date': 'Deposit Date',
    'dep.method': 'Payment Method',
    'dep.ref': 'Reference / Bank Transfer No.',
    'dep.note': 'Deposit Notes',
    'dep.title': 'Receipt & Deposit Voucher',
    'dep.addTitle': 'Record New Deposit (Tranche)',
    'dep.investor': 'Investor',
    'dep.pickInvestor': '— Select Investor —',
    'dep.cash': 'Cash at Hand',
    'dep.transfer': 'Direct Bank Transfer',
    'dep.cheque': 'Certified Bank Cheque',
    'dep.app': 'E-Payment Application',
    'dep.multipleNote': 'Note: Each deposit acts as an independent tranche locked for 1 full year, accruing daily profits from its deposit date.',

    'cyc.newTitle': 'Issue Monthly Payout Cycle',
    'cyc.month': 'Payout Month',
    'cyc.date': 'Payout Execution Date',
    'cyc.paidProfit': 'Accrued Profit',
    'cyc.paidPrincipal': 'Principal Withdrawal',
    'cyc.already': 'A payout cycle for this month has already been generated!',
    'cyc.none': 'No eligible investors for payout on this date.',
    'cyc.generatedOk': 'Payout cycle generated successfully with vouchers.',

    'notif.title': 'Payout Notifications & Alerts',
    'notif.empty': 'No active alerts.',
    'notif.payoutAlert': 'Upcoming Payout Alert',
    'notif.payoutAlertDesc': 'Tomorrow is the scheduled monthly payout day! Please verify the payout list.',

    'voice.title': 'Voice Commands & Smart Input',
    'voice.listening': 'Listening now… Speak clearly',
    'voice.hint': 'You can say: "deposit Mohammed 50000" or "statement Mohammed" or "pay this month".',
    'voice.start': 'Start Listening 🎙️',
    'voice.stop': 'Stop ⏹️',
    'voice.speakAloud': 'Read Aloud 🔊',

    'set.company': 'Company Profile',
    'set.finance': 'Accounting Rules & Rates',
    'set.logo': 'Logo & App Icon Identity',
    'set.data': 'Backup & Data Management',
    'set.rateRule': 'Annual profit 40%–45% daily accrual (Actual/365), monthly payouts, 1-year principal lock.',
    'set.exportJson': 'Export Full Backup (JSON)',
    'set.importJson': 'Import Backup from File (JSON)',
    'set.seedData': 'Load Realistic Sample Data',
    'set.wipeData': 'Wipe All Data and Reset',

    'common.sar': '$',
    'common.total': 'Total',
    'common.all': 'All',
    'common.saved': 'Saved successfully',
    'common.deleted': 'Deleted successfully',
    'common.search': 'Search…',
    'common.date': 'Date',
    'common.details': 'Details',
    'common.actions': 'Actions',
    'common.privacy': 'Privacy Policy',
    'common.terms': 'Terms & Disclaimer',
  },
};

export function formatNum(n: number, decimals = 2): string {
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(n);
}

export function formatCurrency(amount: number, _lang: Language = 'ar'): string {
  return `$${formatNum(amount, 2)}`;
}

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) return '—';
  return isoDate.slice(0, 10);
}

export function getMonthLabel(yearMonth: string, lang: Language = 'ar'): string {
  if (!yearMonth) return '';
  const [y, m] = yearMonth.split('-');
  const date = new Date(parseInt(y, 10), parseInt(m, 10) - 1, 1);
  return date.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });
}
