import React, { useState } from 'react';
import {
  Coins,
  Calendar,
  Printer,
  FileText,
  CheckCircle2,
  AlertCircle,
  Eye,
  ChevronDown,
  ChevronUp,
  PlusCircle,
  Clock,
  Sparkles,
  Plus,
  X,
  Layers,
} from 'lucide-react';
import {
  EligibleInvestor,
  Investor,
  Language,
  Payout,
  PayoutCycle,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate, getMonthLabel } from '../lib/i18n';
import { CalcUtil } from '../lib/calc';

interface PayoutsViewProps {
  lang: Language;
  cycles: PayoutCycle[];
  payouts: Payout[];
  investors: Investor[];
  eligibleInvestors: EligibleInvestor[];
  onGenerateCycle: (month: string, date: string, picks: Record<string, { includeProfit: boolean; includePrincipal: boolean }>) => void;
  onOpenPaymentVoucher: (payoutId: string) => void;
  onPrintPayoutList: (date: string, cycleId?: string) => void;
  payoutDay: number;
  onCreateManualPayout?: (data: {
    investorId: string;
    date: string;
    profit: number;
    principal: number;
    method: 'transfer' | 'cash' | 'cheque' | 'app';
    ref: string;
    note: string;
    isUnrestricted: boolean;
  }) => void;
}

export const PayoutsView: React.FC<PayoutsViewProps> = ({
  lang,
  cycles,
  payouts,
  investors,
  eligibleInvestors,
  onGenerateCycle,
  onOpenPaymentVoucher,
  onPrintPayoutList,
  payoutDay,
  onCreateManualPayout,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedCycleId, setSelectedCycleId] = useState<string | null>(cycles[0]?.id || null);

  // New Cycle form
  const today = CalcUtil.today();
  const defaultMonth = CalcUtil.monthKey(today);
  const [cycleMonth, setCycleMonth] = useState(defaultMonth);
  const [cycleDate, setCycleDate] = useState(CalcUtil.clampDateToMonth(defaultMonth, payoutDay));

  // Investor picks: { investorId: { includeProfit: boolean, includePrincipal: boolean } }
  const [picks, setPicks] = useState<Record<string, { includeProfit: boolean; includePrincipal: boolean }>>(() => {
    const init: Record<string, { includeProfit: boolean; includePrincipal: boolean }> = {};
    eligibleInvestors.forEach((e) => {
      init[e.investor.id] = { includeProfit: true, includePrincipal: false };
    });
    return init;
  });

  const openNewCycleModal = () => {
    const initPicks: Record<string, { includeProfit: boolean; includePrincipal: boolean }> = {};
    eligibleInvestors.forEach((e) => {
      initPicks[e.investor.id] = { includeProfit: true, includePrincipal: false };
    });
    setPicks(initPicks);
    setCycleMonth(CalcUtil.monthKey(today));
    setCycleDate(CalcUtil.clampDateToMonth(CalcUtil.monthKey(today), payoutDay));
    setIsModalOpen(true);
  };

  const handleMonthChange = (m: string) => {
    setCycleMonth(m);
    setCycleDate(CalcUtil.clampDateToMonth(m, payoutDay));
  };

  const toggleProfit = (invId: string, val: boolean) => {
    setPicks((prev) => ({
      ...prev,
      [invId]: { ...prev[invId], includeProfit: val },
    }));
  };

  const togglePrincipal = (invId: string, val: boolean) => {
    setPicks((prev) => ({
      ...prev,
      [invId]: { ...prev[invId], includePrincipal: val },
    }));
  };

  const handleIssueCycle = (e: React.FormEvent) => {
    e.preventDefault();
    const existing = cycles.find((c) => c.month === cycleMonth);
    if (existing) {
      alert(`شهر ${cycleMonth} تم إصدار دورة صرف له مسبقاً برقم ${existing.no}`);
      return;
    }

    onGenerateCycle(cycleMonth, cycleDate, picks);
    setIsModalOpen(false);
  };

  const [activeTab, setActiveTab] = useState<'cycles' | 'unrestricted' | 'all'>('cycles');

  // Manual Unrestricted Payout Form State
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualInvId, setManualInvId] = useState(investors[0]?.id || '');
  const [manualDate, setManualDate] = useState(CalcUtil.today());
  const [manualProfit, setManualProfit] = useState<number>(0);
  const [manualPrincipal, setManualPrincipal] = useState<number>(0);
  const [manualMethod, setManualMethod] = useState<'transfer' | 'cash' | 'cheque' | 'app'>('transfer');
  const [manualRef, setManualRef] = useState('');
  const [manualNote, setManualNote] = useState('سند صرف مالي حر (غير مقيد بالمدة الزمنية)');
  const [isUnrestrictedChecked, setIsUnrestrictedChecked] = useState(true);

  const openManualModal = () => {
    setManualInvId(investors[0]?.id || '');
    setManualDate(CalcUtil.today());
    setManualProfit(500);
    setManualPrincipal(0);
    setManualMethod('transfer');
    setManualRef(`PAY-FREE-${Math.floor(100000 + Math.random() * 900000)}`);
    setManualNote('سند صرف مالي حر (غير مقيد بالمدة الزمنية)');
    setIsUnrestrictedChecked(true);
    setIsManualModalOpen(true);
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualInvId) {
      alert('يرجى اختيار المستثمر');
      return;
    }
    if (manualProfit <= 0 && manualPrincipal <= 0) {
      alert('يرجى إدخال مبلغ الأرباح أو رأس المال المصروف');
      return;
    }
    if (onCreateManualPayout) {
      onCreateManualPayout({
        investorId: manualInvId,
        date: manualDate,
        profit: Number(manualProfit) || 0,
        principal: Number(manualPrincipal) || 0,
        method: manualMethod,
        ref: manualRef || `VCH-${Math.floor(100000 + Math.random() * 900000)}`,
        note: manualNote,
        isUnrestricted: isUnrestrictedChecked,
      });
    }
    setIsManualModalOpen(false);
  };

  // Selected cycle details
  const activeCycle = cycles.find((c) => c.id === selectedCycleId);
  const cyclePayouts = payouts.filter((p) => p.cycleId === selectedCycleId);
  const totalCycleProfit = cyclePayouts.reduce((s, p) => s + p.profit, 0);
  const totalCyclePrincipal = cyclePayouts.reduce((s, p) => s + p.principal, 0);

  const unrestrictedPayouts = payouts.filter((p) => p.isUnrestricted || p.cycleId === null);

  return (
    <div className="space-y-4">
      {/* Top Banner & Action */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div>
          <h2 className="font-extrabold text-[#0d3b2e] text-base sm:text-lg flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#c9a227]" />
            <span>دورات الصرف الشهرية وسندات الدفع</span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            تسوية أرباح المستثمرين شهرياً من تاريخ آخر تسوية لكل شريحة دون تكرار
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onCreateManualPayout && (
            <button
              onClick={openManualModal}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#c9a227] text-[#07261d] hover:bg-[#dfbc7e] active:scale-98 transition shadow-xs cursor-pointer"
            >
              <FileText className="w-4 h-4 text-[#07261d]" />
              <span>سند صرف غير مقيد بالمدة</span>
            </button>
          )}

          <button
            onClick={() => onPrintPayoutList(today, activeCycle?.id)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
          >
            <Printer className="w-4 h-4 text-gray-600" />
            <span>{t('action.printList')}</span>
          </button>

          <button
            onClick={openNewCycleModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-xs"
          >
            <Coins className="w-4 h-4 text-[#c9a227]" />
            <span>{t('action.newCycle')}</span>
          </button>
        </div>
      </div>

      {/* Tabs: Cycles vs Unrestricted Payouts vs All */}
      <div className="flex border-b border-gray-200 bg-white rounded-2xl p-1 shadow-xs">
        <button
          onClick={() => setActiveTab('cycles')}
          className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition ${
            activeTab === 'cycles'
              ? 'bg-[#0d3b2e] text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          سجل دورات الصرف الشهرية ({cycles.length})
        </button>
        <button
          onClick={() => setActiveTab('unrestricted')}
          className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeTab === 'unrestricted'
              ? 'bg-[#0d3b2e] text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-[#c9a227]" />
          <span>سندات الصرف غير المقيدة ({unrestrictedPayouts.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('all')}
          className={`flex-1 py-2 text-xs sm:text-sm font-bold rounded-xl transition ${
            activeTab === 'all'
              ? 'bg-[#0d3b2e] text-white shadow-xs'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          كافة السندات ({payouts.length})
        </button>
      </div>

      {/* Main Content Area based on Tab */}
      {activeTab === 'cycles' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* Cycles list (1 col) */}
          <div className="bg-white rounded-2xl p-4 border border-[#e2e7e4] shadow-xs space-y-3">
            <h3 className="font-extrabold text-sm text-[#0d3b2e] pb-2 border-b border-gray-100">
              سجل دورات الصرف ({cycles.length})
            </h3>

            {cycles.length === 0 ? (
              <div className="py-12 text-center text-gray-400 text-xs">
                لم تصدر أي دورة صرف بعد. اضغط "دورة صرف جديدة" أعلاه.
              </div>
            ) : (
              <div className="space-y-2 max-h-[500px] overflow-y-auto pr-1">
                {cycles.map((c) => {
                  const isSelected = c.id === selectedCycleId;
                  const cPayouts = payouts.filter((p) => p.cycleId === c.id);
                  const cTotal = cPayouts.reduce((s, p) => s + p.profit + p.principal, 0);
                  return (
                    <button
                      key={c.id}
                      onClick={() => setSelectedCycleId(c.id)}
                      className={`w-full text-right p-3 rounded-xl border transition-all ${
                        isSelected
                          ? 'border-[#0d3b2e] bg-emerald-50/60 shadow-xs ring-1 ring-[#0d3b2e]'
                          : 'border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-black text-xs text-[#0d3b2e]">
                          دورة {getMonthLabel(c.month, lang)}
                        </span>
                        <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-white text-gray-700 border">
                          {c.no}
                        </span>
                      </div>

                      <div className="text-[11px] text-gray-500 mt-1 flex justify-between">
                        <span>تاريخ: {formatDate(c.date)}</span>
                        <span>{cPayouts.length} سند دفع</span>
                      </div>

                      <div className="mt-2 text-xs font-black text-amber-800 flex justify-between pt-1.5 border-t border-gray-100">
                        <span className="text-[10px] text-gray-400">الإجمالي:</span>
                        <span>{formatCurrency(cTotal, lang)}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Cycle Detail View (2 cols) */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs space-y-4">
            {activeCycle ? (
              <>
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-base text-[#0d3b2e]">
                        تفاصيل دورة {getMonthLabel(activeCycle.month, lang)}
                      </h3>
                      <span className="font-mono text-xs px-2 py-0.5 rounded bg-emerald-100 text-[#0d3b2e] font-bold">
                        {activeCycle.no}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">
                      تاريخ التنفيذ: {formatDate(activeCycle.date)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => onPrintPayoutList(activeCycle.date, activeCycle.id)}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d]"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#c9a227]" />
                      <span>طباعة كشف التوقيعات</span>
                    </button>
                  </div>
                </div>

                {/* Cycle quick stats */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-gray-50 border border-gray-200/80 text-center text-xs">
                  <div>
                    <span className="text-[10px] text-gray-500 block">أرباح مصروفة</span>
                    <span className="font-black text-amber-700 text-sm">
                      {formatCurrency(totalCycleProfit, lang)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">أصول مسحوبة</span>
                    <span className="font-black text-blue-700 text-sm">
                      {formatCurrency(totalCyclePrincipal, lang)}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-gray-500 block">إجمالي الصرف</span>
                    <span className="font-black text-[#0d3b2e] text-sm">
                      {formatCurrency(totalCycleProfit + totalCyclePrincipal, lang)}
                    </span>
                  </div>
                </div>

                {/* Vouchers list */}
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-[#fafbfa] text-gray-600 border-b border-gray-200">
                      <tr>
                        <th className="py-2.5 px-3 font-bold">رقم السند</th>
                        <th className="py-2.5 px-3 font-bold">المستثمر</th>
                        <th className="py-2.5 px-3 font-bold text-right">أرباح</th>
                        <th className="py-2.5 px-3 font-bold text-right">رأس مال</th>
                        <th className="py-2.5 px-3 font-bold text-right">الإجمالي</th>
                        <th className="py-2.5 px-3 font-bold text-center">سند الدفع</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {cyclePayouts.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-gray-400">
                            لا توجد سندات في هذه الدورة
                          </td>
                        </tr>
                      ) : (
                        cyclePayouts.map((p) => {
                          const inv = investors.find((i) => i.id === p.investorId);
                          const total = p.profit + p.principal;
                          return (
                            <tr key={p.id} className="hover:bg-gray-50/70 transition">
                              <td className="py-2.5 px-3 font-mono font-bold text-[#0d3b2e]">
                                {p.paymentNo}
                              </td>
                              <td className="py-2.5 px-3">
                                <span className="font-bold text-gray-900 block">
                                  {inv ? (lang === 'ar' ? inv.nameAr : inv.nameEn) : '—'}
                                </span>
                                <span className="font-mono text-[10px] text-gray-400">
                                  {inv ? inv.accountNo : ''}
                                </span>
                              </td>
                              <td className="py-2.5 px-3 text-right font-black text-amber-700">
                                {formatCurrency(p.profit, lang)}
                              </td>
                              <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                                {p.principal > 0 ? formatCurrency(p.principal, lang) : '—'}
                              </td>
                              <td className="py-2.5 px-3 text-right font-black text-gray-900">
                                {formatCurrency(total, lang)}
                              </td>
                              <td className="py-2.5 px-3 text-center">
                                <button
                                  onClick={() => onOpenPaymentVoucher(p.id)}
                                  className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 transition inline-flex items-center gap-1"
                                >
                                  <FileText className="w-3.5 h-3.5 text-[#c9a227]" />
                                  <span>سند صرف</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            ) : (
              <div className="py-24 text-center text-gray-400 text-xs">
                اختر دورة صرف من القائمة الجانبية لعرض تفاصيلها وسنداتها
              </div>
            )}
          </div>
        </div>
      )}

      {/* Unrestricted Payouts Tab View */}
      {activeTab === 'unrestricted' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div>
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#c9a227]" />
                <h3 className="font-black text-base text-[#0d3b2e]">
                  سندات الصرف الحرة (غير المقيدة بالمدة الزمنية)
                </h3>
                <span className="font-bold text-xs px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-200">
                  {unrestrictedPayouts.length} سند
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                سندات صرف استثنائية تم إنشاؤها يدوياً لأي مستثمر دون اشتراط إكمال المدة الزمنية أو مواعيد الدورات الدورية
              </p>
            </div>

            {onCreateManualPayout && (
              <button
                onClick={openManualModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#c9a227] text-[#07261d] hover:bg-[#dfbc7e] active:scale-98 transition shadow-xs cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#07261d]" />
                <span>إنشاء سند صرف حر جديد</span>
              </button>
            )}
          </div>

          {/* Quick Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200">
              <span className="text-[11px] font-bold text-amber-800 block">إجمالي الأرباح المصروفة حراً</span>
              <span className="text-lg font-black text-amber-900">
                {formatCurrency(unrestrictedPayouts.reduce((s, p) => s + p.profit, 0), lang)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200">
              <span className="text-[11px] font-bold text-blue-800 block">إجمالي أصل رأس المال المصروف</span>
              <span className="text-lg font-black text-blue-900">
                {formatCurrency(unrestrictedPayouts.reduce((s, p) => s + p.principal, 0), lang)}
              </span>
            </div>
            <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200">
              <span className="text-[11px] font-bold text-emerald-800 block">إجمالي مبالغ السندات الحرة</span>
              <span className="text-lg font-black text-[#0d3b2e]">
                {formatCurrency(unrestrictedPayouts.reduce((s, p) => s + p.profit + p.principal, 0), lang)}
              </span>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#fafbfa] text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="py-2.5 px-3 font-bold">رقم السند</th>
                  <th className="py-2.5 px-3 font-bold">التاريخ</th>
                  <th className="py-2.5 px-3 font-bold">المستثمر</th>
                  <th className="py-2.5 px-3 font-bold text-right">أرباح</th>
                  <th className="py-2.5 px-3 font-bold text-right">رأس مال</th>
                  <th className="py-2.5 px-3 font-bold text-right">الإجمالي</th>
                  <th className="py-2.5 px-3 font-bold">طريقة الصرف</th>
                  <th className="py-2.5 px-3 font-bold">البيان / الملاحظة</th>
                  <th className="py-2.5 px-3 font-bold text-center">الإجراء</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {unrestrictedPayouts.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-gray-400">
                      لا توجد سندات صرف حرة حتى الآن. يمكنك إنشاء أول سند بالضغط على "إنشاء سند صرف حر جديد".
                    </td>
                  </tr>
                ) : (
                  unrestrictedPayouts.map((p) => {
                    const inv = investors.find((i) => i.id === p.investorId);
                    const total = p.profit + p.principal;
                    return (
                      <tr key={p.id} className="hover:bg-amber-50/30 transition">
                        <td className="py-2.5 px-3 font-mono font-bold text-amber-800">
                          {p.paymentNo}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-gray-600">
                          {formatDate(p.date)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-gray-900 block">
                            {inv ? (lang === 'ar' ? inv.nameAr : inv.nameEn) : '—'}
                          </span>
                          <span className="font-mono text-[10px] text-gray-400">
                            {inv ? inv.accountNo : ''}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-amber-700">
                          {p.profit > 0 ? formatCurrency(p.profit, lang) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                          {p.principal > 0 ? formatCurrency(p.principal, lang) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-gray-900">
                          {formatCurrency(total, lang)}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-gray-600">
                          <span className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 text-[11px]">
                            {p.method}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-gray-500 max-w-xs truncate text-[11px]">
                          {p.note || 'سند صرف حر'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => onOpenPaymentVoucher(p.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#c9a227]/20 text-[#07261d] hover:bg-[#c9a227]/30 transition inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#07261d]" />
                            <span>عرض وطباعة السند</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* All Payouts Tab View */}
      {activeTab === 'all' && (
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-gray-100">
            <div>
              <h3 className="font-black text-base text-[#0d3b2e]">
                السجل الشامل لكافة سندات الصرف ({payouts.length})
              </h3>
              <p className="text-xs text-gray-500 mt-0.5">
                تضم جميع السندات الصادرة سواء عبر الدورات الشهرية المعتمدة أو السندات الحرة غير المقيدة
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-[#fafbfa] text-gray-600 border-b border-gray-200">
                <tr>
                  <th className="py-2.5 px-3 font-bold">رقم السند</th>
                  <th className="py-2.5 px-3 font-bold">التاريخ</th>
                  <th className="py-2.5 px-3 font-bold">المستثمر</th>
                  <th className="py-2.5 px-3 font-bold">النوع والصفة</th>
                  <th className="py-2.5 px-3 font-bold text-right">أرباح</th>
                  <th className="py-2.5 px-3 font-bold text-right">رأس مال</th>
                  <th className="py-2.5 px-3 font-bold text-right">الإجمالي</th>
                  <th className="py-2.5 px-3 font-bold text-center">السند</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {payouts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-gray-400">
                      لا توجد أي سندات صرف مسجلة في النظام
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => {
                    const inv = investors.find((i) => i.id === p.investorId);
                    const total = p.profit + p.principal;
                    const isFree = p.isUnrestricted || p.cycleId === null;
                    return (
                      <tr key={p.id} className="hover:bg-gray-50/70 transition">
                        <td className="py-2.5 px-3 font-mono font-bold text-[#0d3b2e]">
                          {p.paymentNo}
                        </td>
                        <td className="py-2.5 px-3 font-medium text-gray-600">
                          {formatDate(p.date)}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-bold text-gray-900 block">
                            {inv ? (lang === 'ar' ? inv.nameAr : inv.nameEn) : '—'}
                          </span>
                          <span className="font-mono text-[10px] text-gray-400">
                            {inv ? inv.accountNo : ''}
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {isFree ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100 text-amber-900 border border-amber-300">
                              <Sparkles className="w-2.5 h-2.5 text-amber-700" />
                              <span>غير مقيد بالمدة</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                              <Coins className="w-2.5 h-2.5 text-emerald-600" />
                              <span>دورة شهرية معتمدة</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-amber-700">
                          {p.profit > 0 ? formatCurrency(p.profit, lang) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-blue-700">
                          {p.principal > 0 ? formatCurrency(p.principal, lang) : '—'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-black text-gray-900">
                          {formatCurrency(total, lang)}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <button
                            onClick={() => onOpenPaymentVoucher(p.id)}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 transition inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5 text-[#c9a227]" />
                            <span>سند صرف</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* New Payout Cycle Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-gray-200 overflow-hidden my-8">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-base sm:text-lg flex items-center gap-2">
                <Coins className="w-5 h-5 text-[#c9a227]" />
                <span>{t('cyc.newTitle')}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white/70 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleIssueCycle} className="p-4 sm:p-6 space-y-4 max-h-[78dvh] overflow-y-auto overscroll-contain">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('cyc.month')} *
                  </label>
                  <input
                    type="month"
                    required
                    value={cycleMonth}
                    onChange={(e) => handleMonthChange(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('cyc.date')} *
                  </label>
                  <input
                    type="date"
                    required
                    value={cycleDate}
                    onChange={(e) => setCycleDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                  />
                </div>
              </div>

              {/* Eligible list selection */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-bold text-gray-700">
                    المستثمرون المستحقون في هذا التاريخ ({eligibleInvestors.length})
                  </label>
                  <span className="text-[11px] text-gray-500">
                    حدد المبالغ المراد صرفها لكل مستثمر
                  </span>
                </div>

                {eligibleInvestors.length === 0 ? (
                  <div className="p-8 text-center text-gray-400 bg-gray-50 rounded-xl text-xs">
                    {t('cyc.none')}
                  </div>
                ) : (
                  <div className="border border-gray-200 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-[#fafbfa] text-gray-600 border-b">
                        <tr>
                          <th className="p-2.5 font-bold">المستثمر</th>
                          <th className="p-2.5 font-bold text-right">أرباح مستحقة</th>
                          <th className="p-2.5 font-bold text-center">صرف الأرباح</th>
                          <th className="p-2.5 font-bold text-right">أصل متاح</th>
                          <th className="p-2.5 font-bold text-center">سحب الأصل</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {eligibleInvestors.map((e) => {
                          const p = picks[e.investor.id] || { includeProfit: true, includePrincipal: false };
                          return (
                            <tr key={e.investor.id} className="hover:bg-gray-50">
                              <td className="p-2.5">
                                <span className="font-bold text-gray-900 block">
                                  {lang === 'ar' ? e.investor.nameAr : e.investor.nameEn}
                                </span>
                                <span className="font-mono text-[10px] text-gray-500">
                                  {e.investor.accountNo}
                                </span>
                              </td>
                              <td className="p-2.5 text-right font-black text-amber-700">
                                {formatCurrency(e.profit, lang)}
                              </td>
                              <td className="p-2.5 text-center">
                                <input
                                  type="checkbox"
                                  checked={p.includeProfit}
                                  onChange={(ev) => toggleProfit(e.investor.id, ev.target.checked)}
                                  className="w-4 h-4 text-[#0d3b2e] rounded border-gray-300 focus:ring-[#0d3b2e]"
                                />
                              </td>
                              <td className="p-2.5 text-right font-bold text-blue-700">
                                {e.principal > 0 ? formatCurrency(e.principal, lang) : '—'}
                              </td>
                              <td className="p-2.5 text-center">
                                <input
                                  type="checkbox"
                                  disabled={e.principal <= 0}
                                  checked={p.includePrincipal}
                                  onChange={(ev) => togglePrincipal(e.investor.id, ev.target.checked)}
                                  className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500 disabled:opacity-30"
                                />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-gray-600 hover:bg-gray-100"
                >
                  {t('action.cancel')}
                </button>
                <button
                  type="submit"
                  disabled={eligibleInvestors.length === 0}
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] disabled:opacity-50"
                >
                  اعتماد دورة الصرف وإنشاء السندات
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Unrestricted Payout Voucher Modal */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-gray-200 overflow-hidden my-8 animate-in fade-in zoom-in duration-150">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#c9a227] text-[#07261d] flex items-center justify-center font-black">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-extrabold text-base sm:text-lg">
                    إنشاء سند صرف مالي غير مقيد بالمدة
                  </h3>
                  <p className="text-[11px] text-emerald-200">
                    صرف أرباح أو رأس مال فوري لأي مستثمر دون التقيد بفترة الحجز
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsManualModalOpen(false)}
                className="text-white/70 hover:text-white p-1 rounded-lg hover:bg-white/10"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="p-5 sm:p-6 space-y-4">
              {/* Investor Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  المستثمر المستفيد *
                </label>
                <select
                  required
                  value={manualInvId}
                  onChange={(e) => setManualInvId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold bg-white"
                >
                  <option value="">-- اختر المستثمر --</option>
                  {investors.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {lang === 'ar' ? inv.nameAr : inv.nameEn} ({inv.accountNo}) - ربح: {inv.rate}%
                    </option>
                  ))}
                </select>
              </div>

              {/* Date & Ref */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    تاريخ الصرف *
                  </label>
                  <input
                    type="date"
                    required
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    المرجع البنكي / رقم السند
                  </label>
                  <input
                    type="text"
                    value={manualRef}
                    onChange={(e) => setManualRef(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                    placeholder="PAY-FREE-123456"
                  />
                </div>
              </div>

              {/* Amounts: Profit & Principal */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-gray-50 border border-gray-200">
                <div>
                  <label className="block text-xs font-bold text-amber-800 mb-1">
                    مبلغ الأرباح المصروفة ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={manualProfit}
                    onChange={(e) => setManualProfit(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-black text-amber-900 bg-white"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">أي مبلغ متاح دون حد أدنى</span>
                </div>

                <div>
                  <label className="block text-xs font-bold text-blue-800 mb-1">
                    سحب من رأس المال ($)
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    value={manualPrincipal}
                    onChange={(e) => setManualPrincipal(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-black text-blue-900 bg-white"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">اختياري (صرف من أصل الاستثمار)</span>
                </div>
              </div>

              {/* Total Calculated */}
              <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
                <span className="text-xs font-bold text-[#0d3b2e]">إجمالي مبلغ السند:</span>
                <span className="text-base font-black text-[#0d3b2e]">
                  {formatCurrency((Number(manualProfit) || 0) + (Number(manualPrincipal) || 0), lang)}
                </span>
              </div>

              {/* Payment Method & Unrestricted Check */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-800 mb-1.5">
                    طريقة الدفع
                  </label>
                  <select
                    value={manualMethod}
                    onChange={(e) => setManualMethod(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden bg-white font-medium"
                  >
                    <option value="transfer">تحويل بنكي (Bank Transfer)</option>
                    <option value="cash">نقداً (Cash)</option>
                    <option value="cheque">شيك مصرفي (Cheque)</option>
                    <option value="crypto">محفظة رقمية (USDT / Crypto)</option>
                  </select>
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-800 select-none">
                    <input
                      type="checkbox"
                      checked={isUnrestrictedChecked}
                      onChange={(e) => setIsUnrestrictedChecked(e.target.checked)}
                      className="w-4 h-4 text-[#0d3b2e] rounded border-gray-300 focus:ring-[#0d3b2e]"
                    />
                    <span>سند صرف غير مقيد بالمدة الزمنية</span>
                  </label>
                </div>
              </div>

              {/* Note */}
              <div>
                <label className="block text-xs font-bold text-gray-800 mb-1.5">
                  بيان السند وملاحظة كشف الحساب
                </label>
                <input
                  type="text"
                  value={manualNote}
                  onChange={(e) => setManualNote(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                  placeholder="سند صرف مالي حر (غير مقيد بالمدة الزمنية)"
                />
              </div>

              {/* Buttons */}
              <div className="pt-3 border-t border-gray-200 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-gray-600 hover:bg-gray-100"
                >
                  {t('action.cancel')}
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-sm"
                >
                  إصدار وتوثيق سند الصرف
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
