/* Headless smoke test for the profit engine (node) */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const base = path.join(__dirname, '..', 'assets', 'js');
const store = {};

/* ---- minimal browser stubs ---- */
const documentStub = {
  documentElement: { lang: 'ar', dir: 'rtl' },
  querySelectorAll: () => [],
  createElement: () => ({ style: {}, setAttribute() {}, appendChild() {}, click() {} }),
  body: { appendChild() {}, removeChild() {} },
  addEventListener() {}
};
const sandbox = {
  console,
  localStorage: {
    _d: {},
    getItem(k) { return this._d[k] === undefined ? null : this._d[k]; },
    setItem(k, v) { this._d[k] = String(v); },
    removeItem(k) { delete this._d[k]; }
  },
  document: documentStub,
  Date, Math, JSON, parseFloat, parseInt, isNaN, Number, String, Object, Array, RegExp, Error, Promise, Set, Map
};
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

['i18n.js', 'store.js', 'calc.js'].forEach(f => {
  const code = fs.readFileSync(path.join(base, f), 'utf8');
  vm.runInContext(code, sandbox, { filename: f });
});

const { Store, Util, Calc, I18n } = sandbox;
let pass = 0, fail = 0;
function eq(actual, expected, label) {
  const ok = Math.abs(Number(actual) - Number(expected)) < 0.02;
  if (ok) { pass++; console.log('  ✓', label, '=', actual); }
  else { fail++; console.log('  ✗', label, 'expected', expected, 'got', actual); }
}
function ok(cond, label) {
  if (cond) { pass++; console.log('  ✓', label); }
  else { fail++; console.log('  ✗', label); }
}

console.log('\n=== 1. setup ===');
Store.reset();
Store.set('defaultRate', 45);
Store.set('minRate', 40);
Store.set('maxRate', 45);
Store.set('lockYears', 1);
Store.set('dayBasis', 365);
Store.set('payoutDay', 1);

const inv = Store.addInvestor({ nameAr: 'محمد عبدالله', nameEn: 'Mohammed', rate: 45, joinDate: '2025-01-01' });
ok(!!inv.accountNo, 'account number generated: ' + inv.accountNo);
ok(/^AS-\d{4}$/.test(inv.accountNo), 'account number format ok');

console.log('\n=== 2. single deposit, 40–45% annual from deposit date ===');
const d1 = Store.addDeposit({ investorId: inv.id, date: '2025-01-01', amount: 100000 });
eq(d1.rate, 45, 'rate snapshotted on deposit');
// 365 days later => 100% of annual profit = 45,000
const t1 = Calc.tranche(d1, '2026-01-01');
eq(t1.earnedAll, 45000, 'profit after exactly 1 year (45% of 100k)');
eq(t1.daysAll, 365, 'days counted');
ok(t1.mature === true, 'principal unlocked after 1 year');
eq(t1.principalAvailable, 100000, 'principal available after lock');

console.log('\n=== 3. mid-year deposit prorated ===');
const d2 = Store.addDeposit({ investorId: inv.id, date: '2025-07-01', amount: 100000 });
// 2025-07-01 -> 2026-01-01 = 184 days
const t2 = Calc.tranche(d2, '2026-01-01');
eq(t2.daysAll, 184, 'days for second tranche');
eq(t2.earnedAll, 100000 * 0.45 * (184 / 365), 'prorated profit for 2nd tranche');
ok(t2.mature === false, '2nd tranche still locked');
eq(t2.principalLocked, 100000, '2nd tranche principal locked');

console.log('\n=== 4. monthly cycle settles profit without double counting ===');
const res = Calc.generateCycle('2026-01', '2026-01-01', {});
ok(res.error === undefined, 'cycle created');
eq(res.payouts.length, 1, 'one payout generated');
const payoutJan = res.payouts[0];
eq(payoutJan.profit, 45000 + 100000 * 0.45 * (184 / 365), 'cycle paid full accrued profit');
// second cycle next month must only pay the new month
const res2 = Calc.generateCycle('2026-02', '2026-02-01', {});
eq(res2.payouts[0].profit, 100000 * 0.45 * (31 / 365) + 100000 * 0.45 * (31 / 365), 'next cycle pays only new accrual');
const s = Calc.summary(inv.id, '2026-02-01');
eq(s.paidProfit, payoutJan.profit + res2.payouts[0].profit, 'cumulative paid profit');
ok(s.open < 1, 'nothing left open after settlement: ' + s.open);

console.log('\n=== 5. principal withdrawal only after 1 year ===');
const inv2 = Store.addInvestor({ nameAr: 'سعد', rate: 40, joinDate: '2025-06-01' });
const d3 = Store.addDeposit({ investorId: inv2.id, date: '2025-06-01', amount: 50000 });
const before = Calc.eligible('2026-05-31').filter(e => e.investor.id === inv2.id)[0];
ok(!before || before.principal === 0, 'principal NOT withdrawable before 1 year');
const after = Calc.eligible('2026-06-02').filter(e => e.investor.id === inv2.id)[0];
ok(after && after.principal === 50000, 'principal withdrawable after 1 year');
const res3 = Calc.generateCycle('2026-06', '2026-06-01', { [inv2.id]: { includeProfit: true, includePrincipal: true } });
const p2 = res3.payouts.find(p => p.investorId === inv2.id);
ok(!!p2, 'payout generated for the maturing investor');
eq(p2.principal, 50000, 'principal withdrawn in cycle');
eq(Calc.summary(inv2.id, '2026-06-01').principalBalance, 0, 'principal balance now zero');
eq(Calc.summary(inv2.id, '2026-06-01').available, 0, 'no principal left available (already withdrawn)');

console.log('\n=== 6. rate bounds 40–45% ===');
Store.set('minRate', 40); Store.set('maxRate', 45);
const inv3 = Store.addInvestor({ nameAr: 'عالي', rate: 80, joinDate: '2025-01-01' });
ok(Store.rateOf(inv3) === 45, 'rate clamped to max 45 -> ' + Store.rateOf(inv3));
const inv4 = Store.addInvestor({ nameAr: 'منخفض', rate: 10, joinDate: '2025-01-01' });
ok(Store.rateOf(inv4) === 40, 'rate clamped to min 40 -> ' + Store.rateOf(inv4));
const d4 = Store.addDeposit({ investorId: inv3.id, date: '2025-01-01', amount: 10000 });
eq(Calc.tranche(d4, '2026-01-01').earnedAll, 4500, '45% of 10k after a year');

console.log('\n=== 7. statement rows and balances ===');
const st = Calc.statement(inv.id, null, '2026-02-01');
ok(st.rows.length >= 4, 'statement has rows: ' + st.rows.length);
const last = st.rows[st.rows.length - 1];
eq(last.principalBal, 200000, 'closing principal balance');
eq(st.summary.invested, 200000, 'total invested');
eq(st.summary.paidProfit, payoutJan.profit + res2.payouts[0].profit, 'paid profit matches');

console.log('\n=== 8. eligible list carries name + account number ===');
const el = Calc.eligible('2026-02-01');
ok(el.length > 0, 'eligible list not empty');
ok(!!el[0].investor.accountNo, 'account number present on eligible investor');

console.log('\n=== 9. portfolio totals ===');
const p = Calc.portfolio('2026-06-01');
ok(p.invested > 0, 'portfolio invested = ' + p.invested);
const expectedPaid = Store.state.payouts.filter(x => x.date <= '2026-06-01').reduce((a, x) => a + x.profit, 0);
eq(p.paidProfit, expectedPaid, 'portfolio paid profit matches sum of payouts');
eq(p.paidPrincipal, 50000, 'portfolio principal paid');

console.log('\n=== 10. next payout date ===');
const np = Calc.nextPayout('2026-01-15');
ok(np === '2026-02-01', 'next payout after 15th = ' + np);
const np2 = Calc.nextPayout('2026-01-01');
ok(np2 === '2026-01-01', 'payout today stays today = ' + np2);

console.log('\n=== 11. persistence round-trip ===');
const json = Store.exportJSON();
const beforeCount = Store.state.investors.length;
Store.reset();
Store.importJSON(json);
ok(Store.state.investors.length === beforeCount, 'investors restored: ' + Store.state.investors.length);
ok(Store.state.deposits.length === 4, 'deposits restored: ' + Store.state.deposits.length);

console.log(`\n${fail === 0 ? '✅ ALL PASS' : '❌ FAILURES'} — ${pass} passed, ${fail} failed\n`);
process.exit(fail === 0 ? 0 : 1);
