import React, { useState, useMemo } from 'react';
import {
  Search,
  UserPlus,
  FileSpreadsheet,
  FileText,
  PlusCircle,
  Edit2,
  Trash2,
  Phone,
  Mail,
  Calendar,
  Lock,
  Unlock,
  CreditCard,
  UserCheck,
} from 'lucide-react';
import {
  AppUser,
  Deposit,
  Investor,
  Language,
  Payout,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate } from '../lib/i18n';
import { CalcUtil, InvestmentCalcEngine } from '../lib/calc';

interface InvestorsViewProps {
  lang: Language;
  investors: Investor[];
  deposits: Deposit[];
  payouts: Payout[];
  calcEngine: InvestmentCalcEngine;
  onAddInvestor: (data: Omit<Investor, 'id' | 'createdAt'>, createPortalAccount?: boolean) => void;
  onEditInvestor: (id: string, data: Partial<Investor>) => void;
  onDeleteInvestor: (id: string) => void;
  onOpenStatement: (investorId: string) => void;
  onDepositFor: (investorId: string) => void;
  defaultRate: number;
  minRate: number;
  maxRate: number;
  users?: AppUser[];
  onCreateUserForInvestor?: (inv: Investor) => void;
  onSwitchUser?: (userId: string) => void;
}

export const InvestorsView: React.FC<InvestorsViewProps> = ({
  lang,
  investors,
  deposits,
  payouts,
  calcEngine,
  onAddInvestor,
  onEditInvestor,
  onDeleteInvestor,
  onOpenStatement,
  onDepositFor,
  defaultRate,
  minRate,
  maxRate,
  users = [],
  onCreateUserForInvestor,
  onSwitchUser,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'matured' | 'locked' | 'inactive'>('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInvestor, setEditingInvestor] = useState<Investor | null>(null);
  const [deletingInvestor, setDeletingInvestor] = useState<Investor | null>(null);
  const [createPortalAccount, setCreatePortalAccount] = useState(true);
  const [formError, setFormError] = useState('');

  // Form states
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [idNo, setIdNo] = useState('');
  const [address, setAddress] = useState('');
  const [rate, setRate] = useState(defaultRate);
  const [joinDate, setJoinDate] = useState(CalcUtil.today());
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [notes, setNotes] = useState('');

  const openAddModal = () => {
    setEditingInvestor(null);
    setNameAr('');
    setNameEn('');
    setPhone('');
    setEmail('');
    setIdNo('');
    setAddress('');
    setRate(defaultRate);
    setJoinDate(CalcUtil.today());
    setStatus('active');
    setNotes('');
    setCreatePortalAccount(true);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (inv: Investor) => {
    setEditingInvestor(inv);
    setNameAr(inv.nameAr);
    setNameEn(inv.nameEn);
    setPhone(inv.phone);
    setEmail(inv.email);
    setIdNo(inv.idNo);
    setAddress(inv.address);
    setRate(inv.rate);
    setJoinDate(inv.joinDate);
    setStatus(inv.status);
    setNotes(inv.notes);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameEn.trim()) {
      setFormError(t('inv.needName') || 'يرجى إدخال اسم المستثمر');
      return;
    }

    if (editingInvestor) {
      onEditInvestor(editingInvestor.id, {
        nameAr,
        nameEn,
        phone,
        email,
        idNo,
        address,
        rate: Number(rate),
        joinDate,
        status,
        notes,
      });
    } else {
      onAddInvestor(
        {
          accountNo: '', // storage generates AS-xxxx
          nameAr,
          nameEn,
          phone,
          email,
          idNo,
          address,
          rate: Number(rate),
          joinDate,
          status,
          notes,
        },
        createPortalAccount
      );
    }
    setIsModalOpen(false);
  };

  const filteredInvestors = useMemo(() => {
    return investors.filter((inv) => {
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        inv.nameAr.toLowerCase().includes(q) ||
        inv.nameEn.toLowerCase().includes(q) ||
        inv.accountNo.toLowerCase().includes(q) ||
        inv.phone.includes(q) ||
        inv.idNo.includes(q);

      if (!matchSearch) return false;

      if (statusFilter === 'all') return true;
      if (statusFilter === 'inactive') return inv.status === 'inactive';

      const s = calcEngine.summarizeInvestor(inv, deposits, payouts);
      if (statusFilter === 'matured') return s.available > 0;
      if (statusFilter === 'locked') return s.locked > 0;
      if (statusFilter === 'active') return inv.status === 'active';

      return true;
    });
  }, [investors, searchTerm, statusFilter, deposits, payouts, calcEngine]);

  const exportCSV = () => {
    const headers = ['Account No', 'Name (AR)', 'Name (EN)', 'Phone', 'Rate', 'Total Invested', 'Accrued Profit', 'Principal Available', 'Join Date'];
    const rows = filteredInvestors.map((inv) => {
      const s = calcEngine.summarizeInvestor(inv, deposits, payouts);
      return [
        inv.accountNo,
        `"${inv.nameAr}"`,
        `"${inv.nameEn}"`,
        `"${inv.phone}"`,
        `${inv.rate}%`,
        s.invested,
        s.open,
        s.available,
        inv.joinDate,
      ].join(',');
    });

    const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `investors_${CalcUtil.today()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar: Search, Filters, Add Button */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-[#e2e7e4] shadow-xs flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
        <div className="flex flex-1 items-center gap-2">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-gray-400 absolute top-1/2 -translate-y-1/2 inset-inline-start-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('search.investors')}
              className="w-full pl-9 pr-9 py-2 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-[#0d3b2e] focus:outline-hidden transition"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="py-2 px-3 text-xs sm:text-sm bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-[#0d3b2e] focus:outline-hidden"
          >
            <option value="all">{t('filter.all')}</option>
            <option value="active">{t('status.active')}</option>
            <option value="matured">{t('status.matured')}</option>
            <option value="locked">{t('status.locked')}</option>
            <option value="inactive">{t('status.inactive')}</option>
          </select>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={exportCSV}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold bg-gray-100 hover:bg-gray-200 text-gray-700 transition"
          >
            <FileSpreadsheet className="w-4 h-4 text-gray-600" />
            <span className="hidden sm:inline">{t('action.exportCsv')}</span>
          </button>

          <button
            onClick={openAddModal}
            className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-xs"
          >
            <UserPlus className="w-4 h-4 text-[#c9a227]" />
            <span>{t('action.addInvestor')}</span>
          </button>
        </div>
      </div>

      {/* Investor Count stats */}
      <div className="text-xs text-gray-500 font-medium px-1 flex items-center justify-between">
        <span>عرض {filteredInvestors.length} من أصل {investors.length} مستثمر</span>
        <span>الأرباح تحتسب يومياً وتُصرف شهرياً</span>
      </div>

      {/* Desktop Table View (hidden on mobile, visible on >= md) */}
      <div className="hidden md:block bg-white rounded-2xl border border-[#e2e7e4] shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-[#fafbfa] text-gray-600 border-b border-[#e2e7e4]">
              <tr>
                <th className="py-3 px-4 font-bold">{t('inv.account')}</th>
                <th className="py-3 px-4 font-bold">{t('inv.name')}</th>
                <th className="py-3 px-4 font-bold">{t('inv.phone')}</th>
                <th className="py-3 px-4 font-bold text-center">{t('inv.rate')}</th>
                <th className="py-3 px-4 font-bold text-right">{t('inv.invested')}</th>
                <th className="py-3 px-4 font-bold text-right">{t('inv.profit')}</th>
                <th className="py-3 px-4 font-bold text-right">{t('inv.available')}</th>
                <th className="py-3 px-4 font-bold text-center">الحالة</th>
                <th className="py-3 px-4 font-bold text-center">حساب الدخول</th>
                <th className="py-3 px-4 font-bold text-center">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredInvestors.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-gray-400">
                    لا يوجد مستثمرون يطابقون معايير البحث
                  </td>
                </tr>
              ) : (
                filteredInvestors.map((inv) => {
                  const s = calcEngine.summarizeInvestor(inv, deposits, payouts);
                  const linkedUser = users.find((u) => u.investorId === inv.id);
                  return (
                    <tr key={inv.id} className="hover:bg-emerald-50/30 transition">
                      <td className="py-3 px-4 font-mono font-bold text-[#0d3b2e]">
                        {inv.accountNo}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-extrabold text-gray-900 text-xs sm:text-sm">
                          {inv.nameAr || inv.nameEn}
                        </div>
                        {inv.nameEn && inv.nameAr && (
                          <div className="text-[11px] text-gray-400">{inv.nameEn}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono text-gray-600">
                        {inv.phone || '—'}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-[#0d3b2e]">
                        {inv.rate}%
                      </td>
                      <td className="py-3 px-4 text-right font-black text-gray-900">
                        {formatCurrency(s.invested, lang)}
                      </td>
                      <td className="py-3 px-4 text-right font-black text-amber-700">
                        {formatCurrency(s.open, lang)}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-blue-700">
                        {s.available > 0 ? formatCurrency(s.available, lang) : '—'}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {inv.status === 'inactive' ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-600">
                            غير نشط
                          </span>
                        ) : s.available > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                            مستحق للسحب
                          </span>
                        ) : s.invested > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-800">
                            مقفل (نشط)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-500">
                            جديد
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        {linkedUser ? (
                          <div className="inline-flex flex-col items-center gap-0.5">
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-bold bg-purple-50 text-purple-800 border border-purple-200">
                              <UserCheck className="w-3 h-3 text-purple-600" />
                              <span>@{linkedUser.username}</span>
                            </span>
                            <div className="flex items-center gap-1.5 text-[10px] text-gray-500 font-mono">
                              <span>PIN: {linkedUser.pin}</span>
                              {onSwitchUser && (
                                <button
                                  type="button"
                                  onClick={() => onSwitchUser(linkedUser.id)}
                                  className="text-emerald-700 hover:underline font-bold"
                                  title="دخول فوري بحساب هذا المستثمر"
                                >
                                  (دخول)
                                </button>
                              )}
                            </div>
                          </div>
                        ) : onCreateUserForInvestor ? (
                          <button
                            type="button"
                            onClick={() => onCreateUserForInvestor(inv)}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-300 hover:bg-amber-100 transition shadow-2xs"
                            title="إنشاء حساب دخول جديد لهذا المستثمر"
                          >
                            <UserPlus className="w-3 h-3 text-amber-700" />
                            <span>تفعيل حساب</span>
                          </button>
                        ) : (
                          <span className="text-gray-400 text-xs">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => onOpenStatement(inv.id)}
                            className="p-1.5 rounded-lg text-emerald-800 hover:bg-emerald-100 transition"
                            title={t('action.statement')}
                          >
                            <FileText className="w-4 h-4 text-[#0d3b2e]" />
                          </button>
                          <button
                            onClick={() => onDepositFor(inv.id)}
                            className="p-1.5 rounded-lg text-[#0d3b2e] hover:bg-emerald-100 transition"
                            title={t('action.deposit')}
                          >
                            <PlusCircle className="w-4 h-4 text-[#c9a227]" />
                          </button>
                          <button
                            onClick={() => openEditModal(inv)}
                            className="p-1.5 rounded-lg text-gray-600 hover:bg-gray-100 transition"
                            title={t('action.edit')}
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingInvestor(inv)}
                            className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 transition"
                            title={t('action.delete')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View (shown on mobile < md) */}
      <div className="md:hidden space-y-3">
        {filteredInvestors.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-xs border border-gray-200">
            لا يوجد مستثمرون
          </div>
        ) : (
          filteredInvestors.map((inv) => {
            const s = calcEngine.summarizeInvestor(inv, deposits, payouts);
            return (
              <div
                key={inv.id}
                className="bg-white rounded-2xl p-4 border border-[#e2e7e4] shadow-xs space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2">
                      <h4 className="font-extrabold text-sm text-[#0d3b2e]">
                        {inv.nameAr || inv.nameEn}
                      </h4>
                      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-gray-100 text-gray-700">
                        {inv.accountNo}
                      </span>
                    </div>
                    {inv.phone && (
                      <div className="text-xs text-gray-500 flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-gray-400" />
                        <span>{inv.phone}</span>
                      </div>
                    )}
                  </div>

                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0d3b2e]">
                    نسبة: {inv.rate}%
                  </span>
                </div>

                {/* Financial quick stats */}
                <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-[#fafbfa] border border-gray-100 text-center">
                  <div>
                    <div className="text-[10px] text-gray-500 font-semibold">{t('inv.invested')}</div>
                    <div className="text-xs font-black text-gray-900 mt-0.5">
                      {formatCurrency(s.invested, lang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-amber-800 font-semibold">{t('inv.profit')}</div>
                    <div className="text-xs font-black text-amber-700 mt-0.5">
                      {formatCurrency(s.open, lang)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-blue-800 font-semibold">{t('inv.available')}</div>
                    <div className="text-xs font-black text-blue-700 mt-0.5">
                      {s.available > 0 ? formatCurrency(s.available, lang) : '—'}
                    </div>
                  </div>
                </div>

                {/* Linked Investor Portal Account */}
                {(() => {
                  const linkedUser = users.find((u) => u.investorId === inv.id);
                  return (
                    <div className="p-2.5 rounded-xl bg-purple-50/70 border border-purple-200/80 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <UserCheck className="w-3.5 h-3.5 text-purple-700 shrink-0" />
                        {linkedUser ? (
                          <span className="font-mono text-purple-900 font-bold truncate">
                            @{linkedUser.username} <span className="text-gray-500 font-normal">(PIN: {linkedUser.pin})</span>
                          </span>
                        ) : (
                          <span className="text-gray-500 text-[11px]">لا يوجد حساب دخول مفعل</span>
                        )}
                      </div>
                      {linkedUser && onSwitchUser ? (
                        <button
                          type="button"
                          onClick={() => onSwitchUser(linkedUser.id)}
                          className="px-2.5 py-1 rounded-lg font-bold text-[10px] bg-purple-700 text-white hover:bg-purple-800 transition"
                        >
                          دخول كـ مستثمر
                        </button>
                      ) : !linkedUser && onCreateUserForInvestor ? (
                        <button
                          type="button"
                          onClick={() => onCreateUserForInvestor(inv)}
                          className="px-2.5 py-1 rounded-lg font-bold text-[10px] bg-amber-100 text-amber-900 hover:bg-amber-200 border border-amber-300 transition"
                        >
                          + تفعيل حساب
                        </button>
                      ) : null}
                    </div>
                  );
                })()}

                {/* Action buttons */}
                <div className="pt-2 border-t border-gray-100 flex items-center justify-between gap-2">
                  <button
                    onClick={() => onOpenStatement(inv.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100"
                  >
                    <FileText className="w-3.5 h-3.5 text-[#0d3b2e]" />
                    <span>{t('action.statement')}</span>
                  </button>

                  <button
                    onClick={() => onDepositFor(inv.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d]"
                  >
                    <PlusCircle className="w-3.5 h-3.5 text-[#c9a227]" />
                    <span>{t('action.deposit')}</span>
                  </button>

                  <button
                    onClick={() => openEditModal(inv)}
                    className="p-1.5 rounded-lg text-gray-600 bg-gray-100 hover:bg-gray-200 transition"
                    title={t('action.edit')}
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>

                  <button
                    onClick={() => setDeletingInvestor(inv)}
                    className="p-1.5 rounded-lg text-red-600 bg-red-50 hover:bg-red-100 transition"
                    title={t('action.delete')}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-gray-200 overflow-hidden my-8">
            <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
              <h3 className="font-extrabold text-base sm:text-lg">
                {editingInvestor ? t('inv.editTitle') : t('inv.newTitle')}
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white/70 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-4 max-h-[78dvh] overflow-y-auto overscroll-contain">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('inv.name')} *
                </label>
                <input
                  type="text"
                  required
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="مثال: سعد محمد القحطاني"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('inv.nameEn')}
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Saad Mohammed Alqahtani"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-sans"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('inv.phone')}
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="05XXXXXXXX"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('inv.idNo')}
                  </label>
                  <input
                    type="text"
                    value={idNo}
                    onChange={(e) => setIdNo(e.target.value)}
                    placeholder="رقم الهوية الوطنية / الإقامة"
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('inv.rate')} ({minRate}%–{maxRate}%)
                  </label>
                  <input
                    type="number"
                    min={minRate}
                    max={maxRate}
                    step="0.5"
                    value={rate}
                    onChange={(e) => setRate(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    {t('inv.join')}
                  </label>
                  <input
                    type="date"
                    value={joinDate}
                    onChange={(e) => setJoinDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('inv.address')}
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="المدينة / العنوان"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  {t('inv.notes')}
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي ملاحظات خاصة بالمستثمر…"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                />
              </div>

              {!editingInvestor && (
                <label className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createPortalAccount}
                    onChange={(e) => setCreatePortalAccount(e.target.checked)}
                    className="w-4 h-4 text-[#0d3b2e] rounded-md focus:ring-0"
                  />
                  <div>
                    <span className="text-xs font-bold text-[#0d3b2e] block">
                      إنشاء حساب مستخدم فوري لدخول المستثمر
                    </span>
                    <span className="text-[11px] text-emerald-800">
                      سيتاح للمستثمر تسجيل الدخول برقم حسابه واستعراض محفظته وأرباحه وسنداته (PIN الافتراضي: 1234)
                    </span>
                  </div>
                </label>
              )}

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
                  {t('action.save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Investor Confirmation Modal */}
      {deletingInvestor && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-gray-900">تأكيد حذف المستثمر</h3>
            <p className="text-xs text-gray-600 leading-relaxed">
              هل أنت متأكد من رغبتك في حذف المستثمر <strong>"{deletingInvestor.nameAr || deletingInvestor.nameEn}"</strong> وجميع سجلاته وسنداته نهائياً؟
            </p>
            <div className="flex gap-2 justify-center pt-2">
              <button
                type="button"
                onClick={() => setDeletingInvestor(null)}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-gray-200 text-gray-800 hover:bg-gray-300 transition"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteInvestor(deletingInvestor.id);
                  setDeletingInvestor(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-black bg-red-600 text-white hover:bg-red-700 transition shadow-sm"
              >
                تأكيد الحذف
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
