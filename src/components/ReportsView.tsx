import React, { useState } from 'react';
import {
  FileSpreadsheet,
  FileText,
  Printer,
  Download,
  Calendar,
  Users,
  Coins,
  Lock,
  Unlock,
  BookOpen,
  ArrowUpRight,
} from 'lucide-react';
import {
  Deposit,
  Investor,
  Language,
  Payout,
  PayoutCycle,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate } from '../lib/i18n';
import { CalcUtil, InvestmentCalcEngine } from '../lib/calc';

interface ReportsViewProps {
  lang: Language;
  investors: Investor[];
  deposits: Deposit[];
  payouts: Payout[];
  cycles: PayoutCycle[];
  calcEngine: InvestmentCalcEngine;
  onOpenReportPrint: (reportHtml: string, title: string) => void;
  onOpenStatement: (investorId: string) => void;
  companyAr: string;
  companyEn: string;
  logoSrc: string;
}

export const ReportsView: React.FC<ReportsViewProps> = ({
  lang,
  investors,
  deposits,
  payouts,
  cycles,
  calcEngine,
  onOpenReportPrint,
  onOpenStatement,
  companyAr,
  companyEn,
  logoSrc,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;
  const today = CalcUtil.today();

  const [selectedInvestorId, setSelectedInvestorId] = useState<string>(investors[0]?.id || '');
  const [reportDate, setReportDate] = useState<string>(today);

  // Generate Reports HTML for Printing
  const generateProfitsReport = () => {
    const rows = investors.map((inv) => {
      const s = calcEngine.summarizeInvestor(inv, deposits, payouts, reportDate);
      return `
        <tr>
          <td><strong>${inv.nameAr}</strong><br><span style="color:#666;font-size:11px">${inv.nameEn}</span></td>
          <td style="font-family:monospace">${inv.accountNo}</td>
          <td style="text-align:center">${inv.rate}%</td>
          <td style="text-align:right">${formatCurrency(s.invested, lang)}</td>
          <td style="text-align:right;color:#a8620a;font-weight:bold">${formatCurrency(s.open, lang)}</td>
          <td style="text-align:right;color:#146c43">${formatCurrency(s.paidProfit, lang)}</td>
          <td style="text-align:right">${formatCurrency(s.earned, lang)}</td>
        </tr>
      `;
    });

    const portfolio = calcEngine.summarizePortfolio(investors, deposits, payouts, reportDate);

    return `
      <div class="pg">
        <div class="pg-head">
          <img src="${logoSrc}" alt="">
          <div class="ph-t">
            <div class="ph-ar">${companyAr}</div>
            <div class="ph-en">${companyEn}</div>
          </div>
          <div class="ph-meta">
            تاريخ التقرير: ${reportDate}<br>
            عدد المستثمرين: ${investors.length}
          </div>
        </div>
        <div class="doc-title">
          <div class="dt-ar">تقرير الأرباح المستحقة والمصروفة الشامل</div>
          <div class="dt-en">Comprehensive Accrued & Paid Profit Report</div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-top:16px">
          <thead>
            <tr>
              <th>المستثمر</th>
              <th>رقم الحساب</th>
              <th style="text-align:center">النسبة</th>
              <th style="text-align:right">إجمالي المورّد</th>
              <th style="text-align:right">أرباح مستحقة</th>
              <th style="text-align:right">أرباح مصروفة</th>
              <th style="text-align:right">إجمالي الربح التراكمي</th>
            </tr>
          </thead>
          <tbody>
            ${rows.join('')}
          </tbody>
          <tfoot>
            <tr class="tot">
              <td colspan="3">الإجمالي العام</td>
              <td style="text-align:right">${formatCurrency(portfolio.invested, lang)}</td>
              <td style="text-align:right;color:#a8620a">${formatCurrency(portfolio.open, lang)}</td>
              <td style="text-align:right;color:#146c43">${formatCurrency(portfolio.paidProfit, lang)}</td>
              <td style="text-align:right">${formatCurrency(portfolio.earned, lang)}</td>
            </tr>
          </tfoot>
        </table>
        <div class="foot-note">
          <span>احتساب يومي بنسبة Actual/365 وتسوّى شهرياً دون تكرار</span>
          <span>${new Date().toLocaleString('ar-SA')}</span>
        </div>
      </div>
    `;
  };

  const generatePayoutListReport = () => {
    const eligible = calcEngine.getEligibleInvestors(investors, deposits, payouts, reportDate);
    const rows = eligible.map((e, idx) => `
      <tr>
        <td style="text-align:center">${idx + 1}</td>
        <td><strong>${e.investor.nameAr}</strong><br><span style="color:#666;font-size:11px">${e.investor.nameEn}</span></td>
        <td style="font-family:monospace">${e.investor.accountNo}</td>
        <td style="font-family:monospace">${e.investor.phone}</td>
        <td style="text-align:right;font-weight:bold">${formatCurrency(e.profit, lang)}</td>
        <td style="text-align:right">${e.principal > 0 ? formatCurrency(e.principal, lang) : '—'}</td>
        <td style="text-align:right;font-weight:bold;color:#0d3b2e">${formatCurrency(e.total, lang)}</td>
        <td style="width:140px;border-bottom:1px solid #999"></td>
      </tr>
    `);

    const total = eligible.reduce((s, e) => s + e.total, 0);

    return `
      <div class="pg">
        <div class="pg-head">
          <img src="${logoSrc}" alt="">
          <div class="ph-t">
            <div class="ph-ar">${companyAr}</div>
            <div class="ph-en">${companyEn}</div>
          </div>
          <div class="ph-meta">
            تاريخ الاستحقاق: ${reportDate}<br>
            المستحقون: ${eligible.length} مستثمر
          </div>
        </div>
        <div class="doc-title">
          <div class="dt-ar">كشف صرف الأرباح الدورية (مسير التوقيعات)</div>
          <div class="dt-en">Disbursement & Signature Sheet</div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-top:16px">
          <thead>
            <tr>
              <th style="width:30px">#</th>
              <th>المستثمر</th>
              <th>رقم الحساب</th>
              <th>الجوال</th>
              <th style="text-align:right">الربح المستحق</th>
              <th style="text-align:right">سحب أصل</th>
              <th style="text-align:right">صافي المصروف</th>
              <th style="text-align:center">توقيع المستلم / المرجع</th>
            </tr>
          </thead>
          <tbody>
            ${rows.join('')}
          </tbody>
          <tfoot>
            <tr class="tot">
              <td colspan="6">الإجمالي العام المستحق للصرف</td>
              <td style="text-align:right;font-weight:bold;color:#0d3b2e">${formatCurrency(total, lang)}</td>
              <td></td>
            </tr>
          </tfoot>
        </table>
        <div class="sign" style="display:flex;justify-content:space-between;margin-top:40px">
          <div style="text-align:center;width:200px">
            <div style="border-top:1px solid #000;padding-top:6px">المحاسب المسؤول</div>
          </div>
          <div style="text-align:center;width:200px">
            <div style="border-top:1px solid #000;padding-top:6px">المشرف المالي</div>
          </div>
          <div style="text-align:center;width:200px">
            <div style="border-top:1px solid #000;padding-top:6px">اعتماد الإدارة</div>
          </div>
        </div>
      </div>
    `;
  };

  const generateLockedAssetsReport = () => {
    const list: { dep: Deposit; inv: Investor; lockUntil: string; daysLeft: number }[] = [];
    deposits.forEach((d) => {
      if (d.principalPaidDate) return;
      const inv = investors.find((i) => i.id === d.investorId);
      if (!inv) return;
      const lockUntil = CalcUtil.addYears(d.date, calcEngine.settings.lockYears);
      if (reportDate < lockUntil) {
        list.push({
          dep: d,
          inv,
          lockUntil,
          daysLeft: CalcUtil.daysBetween(reportDate, lockUntil),
        });
      }
    });

    const rows = list.map((item) => `
      <tr>
        <td><strong>${item.inv.nameAr}</strong> (${item.inv.accountNo})</td>
        <td style="font-family:monospace">${item.dep.receiptNo}</td>
        <td>${formatDate(item.dep.date)}</td>
        <td style="text-align:right;font-weight:bold">${formatCurrency(item.dep.amount, lang)}</td>
        <td>${formatDate(item.lockUntil)}</td>
        <td style="text-align:center;color:#a8620a;font-weight:bold">${item.daysLeft} يوم</td>
      </tr>
    `);

    const total = list.reduce((s, i) => s + i.dep.amount, 0);

    return `
      <div class="pg">
        <div class="pg-head">
          <img src="${logoSrc}" alt="">
          <div class="ph-t">
            <div class="ph-ar">${companyAr}</div>
            <div class="ph-en">${companyEn}</div>
          </div>
          <div class="ph-meta">تاريخ التقرير: ${reportDate}</div>
        </div>
        <div class="doc-title">
          <div class="dt-ar">تقرير الأصول المقفلة (أقل من سنة)</div>
          <div class="dt-en">Locked Principal Report</div>
        </div>
        <table style="width:100%;border-collapse:collapse;margin-top:16px">
          <thead>
            <tr>
              <th>المستثمر</th>
              <th>رقم السند</th>
              <th>تاريخ التوريد</th>
              <th style="text-align:right">المبلغ المقفل</th>
              <th>تاريخ فك القفل</th>
              <th style="text-align:center">الأيام المتبقية</th>
            </tr>
          </thead>
          <tbody>
            ${rows.join('')}
          </tbody>
          <tfoot>
            <tr class="tot">
              <td colspan="3">إجمالي الأصول المقفلة</td>
              <td style="text-align:right">${formatCurrency(total, lang)}</td>
              <td colspan="2"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    `;
  };

  const reportsList = [
    {
      id: 'statement',
      title: 'كشف حساب مستثمر تفصيلي',
      titleEn: 'Detailed Investor Account Statement',
      desc: 'سجل حركات التوريدات والأرباح الدورية المسحوبة والمصروفة مع الرصيد التراكمي',
      icon: FileText,
      action: () => {
        if (selectedInvestorId) onOpenStatement(selectedInvestorId);
      },
      hasInvestorSelect: true,
    },
    {
      id: 'profits',
      title: 'تقرير الأرباح المستحقة والمصروفة الشامل',
      titleEn: 'Accrued vs Paid Profits Report',
      desc: 'مقارنة بين إجمالي المبالغ المورّدة والأرباح المستحقة والمصروفة لكل مستثمر',
      icon: Coins,
      action: () => onOpenReportPrint(generateProfitsReport(), 'تقرير الأرباح الشامل'),
    },
    {
      id: 'payoutList',
      title: 'كشف صرف الأرباح الدورية (مسير التوقيعات)',
      titleEn: 'Monthly Disbursement & Signature Sheet',
      desc: 'جدول بأسماء المستحقين وأرقام حساباتهم ومبالغهم مع خانات التوقيع الورقي',
      icon: Printer,
      action: () => onOpenReportPrint(generatePayoutListReport(), 'كشف صرف الأرباح'),
    },
    {
      id: 'locked',
      title: 'تقرير الأصول المقفلة (أقل من سنة)',
      titleEn: 'Locked Principal Report (< 1 Year)',
      desc: 'قائمة الشرائح الاستثمارية التي لم تكمل الحول (السنة) وتواريخ استحقاق سحبها',
      icon: Lock,
      action: () => onOpenReportPrint(generateLockedAssetsReport(), 'تقرير الأصول المقفلة'),
    },
  ];

  return (
    <div className="space-y-4">
      {/* Top Banner */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-[#e2e7e4] shadow-xs flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div>
          <h2 className="font-extrabold text-[#0d3b2e] text-base sm:text-lg flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-[#c9a227]" />
            <span>التقارير المالية والمحاسبية الرسمية</span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            جميع المستندات مصممة للطباعة A4 والحفظ بصيغة PDF وتصدير النصوص
          </p>
        </div>

        <div className="flex items-center gap-2">
          <label className="text-xs font-bold text-gray-600">اعتباراً من تاريخ:</label>
          <input
            type="date"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="px-3 py-1.5 text-xs font-bold border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
          />
        </div>
      </div>

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {reportsList.map((r) => {
          const Icon = r.icon;
          return (
            <div
              key={r.id}
              className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs flex flex-col justify-between hover:border-[#c9a227]/50 transition"
            >
              <div>
                <div className="flex items-center gap-3">
                  <div className="p-2.5 rounded-xl bg-emerald-50 text-[#0d3b2e]">
                    <Icon className="w-5 h-5 text-[#0d3b2e]" />
                  </div>
                  <div>
                    <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e]">
                      {r.title}
                    </h3>
                    <p className="text-[11px] text-gray-400 font-sans">{r.titleEn}</p>
                  </div>
                </div>

                <p className="text-xs text-gray-600 mt-3 leading-relaxed">
                  {r.desc}
                </p>

                {r.hasInvestorSelect && (
                  <div className="mt-3">
                    <label className="block text-[11px] font-bold text-gray-600 mb-1">
                      اختر المستثمر:
                    </label>
                    <select
                      value={selectedInvestorId}
                      onChange={(e) => setSelectedInvestorId(e.target.value)}
                      className="w-full py-1.5 px-3 text-xs border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                    >
                      {investors.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.nameAr} ({inv.accountNo})
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-end">
                <button
                  onClick={r.action}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-xs"
                >
                  <span>عرض وطباعة التقرير</span>
                  <ArrowUpRight className="w-4 h-4 text-[#c9a227]" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
