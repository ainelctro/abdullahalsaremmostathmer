import React, { useRef } from 'react';
import {
  Printer,
  Download,
  X,
  FileText,
  Volume2,
} from 'lucide-react';
import {
  Deposit,
  Investor,
  Language,
  Payout,
  StatementRow,
  InvestorSummary,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate, tafqeetMoney } from '../lib/i18n';
import { speakText } from '../lib/voice';
import { CalcUtil } from '../lib/calc';

export type DocumentType = 'receipt' | 'payment' | 'statement' | 'customReport';

interface DocumentModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: DocumentType;
  deposit?: Deposit;
  payout?: Payout;
  investor?: Investor;
  statementData?: { summary: InvestorSummary; rows: StatementRow[] };
  customHtml?: string;
  customTitle?: string;
  lang: Language;
  companyAr: string;
  companyEn: string;
  logoSrc: string;
}

export const DocumentModal: React.FC<DocumentModalProps> = ({
  isOpen,
  onClose,
  type,
  deposit,
  payout,
  investor,
  statementData,
  customHtml,
  customTitle,
  lang,
  companyAr,
  companyEn,
  logoSrc,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;
  const printAreaRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleExportTxt = () => {
    let content = '';
    let filename = 'document.txt';

    if (type === 'receipt' && deposit) {
      filename = `receipt_${deposit.receiptNo}.txt`;
      content = `
==================================================
           ${companyAr}
        ${companyEn}
==================================================
سند قبض وتوريد (Receipt Voucher)
رقم السند: ${deposit.receiptNo}
التاريخ: ${deposit.date}
المستثمر: ${investor ? investor.nameAr : ''} (${investor ? investor.accountNo : ''})
المبلغ: $${deposit.amount}
المبلغ كتابة: ${tafqeetMoney(deposit.amount, 'ar')}
طريقة الدفع: ${deposit.method}
المرجع / الحوالة: ${deposit.ref}
ملاحظات: ${deposit.note || '—'}
==================================================
      `;
    } else if (type === 'payment' && payout) {
      filename = `payment_${payout.paymentNo}.txt`;
      content = `
==================================================
           ${companyAr}
        ${companyEn}
==================================================
سند صرف ودفع (Payment Voucher)
رقم السند: ${payout.paymentNo}
التاريخ: ${payout.date}
المستثمر: ${investor ? investor.nameAr : ''} (${investor ? investor.accountNo : ''})
أرباح مصروفة: $${payout.profit}
رأس مال مسحوب: $${payout.principal}
إجمالي المصروف: $${payout.profit + payout.principal}
المبلغ كتابة: ${tafqeetMoney(payout.profit + payout.principal, 'ar')}
طريقة الدفع: ${payout.method}
المرجع: ${payout.ref || '—'}
==================================================
      `;
    } else if (type === 'statement' && statementData && investor) {
      filename = `statement_${investor.accountNo}.txt`;
      content = `
==================================================
           ${companyAr}
        ${companyEn}
==================================================
كشف حساب مستثمر (Investor Statement)
الاسم: ${investor.nameAr}
رقم الحساب: ${investor.accountNo}
الهاتف: ${investor.phone}
النسبة: ${investor.rate}%
إجمالي المورّد: $${statementData.summary.invested}
الأرباح المستحقة: $${statementData.summary.open}
الأرباح المصروفة: $${statementData.summary.paidProfit}
رأس مال متاح للسحب: $${statementData.summary.available}
رأس مال مقفل: $${statementData.summary.locked}
==================================================
الحركات:
${statementData.rows.map((r) => `${r.date} | ${r.desc} | مدين: ${r.debit} | دائن: ${r.credit} | رصيد: ${r.principalBal}`).join('\n')}
==================================================
      `;
    }

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSpeak = () => {
    if (type === 'statement' && statementData && investor) {
      const s = statementData.summary;
      const text = `كشف حساب المستثمر ${investor.nameAr}، رقم الحساب ${investor.accountNo}. إجمالي المورّد ${s.invested} دولار. أرباح مستحقة ${s.open} دولار. أرباح مصروفة ${s.paidProfit} دولار. أصل متاح للسحب ${s.available} دولار. أصل مقفل ${s.locked} دولار.`;
      speakText(text, 'ar');
    } else if (type === 'receipt' && deposit) {
      const text = `سند قبض رقم ${deposit.receiptNo} بمبلغ ${deposit.amount} دولار لصالح ${investor?.nameAr || ''}.`;
      speakText(text, 'ar');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-1.5 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl sm:rounded-3xl w-full max-w-3xl shadow-2xl border border-gray-200 overflow-hidden my-2 sm:my-4 flex flex-col max-h-[94dvh] sm:max-h-[92dvh]">
        {/* Modal Topbar (hidden during print) */}
        <div className="no-print p-3 sm:p-4 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <FileText className="w-5 h-5 text-[#c9a227]" />
            <h3 className="font-extrabold text-sm sm:text-base">
              {type === 'receipt'
                ? `سند قبض وتوريد (${deposit?.receiptNo})`
                : type === 'payment'
                ? `سند صرف ودفع (${payout?.paymentNo})`
                : type === 'statement'
                ? `كشف حساب — ${investor?.nameAr || ''}`
                : customTitle || 'مستند مالي'}
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleSpeak}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-[#c9a227] transition"
              title="قراءة صوتية"
            >
              <Volume2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleExportTxt}
              className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white transition"
              title="تصدير نص"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              onClick={handlePrint}
              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#c9a227] text-[#141a17] hover:bg-[#dcb84a] transition"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة / PDF</span>
            </button>
            <button onClick={onClose} className="p-1 text-white/70 hover:text-white">
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Body */}
        <div ref={printAreaRef} className="p-5 sm:p-8 overflow-y-auto flex-1 bg-white text-gray-900">
          {/* Custom Report HTML */}
          {type === 'customReport' && customHtml && (
            <div dangerouslySetInnerHTML={{ __html: customHtml }} />
          )}

          {/* RECEIPT VOUCHER */}
          {type === 'receipt' && deposit && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-[#0d3b2e] pb-4">
                <div className="flex items-center gap-3">
                  <img src={logoSrc} alt="Logo" className="w-16 h-16 object-contain" />
                  <div>
                    <h2 className="font-extrabold text-lg sm:text-xl text-[#0d3b2e]">
                      {companyAr}
                    </h2>
                    <p className="text-xs text-gray-500 font-sans tracking-wide">
                      {companyEn}
                    </p>
                  </div>
                </div>

                <div className="text-left font-mono text-xs text-gray-600">
                  <div>
                    <span className="font-bold text-gray-900">رقم السند: </span>
                    <span className="text-[#0d3b2e] font-extrabold text-sm">{deposit.receiptNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-gray-900">التاريخ: </span>
                    <span>{formatDate(deposit.date)}</span>
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="text-center py-2">
                <h3 className="font-black text-xl text-gray-900 tracking-wide">
                  سـنـد قـبـض وتـوريـد
                </h3>
                <span className="text-xs text-gray-400 uppercase tracking-widest font-sans">
                  RECEIPT & DEPOSIT VOUCHER
                </span>
              </div>

              {/* Amount Display Box */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border-2 border-[#0d3b2e] flex items-center justify-between">
                <div>
                  <span className="text-xs text-emerald-900 font-bold block">المبلغ المورّد (Amount):</span>
                  <span className="text-2xl font-black text-[#0d3b2e]">
                    {formatCurrency(deposit.amount, 'ar')}
                  </span>
                </div>
                <div className="text-left font-sans text-sm font-bold text-gray-600">
                  {formatCurrency(deposit.amount, 'en')}
                </div>
              </div>

              {/* Tafqeet Words */}
              <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs sm:text-sm font-bold text-gray-800">
                <span>المبلغ كتابةً: </span>
                <span className="text-[#0d3b2e]">{tafqeetMoney(deposit.amount, 'ar')}</span>
              </div>

              {/* Key Values */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">استلمنا من السيد/ة:</span>
                  <span className="font-extrabold text-gray-900">{investor?.nameAr || '—'}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">رقم الحساب:</span>
                  <span className="font-mono font-bold text-gray-900">{investor?.accountNo || '—'}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">طريقة الدفع:</span>
                  <span className="font-bold text-gray-900">{deposit.method}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">رقم المرجع / الحوالة:</span>
                  <span className="font-mono font-bold text-gray-900">{deposit.ref || '—'}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">نسبة الربح المثبتة:</span>
                  <span className="font-black text-[#0d3b2e]">{deposit.rate}% سنوياً</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">تاريخ فك قفل الأصل:</span>
                  <span className="font-bold text-blue-800">{formatDate(CalcUtil.addYears(deposit.date, 1))}</span>
                </div>
              </div>

              {deposit.note && (
                <div className="text-xs text-gray-600 bg-gray-50 p-3 rounded-lg">
                  <span className="font-bold block mb-0.5">ملاحظات:</span>
                  <span>{deposit.note}</span>
                </div>
              )}

              {/* Signatures & Seal */}
              <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-4 sm:gap-6 text-center text-xs">
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">توقيع المستلم</div>
                </div>
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">المحاسب المسؤول</div>
                </div>
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">الختم والاعتماد الرسمي</div>
                </div>
              </div>
            </div>
          )}

          {/* PAYMENT VOUCHER */}
          {type === 'payment' && payout && (
            <div className="space-y-6">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-[#0d3b2e] pb-4">
                <div className="flex items-center gap-3">
                  <img src={logoSrc} alt="Logo" className="w-16 h-16 object-contain" />
                  <div>
                    <h2 className="font-extrabold text-lg sm:text-xl text-[#0d3b2e]">
                      {companyAr}
                    </h2>
                    <p className="text-xs text-gray-500 font-sans tracking-wide">
                      {companyEn}
                    </p>
                  </div>
                </div>

                <div className="text-left font-mono text-xs text-gray-600">
                  <div>
                    <span className="font-bold text-gray-900">رقم السند: </span>
                    <span className="text-amber-800 font-extrabold text-sm">{payout.paymentNo}</span>
                  </div>
                  <div>
                    <span className="font-bold text-gray-900">التاريخ: </span>
                    <span>{formatDate(payout.date)}</span>
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="text-center py-2 space-y-1">
                <h3 className="font-black text-xl text-gray-900 tracking-wide">
                  سـنـد صـرف ودَفـع
                </h3>
                <span className="text-xs text-gray-400 uppercase tracking-widest font-sans block">
                  PAYMENT & DISBURSEMENT VOUCHER
                </span>
                {payout.isUnrestricted && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-black shadow-2xs mt-1">
                    <span>✨ سند صرف مالي حر (غير مقيد بالمدة الزمنية)</span>
                  </div>
                )}
              </div>

              {/* Amount Display */}
              <div className="p-4 rounded-xl bg-amber-50/70 border-2 border-amber-600 flex items-center justify-between">
                <div>
                  <span className="text-xs text-amber-900 font-bold block">إجمالي المصروف (Net Paid):</span>
                  <span className="text-2xl font-black text-amber-800">
                    {formatCurrency(payout.profit + payout.principal, 'ar')}
                  </span>
                </div>
                <div className="text-right text-xs">
                  <div>أرباح دورية: <strong>{formatCurrency(payout.profit, 'ar')}</strong></div>
                  {payout.principal > 0 && (
                    <div className="text-blue-700">سحب أصل: <strong>{formatCurrency(payout.principal, 'ar')}</strong></div>
                  )}
                </div>
              </div>

              {/* Tafqeet Words */}
              <div className="p-3 rounded-lg bg-gray-50 border border-gray-200 text-xs sm:text-sm font-bold text-gray-800">
                <span>المبلغ كتابةً: </span>
                <span className="text-amber-900">{tafqeetMoney(payout.profit + payout.principal, 'ar')}</span>
              </div>

              {/* Key Values */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">صُرف للسيد/ة:</span>
                  <span className="font-extrabold text-gray-900">{investor?.nameAr || '—'}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">رقم الحساب:</span>
                  <span className="font-mono font-bold text-gray-900">{investor?.accountNo || '—'}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">طريقة الصرف:</span>
                  <span className="font-bold text-gray-900">{payout.method}</span>
                </div>
                <div className="flex border-b border-gray-100 py-2">
                  <span className="w-32 text-gray-500 font-bold">المرجع البنكي:</span>
                  <span className="font-mono font-bold text-gray-900">{payout.ref || '—'}</span>
                </div>
              </div>

              {/* Signatures */}
              <div className="pt-8 grid grid-cols-1 sm:grid-cols-3 print:grid-cols-3 gap-4 sm:gap-6 text-center text-xs">
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">توقيع المستفيد بالاستلام</div>
                </div>
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">إعداد المحاسب</div>
                </div>
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">الاعتماد المالي</div>
                </div>
              </div>
            </div>
          )}

          {/* STATEMENT OF ACCOUNT */}
          {type === 'statement' && statementData && investor && (
            <div className="space-y-5">
              {/* Header */}
              <div className="flex items-center justify-between border-b-2 border-[#0d3b2e] pb-4">
                <div className="flex items-center gap-3">
                  <img src={logoSrc} alt="Logo" className="w-14 h-14 object-contain" />
                  <div>
                    <h2 className="font-extrabold text-base sm:text-lg text-[#0d3b2e]">
                      {companyAr}
                    </h2>
                    <p className="text-[11px] text-gray-500 font-sans tracking-wide">
                      {companyEn}
                    </p>
                  </div>
                </div>

                <div className="text-left font-mono text-xs text-gray-600">
                  <div>تاريخ الإصدار: {CalcUtil.today()}</div>
                  <div className="text-[#0d3b2e] font-bold">كشف حساب رسمي</div>
                </div>
              </div>

              {/* Investor Info Bar */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl bg-gray-50 border border-gray-200 text-xs">
                <div>
                  <span className="text-gray-400 text-[10px] block">اسم المستثمر</span>
                  <span className="font-extrabold text-gray-900">{investor.nameAr}</span>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px] block">رقم الحساب</span>
                  <span className="font-mono font-bold text-[#0d3b2e]">{investor.accountNo}</span>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px] block">رقم الجوال</span>
                  <span className="font-mono text-gray-700">{investor.phone}</span>
                </div>
                <div>
                  <span className="text-gray-400 text-[10px] block">نسبة الربح السنوية</span>
                  <span className="font-black text-[#0d3b2e]">{investor.rate}%</span>
                </div>
              </div>

              {/* Financial Balances Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] text-emerald-900 font-semibold block">إجمالي المورّد</span>
                  <span className="font-black text-emerald-900 text-sm">
                    {formatCurrency(statementData.summary.invested, 'ar')}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-[10px] text-amber-900 font-semibold block">أرباح مستحقة</span>
                  <span className="font-black text-amber-800 text-sm">
                    {formatCurrency(statementData.summary.open, 'ar')}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-gray-50 border border-gray-200">
                  <span className="text-[10px] text-gray-600 font-semibold block">أرباح مصروفة</span>
                  <span className="font-black text-gray-800 text-sm">
                    {formatCurrency(statementData.summary.paidProfit, 'ar')}
                  </span>
                </div>
                <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                  <span className="text-[10px] text-blue-900 font-semibold block">أصل متاح للسحب</span>
                  <span className="font-black text-blue-800 text-sm">
                    {formatCurrency(statementData.summary.available, 'ar')}
                  </span>
                </div>
              </div>

              {/* Statement Movements Table */}
              <div className="overflow-x-auto border border-gray-200 rounded-xl">
                <table className="w-full text-right text-xs">
                  <thead className="bg-[#fafbfa] text-gray-600 border-b">
                    <tr>
                      <th className="py-2.5 px-3 font-bold">التاريخ</th>
                      <th className="py-2.5 px-3 font-bold">البيان</th>
                      <th className="py-2.5 px-3 font-bold">المرجع</th>
                      <th className="py-2.5 px-3 font-bold text-right">مدين (توريد)</th>
                      <th className="py-2.5 px-3 font-bold text-right">دائن (سحب)</th>
                      <th className="py-2.5 px-3 font-bold text-right">رصيد الأصل</th>
                      <th className="py-2.5 px-3 font-bold text-right">ربح مستحق</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {statementData.rows.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-gray-400">
                          لا توجد حركات مسجلة
                        </td>
                      </tr>
                    ) : (
                      statementData.rows.map((r, i) => (
                        <tr key={i} className="hover:bg-gray-50">
                          <td className="py-2 px-3 font-mono text-gray-600">{r.date}</td>
                          <td className="py-2 px-3 font-medium text-gray-900">{r.desc}</td>
                          <td className="py-2 px-3 font-mono text-gray-500">{r.ref}</td>
                          <td className="py-2 px-3 text-right font-black text-emerald-800">
                            {r.debit > 0 ? formatCurrency(r.debit, 'ar') : '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-blue-800">
                            {r.credit > 0 ? formatCurrency(r.credit, 'ar') : '—'}
                          </td>
                          <td className="py-2 px-3 text-right font-black text-gray-900">
                            {formatCurrency(r.principalBal, 'ar')}
                          </td>
                          <td className="py-2 px-3 text-right font-bold text-amber-800">
                            {formatCurrency(r.profitBalance, 'ar')}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Signatures */}
              <div className="pt-6 grid grid-cols-1 sm:grid-cols-2 print:grid-cols-2 gap-6 sm:gap-10 text-center text-xs">
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">المحاسب المسؤول</div>
                </div>
                <div>
                  <div className="border-t border-gray-400 pt-2 font-bold">إدارة الاستثمار</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
