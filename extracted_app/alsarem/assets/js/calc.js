/* ============================================================
   calc.js — profit engine
   Rules:
     • Annual profit 40%–45% of the deposited amount, accruing DAILY
       from each deposit's own date (Actual/365).
     • Principal is locked for N years (default 1) from each deposit date.
     • Profit is settled monthly; a tranche is only paid from the day
       after its last settlement (no double counting).
     • Multiple deposits per investor = independent tranches.
   ============================================================ */
(function (global) {
  'use strict';

  var Calc = {

    basis: function () { return Number(Store.get('dayBasis')) || 365; },

    rateOfDeposit: function (dep) {
      if (dep && dep.rate != null && !isNaN(dep.rate)) {
        return Util.clamp(Number(dep.rate), Number(Store.get('minRate')) || 0, Number(Store.get('maxRate')) || 100);
      }
      var inv = Store.getInvestor(dep.investorId);
      return Store.rateOf(inv);
    },

    /* ---- one tranche ---- */
    tranche: function (dep, asOf) {
      var rate = Calc.rateOfDeposit(dep);
      var lockYears = Number(Store.get('lockYears')) || 1;
      var lockUntil = Util.addYears(dep.date, lockYears);
      var settled = dep.settledDate && dep.settledDate > dep.date ? dep.settledDate : null;
      var from = settled || dep.date;
      var daysAll = Math.max(0, Util.daysBetween(dep.date, asOf));
      var daysOpen = Math.max(0, Util.daysBetween(from, asOf));
      var b = Calc.basis();
      var earnedAll = dep.amount * (rate / 100) * (daysAll / b);
      var earnedOpen = dep.amount * (rate / 100) * (daysOpen / b);
      var principalPaid = !!dep.principalPaidDate;
      var mature = asOf >= lockUntil;
      return {
        dep: dep,
        rate: rate,
        lockUntil: lockUntil,
        mature: mature,
        principalPaid: principalPaid,
        principalAvailable: (mature && !principalPaid) ? dep.amount : 0,
        principalLocked: (mature && !principalPaid) ? 0 : dep.amount,
        daysAll: daysAll,
        daysOpen: daysOpen,
        earnedAll: Util.round2(earnedAll),
        earnedOpen: Util.round2(earnedOpen),
        from: from
      };
    },

    /* ---- investor level ---- */
    summary: function (investorId, asOf) {
      asOf = asOf || Util.today();
      var inv = Store.getInvestor(investorId);
      var deps = Store.depositsOf(investorId);
      var s = {
        investor: inv,
        invested: 0, earned: 0, open: 0, paidProfit: 0, paidPrincipal: 0,
        available: 0, locked: 0, tranches: [], count: deps.length
      };
      deps.forEach(function (d) {
        var t = Calc.tranche(d, asOf);
        s.tranches.push(t);
        s.invested += d.amount;
        s.earned += t.earnedAll;
        s.open += t.earnedOpen;
        s.available += t.principalAvailable;
        s.locked += t.principalLocked;
      });
      Store.payoutsOf(investorId).forEach(function (p) {
        if (p.date <= asOf) { s.paidProfit += p.profit; s.paidPrincipal += p.principal; }
      });
      s.invested = Util.round2(s.invested);
      s.earned = Util.round2(s.earned);
      s.open = Util.round2(s.open);
      s.paidProfit = Util.round2(s.paidProfit);
      s.paidPrincipal = Util.round2(s.paidPrincipal);
      s.available = Util.round2(s.available);
      s.locked = Util.round2(s.locked);
      s.principalBalance = Util.round2(s.invested - s.paidPrincipal);
      s.effectiveRate = s.invested > 0 ? (s.earned / s.invested) * 100 : 0;
      s.lockUntil = s.tranches.length ? s.tranches.map(function (t) { return t.lockUntil; }).sort().pop() : null;
      return s;
    },

    /* ---- portfolio ---- */
    portfolio: function (asOf) {
      asOf = asOf || Util.today();
      var p = {
        invested: 0, earned: 0, open: 0, paidProfit: 0, paidPrincipal: 0,
        available: 0, locked: 0, count: Store.state.investors.length, active: 0
      };
      Store.state.investors.forEach(function (inv) {
        if (inv.status === 'inactive') return;
        var s = Calc.summary(inv.id, asOf);
        p.invested += s.invested; p.earned += s.earned; p.open += s.open;
        p.paidProfit += s.paidProfit; p.paidPrincipal += s.paidPrincipal;
        p.available += s.available; p.locked += s.locked;
        if (s.invested > 0) p.active++;
      });
      ['invested', 'earned', 'open', 'paidProfit', 'paidPrincipal', 'available', 'locked'].forEach(function (k) {
        p[k] = Util.round2(p[k]);
      });
      return p;
    },

    /* ---- eligibility for a payout date ---- */
    eligible: function (asOf) {
      asOf = asOf || Util.today();
      var out = [];
      Store.state.investors.forEach(function (inv) {
        if (inv.status === 'inactive') return;
        var s = Calc.summary(inv.id, asOf);
        if (s.open <= 0.009 && s.available <= 0) return;
        out.push({
          investor: inv,
          profit: s.open,
          principal: s.available,
          total: Util.round2(s.open + s.available),
          matured: s.available > 0,
          invested: s.invested,
          rate: s.tranches.length ? s.tranches[0].rate : Store.rateOf(inv),
          tranches: s.tranches
        });
      });
      out.sort(function (a, b) { return b.total - a.total; });
      return out;
    },

    /* ---- generate a payout cycle ---- */
    generateCycle: function (month, dateISO, picks) {
      /* picks: {investorId: {includeProfit:bool, includePrincipal:bool}} */
      var date = dateISO || Util.clampDateToMonth(month, Number(Store.get('payoutDay')) || 1);
      var existing = Store.cycleOf(month);
      if (existing) return { error: 'exists', cycle: existing };

      var cycle = Store.addCycle({ month: month, date: date });
      var created = [];
      var self = this;

      Store.state.investors.forEach(function (inv) {
        if (inv.status === 'inactive') return;
        var pick = (picks && picks[inv.id]) || { includeProfit: true, includePrincipal: false };
        var deps = Store.depositsOf(inv.id);
        var profit = 0, principal = 0, principalFrom = null;
        var newSettled = [];

        deps.forEach(function (d) {
          var t = self.tranche(d, date);
          if (t.daysOpen > 0 && pick.includeProfit) {
            profit += t.earnedOpen;
            newSettled.push(d.id);
          }
          if (pick.includePrincipal && t.mature && !t.principalPaid) {
            principal += d.amount;
            principalFrom = d.id;
          }
        });
        profit = Util.round2(profit);
        principal = Util.round2(principal);
        if (profit <= 0 && principal <= 0) return;

        var p = Store.addPayout({
          cycleId: cycle.id, investorId: inv.id, date: date,
          profit: profit, principal: principal, principalFrom: principalFrom,
          method: 'transfer', ref: '', note: ''
        });
        created.push(p);

        // settle tranches
        newSettled.forEach(function (id) {
          var d = Store.getDeposit(id);
          if (d) d.settledDate = date;
        });
        if (principal > 0 && principalFrom) {
          var dp = Store.getDeposit(principalFrom);
          if (dp) dp.principalPaidDate = date;
        }
      });

      Store.save();
      return { cycle: cycle, payouts: created, date: date };
    },

    /* ---- statement ---- */
    statement: function (investorId, from, to) {
      to = to || Util.today();
      var s = Calc.summary(investorId, to);
      var events = [];

      Store.depositsOf(investorId).forEach(function (d) {
        events.push({ date: d.date, type: 'deposit', dep: d, ref: d.ref, method: d.method, desc: d.note || '' });
      });
      Store.payoutsOf(investorId).forEach(function (p) {
        events.push({ date: p.date, type: 'payout', pay: p, ref: p.ref, method: p.method, desc: p.note || '' });
      });
      events.sort(function (a, b) {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1;
        return a.type === 'deposit' ? -1 : 1;
      });

      var rows = [];
      var principalBal = 0, profitPaidCum = 0;

      events.forEach(function (e) {
        if (from && e.date < from) {
          // still accumulate for correct opening balance
          if (e.type === 'deposit') principalBal += e.dep.amount;
          else { principalBal -= e.pay.principal; profitPaidCum += e.pay.profit; }
          return;
        }
        if (e.date > to) return;

        var debit = 0, credit = 0, profitAccruedToDate = 0;
        if (e.type === 'deposit') {
          principalBal += e.dep.amount; debit = e.dep.amount;
        } else {
          principalBal -= e.pay.principal; credit = e.pay.principal;
          profitPaidCum += e.pay.profit;
        }
        // profit accrued up to this event date
        Store.depositsOf(investorId).forEach(function (d) {
          if (d.date <= e.date) {
            var t = Calc.tranche(d, e.date);
            profitAccruedToDate += t.earnedAll;
          }
        });
        rows.push({
          date: e.date,
          type: e.type,
          desc: e.type === 'deposit'
            ? I18n.t('dep.title')
            : (e.pay.profit > 0 && e.pay.principal > 0 ? I18n.t('pay.title') + ' — ' + I18n.t('pay.profit') + ' + ' + I18n.t('pay.principal')
              : (e.pay.profit > 0 ? I18n.t('pay.title') + ' — ' + I18n.t('pay.profit')
                : I18n.t('pay.title') + ' — ' + I18n.t('pay.principal'))),
          ref: e.ref, method: e.method,
          debit: Util.round2(debit), credit: Util.round2(credit),
          principalBal: Util.round2(principalBal),
          profitAccrued: Util.round2(profitAccruedToDate),
          profitPaid: Util.round2(profitPaidCum),
          profitBalance: Util.round2(profitAccruedToDate - profitPaidCum)
        });
      });

      return { summary: s, rows: rows };
    },

    /* ---- general ledger across all investors ---- */
    ledger: function (asOf) {
      asOf = asOf || Util.today();
      var rows = [];
      Store.state.investors.forEach(function (inv) {
        var st = Calc.statement(inv.id, null, asOf);
        st.rows.forEach(function (r) {
          rows.push({
            date: r.date, investor: inv, type: r.type, desc: r.desc,
            debit: r.debit, credit: r.credit, principalBal: r.principalBal,
            profitBalance: r.profitBalance
          });
        });
      });
      rows.sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
      return rows;
    },

    /* ---- monthly payout history (last N months) ---- */
    monthlyHistory: function (months) {
      months = months || 6;
      var out = [], today = Util.today();
      for (var i = months - 1; i >= 0; i--) {
        var k = Util.monthKey(Util.addMonths(today, -i));
        var c = Store.cycleOf(k);
        var profit = 0, principal = 0, n = 0;
        if (c) {
          var ps = Store.payoutsOfCycle(c.id);
          n = ps.length;
          ps.forEach(function (p) { profit += p.profit; principal += p.principal; });
        }
        out.push({ month: k, label: I18n.monthName(k), profit: Util.round2(profit), principal: Util.round2(principal), n: n, hasCycle: !!c });
      }
      return out;
    },

    /* ---- next payout date (auto-derived) ---- */
    nextPayout: function (fromISO) {
      var day = Number(Store.get('payoutDay')) || 1;
      return Util.nextPayoutDate(fromISO || Util.today(), day);
    },
    prevPayout: function (fromISO) {
      var day = Number(Store.get('payoutDay')) || 1;
      return Util.prevPayoutDate(fromISO || Util.today(), day);
    },

    /* ---- status of an investor for badges ---- */
    statusOf: function (inv, asOf) {
      if (inv.status === 'inactive') return 'inactive';
      var s = Calc.summary(inv.id, asOf);
      if (s.available > 0) return 'matured';
      if (s.invested > 0) return 'locked';
      return 'active';
    }
  };

  global.Calc = Calc;
})(window);
