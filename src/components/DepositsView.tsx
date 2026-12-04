import React, { useState, useMemo } from 'react';
import {
  PlusCircle,
  Search,
  FileSpreadsheet,
  FileText,
  Lock,
  Unlock,
  Calendar,
  CreditCard,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import {
  Deposit,
  Investor,
  Language,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate } from '../lib/i18n';
import { CalcUtil, InvestmentCalcEngine } from '../lib/calc';

interface DepositsViewProps {
  lang: Language;
  deposits: Deposit[];
  investors: Investor[];
  calcEngine: InvestmentCalcEngine;
  onAddDeposit: (data: Omit<Deposit, 'id' | 'createdAt' | 'receiptNo' | 'settledDate' | 'principalPaidDate'>) => void;
  onOpenReceipt: (depositId: string) => void;
  defaultInvestorId?: string;
}

export const DepositsView: React.FC<DepositsViewProps> = ({
  lang,
  deposits,
  investors,
  calcEngine,
  onAddDeposit,
  onOpenReceipt,
  defaultInvestorId,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedInvestorFilter, setSelectedInvestorFilter] = useState<string>('all');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form states
  const [investorId, setInvestorId] = useState(defaultInvestorId || (investors[0]?.id ?? ''));
  const [amount, setAmount] = useState<number>(50000);
  const [date, setDate] = useState(CalcUtil.today());
  const [method, setMethod] = useState<'transfer' | 'cash' | 'cheque' | 'app'>('transfer');
  const [ref, setRef] = useState('');
  const [note, setNote] = useState('');

  const openModal = (invId?: string) => {
    if (invId) setInvestorId(invId);
    else if (!investorId && investors.length > 0) setInvestorId(investors[0].id);
    setAmount(500);
    setDate(CalcUtil.today());
    setMethod('transfer');
    setRef(`TRX-${Math.floor(100000 + Math.random() * 900000)}`);
    setNote('');
    setIsModalOpen(true);
  };

  const selectedInvestor = investors.find((i) => i.id === investorId);
  const activeRate = selectedInvestor ? selectedInvestor.rate : calcEngine.settings.defaultRate;
  const lockYears = calcEngine.settings.lockYears || 1;
  const lockExpiry = CalcUtil.addYears(date, lockYears);
  const annualProfitEstimate = (amount * (activeRate / 100));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!investorId) {
      alert('يرجى اختيار المستثمر');
      return;
    }
    if (!amount || amount <= 0) {
      alert('يرجى إدخال مبلغ صحيح');
      return;
    }

    onAddDeposit({
      investorId,
      amount: Number(amount),
      date,
      rate: activeRate,
      method,
      ref,
      note,
    });
    setIsModalOpen(false);
  };

  const filteredDeposits = useMemo(() => {
    return deposits.filter((d) => {
      const inv = investors.find((i) => i.id === d.investorId);
      const invName = inv ? (inv.nameAr + ' ' + inv.nameEn + ' ' + inv.accountNo).toLowerCase() : '';
      const q = searchTerm.toLowerCase().trim();

      const matchSearch = !q || invName.includes(q) || d.receiptNo.toLowerCase().includes(q) || d.ref.toLowerCase().includes(q);
      if (!matchSearch) return false;

      if (selectedInvestorFilter !== 'all' && d.investorId !== selectedInvestorFilter) {
        return false;
      }
      return true;
    }).sort((a, b) => b.date.localeCompare(a.date));
  }, [deposits, investors, searchTerm, selectedInvestorFilter]);

  const exportCSV = () => {
    const headers = ['Receipt No', 'Investor', 'Account No', 'Amount', 'Date', 'Rate', 'Lock Expiry', 'Status', 'Ref'];
    const rows = filteredDeposits.map((d) => {
      const inv = investors.find((i) => i.id === d.investorId);
      const lockDate = CalcUtil.addYears(d.date, calcEngine.settings.lockYears);
      const isMature = CalcUtil.today() >= lockDate;
      return [
        d.receiptNo,
        `"${inv ? inv.nameAr : ''}"`,
        inv ? inv.accountNo : '',
        d.amount,
        d.date,
        `${d.rate}%`,
        lockDate,
        isMature ? 'Matured' : 'Locked',
        `"${d.ref}"`,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `deposits_${CalcUtil.today()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-[#e2e7e4] shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-1 items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 inset-inline-start-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search.deposits')}
              className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-[#0d3b2e] focus:outline-hidden transition"
            />
          </div>

          <select
            value={selectedInvestorFilter}
            onChange={(e) => setSelectedInvestorFilter(e.target.value)}
            className="py-2 px-3 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-[#0d3b2e] focus:outline-hidden max-w-[180px] truncate"
          >
            <option value="all">جميع المستثمرين</option>
            {investors.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.nameAr || inv.nameEn} ({inv.accountNo})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-gray-600" />
            <span className="hidden sm:inline">{t('action.exportCsv')}</span>
          </button>

          <button
            onClick={() => openModal()}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-xs"
          >
            <PlusCircle className="w-4 h-4 text-[#c9a227]" />
            <span>{t('dep.addTitle')}</span>
          </button>
        </div>
      </div>

      {/* Tranches count & note */}
      <div className="text-xs text-gray-500 font-medium px-1 flex items-center justify-between">
        <span>إجمالي التوريدات المسجلة: {filteredDeposits.length} شريحة</span>
        <span className="text-emerald-900 font-semibold">{t('dep.multipleNote')}</span>
      </div>

      {/* Desktop Table View */}
      <div className="hidden md:block bg-white rounded-2xl border border-[#e2e7e4] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#fafbfa] text-gray-600 border-b border-[#e2e7e4]">
              <tr>
                <th className="py-3 px-4 font-bold">رقم السند</th>
                <th className="py-3 px-4 font-bold">المستثمر</th>
                <th className="py-3 px-4 font-bold">تاريخ التوريد</th>
                <th className="py-3 px-4 font-bold text-right">المبلغ</th>
                <th className="py-3 px-4 font-bold text-center">النسبة</th>
                <th className="py-3 px-4 font-bold">تاريخ فك القفل</th>
                <th className="py-3 px-4 font-bold text-center">حالة الأصل</th>
                <th className="py-3 px-4 font-bold text-center">سند القبض</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredDeposits.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-400">
                    لا توجد توريدات مسجلة
                  </td>
                </tr>
              ) : (
                filteredDeposits.map((d) => {
                  const inv = investors.find((i) => i.id === d.investorId);
                  const tranche = calcEngine.calculateTranche(d, CalcUtil.today(), inv);
                  return (
                    <tr key={d.id} className="hover:bg-emerald-50/30 transition">
                      <td className="py-3 px-4 font-mono font-bold text-[#0d3b2e]">
                        {d.receiptNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-gray-900 text-xs sm:text-sm">
                          {inv ? (lang === 'ar' ? inv.nameAr : inv.nameEn) : '—'}
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          {inv ? inv.accountNo : ''}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-gray-600 font-medium">{formatDate(d.date)}</td>
                      <td className="py-3 px-4 text-right font-black text-gray-900 text-sm">
                        {formatCurrency(d.amount, lang)}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#0d3b2e]">
                        {d.rate}%
                      </td>
                      <td className="py-3 px-4 text-gray-600 font-medium">
                        {formatDate(tranche.lockUntil)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {tranche.principalPaid ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-600">
                            تم سحب الأصل
                          </span>
                        ) : tranche.mature ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 flex items-center justify-center gap-1 w-max mx-auto">
                            <Unlock className="w-3 h-3" />
                            <span>متاح للسحب</span>
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-800 flex items-center justify-center gap-1 w-max mx-auto">
                            <Lock className="w-3 h-3" />
                            <span>مقفل (سنة)</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => onOpenReceipt(d.id)}
                          className="px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 transition inline-flex items-center gap-1.5 border border-emerald-200"
                        >
                          <FileText className="w-3.5 h-3.5 text-[#c9a227]" />
                          <span>عرض السند</span>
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

      {/* Mobile Cards View */}
      <div className="md:hidden space-y-3">
        {filteredDeposits.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs border border-gray-200">
            لا توجد توريدات
          </div>
        ) : (
          filteredDeposits.map((d) => {
            const inv = investors.find((i) => i.id === d.investorId);
            const tranche = calcEngine.calculateTranche(d, CalcUtil.today(), inv);
            return (
              <div
                key={d.id}
                className="bg-white rounded-2xl p-4 border border-[#e2e7e4] shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono text-xs font-bold text-[#0d3b2e]">
                      {d.receiptNo}
                    </span>
                    <h4 className="font-extrabold text-sm text-gray-900 mt-0.5">
                      {inv ? (lang === 'ar' ? inv.nameAr : inv.nameEn) : '—'}
                    </h4>
                    <span className="font-mono text-[10px] text-gray-500">
                      {inv ? inv.accountNo : ''}
                    </span>
                  </div>

                  <div className="text-right">
                    <div className="text-base font-black text-gray-900">
                      {formatCurrency(d.amount, lang)}
                    </div>
                    <span className="text-[10px] font-bold text-emerald-800">
                      نسبة: {d.rate}%
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-gray-50 p-2 rounded-xl">
                  <div>
                    <span className="text-gray-400 text-[10px] block">تاريخ التوريد</span>
                    <span className="font-semibold text-gray-700">{formatDate(d.date)}</span>
                  </div>
                  <div>
                    <span className="text-gray-400 text-[10px] block">تاريخ فك القفل</span>
                    <span className="font-semibold text-gray-700">{formatDate(tranche.lockUntil)}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-gray-100 flex items-center justify-between">
                  <div>
                    {tranche.principalPaid ? (
                      <span className="text-[11px] font-bold text-gray-500">تم السحب</span>
                    ) : tranche.mature ? (
                      <span className="text-[11px] font-bold text-blue-700">مكتمل الحول (متاح للسحب)</span>
                    ) : (
                      <span className="text-[11px] font-bold text-amber-800">مقفل (أقل من سنة)</span>
                    )}
                  </div>

                  <button
                    onClick={() => onOpenReceipt(d.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#c9a227]" />
                    <span>سند القبض</span>
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Deposit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-gray-200 overflow-hidden my-8">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-base sm:text-lg">
                {t('dep.addTitle')}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white/70 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 max-h-[78dvh] overflow-y-auto overscroll-contain">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('dep.investor')} *
                </label>
                <select
                  required
                  value={investorId}
                  onChange={(e) => setInvestorId(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                >
                  <option value="">{t('dep.pickInvestor')}</option>
                  {investors.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.nameAr || inv.nameEn} ({inv.accountNo}) — نسبة: {inv.rate}%
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('dep.amount')} ($) *
                    <span className="text-[11px] font-normal text-emerald-700 mr-1.5">(يقبل أي مبلغ حتى أقل من $1000)</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    step="any"
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    placeholder="مثال: 100 أو 500 أو أي مبلغ"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold text-base"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('dep.date')} *
                  </label>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                  />
                </div>
              </div>

              {/* Live Accounting Simulation Box */}
              <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200/80 space-y-2">
                <div className="text-xs font-bold text-[#0d3b2e] flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  <span>معاينة احتساب الشريحة الاستثمارية</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="text-gray-500 text-[10px] block">نسبة الربح المثبتة</span>
                    <span className="font-black text-emerald-900">{activeRate}% سنوياً</span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[10px] block">الربح السنوي المتوقع</span>
                    <span className="font-black text-amber-700">
                      {formatCurrency(annualProfitEstimate, lang)}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-500 text-[10px] block">تاريخ فك قفل الأصل</span>
                    <span className="font-black text-blue-800">{formatDate(lockExpiry)}</span>
                  </div>
                </div>
                <div className="text-[11px] text-gray-500 pt-1 border-t border-emerald-200/60">
                  قفل رأس المال لمدة سنة كاملة من تاريخ التوريد ويُحتسب الربح يومياً Actual/365.
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('dep.method')}
                  </label>
                  <select
                    value={method}
                    onChange={(e) => setMethod(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                  >
                    <option value="transfer">{t('dep.transfer')}</option>
                    <option value="cash">{t('dep.cash')}</option>
                    <option value="cheque">{t('dep.cheque')}</option>
                    <option value="app">{t('dep.app')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('dep.ref')}
                  </label>
                  <input
                    type="text"
                    value={ref}
                    onChange={(e) => setRef(e.target.value)}
                    placeholder="رقم الحوالة أو الإيداع"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('dep.note')}
                </label>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="ملاحظات السند…"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                />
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
                  className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d]"
                >
                  حفظ وإصدار سند القبض
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
