/* ============================================================
   store.js — state, persistence, CRUD
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------- small date/format utilities ---------- */
  var Util = {
    today: function () { return Util.toISO(new Date()); },
    toISO: function (d) {
      var z = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
      return z.toISOString().slice(0, 10);
    },
    parse: function (iso) {
      if (!iso) return null;
      var s = String(iso).slice(0, 10);
      var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
      if (!m) { var d0 = new Date(iso); return isNaN(d0.getTime()) ? null : d0; }
      return new Date(+m[1], +m[2] - 1, +m[3]);
    },
    addDays: function (iso, n) { var d = Util.parse(iso); d.setDate(d.getDate() + n); return Util.toISO(d); },
    addYears: function (iso, n) { var d = Util.parse(iso); d.setFullYear(d.getFullYear() + n); return Util.toISO(d); },
    addMonths: function (iso, n) { var d = Util.parse(iso); d.setMonth(d.getMonth() + n); return Util.toISO(d); },
    daysBetween: function (a, b) {
      var da = Util.parse(a), db = Util.parse(b);
      if (!da || !db) return 0;
      return Math.round((db - da) / 86400000);
    },
    monthKey: function (iso) { return (iso || '').slice(0, 7); },
    monthStart: function (key) { return key + '-01'; },
    monthEnd: function (key) {
      var d = Util.parse(key + '-01'); d.setMonth(d.getMonth() + 1); d.setDate(0); return Util.toISO(d);
    },
    daysInMonth: function (key) {
      var d = Util.parse(key + '-01'); d.setMonth(d.getMonth() + 1); d.setDate(0); return d.getDate();
    },
    clampDateToMonth: function (key, day) {
      var dim = Util.daysInMonth(key);
      return key + '-' + String(Math.min(day, dim)).padStart(2, '0');
    },
    nextPayoutDate: function (fromISO, day) {
      var from = Util.parse(fromISO) || new Date();
      var k = Util.monthKey(Util.toISO(from));
      var cand = Util.clampDateToMonth(k, day);
      if (Util.daysBetween(Util.toISO(from), cand) < 0) {
        var d = Util.parse(k); d.setMonth(d.getMonth() + 1);
        cand = Util.clampDateToMonth(Util.monthKey(Util.toISO(d)), day);
      }
      return cand;
    },
    prevPayoutDate: function (fromISO, day) {
      var d = Util.parse(fromISO) || new Date();
      d.setDate(d.getDate() - 1);
      var k = Util.monthKey(Util.toISO(d));
      return Util.clampDateToMonth(k, day);
    },
    uid: function (p) {
      return (p || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    },
    round2: function (n) { return Math.round((Number(n) || 0) * 100) / 100; },
    clamp: function (n, lo, hi) { return Math.min(hi, Math.max(lo, n)); },
    esc: function (s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
        return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
      });
    },
    initials: function (name) {
      var parts = String(name || '?').trim().split(/\s+/);
      var out = '';
      for (var i = 0; i < parts.length && out.length < 2; i++) {
        if (parts[i]) out += parts[i][0];
      }
      return out.toUpperCase() || '?';
    }
  };

  /* ---------- default state ---------- */
  function defaults() {
    return {
      version: 1,
      settings: {
        companyAr: 'عبدالله الصارم الاستثمارية',
        companyEn: 'Abdullah Alsarem Investment',
        taglineAr: 'نظام حسابات المستثمرين',
        taglineEn: 'Investor Accounts System',
        addressAr: 'المملكة العربية السعودية',
        addressEn: 'Kingdom of Saudi Arabia',
        phone: '+966 5X XXX XXXX',
        email: 'info@abdullahalsarem.net',
        crn: '0000000000',
        logo: null,
        logoUrl: 'assets/logo.svg',
        defaultRate: 45,
        minRate: 40,
        maxRate: 45,
        payoutDay: 1,
        lockYears: 1,
        currency: 'SAR',
        currencyAr: 'ر.س',
        dayBasis: 365,
        autoNotify: true,
        notifyDaysBefore: 1,
        browserNotify: false
      },
      investors: [],
      deposits: [],
      payouts: [],
      cycles: [],
      notifications: [],
      counters: { account: 1, receipt: 1, payment: 1, statement: 1, cycle: 1 },
      meta: { createdAt: new Date().toISOString() }
    };
  }

  var KEY = 'alsarem.investors.v1';

  var Store = {
    state: defaults(),
    listeners: [],

    init: function () {
      var raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) {}
      if (raw) {
        try {
          var parsed = JSON.parse(raw);
          var d = defaults();
          this.state = Object.assign(d, parsed);
          this.state.settings = Object.assign(d.settings, parsed.settings || {});
          this.state.counters = Object.assign(d.counters, parsed.counters || {});
          this.state.investors = parsed.investors || [];
          this.state.deposits = parsed.deposits || [];
          this.state.payouts = parsed.payouts || [];
          this.state.cycles = parsed.cycles || [];
          this.state.notifications = parsed.notifications || [];
        } catch (e) { this.state = defaults(); }
      }
      return this.state;
    },

    save: function () {
      try { localStorage.setItem(KEY, JSON.stringify(this.state)); } catch (e) {}
      this.emit();
    },

    emit: function () { this.listeners.forEach(function (f) { try { f(); } catch (e) { console.warn(e); } }); },
    on: function (fn) { this.listeners.push(fn); },

    reset: function () { this.state = defaults(); this.save(); },

    /* ---------- settings ---------- */
    set: function (k, v) { this.state.settings[k] = v; this.save(); },
    get: function (k) { return this.state.settings[k]; },
    settings: function () { return this.state.settings; },
    rateOf: function (inv) {
      var r = Number(inv && inv.rate);
      var s = this.state.settings;
      if (!r || isNaN(r)) r = Number(s.defaultRate) || 45;
      return Util.clamp(r, Number(s.minRate) || 0, Number(s.maxRate) || 100);
    },

    /* ---------- counters / numbers ---------- */
    next: function (kind, prefix, year) {
      var c = this.state.counters;
      c[kind] = (c[kind] || 0) + 1;
      var y = year || new Date().getFullYear();
      return prefix + '-' + y + '-' + String(c[kind]).padStart(4, '0');
    },
    newAccountNo: function () {
      var c = this.state.counters;
      c.account = (c.account || 0) + 1;
      return 'AS-' + String(1000 + c.account);
    },

    /* ---------- investors ---------- */
    addInvestor: function (data) {
      var inv = {
        id: Util.uid('inv'),
        accountNo: data.accountNo || this.newAccountNo(),
        nameAr: data.nameAr || '',
        nameEn: data.nameEn || '',
        phone: data.phone || '',
        email: data.email || '',
        idNo: data.idNo || '',
        address: data.address || '',
        rate: Number(data.rate) || this.state.settings.defaultRate,
        joinDate: data.joinDate || Util.today(),
        status: data.status || 'active',
        notes: data.notes || '',
        createdAt: new Date().toISOString()
      };
      this.state.investors.push(inv);
      this.save();
      return inv;
    },
    updateInvestor: function (id, patch) {
      var inv = this.getInvestor(id);
      if (!inv) return null;
      Object.assign(inv, patch);
      this.save();
      return inv;
    },
    deleteInvestor: function (id) {
      this.state.investors = this.state.investors.filter(function (i) { return i.id !== id; });
      this.state.deposits = this.state.deposits.filter(function (d) { return d.investorId !== id; });
      this.state.payouts = this.state.payouts.filter(function (p) { return p.investorId !== id; });
      this.save();
    },
    getInvestor: function (id) {
      return this.state.investors.filter(function (i) { return i.id === id; })[0] || null;
    },
    investorName: function (id) {
      var i = this.getInvestor(id);
      if (!i) return '—';
      return I18n.lang === 'ar' ? (i.nameAr || i.nameEn || '—') : (i.nameEn || i.nameAr || '—');
    },

    /* ---------- deposits (tranches) ---------- */
    addDeposit: function (data) {
      var dep = {
        id: Util.uid('dep'),
        investorId: data.investorId,
        date: data.date || Util.today(),
        amount: Util.round2(data.amount),
        rate: (function (self) {
          var inv = self.getInvestor(data.investorId);
          return inv ? self.rateOf(inv) : Number(self.get('defaultRate')) || 45;
        })(this),
        method: data.method || 'transfer',
        ref: data.ref || '',
        note: data.note || '',
        receiptNo: data.receiptNo || this.next('receipt', 'RCV'),
        settledDate: null,
        principalPaidDate: null,
        createdAt: new Date().toISOString()
      };
      this.state.deposits.push(dep);
      this.save();
      return dep;
    },
    updateDeposit: function (id, patch) {
      var d = this.getDeposit(id);
      if (!d) return null;
      Object.assign(d, patch);
      this.save();
      return d;
    },
    deleteDeposit: function (id) {
      this.state.deposits = this.state.deposits.filter(function (d) { return d.id !== id; });
      this.save();
    },
    getDeposit: function (id) {
      return this.state.deposits.filter(function (d) { return d.id === id; })[0] || null;
    },
    depositsOf: function (investorId) {
      return this.state.deposits.filter(function (d) { return d.investorId === investorId; })
        .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    },

    /* ---------- payout cycles ---------- */
    addCycle: function (data) {
      var cyc = {
        id: Util.uid('cyc'),
        month: data.month,
        date: data.date,
        label: data.label || (I18n ? I18n.monthName(data.month) : data.month),
        no: data.no || this.next('cycle', 'PC'),
        createdAt: new Date().toISOString(),
        createdBy: 'system'
      };
      this.state.cycles.push(cyc);
      this.save();
      return cyc;
    },
    cycleOf: function (month) {
      return this.state.cycles.filter(function (c) { return c.month === month; })[0] || null;
    },
    getCycle: function (id) {
      return this.state.cycles.filter(function (c) { return c.id === id; })[0] || null;
    },
    cycleForDate: function (iso) {
      var k = Util.monthKey(iso);
      return this.state.cycles.filter(function (c) { return c.month === k; })[0] || null;
    },

    /* ---------- payouts ---------- */
    addPayout: function (data) {
      var p = {
        id: Util.uid('pay'),
        cycleId: data.cycleId || null,
        investorId: data.investorId,
        date: data.date,
        profit: Util.round2(data.profit || 0),
        principal: Util.round2(data.principal || 0),
        principalFrom: data.principalFrom || null,
        method: data.method || 'transfer',
        ref: data.ref || '',
        note: data.note || '',
        paymentNo: data.paymentNo || this.next('payment', 'PAY'),
        createdAt: new Date().toISOString()
      };
      this.state.payouts.push(p);
      this.save();
      return p;
    },
    payoutsOf: function (investorId) {
      return this.state.payouts.filter(function (p) { return p.investorId === investorId; })
        .sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : 0; });
    },
    payoutsOfCycle: function (cycleId) {
      return this.state.payouts.filter(function (p) { return p.cycleId === cycleId; });
    },

    /* ---------- notifications ---------- */
    addNotification: function (n) {
      var exists = this.state.notifications.some(function (x) { return x.key && x.key === n.key; });
      if (exists) return null;
      var note = Object.assign({ id: Util.uid('ntf'), ts: new Date().toISOString(), read: false }, n);
      this.state.notifications.unshift(note);
      if (this.state.notifications.length > 120) this.state.notifications.length = 120;
      this.save();
      return note;
    },
    markRead: function (id) {
      var n = this.state.notifications.filter(function (x) { return x.id === id; })[0];
      if (n) { n.read = true; this.save(); }
    },
    markAllRead: function () {
      this.state.notifications.forEach(function (x) { x.read = true; });
      this.save();
    },
    unreadCount: function () {
      return this.state.notifications.filter(function (x) { return !x.read; }).length;
    },

    /* ---------- backup ---------- */
    exportJSON: function () { return JSON.stringify(this.state, null, 2); },
    importJSON: function (text) {
      var parsed = JSON.parse(text);
      var d = defaults();
      this.state = Object.assign(d, parsed);
      this.state.settings = Object.assign(d.settings, parsed.settings || {});
      this.state.counters = Object.assign(d.counters, parsed.counters || {});
      this.save();
      return true;
    },

    /* ---------- sample data ---------- */
    seed: function () {
      var today = Util.today();
      var y = new Date().getFullYear();
      var samples = [
        { nameAr: 'محمد عبدالله الصرعمي', nameEn: 'Mohammed Abdullah Alsarem', phone: '0551000101', amount: 250000, monthsAgo: 14, rate: 45 },
        { nameAr: 'سعد محمد القحطاني', nameEn: 'Saad Mohammed Alqahtani', phone: '0551000102', amount: 500000, monthsAgo: 11, rate: 45 },
        { nameAr: 'عبدالعزيز ناصر الدوسري', nameEn: 'Abdulaziz Nasser Aldosari', phone: '0551000103', amount: 120000, monthsAgo: 9, rate: 42 },
        { nameAr: 'فيصل إبراهيم العتيبي', nameEn: 'Faisal Ibrahim Alotaibi', phone: '0551000104', amount: 75000, monthsAgo: 6, rate: 40 },
        { nameAr: 'خالد بن عمر الشمري', nameEn: 'Khalid Bin Omar Alshammari', phone: '0551000105', amount: 300000, monthsAgo: 20, rate: 45 },
        { nameAr: 'منى صالح الحربي', nameEn: 'Mona Saleh Alharbi', phone: '0551000106', amount: 60000, monthsAgo: 3, rate: 45 }
      ];
      var self = this;
      this.state.investors = []; this.state.deposits = []; this.state.payouts = [];
      this.state.cycles = []; this.state.notifications = [];
      this.state.counters = { account: 1, receipt: 1, payment: 1, statement: 1, cycle: 1 };

      samples.forEach(function (s) {
        var inv = self.addInvestor({
          nameAr: s.nameAr, nameEn: s.nameEn, phone: s.phone, rate: s.rate,
          email: '', joinDate: Util.addMonths(today, -s.monthsAgo), status: 'active',
          address: 'الرياض، المملكة العربية السعودية'
        });
        var d1 = Util.addMonths(today, -s.monthsAgo);
        self.addDeposit({ investorId: inv.id, date: d1, amount: s.amount, method: 'transfer', ref: 'TRX' + (100000 + Math.floor(Math.random() * 899999)) });

        // a second tranche (doubling) for some investors
        if (s.monthsAgo >= 9) {
          var d2 = Util.addMonths(today, -Math.max(1, Math.floor(s.monthsAgo / 2)));
          self.addDeposit({ investorId: inv.id, date: d2, amount: Math.round(s.amount * 0.4), method: 'cash', ref: 'CASH' });
        }
      });
      // past payout cycles
      for (var m = 5; m >= 1; m--) {
        var mk = Util.monthKey(Util.addMonths(today, -m));
        var cdate = Util.clampDateToMonth(mk, self.state.settings.payoutDay);
        self.addCycle({ month: mk, date: cdate });
      }
      this.save();
      return y;
    }
  };

  global.Util = Util;
  global.Store = Store;
})(window);
