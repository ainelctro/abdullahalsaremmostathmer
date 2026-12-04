import React, { useState, useMemo } from 'react';
import {
  TrendingUp,
  DollarSign,
  Lock,
  Unlock,
  Users,
  Calendar,
  AlertCircle,
  FileText,
  Printer,
  ChevronRight,
  ArrowUpRight,
  Coins,
  BarChart3,
  PieChart as PieIcon,
  Activity,
  Layers,
  Sparkles,
  Download,
  Smartphone,
  QrCode,
  CheckCircle2,
  ArrowDownToLine,
  ExternalLink,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import {
  Deposit,
  EligibleInvestor,
  Investor,
  Language,
  Payout,
  PayoutCycle,
  PortfolioSummary,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate } from '../lib/i18n';
import { CalcUtil } from '../lib/calc';
import { AdBanner } from './AdBanner';

export interface MonthlyGrowthItem {
  monthKey: string;
  name: string;
  invested: number;
  monthlyDeposit: number;
  profitAccrued: number;
  payoutsAmount: number;
}

/**
 * دالة حساب وتصوير نمو الاستثمارات الشهرية وتوزيع الأرباح
 */
export function buildMonthlyAnalytics(
  deposits: Deposit[],
  payouts: Payout[],
  monthsCount: number,
  lang: Language = 'ar'
): MonthlyGrowthItem[] {
  const points: MonthlyGrowthItem[] = [];
  const today = CalcUtil.today();
  const [currentY, currentM] = today.split('-').map(Number);

  for (let i = monthsCount - 1; i >= 0; i--) {
    const d = new Date(currentY, currentM - 1 - i, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const monthKey = `${y}-${m}`;

    const lastDayOfMonth = new Date(y, d.getMonth() + 1, 0).getDate();
    const monthEndIso = `${monthKey}-${String(lastDayOfMonth).padStart(2, '0')}`;
    const targetEnd = monthEndIso > today ? today : monthEndIso;
    const monthStartIso = `${monthKey}-01`;

    // New deposits in this specific month
    const thisMonthDeposits = deposits.filter((dep) => dep.date.startsWith(monthKey));
    const monthlyDepositTotal = thisMonthDeposits.reduce((acc, curr) => acc + curr.amount, 0);

    // Active cumulative capital up to targetEnd
    const activeDepositsUpToMonth = deposits.filter((dep) => dep.date <= targetEnd);
    const cumulativeInvested = activeDepositsUpToMonth.reduce((acc, curr) => {
      if (curr.principalPaidDate && curr.principalPaidDate <= targetEnd) {
        return acc;
      }
      return acc + curr.amount;
    }, 0);

    // Payouts executed in this month
    const thisMonthPayouts = payouts.filter((p) => p.date.startsWith(monthKey));
    const payoutsTotal = thisMonthPayouts.reduce((acc, curr) => acc + (curr.profit + curr.principal), 0);

    // Daily accrual estimate for this month
    let monthlyProfitAccrued = 0;
    activeDepositsUpToMonth.forEach((dep) => {
      const depStart = dep.date > monthStartIso ? dep.date : monthStartIso;
      const depEnd = targetEnd;
      if (depStart <= depEnd) {
        const days = Math.max(0, CalcUtil.daysBetween(depStart, depEnd));
        const dailyRate = (dep.amount * (dep.rate / 100)) / 365;
        monthlyProfitAccrued += days * dailyRate;
      }
    });

    const monthLabel = d.toLocaleDateString(lang === 'ar' ? 'ar-SA' : 'en-US', {
      month: 'short',
      year: '2-digit',
    });

    points.push({
      monthKey,
      name: monthLabel,
      invested: Math.round(cumulativeInvested),
      monthlyDeposit: Math.round(monthlyDepositTotal),
      profitAccrued: Math.round(monthlyProfitAccrued),
      payoutsAmount: Math.round(payoutsTotal),
    });
  }

  return points;
}

interface DashboardViewProps {
  lang: Language;
  portfolio: PortfolioSummary;
  nextPayoutDate: string;
  daysToPayout: number;
  eligibleInvestors: EligibleInvestor[];
  recentDeposits: Deposit[];
  recentPayouts: Payout[];
  investors: Investor[];
  cycles: PayoutCycle[];
  onOpenNewCycle: () => void;
  onOpenStatement: (investorId: string) => void;
  onOpenReceipt: (depositId: string) => void;
  onPrintPayoutList: (date: string) => void;
  onNavigate: (view: string) => void;
  onOpenGooglePlay?: () => void;
  isInstallable?: boolean;
  onInstallApp?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  lang,
  portfolio,
  nextPayoutDate,
  daysToPayout,
  eligibleInvestors,
  recentDeposits,
  recentPayouts,
  investors,
  cycles,
  onOpenNewCycle,
  onOpenStatement,
  onOpenReceipt,
  onPrintPayoutList,
  onNavigate,
  onOpenGooglePlay,
  isInstallable = false,
  onInstallApp,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const [chartView, setChartView] = useState<'area' | 'bars' | 'distribution'>('area');
  const [timeRange, setTimeRange] = useState<6 | 12>(6);

  const monthlyAnalytics = useMemo(() => {
    return buildMonthlyAnalytics(recentDeposits, recentPayouts, timeRange, lang);
  }, [recentDeposits, recentPayouts, timeRange, lang]);

  const currentMonthKey = CalcUtil.monthKey(nextPayoutDate);
  const cycleAlreadyIssued = cycles.some((c) => c.month === currentMonthKey);

  const totalEligibleAmount = eligibleInvestors.reduce((s, e) => s + e.total, 0);

  // Distribution chart data
  const distributionData = useMemo(() => {
    const list = [
      { name: 'أصول مقفلة (أقل من سنة)', value: portfolio.locked, color: '#0d3b2e' },
      { name: 'أصول متاحة للسحب', value: portfolio.available, color: '#1d4ed8' },
      { name: 'أرباح مستحقة غير مصروفة', value: portfolio.open, color: '#c9a227' },
      { name: 'أرباح مصروفة فعلياً', value: portfolio.paidProfit, color: '#059669' },
    ];
    return list.filter((item) => item.value > 0);
  }, [portfolio]);

  const formatYAxis = (val: number) => {
    if (val >= 1000000) return `$${(val / 1000000).toFixed(1)}M`;
    if (val >= 1000) return `$${(val / 1000).toFixed(0)}k`;
    return `$${val}`;
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Universal Download & Install Card on Dashboard */}
      <div className="bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] rounded-3xl p-4 sm:p-5 text-white border border-[#c9a227]/40 shadow-md">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#c9a227]/20 border border-[#c9a227]/50 text-[#c9a227] flex items-center justify-center shrink-0 shadow-inner">
              <Smartphone className="w-6 h-6 text-[#c9a227]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#c9a227] text-[#07261d]">
                  متاح لجميع المستخدمين والزوار
                </span>
                <span className="text-xs text-emerald-200 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>تثبيت فوري على الهواتف والكمبيوتر</span>
                </span>
              </div>
              <h2 className="text-base sm:text-lg font-black text-white mt-1">
                تحميل وتثبيت تطبيق عبدالله الصارم الاستثمارية
              </h2>
              <p className="text-xs text-emerald-100/80 mt-0.5 max-w-2xl leading-relaxed">
                يمكن لأي مستخدم تثبيت التطبيق بضغطة زر دون الحاجة لمتجر التطبيقات (PWA)، أو تنزيل ملف الـ APK المباشر للأندرويد، أو مسح الباركود بكاميرا الهاتف.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {/* Direct APK Download Button */}
            <a
              href="/downloads/alsarem-app.apk"
              download="alsarem-app.apk"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#c9a227] hover:bg-[#dcba44] active:scale-98 text-[#07261d] font-black text-xs transition shadow-sm"
              title="تحميل ملف APK المباشر للأندرويد"
            >
              <ArrowDownToLine className="w-4 h-4 text-[#07261d]" />
              <span>تحميل ملف APK</span>
            </a>

            {/* PWA Direct Install Button */}
            <button
              onClick={() => {
                if (isInstallable && onInstallApp) {
                  onInstallApp();
                } else if (onOpenGooglePlay) {
                  onOpenGooglePlay();
                }
              }}
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white text-[#0d3b2e] hover:bg-emerald-50 active:scale-98 font-black text-xs transition shadow-sm"
              title="تثبيت التطبيق على الشاشة الرئيسية كـ PWA"
            >
              <Download className="w-4 h-4 text-[#0d3b2e]" />
              <span>تثبيت فوري (PWA)</span>
            </button>

            {/* QR Code & More Options Button */}
            {onOpenGooglePlay && (
              <button
                onClick={onOpenGooglePlay}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-98 text-white font-bold text-xs border border-white/20 transition"
                title="عرض الباركود وتفاصيل التثبيت"
              >
                <QrCode className="w-4 h-4 text-[#c9a227]" />
                <span className="hidden sm:inline">الباركود</span>
              </button>
            )}

            {/* Direct link to clean download page */}
            <a
              href="/download"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 active:scale-98 text-white font-bold text-xs border border-white/20 transition"
              title="فتح صفحة التحميل المخصصة للهواتف"
            >
              <ExternalLink className="w-4 h-4 text-[#c9a227]" />
              <span className="hidden sm:inline">صفحة التحميل</span>
            </a>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* KPI 1: Total Invested */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-900/10 shadow-xs relative overflow-hidden group hover:border-[#c9a227]/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-gray-600">{t('dash.totalInvested')}</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0d3b2e] flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-[#0d3b2e]" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black text-[#0d3b2e]">
              {formatCurrency(portfolio.invested, lang)}
            </div>
            <div className="text-xs text-gray-500 mt-1 flex items-center gap-1 font-medium">
              <span>{portfolio.active} مستثمر نشط</span>
            </div>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-1 bg-gradient-to-r from-[#0d3b2e] to-[#c9a227]" />
        </div>

        {/* KPI 2: Accrued Profit */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-900/10 shadow-xs relative overflow-hidden group hover:border-[#c9a227]/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-gray-600">{t('dash.totalProfit')}</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
              <DollarSign className="w-5 h-5 text-[#c9a227]" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black text-amber-700">
              {formatCurrency(portfolio.open, lang)}
            </div>
            <div className="text-xs text-gray-500 mt-1 font-medium">
              <span>تم صرف: {formatCurrency(portfolio.paidProfit, lang)}</span>
            </div>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-1 bg-[#c9a227]" />
        </div>

        {/* KPI 3: Available for withdrawal */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-900/10 shadow-xs relative overflow-hidden group hover:border-[#c9a227]/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-gray-600">{t('dash.available')}</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
              <Unlock className="w-5 h-5 text-blue-700" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black text-blue-800">
              {formatCurrency(portfolio.available, lang)}
            </div>
            <div className="text-xs text-gray-500 mt-1 font-medium">
              <span>أصل مقفل: {formatCurrency(portfolio.locked, lang)}</span>
            </div>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-1 bg-blue-600" />
        </div>

        {/* KPI 4: Active Investors */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-emerald-900/10 shadow-xs relative overflow-hidden group hover:border-[#c9a227]/40 transition">
          <div className="flex items-center justify-between">
            <span className="text-xs sm:text-sm font-bold text-gray-600">{t('dash.investors')}</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-[#0d3b2e] flex items-center justify-center">
              <Users className="w-5 h-5 text-[#0d3b2e]" />
            </div>
          </div>
          <div className="mt-3">
            <div className="text-xl sm:text-2xl font-black text-[#0d3b2e]">
              {portfolio.count}
            </div>
            <div className="text-xs text-gray-500 mt-1 font-medium">
              <span>{portfolio.active} لديهم محافظ استثمارية نشطة</span>
            </div>
          </div>
          <div className="absolute bottom-0 inset-x-0 h-1 bg-emerald-800" />
        </div>
      </div>

      {/* Interactive Recharts Analytics Card */}
      <div className="bg-white rounded-3xl p-4 sm:p-6 border border-[#e2e7e4] shadow-xs space-y-4">
        {/* Header & Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-gray-100">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="p-2 rounded-xl bg-emerald-50 text-[#0d3b2e]">
                <BarChart3 className="w-5 h-5 text-[#0d3b2e]" />
              </span>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e] flex items-center gap-2">
                  <span>تحليلات ورسوم بيانية لنمو الاستثمارات والأرباح</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#c9a227]/15 text-[#917112] border border-[#c9a227]/30">
                    مباشر (USD $)
                  </span>
                </h3>
                <p className="text-xs text-gray-400 mt-0.5">
                  رصد بياني فوري لحجم رأس المال المستثمر، وتدفق التوريدات الجديدة، ومسار صرف الأرباح
                </p>
              </div>
            </div>
          </div>

          {/* Chart Controls Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            {/* View Switcher */}
            <div className="bg-gray-100 p-1 rounded-xl flex items-center text-xs font-bold text-gray-600">
              <button
                type="button"
                onClick={() => setChartView('area')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  chartView === 'area'
                    ? 'bg-white text-[#0d3b2e] shadow-xs font-black'
                    : 'hover:text-gray-900'
                }`}
              >
                <TrendingUp className="w-3.5 h-3.5 text-[#0d3b2e]" />
                <span>نمو المحفظة</span>
              </button>
              <button
                type="button"
                onClick={() => setChartView('bars')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  chartView === 'bars'
                    ? 'bg-white text-[#0d3b2e] shadow-xs font-black'
                    : 'hover:text-gray-900'
                }`}
              >
                <Layers className="w-3.5 h-3.5 text-[#c9a227]" />
                <span>التوريدات والصرف</span>
              </button>
              <button
                type="button"
                onClick={() => setChartView('distribution')}
                className={`px-3 py-1.5 rounded-lg transition flex items-center gap-1.5 ${
                  chartView === 'distribution'
                    ? 'bg-white text-[#0d3b2e] shadow-xs font-black'
                    : 'hover:text-gray-900'
                }`}
              >
                <PieIcon className="w-3.5 h-3.5 text-blue-600" />
                <span>توزيع المحفظة</span>
              </button>
            </div>

            {/* Time Period Selector (for Area & Bars) */}
            {chartView !== 'distribution' && (
              <div className="bg-gray-100 p-1 rounded-xl flex items-center text-xs font-bold text-gray-600">
                <button
                  type="button"
                  onClick={() => setTimeRange(6)}
                  className={`px-2.5 py-1.5 rounded-lg transition ${
                    timeRange === 6 ? 'bg-white text-[#0d3b2e] shadow-xs font-black' : 'hover:text-gray-900'
                  }`}
                >
                  آخر 6 أشهر
                </button>
                <button
                  type="button"
                  onClick={() => setTimeRange(12)}
                  className={`px-2.5 py-1.5 rounded-lg transition ${
                    timeRange === 12 ? 'bg-white text-[#0d3b2e] shadow-xs font-black' : 'hover:text-gray-900'
                  }`}
                >
                  آخر 12 شهر
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Chart View Content */}
        {chartView === 'area' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-gray-500 px-1">
              <span className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-[#0d3b2e]" />
                <strong className="text-gray-700">رأس المال المستثمر الفعلي ($)</strong>
              </span>
              <span className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-[#c9a227]" />
                <strong className="text-gray-700">الأرباح المتراكمة المحسوبة ($)</strong>
              </span>
            </div>

            <div className="w-full h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={monthlyAnalytics}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="colorInvested" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0d3b2e" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#0d3b2e" stopOpacity={0.05} />
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#c9a227" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#c9a227" stopOpacity={0.1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f3f1" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#6b7280', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatYAxis}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={55}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-gray-200 text-xs space-y-1.5 min-w-48 text-right">
                            <p className="font-extrabold text-[#0d3b2e] pb-1 border-b border-gray-100">{label}</p>
                            {payload.map((entry: any, index: number) => (
                              <div key={`item-${index}`} className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5 font-bold" style={{ color: entry.color }}>
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                                  <span>{entry.name}:</span>
                                </span>
                                <span className="font-mono font-black text-gray-900">
                                  {formatCurrency(Number(entry.value), lang)}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="invested"
                    name="رأس المال التراكمي"
                    stroke="#0d3b2e"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#colorInvested)"
                  />
                  <Area
                    type="monotone"
                    dataKey="profitAccrued"
                    name="الأرباح المتراكمة"
                    stroke="#c9a227"
                    strokeWidth={2}
                    fillOpacity={1}
                    fill="url(#colorProfit)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {chartView === 'bars' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs text-gray-500 px-1">
              <span className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-[#0d3b2e]" />
                <strong className="text-gray-700">توريدات الشهر الجديدة ($)</strong>
              </span>
              <span className="flex items-center gap-2">
                <span className="inline-block w-3 h-3 rounded-full bg-[#c9a227]" />
                <strong className="text-gray-700">مبالغ الصرف المنفذة ($)</strong>
              </span>
            </div>

            <div className="w-full h-72 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={monthlyAnalytics}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f3f1" />
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#6b7280', fontSize: 11, fontWeight: 600 }}
                    axisLine={{ stroke: '#e5e7eb' }}
                    tickLine={false}
                  />
                  <YAxis
                    tickFormatter={formatYAxis}
                    tick={{ fill: '#6b7280', fontSize: 11 }}
                    axisLine={false}
                    tickLine={false}
                    width={55}
                  />
                  <Tooltip
                    content={({ active, payload, label }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-white/95 backdrop-blur-md p-3.5 rounded-2xl shadow-xl border border-gray-200 text-xs space-y-1.5 min-w-48 text-right">
                            <p className="font-extrabold text-[#0d3b2e] pb-1 border-b border-gray-100">{label}</p>
                            {payload.map((entry: any, index: number) => (
                              <div key={`item-${index}`} className="flex items-center justify-between gap-3">
                                <span className="flex items-center gap-1.5 font-bold" style={{ color: entry.color }}>
                                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                                  <span>{entry.name}:</span>
                                </span>
                                <span className="font-mono font-black text-gray-900">
                                  {formatCurrency(Number(entry.value), lang)}
                                </span>
                              </div>
                            ))}
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar
                    dataKey="monthlyDeposit"
                    name="توريدات جديدة"
                    fill="#0d3b2e"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="payoutsAmount"
                    name="مبالغ مصروفة"
                    fill="#c9a227"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}

        {chartView === 'distribution' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            <div className="w-full h-72 flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const data = payload[0];
                        return (
                          <div className="bg-white/95 backdrop-blur-md p-3 rounded-2xl shadow-xl border border-gray-200 text-xs text-right">
                            <p className="font-extrabold text-gray-800">{data.name}</p>
                            <p className="font-mono font-black text-[#0d3b2e] text-sm mt-0.5">
                              {formatCurrency(Number(data.value), lang)}
                            </p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Pie
                    data={distributionData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={95}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {distributionData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] font-bold text-gray-400">إجمالي المحفظة</span>
                <span className="text-base sm:text-lg font-black text-[#0d3b2e]">
                  {formatCurrency(portfolio.invested + portfolio.open, lang)}
                </span>
              </div>
            </div>

            {/* Breakdown details */}
            <div className="space-y-2.5 p-3 rounded-2xl bg-gray-50 border border-gray-100">
              {distributionData.map((item, idx) => {
                const total = portfolio.invested + portfolio.open + portfolio.paidProfit || 1;
                const pct = ((item.value / total) * 100).toFixed(1);
                return (
                  <div key={idx} className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="font-bold text-gray-800">{item.name}</span>
                    </div>
                    <div className="text-right flex items-center gap-2">
                      <span className="font-mono font-bold text-gray-500">({pct}%)</span>
                      <span className="font-mono font-black text-gray-900">{formatCurrency(item.value, lang)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Grid: Next Payout Cycle & Eligible Investors */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
        {/* Next Payout Cycle Box (1 col) */}
        <div className="bg-gradient-to-br from-[#0d3b2e] to-[#07261d] text-white rounded-2xl p-5 sm:p-6 shadow-md border border-[#c9a227]/30 flex flex-col justify-between relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#c9a227] uppercase tracking-wider">
                {t('dash.nextCycle')}
              </span>
              <span className="px-2.5 py-1 rounded-full text-[11px] font-black bg-white/10 text-white border border-white/15">
                {daysToPayout <= 0
                  ? t('dash.today')
                  : `${daysToPayout} ${t('dash.day')} ${t('dash.daysLeft')}`}
              </span>
            </div>

            <div className="mt-4">
              <div className="text-2xl sm:text-3xl font-black text-white flex items-center gap-2">
                <Calendar className="w-7 h-7 text-[#c9a227]" />
                <span>{nextPayoutDate}</span>
              </div>
              <p className="text-xs text-emerald-200/80 mt-1">
                الصرف في اليوم {1} من كل شهر ميلادي وفق سياسة المنشأة
              </p>
            </div>

            <div className="mt-5 p-3.5 rounded-xl bg-white/8 border border-white/10 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-emerald-100/70">المستحقون للصرف:</span>
                <span className="font-bold text-white">{eligibleInvestors.length} مستثمر</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-emerald-100/70">إجمالي المبالغ المستحقة:</span>
                <span className="font-extrabold text-[#c9a227]">
                  {formatCurrency(totalEligibleAmount, lang)}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-white/10 flex flex-col sm:flex-row gap-2 relative z-10">
            <button
              onClick={onOpenNewCycle}
              disabled={cycleAlreadyIssued}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs transition ${
                cycleAlreadyIssued
                  ? 'bg-white/10 text-white/50 cursor-not-allowed'
                  : 'bg-[#c9a227] text-[#141a17] hover:bg-[#dcb84a] active:scale-98 shadow-sm'
              }`}
            >
              <Coins className="w-4 h-4" />
              <span>{cycleAlreadyIssued ? 'تم إصدار دورة هذا الشهر' : t('action.newCycle')}</span>
            </button>

            <button
              onClick={() => onPrintPayoutList(nextPayoutDate)}
              className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs bg-white/10 text-white hover:bg-white/15 transition border border-white/15"
            >
              <Printer className="w-4 h-4 text-emerald-300" />
              <span>{t('action.printList')}</span>
            </button>
          </div>

          {/* Decorative background circle */}
          <div className="absolute -bottom-10 -right-10 w-44 h-44 rounded-full bg-[#c9a227]/10 pointer-events-none blur-2xl" />
        </div>

        {/* Eligible Investors list preview (2 cols) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-[#0d3b2e] text-sm sm:text-base">
                  {t('dash.eligibleSoon')}
                </h3>
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-[#0d3b2e]">
                  {eligibleInvestors.length}
                </span>
              </div>
              <button
                onClick={() => onNavigate('investors')}
                className="text-xs font-bold text-[#0d3b2e] hover:text-[#c9a227] flex items-center gap-1 transition"
              >
                <span>عرض الكل</span>
                <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
              </button>
            </div>

            {/* List */}
            {eligibleInvestors.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-xs sm:text-sm">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <span>{t('dash.noEligible')}</span>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto mt-1 pr-1">
                {eligibleInvestors.slice(0, 5).map((e) => (
                  <div
                    key={e.investor.id}
                    className="py-2.5 flex items-center justify-between gap-3 hover:bg-gray-50/80 px-2 rounded-xl transition"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm text-gray-900 truncate">
                          {lang === 'ar' ? e.investor.nameAr : e.investor.nameEn}
                        </span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-gray-100 text-gray-600">
                          {e.investor.accountNo}
                        </span>
                        {e.matured && (
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                            متاح أصل
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-gray-500 truncate mt-0.5">
                        رأس المال: {formatCurrency(e.invested, lang)} · نسبة الربح: {e.rate}%
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-black text-xs sm:text-sm text-amber-700">
                        {formatCurrency(e.profit, lang)}
                      </div>
                      <button
                        onClick={() => onOpenStatement(e.investor.id)}
                        className="text-[10px] text-[#0d3b2e] hover:underline font-bold"
                      >
                        كشف حساب
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-xs text-gray-500">
            <span>نسبة أرباح يومية Actual/365</span>
            <span>الصرف شهري في اليوم المحدد</span>
          </div>
        </div>
      </div>

      {/* Recent Activity Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs">
        <div className="flex items-center justify-between pb-3 border-b border-gray-100">
          <h3 className="font-extrabold text-[#0d3b2e] text-sm sm:text-base">
            {t('dash.recent')}
          </h3>
          <button
            onClick={() => onNavigate('deposits')}
            className="text-xs font-bold text-[#0d3b2e] hover:text-[#c9a227] flex items-center gap-1 transition"
          >
            <span>سجل التوريدات</span>
            <ChevronRight className="w-3.5 h-3.5 rtl:rotate-180" />
          </button>
        </div>

        {recentDeposits.length === 0 ? (
          <div className="py-8 text-center text-gray-400 text-xs">لا توجد عمليات توريد مسجلة بعد.</div>
        ) : (
          <div className="overflow-x-auto mt-2">
            <table className="w-full text-right text-xs">
              <thead>
                <tr className="border-b border-gray-100 text-gray-500">
                  <th className="py-2 px-3 font-semibold">رقم السند</th>
                  <th className="py-2 px-3 font-semibold">المستثمر</th>
                  <th className="py-2 px-3 font-semibold">التاريخ</th>
                  <th className="py-2 px-3 font-semibold text-right">المبلغ</th>
                  <th className="py-2 px-3 font-semibold text-center">إجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {recentDeposits.slice(0, 5).map((d) => {
                  const inv = investors.find((i) => i.id === d.investorId);
                  return (
                    <tr key={d.id} className="hover:bg-gray-50/70 transition">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#0d3b2e]">
                        {d.receiptNo}
                      </td>
                      <td className="py-2.5 px-3 font-medium text-gray-900">
                        {inv ? (lang === 'ar' ? inv.nameAr : inv.nameEn) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-gray-500">{formatDate(d.date)}</td>
                      <td className="py-2.5 px-3 text-right font-black text-[#0d3b2e]">
                        {formatCurrency(d.amount, lang)}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          onClick={() => onOpenReceipt(d.id)}
                          className="px-2 py-1 rounded-md text-[11px] font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 transition inline-flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3 text-[#c9a227]" />
                          <span>سند</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Google AdSense / Sponsor Ad Banner */}
      <AdBanner label="إعلان معتمد / Sponsored by Google AdSense" />
    </div>
  );
};
