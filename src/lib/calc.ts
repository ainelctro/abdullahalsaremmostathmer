import {
  Deposit,
  Investor,
  Payout,
  PayoutCycle,
  TrancheCalc,
  InvestorSummary,
  PortfolioSummary,
  EligibleInvestor,
  StatementRow,
  AppSettings,
} from '../types';

export const CalcUtil = {
  today(): string {
    return CalcUtil.toISO(new Date());
  },

  toISO(d: Date): string {
    const z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return z.toISOString().slice(0, 10);
  },

  parse(iso: string | null | undefined): Date | null {
    if (!iso) return null;
    const s = String(iso).slice(0, 10);
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
    if (!m) {
      const d0 = new Date(iso);
      return isNaN(d0.getTime()) ? null : d0;
    }
    return new Date(+m[1], +m[2] - 1, +m[3]);
  },

  addDays(iso: string, n: number): string {
    const d = CalcUtil.parse(iso) || new Date();
    d.setDate(d.getDate() + n);
    return CalcUtil.toISO(d);
  },

  addMonths(iso: string, n: number): string {
    const d = CalcUtil.parse(iso) || new Date();
    d.setMonth(d.getMonth() + n);
    return CalcUtil.toISO(d);
  },

  addYears(iso: string, n: number): string {
    const d = CalcUtil.parse(iso) || new Date();
    d.setFullYear(d.getFullYear() + n);
    return CalcUtil.toISO(d);
  },

  daysBetween(fromISO: string, toISO: string): number {
    const da = CalcUtil.parse(fromISO);
    const db = CalcUtil.parse(toISO);
    if (!da || !db) return 0;
    return Math.round((db.getTime() - da.getTime()) / 86400000);
  },

  monthKey(iso: string): string {
    return (iso || '').slice(0, 7);
  },

  daysInMonth(yearMonth: string): number {
    const d = CalcUtil.parse(yearMonth + '-01') || new Date();
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    return d.getDate();
  },

  clampDateToMonth(yearMonth: string, day: number): string {
    const dim = CalcUtil.daysInMonth(yearMonth);
    const clampedDay = Math.min(day, dim);
    return `${yearMonth}-${String(clampedDay).padStart(2, '0')}`;
  },

  nextPayoutDate(fromISO: string, day: number): string {
    const from = CalcUtil.parse(fromISO) || new Date();
    const k = CalcUtil.monthKey(CalcUtil.toISO(from));
    let cand = CalcUtil.clampDateToMonth(k, day);
    if (CalcUtil.daysBetween(CalcUtil.toISO(from), cand) < 0) {
      const d = CalcUtil.parse(k + '-01') || new Date();
      d.setMonth(d.getMonth() + 1);
      cand = CalcUtil.clampDateToMonth(CalcUtil.monthKey(CalcUtil.toISO(d)), day);
    }
    return cand;
  },

  round2(n: number): number {
    return Math.round((Number(n) || 0) * 100) / 100;
  },

  clamp(n: number, lo: number, hi: number): number {
    return Math.min(hi, Math.max(lo, n));
  },
};

export class InvestmentCalcEngine {
  settings: AppSettings;

  constructor(settings: AppSettings) {
    this.settings = settings;
  }

  basis(): number {
    return Number(this.settings.dayBasis) || 365;
  }

  getDepositRate(dep: Deposit, investor?: Investor | null): number {
    if (dep && dep.rate != null && !isNaN(dep.rate)) {
      return CalcUtil.clamp(Number(dep.rate), Number(this.settings.minRate) || 0, Number(this.settings.maxRate) || 100);
    }
    const invRate = investor?.rate != null ? Number(investor.rate) : Number(this.settings.defaultRate);
    return CalcUtil.clamp(invRate, Number(this.settings.minRate) || 0, Number(this.settings.maxRate) || 100);
  }

  calculateTranche(dep: Deposit, asOf: string, investor?: Investor | null): TrancheCalc {
    const rate = this.getDepositRate(dep, investor);
    const lockYears = Number(this.settings.lockYears) || 1;
    const lockUntil = CalcUtil.addYears(dep.date, lockYears);
    const settled = dep.settledDate && dep.settledDate > dep.date ? dep.settledDate : null;
    const from = settled || dep.date;

    const daysAll = Math.max(0, CalcUtil.daysBetween(dep.date, asOf));
    const daysOpen = Math.max(0, CalcUtil.daysBetween(from, asOf));
    const b = this.basis();

    // Actual/365 daily accrual
    const earnedAll = dep.amount * (rate / 100) * (daysAll / b);
    const earnedOpen = dep.amount * (rate / 100) * (daysOpen / b);

    const principalPaid = !!dep.principalPaidDate;
    const mature = asOf >= lockUntil;

    return {
      dep,
      rate,
      lockUntil,
      mature,
      principalPaid,
      principalAvailable: mature && !principalPaid ? dep.amount : 0,
      principalLocked: mature && !principalPaid ? 0 : principalPaid ? 0 : dep.amount,
      daysAll,
      daysOpen,
      earnedAll: CalcUtil.round2(earnedAll),
      earnedOpen: CalcUtil.round2(earnedOpen),
      from,
    };
  }

  summarizeInvestor(
    investor: Investor,
    deposits: Deposit[],
    payouts: Payout[],
    asOf: string = CalcUtil.today()
  ): InvestorSummary {
    const invDeposits = deposits
      .filter((d) => d.investorId === investor.id)
      .sort((a, b) => a.date.localeCompare(b.date));

    const invPayouts = payouts
      .filter((p) => p.investorId === investor.id && p.date <= asOf)
      .sort((a, b) => a.date.localeCompare(b.date));

    let invested = 0;
    let earned = 0;
    let open = 0;
    let available = 0;
    let locked = 0;
    const tranches: TrancheCalc[] = [];

    invDeposits.forEach((dep) => {
      const t = this.calculateTranche(dep, asOf, investor);
      tranches.push(t);
      if (!t.principalPaid) {
        invested += dep.amount;
      }
      earned += t.earnedAll;
      open += t.earnedOpen;
      available += t.principalAvailable;
      locked += t.principalLocked;
    });

    let paidProfit = 0;
    let paidPrincipal = 0;
    invPayouts.forEach((p) => {
      paidProfit += p.profit;
      paidPrincipal += p.principal;
    });

    invested = CalcUtil.round2(invested);
    earned = CalcUtil.round2(earned);
    open = CalcUtil.round2(open);
    paidProfit = CalcUtil.round2(paidProfit);
    paidPrincipal = CalcUtil.round2(paidPrincipal);
    available = CalcUtil.round2(available);
    locked = CalcUtil.round2(locked);

    const principalBalance = CalcUtil.round2(
      invDeposits.reduce((sum, d) => sum + d.amount, 0) - paidPrincipal
    );

    const effectiveRate = invested > 0 ? (earned / (invested || 1)) * 100 : 0;
    const lockUntil = tranches.length
      ? tranches
          .map((t) => t.lockUntil)
          .sort()
          .pop() || null
      : null;

    return {
      investor,
      invested,
      earned,
      open,
      paidProfit,
      paidPrincipal,
      available,
      locked,
      principalBalance,
      effectiveRate,
      lockUntil,
      tranches,
      count: invDeposits.length,
    };
  }

  summarizePortfolio(
    investors: Investor[],
    deposits: Deposit[],
    payouts: Payout[],
    asOf: string = CalcUtil.today()
  ): PortfolioSummary {
    const p: PortfolioSummary = {
      invested: 0,
      earned: 0,
      open: 0,
      paidProfit: 0,
      paidPrincipal: 0,
      available: 0,
      locked: 0,
      count: investors.length,
      active: 0,
    };

    investors.forEach((inv) => {
      if (inv.status === 'inactive') return;
      const s = this.summarizeInvestor(inv, deposits, payouts, asOf);
      p.invested += s.invested;
      p.earned += s.earned;
      p.open += s.open;
      p.paidProfit += s.paidProfit;
      p.paidPrincipal += s.paidPrincipal;
      p.available += s.available;
      p.locked += s.locked;
      if (s.invested > 0) p.active++;
    });

    p.invested = CalcUtil.round2(p.invested);
    p.earned = CalcUtil.round2(p.earned);
    p.open = CalcUtil.round2(p.open);
    p.paidProfit = CalcUtil.round2(p.paidProfit);
    p.paidPrincipal = CalcUtil.round2(p.paidPrincipal);
    p.available = CalcUtil.round2(p.available);
    p.locked = CalcUtil.round2(p.locked);

    return p;
  }

  getEligibleInvestors(
    investors: Investor[],
    deposits: Deposit[],
    payouts: Payout[],
    asOf: string = CalcUtil.today()
  ): EligibleInvestor[] {
    const list: EligibleInvestor[] = [];
    investors.forEach((inv) => {
      if (inv.status === 'inactive') return;
      const s = this.summarizeInvestor(inv, deposits, payouts, asOf);
      if (s.open <= 0.009 && s.available <= 0) return;

      list.push({
        investor: inv,
        profit: s.open,
        principal: s.available,
        total: CalcUtil.round2(s.open + s.available),
        matured: s.available > 0,
        invested: s.invested,
        rate: s.tranches.length ? s.tranches[0].rate : inv.rate,
        tranches: s.tranches,
      });
    });

    return list.sort((a, b) => b.total - a.total);
  }

  buildStatement(
    investorId: string,
    investors: Investor[],
    deposits: Deposit[],
    payouts: Payout[],
    from?: string | null,
    to: string = CalcUtil.today()
  ): { summary: InvestorSummary; rows: StatementRow[] } {
    const investor = investors.find((i) => i.id === investorId);
    if (!investor) {
      throw new Error('Investor not found');
    }

    const summary = this.summarizeInvestor(investor, deposits, payouts, to);
    const invDeps = deposits.filter((d) => d.investorId === investorId);
    const invPays = payouts.filter((p) => p.investorId === investorId);

    type EventItem = {
      date: string;
      type: 'deposit' | 'payout';
      dep?: Deposit;
      pay?: Payout;
      ref: string;
      method: string;
      desc: string;
    };

    const events: EventItem[] = [];
    invDeps.forEach((d) => {
      events.push({
        date: d.date,
        type: 'deposit',
        dep: d,
        ref: d.ref || d.receiptNo,
        method: d.method,
        desc: d.note || 'توريد شريحة استثمارية',
      });
    });

    invPays.forEach((p) => {
      events.push({
        date: p.date,
        type: 'payout',
        pay: p,
        ref: p.ref || p.paymentNo,
        method: p.method,
        desc: p.note || 'صرف أرباح دورية',
      });
    });

    events.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.type === 'deposit' ? -1 : 1;
    });

    const rows: StatementRow[] = [];
    let principalBal = 0;
    let profitPaidCum = 0;

    events.forEach((e) => {
      if (from && e.date < from) {
        if (e.type === 'deposit') principalBal += e.dep!.amount;
        else {
          principalBal -= e.pay!.principal;
          profitPaidCum += e.pay!.profit;
        }
        return;
      }
      if (e.date > to) return;

      let debit = 0;
      let credit = 0;
      if (e.type === 'deposit') {
        principalBal += e.dep!.amount;
        debit = e.dep!.amount;
      } else {
        principalBal -= e.pay!.principal;
        credit = e.pay!.principal;
        profitPaidCum += e.pay!.profit;
      }

      // calculate cumulative profit accrued up to event date
      let profitAccruedToDate = 0;
      invDeps.forEach((d) => {
        if (d.date <= e.date) {
          const t = this.calculateTranche(d, e.date, investor);
          profitAccruedToDate += t.earnedAll;
        }
      });

      rows.push({
        date: e.date,
        type: e.type,
        desc:
          e.type === 'deposit'
            ? `توريد شريحة — سند قبض ${e.dep?.receiptNo || ''}`
            : e.pay!.profit > 0 && e.pay!.principal > 0
            ? `صرف أرباح (${e.pay!.profit}) + سحب أصل (${e.pay!.principal}) — سند ${e.pay!.paymentNo}`
            : e.pay!.profit > 0
            ? `صرف أرباح شهرية — سند ${e.pay!.paymentNo}`
            : `سحب رأس مال — سند ${e.pay!.paymentNo}`,
        ref: e.ref,
        method: e.method,
        debit: CalcUtil.round2(debit),
        credit: CalcUtil.round2(credit),
        principalBal: CalcUtil.round2(principalBal),
        profitAccrued: CalcUtil.round2(profitAccruedToDate),
        profitPaid: CalcUtil.round2(profitPaidCum),
        profitBalance: CalcUtil.round2(profitAccruedToDate - profitPaidCum),
      });
    });

    return { summary, rows };
  }
}
