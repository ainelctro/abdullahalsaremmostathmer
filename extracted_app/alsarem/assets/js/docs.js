/* ============================================================
   docs.js — vouchers, statements, reports, print engine
   ============================================================ */
(function (global) {
  'use strict';

  /* ---------------- number to words ---------------- */
  var AR_UNITS = ['', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة', 'عشرة',
    'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر', 'سبعة عشر', 'ثمانية عشر', 'تسعة عشر'];
  var AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
  var AR_HUND = ['', 'مائة', 'مئتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة', 'ثمانمائة', 'تسعمائة'];

  function arBelow1000(n) {
    var h = Math.floor(n / 100), r = n % 100;
    var parts = [];
    if (h) parts.push(AR_HUND[h]);
    if (r > 0 && r < 20) parts.push(AR_UNITS[r]);
    else if (r >= 20) {
      var t = Math.floor(r / 10), u = r % 10;
      var seg = [];
      if (u) seg.push(AR_UNITS[u]);
      seg.push(AR_TENS[t]);
      parts.push(seg.join(' و'));
    }
    return parts.join(' و');
  }

  function arWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'صفر';
    var groups = [
      { div: 1000000000, one: 'مليار', two: 'ملياران', many: 'مليارات', acc: 'ملياراً' },
      { div: 1000000, one: 'مليون', two: 'مليونان', many: 'ملايين', acc: 'مليوناً' },
      { div: 1000, one: 'ألف', two: 'ألفان', many: 'آلاف', acc: 'ألفاً' }
    ];
    var out = [];
    for (var g = 0; g < groups.length; g++) {
      var G = groups[g], c = Math.floor(n / G.div);
      if (c > 0) {
        n = n % G.div;
        if (c === 1) out.push(G.one);
        else if (c === 2) out.push(G.two);
        else if (c === 3) out.push(arBelow1000(3) + ' ' + G.many);
        else if (c <= 10) out.push(arBelow1000(c) + ' ' + G.many);
        else if (c <= 999) out.push(arBelow1000(c) + ' ' + G.acc);
        else out.push(arBelow1000(c) + ' ' + G.one);
        if (n === 0) break;
      }
    }
    if (n > 0) out.push(arBelow1000(n));
    return out.join(' و');
  }

  function enWords(n) {
    n = Math.floor(Math.abs(n));
    if (n === 0) return 'Zero';
    var ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
      'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    var tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    var sc = ['', 'Thousand', 'Million', 'Billion', 'Trillion'];
    function below1000(x) {
      var parts = [];
      if (x >= 100) { parts.push(ones[Math.floor(x / 100)] + ' Hundred'); x %= 100; if (x) parts.push('and'); }
      if (x < 20) { if (x) parts.push(ones[x]); }
      else { var t = tens[Math.floor(x / 10)], u = x % 10; parts.push(u ? t + '-' + ones[u] : t); }
      return parts.join(' ');
    }
    var groups = [];
    while (n > 0) { groups.push(n % 1000); n = Math.floor(n / 1000); }
    var out = [];
    for (var i = groups.length - 1; i >= 0; i--) {
      if (!groups[i]) continue;
      out.push(below1000(groups[i]) + (sc[i] ? ' ' + sc[i] : ''));
    }
    return out.join(' ');
  }

  var Words = {
    ar: function (amount) {
      var v = Math.abs(Number(amount) || 0);
      var whole = Math.floor(v), frac = Math.round((v - whole) * 100);
      var curAr = Store.get('currencyAr') || 'ر.س';
      var s = arWords(whole) + ' ' + curAr;
      if (frac > 0) s += ' و ' + arWords(frac) + ' هللة';
      return s;
    },
    en: function (amount) {
      var v = Math.abs(Number(amount) || 0);
      var whole = Math.floor(v), frac = Math.round((v - whole) * 100);
      var s = enWords(whole) + ' Riyals';
      if (frac > 0) s += ' and ' + enWords(frac) + ' Halalas';
      return s;
    }
  };

  /* ---------------- helpers ---------------- */
  function logoSrc() { return Store.get('logo') || Store.get('logoUrl') || 'assets/logo.svg'; }
  function company() {
    return { ar: Store.get('companyAr') || 'عبدالله الصارم الاستثمارية', en: Store.get('companyEn') || 'Abdullah Alsarem Investment' };
  }
  function cur() { return Store.get('currencyAr') || 'ر.س'; }
  function n(v, d) { return I18n.num(v, d == null ? 2 : d); }
  function m(v) { return n(v) + ' ' + cur(); }
  function both(ar, en) {
    return ar + ' <bdi class="en-lbl" dir="ltr">' + en + '</bdi>';
  }
  function ltr(s) { return '<bdi dir="ltr">' + s + '</bdi>'; }
  function d(iso) { return I18n.date(iso); }
  function esc(s) { return Util.esc(s); }

  function pageHead(meta) {
    meta = meta || {};
    var c = company();
    return '<div class="pg-head">' +
      '<img src="' + esc(logoSrc()) + '" alt="">' +
      '<div class="ph-t">' +
      '<div class="ph-ar">' + esc(c.ar) + '</div>' +
      '<div class="ph-en">' + esc(c.en) + '</div>' +
      '</div>' +
      '<div class="ph-meta">' +
      (meta.right || '') +
      '</div></div>';
  }

  /* each label is already bilingual (use both()) */
  function signBlock(labels) {
    var out = '<div class="sign">';
    (labels || []).forEach(function (l) {
      out += '<div class="s-box"><div class="s-line"></div>' + l + '</div>';
    });
    return out + '</div>';
  }

  function footer(note) {
    var c = company();
    return '<div class="foot-note"><span>' + esc(note || (c.ar + ' — ' + c.en)) + '</span>' +
      '<span>' + esc(new Date().toLocaleString()) + '</span></div>';
  }

  /* ---------------- documents ---------------- */
  var Docs = {

    /* ---- سند قبض / توريد ---- */
    receipt: function (dep) {
      var inv = Store.getInvestor(dep.investorId);
      var c = company();
      var rate = Calc.rateOfDeposit(dep);
      var lockUntil = Util.addYears(dep.date, Number(Store.get('lockYears')) || 1);
      var methodAr = { cash: 'نقداً', transfer: 'تحويل بنكي', cheque: 'شيك', app: 'تطبيق' }[dep.method] || dep.method;
      var methodEn = { cash: 'Cash', transfer: 'Bank Transfer', cheque: 'Cheque', app: 'App' }[dep.method] || dep.method;

      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('سند قبض', 'Receipt Voucher') + '</b></div>' +
          '<div>' + both('رقم السند', 'Voucher No.') + ': ' + esc(dep.receiptNo) + '</div>' +
          '<div>' + both('التاريخ', 'Date') + ': ' + d(dep.date) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">سند قبض (توريد)</div><div class="dt-en">Receipt Voucher — Deposit</div></div>' +
        '<div class="kv">' +
        kv('اسم المستثمر', 'Investor Name', (inv ? (inv.nameAr || inv.nameEn) : '—') + (inv && inv.nameEn ? ' <span style="color:#666;font-size:.88em">(' + esc(inv.nameEn) + ')</span>' : '')) +
        kv('رقم الحساب', 'Account No.', inv ? esc(inv.accountNo) : '—') +
        kv('رقم الجوال', 'Mobile', inv ? esc(inv.phone || '—') : '—') +
        kv('تاريخ التوريد', 'Deposit Date', d(dep.date)) +
        kv('طريقة الدفع', 'Payment Method', methodAr + ' <span style="color:#666;font-size:.88em">(' + esc(methodEn) + ')</span>') +
        kv('رقم المرجع', 'Reference No.', esc(dep.ref || '—')) +
        '</div>' +
        '<div class="amount-box"><div><div style="font-size:12px;font-weight:700;color:#444">' + both('المبلغ المستلم', 'Amount Received') + '</div>' +
        '<div class="words">' + esc(Words.ar(dep.amount)) + '</div>' +
        '<div class="words" style="font-weight:600;color:#444">' + esc(Words.en(dep.amount)) + '</div></div>' +
        '<div class="ab-amt">' + m(dep.amount) + '</div></div>' +
        '<div class="kv" style="margin-top:6px">' +
        kv('نسبة الربح السنوية', 'Annual Profit Rate', rate + '%') +
        kv('يبدأ احتساب الربح من', 'Profit Accrues From', d(dep.date)) +
        kv('الأصل مقفل حتى', 'Principal Locked Until', d(lockUntil) + ' <span class="tag">قفل ' + (Number(Store.get('lockYears')) || 1) + ' سنة</span>') +
        kv('ملاحظات', 'Notes', esc(dep.note || '—')) +
        '</div>' +
        signBlock([both('المدفوع', 'Paid By'), both('المستلم', 'Received By')]) +
        footer(c.ar + ' — ' + c.en) +
        '</div>';
    },

    /* ---- سند صرف / دفع ---- */
    payment: function (pay) {
      var inv = Store.getInvestor(pay.investorId);
      var c = company();
      var methodAr = { cash: 'نقداً', transfer: 'تحويل بنكي', cheque: 'شيك', app: 'تطبيق' }[pay.method] || pay.method;
      var methodEn = { cash: 'Cash', transfer: 'Bank Transfer', cheque: 'Cheque', app: 'App' }[pay.method] || pay.method;
      var total = (pay.profit || 0) + (pay.principal || 0);
      var cyc = pay.cycleId ? Store.getCycle(pay.cycleId) : null;
      var rows = '';
      if (pay.profit > 0) rows += '<tr><td>' + both('أرباح استثمارية', 'Investment Profit') + '</td><td class="t-right">' + m(pay.profit) + '</td></tr>';
      if (pay.principal > 0) rows += '<tr><td>' + both('سحب أصل مستثمر', 'Principal Withdrawal') + '</td><td class="t-right">' + m(pay.principal) + '</td></tr>';
      if (!rows) rows = '<tr><td colspan="2" class="center">—</td></tr>';

      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('سند صرف', 'Payment Voucher') + '</b></div>' +
          '<div>' + both('رقم السند', 'Voucher No.') + ': ' + esc(pay.paymentNo) + '</div>' +
          '<div>' + both('التاريخ', 'Date') + ': ' + d(pay.date) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">سند صرف (دفع)</div><div class="dt-en">Payment Voucher</div></div>' +
        '<div class="kv">' +
        kv('المستفيد', 'Beneficiary', inv ? (inv.nameAr || inv.nameEn) : '—') +
        kv('رقم حساب المستفيد', 'Beneficiary Account No.', inv ? esc(inv.accountNo) : '—') +
        kv('رقم الجوال', 'Mobile', inv ? esc(inv.phone || '—') : '—') +
        kv('دورة الصرف', 'Payout Cycle', cyc ? esc(I18n.monthName(cyc.month) + ' — ' + cyc.no) : '—') +
        kv('طريقة الدفع', 'Payment Method', methodAr + ' <span style="color:#666;font-size:.88em">(' + esc(methodEn) + ')</span>') +
        kv('رقم المرجع', 'Reference No.', esc(pay.ref || '—')) +
        '</div>' +
        '<table style="margin:8px 0 0"><thead><tr><th>' + both('البيان', 'Description') + '</th><th style="text-align:end">' + both('المبلغ', 'Amount') + '</th></tr></thead>' +
        '<tbody>' + rows + '</tbody>' +
        '<tfoot><tr><td>' + both('الإجمالي المصروف', 'Total Paid') + '</td><td class="t-right">' + m(total) + '</td></tr></tfoot></table>' +
        '<div class="amount-box"><div><div style="font-size:12px;font-weight:700;color:#444">' + both('صافي المبلغ المصروف', 'Net Amount Paid') + '</div>' +
        '<div class="words">' + esc(Words.ar(total)) + '</div>' +
        '<div class="words" style="font-weight:600;color:#444">' + esc(Words.en(total)) + '</div></div>' +
        '<div class="ab-amt">' + m(total) + '</div></div>' +
        signBlock([both('توقيع المستفيد', 'Beneficiary Signature'), both('المُعتمد', 'Approved By')]) +
        footer(c.ar + ' — ' + c.en) +
        '</div>';
    },

    /* ---- كشف حساب ---- */
    statement: function (investorId, from, to) {
      var inv = Store.getInvestor(investorId);
      var st = Calc.statement(investorId, from, to);
      var s = st.summary;
      var c = company();
      var rows = st.rows.map(function (r) {
        return '<tr>' +
          '<td class="nowrap">' + d(r.date) + '</td>' +
          '<td>' + esc(r.desc) + (r.ref ? ' <span style="color:#777">(' + esc(r.ref) + ')</span>' : '') + '</td>' +
          '<td class="t-right">' + (r.debit ? n(r.debit) : '—') + '</td>' +
          '<td class="t-right">' + (r.credit ? n(r.credit) : '—') + '</td>' +
          '<td class="t-right">' + n(r.principalBal) + '</td>' +
          '<td class="t-right">' + n(r.profitAccrued) + '</td>' +
          '<td class="t-right">' + n(r.profitPaid) + '</td>' +
          '<td class="t-right"><b>' + n(r.profitBalance) + '</b></td>' +
          '</tr>';
      }).join('');

      var fromL = from || (s.tranches.length ? s.tranches[0].dep.date : to);
      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('كشف حساب', 'Account Statement') + '</b></div>' +
          '<div>' + both('رقم الكشف', 'Statement No.') + ': ST-' + new Date().getFullYear() + '-' + String((Store.state.counters.statement || 0) + 1).padStart(4, '0') + '</div>' +
          '<div>' + both('تاريخ الإصدار', 'Issued') + ': ' + d(Util.today()) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">كشف حساب مستثمر</div><div class="dt-en">Investor Account Statement</div></div>' +
        '<div class="kv">' +
        kv('اسم المستثمر', 'Investor Name', inv ? (inv.nameAr || inv.nameEn) : '—') +
        kv('رقم الحساب', 'Account No.', inv ? esc(inv.accountNo) : '—') +
        kv('رقم الجوال', 'Mobile', inv ? esc(inv.phone || '—') : '—') +
        kv('نسبة الربح', 'Profit Rate', (s.tranches.length ? s.tranches[0].rate : Store.rateOf(inv)) + '%') +
        kv('الفترة', 'Period', ltr(d(fromL) + ' — ' + d(to || Util.today()))) +
        kv('تاريخ الانضمام', 'Join Date', inv ? d(inv.joinDate) : '—') +
        '</div>' +
        '<div class="kv" style="margin-bottom:12px">' +
        kv('إجمالي التوريدات', 'Total Deposits', m(s.invested)) +
        kv('أرباح مستحقة', 'Profit Accrued', m(s.earned)) +
        kv('أرباح مصروفة', 'Profit Paid', m(s.paidProfit)) +
        kv('أصل مسحوب', 'Principal Withdrawn', m(s.paidPrincipal)) +
        kv('أصل متاح للسحب', 'Principal Available', m(s.available)) +
        kv('أصل مقفل', 'Principal Locked', m(s.locked)) +
        '</div>' +
        '<table><thead><tr>' +
        '<th>' + both('التاريخ', 'Date') + '</th>' +
        '<th>' + both('البيان', 'Description') + '</th>' +
        '<th style="text-align:end">' + both('مدين', 'Debit') + '</th>' +
        '<th style="text-align:end">' + both('دائن', 'Credit') + '</th>' +
        '<th style="text-align:end">' + both('رصيد الأصل', 'Principal Bal.') + '</th>' +
        '<th style="text-align:end">' + both('أرباح مستحقة', 'Accrued') + '</th>' +
        '<th style="text-align:end">' + both('أرباح مصروفة', 'Paid') + '</th>' +
        '<th style="text-align:end">' + both('رصيد الأرباح', 'Profit Bal.') + '</th>' +
        '</tr></thead><tbody>' + (rows || '<tr><td colspan="8" class="center">' + I18n.t('st.noData') + '</td></tr>') + '</tbody>' +
        '<tfoot><tr><td colspan="4">' + both('الإجمالي', 'Totals') + '</td>' +
        '<td class="t-right">' + n(s.principalBalance) + '</td>' +
        '<td class="t-right">' + n(s.earned) + '</td>' +
        '<td class="t-right">' + n(s.paidProfit) + '</td>' +
        '<td class="t-right">' + n(s.earned - s.paidProfit) + '</td></tr></tfoot></table>' +
        '<p style="font-size:11.5px;color:#555;margin-top:10px">' +
        I18n.t('dep.multipleNote') + ' — ' +
        I18n.t('st.principalLocked') + ': ' + m(s.locked) +
        '</p>' +
        signBlock([both('المستثمر', 'Investor'), both('عن الشركة', 'For the Company'), both('المُحاسب', 'Accountant')]) +
        footer(c.ar + ' — ' + c.en) +
        '</div>';
    },

    /* ---- تقرير الأرباح المستحقة ---- */
    reportProfits: function (asOf) {
      asOf = asOf || Util.today();
      var c = company();
      var p = Calc.portfolio(asOf);
      var rows = Store.state.investors.map(function (inv) {
        var s = Calc.summary(inv.id, asOf);
        if (s.invested <= 0) return '';
        return '<tr><td>' + esc(inv.nameAr || inv.nameEn) + '</td>' +
          '<td>' + esc(inv.accountNo) + '</td>' +
          '<td class="t-right">' + n(s.invested) + '</td>' +
          '<td class="t-right">' + (s.tranches.length ? s.tranches[0].rate : Store.rateOf(inv)) + '%</td>' +
          '<td class="t-right">' + n(s.earned) + '</td>' +
          '<td class="t-right">' + n(s.paidProfit) + '</td>' +
          '<td class="t-right"><b>' + n(s.earned - s.paidProfit) + '</b></td>' +
          '<td class="t-right">' + n(s.available) + '</td></tr>';
      }).join('');
      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('تقرير الأرباح المستحقة', 'Accrued Profit Report') + '</b></div>' +
          '<div>' + both('حتى تاريخ', 'As of') + ': ' + d(asOf) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">تقرير الأرباح المستحقة للمستثمرين</div><div class="dt-en">Accrued Profit Report</div></div>' +
        '<table><thead><tr>' +
        '<th>' + both('المستثمر', 'Investor') + '</th>' +
        '<th>' + both('رقم الحساب', 'Account No.') + '</th>' +
        '<th style="text-align:end">' + both('المُورَّد', 'Invested') + '</th>' +
        '<th style="text-align:end">' + both('النسبة', 'Rate') + '</th>' +
        '<th style="text-align:end">' + both('أرباح مستحقة', 'Accrued') + '</th>' +
        '<th style="text-align:end">' + both('مصروف', 'Paid') + '</th>' +
        '<th style="text-align:end">' + both('غير مصروف', 'Unpaid') + '</th>' +
        '<th style="text-align:end">' + both('متاح للسحب', 'Available') + '</th>' +
        '</tr></thead><tbody>' + (rows || '<tr><td colspan="8" class="center">—</td></tr>') + '</tbody>' +
        '<tfoot><tr><td colspan="2">' + both('الإجمالي', 'Total') + '</td>' +
        '<td class="t-right">' + n(p.invested) + '</td><td></td>' +
        '<td class="t-right">' + n(p.earned) + '</td>' +
        '<td class="t-right">' + n(p.paidProfit) + '</td>' +
        '<td class="t-right">' + n(p.open) + '</td>' +
        '<td class="t-right">' + n(p.available) + '</td></tr></tfoot></table>' +
        signBlock([both('المُحاسب', 'Accountant'), both('عن الشركة', 'For the Company')]) +
        footer(c.ar + ' — ' + c.en) + '</div>';
    },

    /* ---- كشف صرف دوري (قائمة المستحقين) ---- */
    reportPayoutList: function (cycleId, asOf) {
      var c = company();
      var cyc = Store.getCycle(cycleId);
      var list = Calc.eligible(cyc ? cyc.date : (asOf || Util.today()));
      var rows = list.map(function (e, i) {
        return '<tr><td class="center">' + (i + 1) + '</td>' +
          '<td>' + esc(e.investor.nameAr || e.investor.nameEn) + '</td>' +
          '<td>' + esc(e.investor.accountNo) + '</td>' +
          '<td>' + esc(e.investor.phone || '—') + '</td>' +
          '<td class="t-right">' + n(e.profit) + '</td>' +
          '<td class="t-right">' + (e.principal > 0 ? n(e.principal) : '—') + '</td>' +
          '<td class="t-right"><b>' + n(e.total) + '</b></td>' +
          '<td class="center">☐</td></tr>';
      }).join('');
      var title = cyc ? I18n.monthName(cyc.month) + ' — ' + cyc.no : I18n.t('dash.nextCycle');
      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('كشف صرف دوري', 'Payout List') + '</b></div>' +
          '<div>' + both('الدورة', 'Cycle') + ': ' + esc(title) + '</div>' +
          '<div>' + both('التاريخ', 'Date') + ': ' + d(cyc ? cyc.date : (asOf || Util.today())) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">كشف صرف المستحقين</div><div class="dt-en">Payout List — Eligible Investors</div></div>' +
        '<table><thead><tr><th class="center">#</th>' +
        '<th>' + both('اسم المستثمر', 'Investor') + '</th>' +
        '<th>' + both('رقم الحساب', 'Account No.') + '</th>' +
        '<th>' + both('الجوال', 'Mobile') + '</th>' +
        '<th style="text-align:end">' + both('أرباح', 'Profit') + '</th>' +
        '<th style="text-align:end">' + both('أصل', 'Principal') + '</th>' +
        '<th style="text-align:end">' + both('الإجمالي', 'Total') + '</th>' +
        '<th class="center">' + both('توقيع', 'Sign') + '</th>' +
        '</tr></thead><tbody>' + (rows || '<tr><td colspan="8" class="center">' + I18n.t('cyc.none') + '</td></tr>') + '</tbody></table>' +
        signBlock([both('المُحاسب', 'Accountant'), both('المدير المالي', 'Finance Manager')]) +
        footer(c.ar + ' — ' + c.en) + '</div>';
    },

    /* ---- تقرير التوريدات ---- */
    reportDeposits: function () {
      var c = company();
      var rows = Store.state.deposits.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; })
        .map(function (dp) {
          var inv = Store.getInvestor(dp.investorId);
          return '<tr><td>' + d(dp.date) + '</td><td>' + esc(inv ? (inv.nameAr || inv.nameEn) : '—') + '</td>' +
            '<td>' + esc(inv ? inv.accountNo : '—') + '</td>' +
            '<td>' + esc(dp.receiptNo) + '</td>' +
            '<td class="t-right">' + n(dp.amount) + '</td>' +
            '<td class="t-right">' + n(Calc.rateOfDeposit(dp)) + '%</td>' +
            '<td>' + d(Util.addYears(dp.date, Number(Store.get('lockYears')) || 1)) + '</td></tr>';
        }).join('');
      var total = Store.state.deposits.reduce(function (a, b) { return a + b.amount; }, 0);
      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('تقرير التوريدات', 'Deposits Report') + '</b></div>' +
          '<div>' + both('عدد السندات', 'Vouchers') + ': ' + Store.state.deposits.length + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">تقرير التوريدات</div><div class="dt-en">Deposits Report</div></div>' +
        '<table><thead><tr>' +
        '<th>' + both('التاريخ', 'Date') + '</th><th>' + both('المستثمر', 'Investor') + '</th>' +
        '<th>' + both('رقم الحساب', 'Account No.') + '</th><th>' + both('رقم السند', 'Voucher No.') + '</th>' +
        '<th style="text-align:end">' + both('المبلغ', 'Amount') + '</th>' +
        '<th style="text-align:end">' + both('النسبة', 'Rate') + '</th>' +
        '<th>' + both('يحلّ للسحب', 'Withdrawable') + '</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="7" class="center">—</td></tr>') + '</tbody>' +
        '<tfoot><tr><td colspan="4">' + both('الإجمالي', 'Total') + '</td><td class="t-right">' + n(total) + '</td><td colspan="2"></td></tr></tfoot></table>' +
        signBlock([both('المُحاسب', 'Accountant'), both('عن الشركة', 'For the Company')]) +
        footer(c.ar + ' — ' + c.en) + '</div>';
    },

    /* ---- تقرير الأصول المقفلة / المتاحة ---- */
    reportPrincipal: function (mode) {
      var c = company();
      var asOf = Util.today();
      var rows = Store.state.investors.map(function (inv) {
        var s = Calc.summary(inv.id, asOf);
        if (s.invested <= 0) return '';
        var keep = mode === 'locked' ? s.locked : s.available;
        if (keep <= 0) return '';
        return '<tr><td>' + esc(inv.nameAr || inv.nameEn) + '</td><td>' + esc(inv.accountNo) + '</td>' +
          '<td class="t-right">' + n(s.invested) + '</td>' +
          '<td class="t-right">' + n(keep) + '</td>' +
          '<td>' + (s.lockUntil ? d(s.lockUntil) : '—') + '</td></tr>';
      }).join('');
      var total = Store.state.investors.reduce(function (a, inv) {
        var s = Calc.summary(inv.id, asOf);
        return a + (mode === 'locked' ? s.locked : s.available);
      }, 0);
      var isLocked = mode === 'locked';
      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both(isLocked ? 'تقرير الأصول المقفلة' : 'تقرير الأصول المتاحة',
          isLocked ? 'Locked Principal Report' : 'Available Principal Report') + '</b></div>' +
          '<div>' + both('حتى تاريخ', 'As of') + ': ' + d(asOf) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">' + (isLocked ? 'تقرير الأصول المقفلة' : 'تقرير الأصول المتاحة للسحب') + '</div>' +
        '<div class="dt-en">' + (isLocked ? 'Locked Principal Report' : 'Available Principal Report') + '</div></div>' +
        '<table><thead><tr><th>' + both('المستثمر', 'Investor') + '</th><th>' + both('رقم الحساب', 'Account No.') + '</th>' +
        '<th style="text-align:end">' + both('إجمالي المُورَّد', 'Total Invested') + '</th>' +
        '<th style="text-align:end">' + (isLocked ? both('مقفل', 'Locked') : both('متاح للسحب', 'Available')) + '</th>' +
        '<th>' + both('مقفل حتى', 'Locked Until') + '</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="5" class="center">—</td></tr>') + '</tbody>' +
        '<tfoot><tr><td colspan="3">' + both('الإجمالي', 'Total') + '</td><td class="t-right">' + n(total) + '</td><td></td></tr></tfoot></table>' +
        signBlock([both('المُحاسب', 'Accountant'), both('عن الشركة', 'For the Company')]) +
        footer(c.ar + ' — ' + c.en) + '</div>';
    },

    /* ---- دفتر الأستاذ ---- */
    reportLedger: function (asOf) {
      var c = company();
      asOf = asOf || Util.today();
      var rows = Calc.ledger(asOf).map(function (r) {
        return '<tr><td>' + d(r.date) + '</td>' +
          '<td>' + esc(r.investor.nameAr || r.investor.nameEn) + '</td>' +
          '<td>' + esc(r.investor.accountNo) + '</td>' +
          '<td>' + esc(r.desc) + '</td>' +
          '<td class="t-right">' + (r.debit ? n(r.debit) : '—') + '</td>' +
          '<td class="t-right">' + (r.credit ? n(r.credit) : '—') + '</td>' +
          '<td class="t-right">' + n(r.principalBal) + '</td>' +
          '<td class="t-right">' + n(r.profitBalance) + '</td></tr>';
      }).join('');
      return '<div class="pg">' +
        pageHead({ right: '<div><b>' + both('دفتر الأستاذ', 'General Ledger') + '</b></div>' +
          '<div>' + both('حتى تاريخ', 'As of') + ': ' + d(asOf) + '</div>' }) +
        '<div class="doc-title"><div class="dt-ar">دفتر الأستاذ</div><div class="dt-en">General Ledger</div></div>' +
        '<table><thead><tr>' +
        '<th>' + both('التاريخ', 'Date') + '</th><th>' + both('المستثمر', 'Investor') + '</th>' +
        '<th>' + both('رقم الحساب', 'Account No.') + '</th><th>' + both('البيان', 'Description') + '</th>' +
        '<th style="text-align:end">' + both('مدين', 'Debit') + '</th>' +
        '<th style="text-align:end">' + both('دائن', 'Credit') + '</th>' +
        '<th style="text-align:end">' + both('رصيد الأصل', 'Principal Bal.') + '</th>' +
        '<th style="text-align:end">' + both('رصيد الأرباح', 'Profit Bal.') + '</th></tr></thead>' +
        '<tbody>' + (rows || '<tr><td colspan="8" class="center">—</td></tr>') + '</tbody></table>' +
        signBlock([both('المُحاسب', 'Accountant'), both('عن الشركة', 'For the Company')]) +
        footer(c.ar + ' — ' + c.en) + '</div>';
    },

    /* ---------------- print engine ---------------- */
    print: function (html, title) {
      var root = document.getElementById('printRoot');
      root.innerHTML = html;
      var prev = document.title;
      document.title = (title || 'Print') + ' — ' + company().en;
      setTimeout(function () {
        window.print();
        setTimeout(function () { document.title = prev; root.innerHTML = ''; }, 400);
      }, 220);
    },

    /* ---------------- text export (txt) ---------------- */
    toText: function (html) {
      var tmp = document.createElement('div');
      tmp.innerHTML = html;
      tmp.querySelectorAll('br').forEach(function (b) { b.replaceWith('\n'); });
      tmp.querySelectorAll('tr').forEach(function (tr) {
        var cells = Array.prototype.map.call(tr.children, function (td) { return (td.textContent || '').trim(); });
        tr.replaceWith(document.createTextNode(cells.join(' | ') + '\n'));
      });
      return (tmp.textContent || '').replace(/\n{3,}/g, '\n\n').replace(/[ \t]+/g, ' ').trim();
    },

    download: function (filename, content, mime) {
      var blob = new Blob([content], { type: mime || 'text/plain;charset=utf-8' });
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename;
      document.body.appendChild(a); a.click();
      setTimeout(function () { document.body.removeChild(a); URL.revokeObjectURL(url); }, 400);
    },

    downloadCSV: function (filename, rows) {
      var csv = rows.map(function (r) {
        return r.map(function (c) {
          var s = String(c == null ? '' : c);
          return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
        }).join(',');
      }).join('\n');
      Docs.download(filename, '\ufeff' + csv, 'text/csv;charset=utf-8');
    },

    words: Words
  };

  function kv(arK, enK, val) {
    return '<div class="kv-row"><div class="kv-k">' + both(arK, enK) + '</div><div class="kv-v">' + (val == null ? '—' : val) + '</div></div>';
  }

  global.Docs = Docs;
  global.Words = Words;
})(window);
