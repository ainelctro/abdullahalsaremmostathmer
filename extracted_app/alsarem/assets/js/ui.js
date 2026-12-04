/* ============================================================
   ui.js — views, modals, forms, notification engine
   ============================================================ */
(function (global) {
  'use strict';

  var UI = {
    view: 'dashboard',
    cycleOpen: null,

    /* ---------------- helpers ---------------- */
    toast: function (msg, kind) {
      var root = document.getElementById('toastRoot');
      var el = document.createElement('div');
      el.className = 'toast' + (kind ? ' ' + kind : '');
      el.textContent = msg;
      root.appendChild(el);
      setTimeout(function () {
        el.style.transition = 'opacity .3s, transform .3s';
        el.style.opacity = '0'; el.style.transform = 'translateY(-8px)';
        setTimeout(function () { el.remove(); }, 320);
      }, 3200);
    },

    modal: function (opts) {
      var root = document.getElementById('modalRoot');
      document.getElementById('modalTitle').textContent = opts.title || '';
      document.getElementById('modalBody').innerHTML = opts.body || '';
      var foot = document.getElementById('modalFoot');
      foot.innerHTML = '';
      (opts.buttons || []).forEach(function (b) {
        var el = document.createElement('button');
        el.className = 'btn ' + (b.cls || 'btn-ghost');
        el.textContent = b.label;
        el.addEventListener('click', function () { b.onClick && b.onClick(el); });
        foot.appendChild(el);
      });
      foot.style.display = (opts.buttons && opts.buttons.length) ? '' : 'none';
      root.classList.remove('hidden');
      var box = document.getElementById('modalBox');
      box.style.width = opts.wide ? 'min(1100px,100%)' : 'min(760px,100%)';
      if (opts.onOpen) opts.onOpen();
      return box;
    },

    closeModal: function () {
      document.getElementById('modalRoot').classList.add('hidden');
    },

    confirm: function (msg, cb, danger) {
      this.modal({
        title: I18n.lang === 'ar' ? 'تأكيد' : 'Confirm',
        body: '<p style="font-size:14.5px;line-height:1.8">' + Util.esc(msg) + '</p>',
        buttons: [
          { label: I18n.t('action.cancel'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
          { label: I18n.t('action.confirm'), cls: danger ? 'btn-danger' : 'btn-primary', onClick: function () { UI.closeModal(); cb && cb(); } }
        ]
      });
    },

    field: function (labelAr, labelEn, inner, hint) {
      return '<div class="field"><label>' + Util.esc(labelAr) + ' <span style="color:#999;font-weight:600;font-size:11.5px">/ ' + Util.esc(labelEn) + '</span></label>' +
        inner + (hint ? '<span class="hint">' + Util.esc(hint) + '</span>' : '') + '</div>';
    },

    micBtn: function (targetId) {
      return '<button class="mic-btn" type="button" data-mic="' + targetId + '" title="' + I18n.t('voice.title') + '">🎙️</button>';
    },

    /* ---------------- navigation ---------------- */
    go: function (view) {
      UI.view = view;
      document.querySelectorAll('.nav-item').forEach(function (b) {
        b.classList.toggle('is-active', b.getAttribute('data-view') === view);
      });
      document.querySelectorAll('.view').forEach(function (v) {
        v.classList.toggle('is-active', v.getAttribute('data-view') === view);
      });
      var titles = {
        dashboard: ['nav.dashboard', 'dash.tagline'], investors: ['nav.investors', 'dash.tagline'],
        deposits: ['nav.deposits', 'dash.tagline'], payouts: ['nav.payouts', 'dash.tagline'],
        notifications: ['nav.notifications', 'dash.tagline'], reports: ['nav.reports', 'rep.title'],
        settings: ['nav.settings', 'dash.tagline']
      };
      var t = titles[view] || ['nav.dashboard', 'dash.tagline'];
      document.getElementById('viewTitle').textContent = I18n.t(t[0]);
      document.getElementById('viewSub').textContent = I18n.t('company.tagline') + ' · ' + I18n.t('company.tagline.en');
      document.getElementById('sidebar').classList.remove('open');
      UI.render();
    },

    render: function () {
      switch (UI.view) {
        case 'dashboard': UI.renderDashboard(); break;
        case 'investors': UI.renderInvestors(); break;
        case 'deposits': UI.renderDeposits(); break;
        case 'payouts': UI.renderCycles(); break;
        case 'notifications': UI.renderNotifications(); break;
        case 'reports': UI.renderReports(); break;
        case 'settings': UI.renderSettings(); break;
      }
      UI.renderBadges();
    },

    renderBadges: function () {
      var un = Store.unreadCount();
      var b = document.getElementById('navNotifBadge');
      b.textContent = un || '';
      b.classList.toggle('on', un > 0);
      b.classList.toggle('badge-dot', un === 0);
      var dot = document.getElementById('notifDot');
      if (dot) dot.classList.toggle('on', un > 0);
      var ic = document.getElementById('navCountInv');
      if (ic) ic.textContent = Store.state.investors.length || '';
    },

    /* ================= DASHBOARD ================= */
    renderDashboard: function () {
      var today = Util.today();
      var p = Calc.portfolio(today);
      var grid = document.getElementById('kpiGrid');
      var kpis = [
        { k: 'k-gold', l: I18n.t('dash.totalInvested'), v: I18n.money(p.invested) + ' ' + I18n.t('common.sar'), s: Store.state.investors.length + ' ' + I18n.t('dash.investors') },
        { k: '', l: I18n.t('dash.totalProfit'), v: I18n.money(p.open) + ' ' + I18n.t('common.sar'), s: I18n.t('dash.totalPaid') + ': ' + I18n.money(p.paidProfit) },
        { k: 'k-info', l: I18n.t('dash.available'), v: I18n.money(p.available) + ' ' + I18n.t('common.sar'), s: I18n.t('dash.locked') + ': ' + I18n.money(p.locked) },
        { k: 'k-warn', l: I18n.t('dash.investors'), v: p.active, s: I18n.t('dash.totalPaid') + ': ' + I18n.money(p.paidProfit) }
      ];
      grid.innerHTML = kpis.map(function (k) {
        return '<div class="kpi ' + k.k + '"><div class="kpi-label">' + Util.esc(k.l) + '</div>' +
          '<div class="kpi-value">' + Util.esc(String(k.v)) + '</div><div class="kpi-sub">' + Util.esc(k.s) + '</div></div>';
      }).join('');

      /* next cycle */
      var next = Calc.nextPayout(today);
      var days = Util.daysBetween(today, next);
      var eligible = Calc.eligible(next);
      var box = document.getElementById('nextCycleBox');
      var cyc = Store.cycleForDate(next);
      box.innerHTML =
        '<div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap">' +
        '<div style="flex:1;min-width:190px">' +
        '<div class="muted">' + I18n.t('dash.nextDate') + '</div>' +
        '<div style="font-size:22px;font-weight:800">' + I18n.date(next) + '</div>' +
        '<div class="chip ' + (days <= 1 ? 'chip-warn' : 'chip-info') + '" style="margin-top:6px">' +
        I18n.t('dash.daysLeft') + ': ' + days + ' ' + I18n.t('dash.day') + '</div></div>' +
        '<div style="flex:1;min-width:190px">' +
        '<div class="muted">' + I18n.t('cyc.eligible') + '</div>' +
        '<div style="font-size:22px;font-weight:800">' + eligible.length + '</div>' +
        '<div class="muted">' + I18n.t('cyc.total') + ': ' + I18n.money(eligible.reduce(function (a, e) { return a + e.total; }, 0)) + ' ' + I18n.t('common.sar') + '</div></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap">' +
        (cyc ? '<span class="chip chip-ok">✔ ' + I18n.t('cyc.generated') + ' — ' + Util.esc(cyc.no) + '</span>' : '') +
        '<button class="btn btn-primary btn-sm" data-act="newCycle">' + I18n.t('action.newCycle') + '</button>' +
        '<button class="btn btn-ghost btn-sm" data-act="printPayoutList" data-date="' + next + '">🖨️ ' + I18n.t('action.printList') + '</button>' +
        '</div>';

      /* eligible soon */
      var soon = Calc.eligible(today).filter(function (e) { return e.profit > 0; });
      var sbox = document.getElementById('eligibleSoonBox');
      sbox.innerHTML = soon.length ? soon.slice(0, 40).map(function (e) {
        return '<div class="list-row"><div class="lr-avatar">' + Util.esc(Util.initials(e.investor.nameAr || e.investor.nameEn)) + '</div>' +
          '<div class="lr-main"><div class="lr-title">' + Util.esc(e.investor.nameAr || e.investor.nameEn) +
          ' <span class="chip chip-mute mono">' + Util.esc(e.investor.accountNo) + '</span></div>' +
          '<div class="lr-sub">' + I18n.t('common.rate') + ' ' + e.rate + '% · ' + I18n.t('dash.daysLeft') + ' ' + Util.daysBetween(today, next) + '</div></div>' +
          '<div class="lr-end"><div class="lr-amt">' + I18n.money(e.profit) + '</div>' +
          (e.principal > 0 ? '<div class="tiny muted">+ ' + I18n.money(e.principal) + ' ' + I18n.t('common.principal') + '</div>' : '') + '</div></div>';
      }).join('') : '<div class="empty"><span class="em-ico">🗓️</span>' + I18n.t('dash.noEligible') + '</div>';

      /* recent */
      var events = [];
      Store.state.deposits.forEach(function (d) { events.push({ date: d.date, t: 'deposit', d: d }); });
      Store.state.payouts.forEach(function (p) { events.push({ date: p.date, t: 'payout', p: p }); });
      events.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      var rbox = document.getElementById('recentBox');
      rbox.innerHTML = events.length ? events.slice(0, 12).map(function (e) {
        var name = Store.investorName(e.t === 'deposit' ? e.d.investorId : e.p.investorId);
        var amt = e.t === 'deposit' ? e.d.amount : (e.p.profit + e.p.principal);
        var ico = e.t === 'deposit' ? '📥' : '💸';
        var lbl = e.t === 'deposit' ? I18n.t('dep.title') : I18n.t('pay.title');
        return '<div class="list-row"><div class="lr-avatar" style="background:' + (e.t === 'deposit' ? 'var(--green-700)' : 'var(--gold-500)') + ';color:' + (e.t === 'deposit' ? '#fff' : '#20180a') + '">' + ico + '</div>' +
          '<div class="lr-main"><div class="lr-title">' + Util.esc(name) + '</div>' +
          '<div class="lr-sub">' + Util.esc(lbl) + ' · ' + I18n.date(e.date) + ' · ' + Util.esc(e.t === 'deposit' ? e.d.receiptNo : e.p.paymentNo) + '</div></div>' +
          '<div class="lr-end"><div class="lr-amt">' + I18n.money(amt) + '</div></div></div>';
      }).join('') : '<div class="empty"><span class="em-ico">📭</span>' + I18n.t('common.none') + '</div>';
    },

    /* ================= INVESTORS ================= */
    renderInvestors: function () {
      var q = (document.getElementById('invSearch').value || '').toLowerCase();
      var f = document.getElementById('invFilter').value;
      var today = Util.today();
      var list = Store.state.investors.filter(function (inv) {
        var hay = ((inv.nameAr || '') + ' ' + (inv.nameEn || '') + ' ' + (inv.accountNo || '') + ' ' + (inv.phone || '')).toLowerCase();
        if (q && hay.indexOf(q) === -1) return false;
        if (f !== 'all') {
          var st = Calc.statusOf(inv, today);
          if (f === 'active' && st === 'active') return true;
          if (f === 'matured' && st === 'matured') return true;
          if (f === 'locked' && st === 'locked') return true;
          if (f === 'inactive' && st === 'inactive') return true;
          return false;
        }
        return true;
      });
      var box = document.getElementById('invTableBox');
      if (!list.length) { box.innerHTML = '<div class="empty"><span class="em-ico">👥</span>' + I18n.t('common.none') + '</div>'; return; }

      var rows = list.map(function (inv) {
        var s = Calc.summary(inv.id, today);
        var st = Calc.statusOf(inv, today);
        var stChip = { active: 'chip-info', matured: 'chip-ok', locked: 'chip-warn', inactive: 'chip-mute' }[st];
        return '<tr>' +
          '<td><div class="cell-strong">' + Util.esc(inv.nameAr || inv.nameEn) + '</div>' +
          '<div class="cell-sub">' + (inv.nameEn && inv.nameAr ? Util.esc(inv.nameEn) + ' · ' : '') + Util.esc(inv.phone || '') + '</div></td>' +
          '<td class="mono">' + Util.esc(inv.accountNo) + '</td>' +
          '<td class="t-right cell-strong">' + I18n.money(s.invested) + '</td>' +
          '<td class="t-right">' + (s.tranches.length ? s.tranches[0].rate : Store.rateOf(inv)) + '%</td>' +
          '<td class="t-right cell-strong" style="color:var(--ok)">' + I18n.money(s.open) + '</td>' +
          '<td class="t-right">' + I18n.money(s.paidProfit) + '</td>' +
          '<td class="t-right">' + (s.available > 0 ? '<span class="chip chip-ok">' + I18n.money(s.available) + '</span>' : '<span class="chip chip-warn">' + I18n.money(s.locked) + '</span>') + '</td>' +
          '<td class="t-right"><span class="cell-sub">' + I18n.money(s.earned - s.paidProfit) + '</span></td>' +
          '<td><span class="chip ' + stChip + '">' + I18n.t('status.' + st) + '</span></td>' +
          '<td class="nowrap">' +
          '<button class="btn btn-sm btn-ghost" data-act="depositFor" data-id="' + inv.id + '" title="' + I18n.t('action.deposit') + '">📥</button> ' +
          '<button class="btn btn-sm btn-ghost" data-act="statement" data-id="' + inv.id + '" title="' + I18n.t('action.statement') + '">📄</button> ' +
          '<button class="btn btn-sm btn-ghost" data-act="editInv" data-id="' + inv.id + '" title="' + I18n.t('action.edit') + '">✏️</button> ' +
          '<button class="btn btn-sm btn-danger" data-act="delInv" data-id="' + inv.id + '" title="' + I18n.t('action.delete') + '">🗑️</button>' +
          '</td></tr>';
      }).join('');

      var tot = list.reduce(function (a, i) { var s = Calc.summary(i.id, today); return { inv: a.inv + s.invested, p: a.p + s.open, paid: a.paid + s.paidProfit }; }, { inv: 0, p: 0, paid: 0 });

      box.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
        '<th>' + I18n.t('inv.name') + '</th><th>' + I18n.t('inv.account') + '</th>' +
        '<th style="text-align:end">' + I18n.t('inv.invested') + '</th>' +
        '<th style="text-align:end">' + I18n.t('common.rate') + '</th>' +
        '<th style="text-align:end">' + I18n.t('inv.profit') + '</th>' +
        '<th style="text-align:end">' + I18n.t('inv.paid') + '</th>' +
        '<th style="text-align:end">' + I18n.t('inv.available') + '</th>' +
        '<th style="text-align:end">' + I18n.t('inv.balance') + '</th>' +
        '<th>' + I18n.t('inv.status') + '</th><th>' + I18n.t('common.actions') + '</th>' +
        '</tr></thead><tbody>' + rows + '</tbody>' +
        '<tfoot><tr><td colspan="2">' + I18n.t('common.total') + ' (' + list.length + ')</td>' +
        '<td class="t-right">' + I18n.money(tot.inv) + '</td><td></td>' +
        '<td class="t-right">' + I18n.money(tot.p) + '</td>' +
        '<td class="t-right">' + I18n.money(tot.paid) + '</td><td colspan="4"></td></tr></tfoot>' +
        '</table></div>';
    },

    /* ================= DEPOSITS ================= */
    renderDeposits: function () {
      var sel = document.getElementById('depFilterInvestor');
      var cur = sel.value;
      sel.innerHTML = '<option value="">' + I18n.t('filter.all') + '</option>' + Store.state.investors.map(function (i) {
        return '<option value="' + i.id + '">' + Util.esc(i.nameAr || i.nameEn) + ' — ' + Util.esc(i.accountNo) + '</option>';
      }).join('');
      if (cur) sel.value = cur;

      var q = (document.getElementById('depSearch').value || '').toLowerCase();
      var fv = sel.value;
      var list = Store.state.deposits.filter(function (d) {
        if (fv && d.investorId !== fv) return false;
        if (!q) return true;
        var inv = Store.getInvestor(d.investorId);
        var hay = ((inv ? (inv.nameAr + ' ' + inv.nameEn + ' ' + inv.accountNo) : '') + ' ' + d.receiptNo + ' ' + (d.ref || '')).toLowerCase();
        return hay.indexOf(q) !== -1;
      }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });

      var box = document.getElementById('depTableBox');
      if (!list.length) { box.innerHTML = '<div class="empty"><span class="em-ico">📥</span>' + I18n.t('common.none') + '</div>'; return; }
      var rows = list.map(function (d) {
        var inv = Store.getInvestor(d.investorId);
        var t = Calc.tranche(d, Util.today());
        return '<tr>' +
          '<td class="nowrap">' + I18n.date(d.date) + '</td>' +
          '<td><div class="cell-strong">' + Util.esc(inv ? (inv.nameAr || inv.nameEn) : '—') + '</div><div class="cell-sub mono">' + Util.esc(inv ? inv.accountNo : '') + '</div></td>' +
          '<td class="mono">' + Util.esc(d.receiptNo) + '</td>' +
          '<td class="t-right cell-strong">' + I18n.money(d.amount) + '</td>' +
          '<td class="t-right">' + t.rate + '%</td>' +
          '<td class="nowrap">' + I18n.date(d.date) + '</td>' +
          '<td class="nowrap"><span class="chip ' + (t.mature ? 'chip-ok' : 'chip-warn') + '">' + I18n.date(t.lockUntil) + '</span></td>' +
          '<td class="t-right cell-strong" style="color:var(--ok)">' + I18n.money(t.earnedOpen) + '</td>' +
          '<td class="nowrap">' +
          '<button class="btn btn-sm btn-ghost" data-act="receipt" data-id="' + d.id + '" title="' + I18n.t('action.receipt') + '">🧾</button> ' +
          '<button class="btn btn-sm btn-ghost" data-act="editDep" data-id="' + d.id + '" title="' + I18n.t('action.edit') + '">✏️</button> ' +
          '<button class="btn btn-sm btn-danger" data-act="delDep" data-id="' + d.id + '" title="' + I18n.t('action.delete') + '">🗑️</button>' +
          '</td></tr>';
      }).join('');
      var tot = list.reduce(function (a, d) { return a + d.amount; }, 0);
      box.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
        '<th>' + I18n.t('dep.date') + '</th><th>' + I18n.t('dep.investor') + '</th><th>' + I18n.t('dep.receiptNo') + '</th>' +
        '<th style="text-align:end">' + I18n.t('common.amount') + '</th><th style="text-align:end">' + I18n.t('common.rate') + '</th>' +
        '<th>' + I18n.t('dep.profitFrom') + '</th><th>' + I18n.t('dep.lockUntil') + '</th>' +
        '<th style="text-align:end">' + I18n.t('inv.profit') + '</th><th>' + I18n.t('common.actions') + '</th>' +
        '</tr></thead><tbody>' + rows + '</tbody>' +
        '<tfoot><tr><td colspan="3">' + I18n.t('common.total') + ' (' + list.length + ')</td>' +
        '<td class="t-right">' + I18n.money(tot) + '</td><td colspan="5"></td></tr></tfoot></table></div>';
    },

    /* ================= CYCLES ================= */
    renderCycles: function () {
      var box = document.getElementById('cycleListBox');
      var cycles = Store.state.cycles.slice().sort(function (a, b) { return a.month < b.month ? 1 : -1; });
      if (!cycles.length) { box.innerHTML = '<div class="empty"><span class="em-ico">💸</span>' + I18n.t('cyc.none') + '</div>'; return; }
      var rows = cycles.map(function (c) {
        var ps = Store.payoutsOfCycle(c.id);
        var tot = ps.reduce(function (a, p) { return a + p.profit + p.principal; }, 0);
        return '<tr><td class="cell-strong">' + Util.esc(I18n.monthName(c.month)) + '</td>' +
          '<td class="mono">' + Util.esc(c.no) + '</td>' +
          '<td class="nowrap">' + I18n.date(c.date) + '</td>' +
          '<td class="t-right">' + ps.length + '</td>' +
          '<td class="t-right cell-strong">' + I18n.money(tot) + '</td>' +
          '<td><span class="chip chip-ok">' + I18n.t('cyc.generated') + '</span></td>' +
          '<td class="nowrap">' +
          '<button class="btn btn-sm btn-ghost" data-act="cycleDetail" data-id="' + c.id + '">👁️</button> ' +
          '<button class="btn btn-sm btn-ghost" data-act="printCycle" data-id="' + c.id + '">🖨️</button>' +
          '</td></tr>';
      }).join('');
      box.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
        '<th>' + I18n.t('cyc.month') + '</th><th>' + I18n.t('common.no') + '</th><th>' + I18n.t('cyc.date') + '</th>' +
        '<th style="text-align:end">' + I18n.t('cyc.investors') + '</th><th style="text-align:end">' + I18n.t('cyc.total') + '</th>' +
        '<th>' + I18n.t('cyc.status') + '</th><th>' + I18n.t('common.actions') + '</tr></thead>' +
        '<tbody>' + rows + '</tbody></table></div>';

      if (UI.cycleOpen) UI.renderCycleDetail(UI.cycleOpen);
    },

    renderCycleDetail: function (cycleId) {
      var card = document.getElementById('cycleDetailCard');
      var box = document.getElementById('cycleDetailBox');
      var c = Store.getCycle(cycleId);
      if (!c) { card.style.display = 'none'; return; }
      card.style.display = '';
      document.getElementById('cycleDetailTitle').textContent = I18n.t('cyc.detail') + ' — ' + I18n.monthName(c.month) + ' (' + c.no + ')';
      var ps = Store.payoutsOfCycle(c.id);
      var rows = ps.map(function (p) {
        var inv = Store.getInvestor(p.investorId);
        return '<tr><td><div class="cell-strong">' + Util.esc(inv ? (inv.nameAr || inv.nameEn) : '—') + '</div>' +
          '<div class="cell-sub mono">' + Util.esc(inv ? inv.accountNo : '') + '</div></td>' +
          '<td class="mono">' + Util.esc(p.paymentNo) + '</td>' +
          '<td class="t-right">' + I18n.money(p.profit) + '</td>' +
          '<td class="t-right">' + I18n.money(p.principal) + '</td>' +
          '<td class="t-right cell-strong">' + I18n.money(p.profit + p.principal) + '</td>' +
          '<td class="nowrap"><button class="btn btn-sm btn-ghost" data-act="payment" data-id="' + p.id + '">🧾</button></td></tr>';
      }).join('');
      box.innerHTML = ps.length ? '<div class="table-wrap"><table><thead><tr>' +
        '<th>' + I18n.t('dep.investor') + '</th><th>' + I18n.t('common.no') + '</th>' +
        '<th style="text-align:end">' + I18n.t('cyc.paidProfit') + '</th>' +
        '<th style="text-align:end">' + I18n.t('cyc.paidPrincipal') + '</th>' +
        '<th style="text-align:end">' + I18n.t('common.total') + '</th><th></th></tr></thead><tbody>' + rows + '</tbody></table></div>'
        : '<div class="empty">' + I18n.t('cyc.none') + '</div>';
    },

    /* ================= NOTIFICATIONS ================= */
    renderNotifications: function () {
      var box = document.getElementById('notifList');
      var notes = Store.state.notifications;
      if (!notes.length) { box.innerHTML = '<div class="empty"><span class="em-ico">🔔</span>' + I18n.t('notif.empty') + '</div>'; return; }
      box.innerHTML = notes.map(function (nt) {
        var items = (nt.items || []).map(function (i) {
          return '<div class="ni-row"><span><b>' + Util.esc(i.name) + '</b> <span class="mono" style="color:#666">' + Util.esc(i.account) + '</span></span>' +
            '<span class="num">' + I18n.money(i.amount) + ' ' + I18n.t('common.sar') + '</span></div>';
        }).join('');
        return '<div class="notif ' + (nt.read ? '' : 'unread') + '">' +
          '<div class="notif-ico">' + (nt.ico || '🔔') + '</div>' +
          '<div class="notif-body">' +
          '<div class="notif-title">' + Util.esc(nt.titleAr || nt.title) + '</div>' +
          '<div class="notif-text">' + Util.esc(nt.textAr || nt.text || '') + '</div>' +
          (items ? '<div class="notif-items">' + items + '</div>' : '') +
          '<div class="notif-time">' + new Date(nt.ts).toLocaleString() + (nt.read ? '' : ' · ' + I18n.t('notif.unread')) + '</div>' +
          '<div class="notif-actions">' +
          (nt.read ? '' : '<button class="btn btn-sm btn-ghost" data-act="readNotif" data-id="' + nt.id + '">' + I18n.t('notif.markRead') + '</button>') +
          (nt.kind === 'payout' ? '<button class="btn btn-sm btn-ghost" data-act="printNotif" data-id="' + nt.id + '">🖨️ ' + I18n.t('notif.printList') + '</button>' +
            '<button class="btn btn-sm btn-ghost" data-act="speakNotif" data-id="' + nt.id + '">🔊 ' + I18n.t('notif.speak') + '</button>' : '') +
          '</div></div></div>';
      }).join('');
    },

    /* ---- notification engine ---- */
    runNotificationCheck: function (force) {
      var s = Store.settings();
      var today = Util.today();
      var next = Calc.nextPayout(today);
      var days = Util.daysBetween(today, next);
      var before = Number(s.notifyDaysBefore) || 1;
      var created = 0;

      if (s.autoNotify && days >= 0 && days <= before) {
        var eligible = Calc.eligible(next);
        if (eligible.length) {
          var items = eligible.map(function (e) {
            return { name: e.investor.nameAr || e.investor.nameEn, account: e.investor.accountNo, amount: e.total, phone: e.investor.phone };
          });
          var nt = Store.addNotification({
            key: 'payout-' + next,
            kind: 'payout',
            ico: '💸',
            titleAr: 'صرف قادم — ' + I18n.date(next),
            titleEn: 'Upcoming payout — ' + next,
            textAr: 'المستحقون للصرف غداً (' + I18n.date(next) + ') — عددهم ' + items.length + ' مستثمر. المبالغ تشمل الأرباح وأي سحب أصل مستحق.',
            textEn: 'Eligible for payout on ' + next + ' — ' + items.length + ' investors.',
            date: next, items: items, ts: new Date().toISOString()
          });
          if (nt) { created++; UI.browserNotify('صرف قادم', items.length + ' ' + I18n.t('cyc.eligible')); }
        }
      }
      // matured principal notice
      var matured = Calc.eligible(today).filter(function (e) { return e.principal > 0; });
      if (matured.length) {
        var mitems = matured.map(function (e) {
          return { name: e.investor.nameAr || e.investor.nameEn, account: e.investor.accountNo, amount: e.principal, phone: e.investor.phone };
        });
        var key = 'mature-' + Util.monthKey(today);
        if (Store.addNotification({
          key: key, kind: 'mature', ico: '🔓',
          titleAr: 'أصول مستحقة للسحب',
          titleEn: 'Principal matured',
          textAr: 'أصول أصبحت مستحقة للسحب — ' + mitems.length + ' مستثمر تجاوزت مدة السداد المحددة (' + (Number(Store.get('lockYears')) || 1) + ' سنة) ويمكن صرف أصلهم.',
          textEn: mitems.length + ' investors have principal available for withdrawal.',
          items: mitems, ts: new Date().toISOString()
        })) { created++; }
      }
      if (force) {
        UI.toast(created ? (created + ' ' + (I18n.lang === 'ar' ? 'إشعار جديد' : 'new notification(s)')) : (I18n.lang === 'ar' ? 'لا توجد إشعارات جديدة' : 'No new notifications'), created ? 'ok' : 'warn');
      }
      UI.renderNotifications();
      UI.renderBadges();
      UI.renderBanner();
      return created;
    },

    browserNotify: function (title, body) {
      try {
        if (!Store.get('browserNotify')) return;
        if (!global.Notification || Notification.permission !== 'granted') return;
        new Notification(title, { body: body, icon: Store.get('logo') || 'assets/logo.svg' });
      } catch (e) {}
    },

    renderBanner: function () {
      var el = document.getElementById('alertBanner');
      var pending = Store.state.notifications.filter(function (n) { return n.kind === 'payout' && !n.read; });
      if (!pending.length) { el.classList.add('hidden'); el.innerHTML = ''; return; }
      var nt = pending[0];
      var names = (nt.items || []).map(function (i) { return '<li><b>' + Util.esc(i.name) + '</b> — ' + Util.esc(i.account) + ' (' + I18n.money(i.amount) + ' ' + I18n.t('common.sar') + ')</li>'; }).join('');
      el.innerHTML = '<div class="ab-ico">💸</div><div style="flex:1">' +
        '<strong>' + Util.esc(nt.titleAr || '') + '</strong>' +
        '<div>' + Util.esc(nt.textAr || '') + '</div>' +
        '<ul>' + names + '</ul>' +
        '<div style="margin-top:8px;display:flex;gap:7px;flex-wrap:wrap">' +
        '<button class="btn btn-sm btn-ghost" data-act="goNotif">' + I18n.t('nav.notifications') + '</button>' +
        '<button class="btn btn-sm btn-ghost" data-act="printNotif" data-id="' + nt.id + '">🖨️ ' + I18n.t('notif.printList') + '</button>' +
        '<button class="btn btn-sm btn-ghost" data-act="speakNotif" data-id="' + nt.id + '">🔊 ' + I18n.t('notif.speak') + '</button>' +
        '</div></div>';
      el.classList.remove('hidden');
    },

    /* ================= REPORTS ================= */
    renderReports: function () {
      var reps = [
        { k: 'statement', ico: '📄', t: 'rep.statementAll', d: 'rep.statementAllDesc' },
        { k: 'profits', ico: '📈', t: 'rep.profits', d: 'rep.profitsDesc' },
        { k: 'payoutList', ico: '🧾', t: 'rep.payoutList', d: 'rep.payoutListDesc' },
        { k: 'deposits', ico: '📥', t: 'rep.deposits', d: 'rep.depositsDesc' },
        { k: 'locked', ico: '🔒', t: 'rep.locked', d: 'rep.lockedDesc' },
        { k: 'available', ico: '🔓', t: 'rep.available', d: 'rep.availableDesc' },
        { k: 'ledger', ico: '📚', t: 'rep.ledger', d: 'rep.ledgerDesc' },
        { k: 'receipt', ico: '🧾', t: 'rep.voucherReceipt', d: 'rep.voucherReceiptDesc' },
        { k: 'payment', ico: '💸', t: 'rep.voucherPayment', d: 'rep.voucherPaymentDesc' }
      ];
      document.getElementById('reportGrid').innerHTML = reps.map(function (r) {
        return '<div class="report-card" data-report="' + r.k + '">' +
          '<div class="rc-ico">' + r.ico + '</div>' +
          '<div class="rc-title">' + I18n.t(r.t) + '</div>' +
          '<div class="rc-desc">' + I18n.t(r.d) + '</div>' +
          '<div class="btn btn-sm btn-ghost" style="align-self:flex-start">' + I18n.t('rep.print') + ' ⇢</div></div>';
      }).join('');
    },

    openReport: function (kind) {
      var today = Util.today();
      if (kind === 'statement') {
        if (!Store.state.investors.length) { UI.toast(I18n.t('common.none'), 'warn'); return; }
        var opts = Store.state.investors.map(function (i) {
          return '<option value="' + i.id + '">' + Util.esc(i.nameAr || i.nameEn) + ' — ' + Util.esc(i.accountNo) + '</option>';
        }).join('');
        UI.modal({
          title: I18n.t('rep.statementAll'),
          body: '<div class="field"><label>' + I18n.t('rep.pickInvestor') + '</label><select id="rpInv">' + opts + '</select></div>' +
            '<div class="form-grid" style="margin-top:12px">' +
            '<div class="field"><label>From</label><input type="date" id="rpFrom" value="' + (Util.addMonths(today, -12)) + '"></div>' +
            '<div class="field"><label>To</label><input type="date" id="rpTo" value="' + today + '"></div></div>',
          buttons: [
            { label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
            { label: I18n.t('action.print'), cls: 'btn-primary', onClick: function () {
              var id = document.getElementById('rpInv').value;
              var f = document.getElementById('rpFrom').value, t2 = document.getElementById('rpTo').value;
              UI.closeModal();
              Docs.print(Docs.statement(id, f, t2), I18n.t('st.title'));
            } }
          ]
        });
        return;
      }
      if (kind === 'payoutList') {
        var months = Store.state.cycles.map(function (c) { return c.month; }).sort().reverse();
        if (!months.length) months = [Util.monthKey(today)];
        UI.modal({
          title: I18n.t('rep.payoutList'),
          body: '<div class="field"><label>' + I18n.t('cyc.pickMonth') + '</label><select id="rpMonth">' +
            months.map(function (m) { return '<option value="' + m + '">' + I18n.monthName(m) + '</option>'; }).join('') + '</select></div>',
          buttons: [
            { label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
            { label: I18n.t('action.print'), cls: 'btn-primary', onClick: function () {
              var m = document.getElementById('rpMonth').value;
              var c = Store.cycleOf(m);
              UI.closeModal();
              Docs.print(Docs.reportPayoutList(c ? c.id : null, c ? c.date : today), I18n.t('rep.payoutList'));
            } }
          ]
        });
        return;
      }
      if (kind === 'receipt') {
        if (!Store.state.deposits.length) { UI.toast(I18n.t('common.none'), 'warn'); return; }
        var opts2 = Store.state.deposits.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (d) {
          return '<option value="' + d.id + '">' + Util.esc(Store.investorName(d.investorId)) + ' — ' + Util.esc(d.receiptNo) + ' — ' + I18n.money(d.amount) + '</option>';
        }).join('');
        UI.modal({
          title: I18n.t('rep.voucherReceipt'),
          body: '<div class="field"><label>' + I18n.t('dep.receiptNo') + '</label><select id="rpDep">' + opts2 + '</select></div>',
          buttons: [
            { label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
            { label: I18n.t('action.print'), cls: 'btn-primary', onClick: function () {
              var id = document.getElementById('rpDep').value;
              UI.closeModal();
              Docs.print(Docs.receipt(Store.getDeposit(id)), I18n.t('dep.title'));
            } }
          ]
        });
        return;
      }
      if (kind === 'payment') {
        if (!Store.state.payouts.length) { UI.toast(I18n.t('common.none'), 'warn'); return; }
        var opts3 = Store.state.payouts.slice().sort(function (a, b) { return a.date < b.date ? 1 : -1; }).map(function (p) {
          return '<option value="' + p.id + '">' + Util.esc(Store.investorName(p.investorId)) + ' — ' + Util.esc(p.paymentNo) + ' — ' + I18n.money(p.profit + p.principal) + '</option>';
        }).join('');
        UI.modal({
          title: I18n.t('rep.voucherPayment'),
          body: '<div class="field"><label>' + I18n.t('common.no') + '</label><select id="rpPay">' + opts3 + '</select></div>',
          buttons: [
            { label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
            { label: I18n.t('action.print'), cls: 'btn-primary', onClick: function () {
              var id = document.getElementById('rpPay').value;
              UI.closeModal();
              var p = Store.state.payouts.filter(function (x) { return x.id === id; })[0];
              Docs.print(Docs.payment(p), I18n.t('pay.title'));
            } }
          ]
        });
        return;
      }
      var html = '';
      var title = '';
      if (kind === 'profits') { html = Docs.reportProfits(today); title = I18n.t('rep.profits'); }
      else if (kind === 'deposits') { html = Docs.reportDeposits(); title = I18n.t('rep.deposits'); }
      else if (kind === 'locked') { html = Docs.reportPrincipal('locked'); title = I18n.t('rep.locked'); }
      else if (kind === 'available') { html = Docs.reportPrincipal('available'); title = I18n.t('rep.available'); }
      else if (kind === 'ledger') { html = Docs.reportLedger(today); title = I18n.t('rep.ledger'); }
      else { return; }
      Docs.print(html, title);
    },

    /* ================= SETTINGS ================= */
    renderSettings: function () {
      var s = Store.settings();
      var c = Store.state.settings;

      document.getElementById('setCompany').innerHTML =
        '<div class="form-grid">' +
        UI.field('الاسم بالعربية', 'Name (Arabic)', '<input id="stCompanyAr" value="' + Util.esc(c.companyAr) + '">') +
        UI.field('الاسم بالإنجليزية', 'Name (English)', '<input id="stCompanyEn" value="' + Util.esc(c.companyEn) + '">') +
        UI.field('العنوان', 'Address', '<input id="stAddress" value="' + Util.esc(c.addressAr || '') + '">', 'Company address printed on vouchers') +
        UI.field('الهاتف', 'Phone', '<input id="stPhone" value="' + Util.esc(c.phone || '') + '">') +
        UI.field('البريد الإلكتروني', 'Email', '<input id="stEmail" value="' + Util.esc(c.email || '') + '">') +
        UI.field('السجل التجاري', 'CRN', '<input id="stCrn" value="' + Util.esc(c.crn || '') + '">') +
        '</div>';

      var opts = Object.keys(I18n.dict.ar).filter(function (k) { return k.indexOf('common.') === 0; }).map(function (k) {
        var code = k.split('.')[1];
        return '<option value="' + code + '"' + (c.currency === code.toUpperCase() ? ' selected' : '') + '>' + code.toUpperCase() + ' — ' + I18n.dict.ar[k] + '</option>';
      }).join('');

      document.getElementById('setFinance').innerHTML =
        '<div class="form-grid">' +
        UI.field('نسبة الربح الافتراضية', 'Default profit rate %', '<input type="number" id="stRate" min="0" max="100" step="0.5" value="' + c.defaultRate + '">', 'Annual rate applied to each deposit') +
        UI.field('أدنى نسبة', 'Minimum rate %', '<input type="number" id="stMin" min="0" max="100" step="0.5" value="' + c.minRate + '">') +
        UI.field('أعلى نسبة', 'Maximum rate %', '<input type="number" id="stMax" min="0" max="100" step="0.5" value="' + c.maxRate + '">') +
        UI.field('يوم الصرف الشهري', 'Monthly payout day', '<input type="number" id="stDay" min="1" max="28" value="' + c.payoutDay + '">', 'Day of month payouts run') +
        UI.field('مدة قفل الأصل', 'Principal lock (years)', '<input type="number" id="stLock" min="0" max="10" step="1" value="' + c.lockYears + '">', 'Investor cannot withdraw principal before this') +
        UI.field('أساس احتساب الأيام', 'Day-count basis', '<input type="number" id="stBasis" min="360" max="366" value="' + (c.dayBasis || 365) + '">', '365 = actual/365') +
        UI.field('العملة', 'Currency', '<select id="stCur">' + opts + '</select>') +
        UI.field('رمز العملة بالعربية', 'Currency label (Arabic)', '<input id="stCurAr" value="' + Util.esc(c.currencyAr || 'ر.س') + '">') +
        '</div>' +
        '<div class="switch-row"><div><b>' + I18n.t('set.autoNotif') + '</b><div class="tiny muted">Auto-generate the eligible list before each payout</div></div>' +
        '<div class="switch" style="margin-inline-start:auto"><input type="checkbox" id="stAuto" ' + (c.autoNotify ? 'checked' : '') + '><span class="slider"></span></div></div>' +
        '<div class="switch-row"><div><b>' + I18n.t('set.daysBefore') + '</b></div>' +
        '<input type="number" id="stDaysBefore" min="0" max="7" value="' + (c.notifyDaysBefore || 1) + '" style="width:80px;margin-inline-start:auto">' +
        '<div class="switch"><input type="checkbox" id="stBrowser" ' + (c.browserNotify ? 'checked' : '') + '><span class="slider"></span></div></div>';

      document.getElementById('setLogo').innerHTML =
        '<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">' +
        '<div style="width:120px;height:120px;border:1px solid var(--line);border-radius:14px;display:grid;place-items:center;background:#fff">' +
        '<img id="stLogoPreview" src="' + Util.esc(c.logo || c.logoUrl || 'assets/logo.svg') + '" style="max-width:100%;max-height:100%"></div>' +
        '<div style="flex:1;min-width:200px">' +
        UI.field('رفع شعار', 'Upload logo', '<input type="file" id="stLogoFile" accept="image/*">') +
        UI.field('أو رابط الشعار', 'Logo URL', '<div class="input-group"><input id="stLogoUrl" value="' + Util.esc(c.logoUrl || '') + '"><button class="btn btn-ghost" id="stLogoApply">↻</button></div>') +
        '<div style="display:flex;gap:7px;margin-top:9px;flex-wrap:wrap">' +
        '<button class="btn btn-sm btn-ghost" id="stLogoReset">' + I18n.t('set.logoReset') + '</button>' +
        '<button class="btn btn-sm btn-ghost" id="stLogoFromSite">🌐 ' + I18n.t('set.logoUrl') + ': abdullahalsarem.net</button>' +
        '</div></div></div>';

      document.getElementById('setData').innerHTML =
        '<div style="display:flex;gap:9px;flex-wrap:wrap">' +
        '<button class="btn btn-ghost" id="stExport">⬇️ ' + I18n.t('set.exportBackup') + '</button>' +
        '<button class="btn btn-ghost" id="stImport">⬆️ ' + I18n.t('set.importBackup') + '</button>' +
        '<input type="file" id="stImportFile" accept="application/json" style="display:none">' +
        '<button class="btn btn-ghost" id="stCsv">⬇️ ' + I18n.t('set.exportCsv') + '</button>' +
        '<button class="btn btn-ghost" id="stSeed">🧪 ' + I18n.t('set.seed') + '</button>' +
        '<button class="btn btn-danger" id="stWipe">🗑️ ' + I18n.t('set.wipe') + '</button>' +
        '</div>' +
        '<div class="muted" style="margin-top:10px">' +
        I18n.t('dash.investors') + ': ' + Store.state.investors.length + ' · ' +
        I18n.t('nav.deposits') + ': ' + Store.state.deposits.length + ' · ' +
        I18n.t('nav.payouts') + ': ' + Store.state.cycles.length +
        '</div>';

      /* the settings panel is rebuilt on every render → (re)bind its controls */
      if (UI.bindSettings) UI.bindSettings();
    },

    /* ================= FORMS / MODALS ================= */
    openInvestorModal: function (id) {
      var inv = id ? Store.getInvestor(id) : null;
      var s = Store.settings();
      var body = '<div class="form-grid">' +
        UI.field('اسم المستثمر', 'Investor Name', '<div class="input-group"><input id="fNameAr" value="' + Util.esc(inv ? inv.nameAr : '') + '" placeholder="محمد عبدالله">' + UI.micBtn('fNameAr') + '</div>') +
        UI.field('الاسم بالإنجليزية', 'Name (English)', '<input id="fNameEn" value="' + Util.esc(inv ? inv.nameEn : '') + '">') +
        UI.field('رقم الحساب', 'Account No.', '<input id="fAccount" class="mono" value="' + Util.esc(inv ? inv.accountNo : 'AS-' + (1000 + (Store.state.counters.account || 0) + 1)) + '">', 'Auto-generated, editable') +
        UI.field('رقم الجوال', 'Mobile', '<div class="input-group"><input id="fPhone" inputmode="tel" value="' + Util.esc(inv ? inv.phone : '') + '" placeholder="05xxxxxxxx">' + UI.micBtn('fPhone') + '</div>') +
        UI.field('البريد الإلكتروني', 'Email', '<input id="fEmail" type="email" value="' + Util.esc(inv ? inv.email : '') + '">') +
        UI.field('رقم الهوية', 'ID Number', '<input id="fId" value="' + Util.esc(inv ? inv.idNo : '') + '">') +
        UI.field('نسبة الربح %', 'Profit Rate %', '<input id="fRate" type="number" min="' + s.minRate + '" max="' + s.maxRate + '" step="0.5" value="' + (inv ? inv.rate : s.defaultRate) + '">', 'Between ' + s.minRate + '% and ' + s.maxRate + '%') +
        UI.field('تاريخ الانضمام', 'Join Date', '<input id="fJoin" type="date" value="' + Util.esc(inv ? inv.joinDate : Util.today()) + '">') +
        UI.field('الحالة', 'Status', '<select id="fStatus">' +
          ['active', 'inactive'].map(function (k) { return '<option value="' + k + '"' + (inv && inv.status === k ? ' selected' : '') + '>' + I18n.t('status.' + k) + '</option>'; }).join('') + '</select>') +
        UI.field('العنوان', 'Address', '<input id="fAddr" value="' + Util.esc(inv ? inv.address : '') + '">') +
        '<div class="field full"><label>' + I18n.t('inv.notes') + '</label><textarea id="fNotes" rows="2">' + Util.esc(inv ? inv.notes : '') + '</textarea></div>' +
        '</div>';

      UI.modal({
        title: inv ? I18n.t('inv.editTitle') : I18n.t('inv.newTitle'),
        body: body,
        buttons: [
          { label: I18n.t('action.cancel'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
          { label: I18n.t('action.save'), cls: 'btn-primary', onClick: function () { UI.saveInvestor(id); } }
        ],
        onOpen: function () { UI.bindMics(); }
      });
    },

    saveInvestor: function (id) {
      var name = document.getElementById('fNameAr').value.trim();
      var phone = document.getElementById('fPhone').value.trim();
      var account = document.getElementById('fAccount').value.trim();
      if (!name) { UI.toast(I18n.t('inv.needName'), 'err'); return; }
      if (phone && phone.replace(/\D/g, '').length < 8) { UI.toast(I18n.t('inv.needPhone'), 'err'); return; }
      var dup = Store.state.investors.filter(function (i) { return i.accountNo === account && i.id !== id; });
      if (dup.length) { UI.toast(I18n.t('inv.dupAccount'), 'err'); return; }
      var data = {
        nameAr: name,
        nameEn: document.getElementById('fNameEn').value.trim(),
        accountNo: account,
        phone: phone, email: document.getElementById('fEmail').value.trim(),
        idNo: document.getElementById('fId').value.trim(),
        address: document.getElementById('fAddr').value.trim(),
        rate: Number(document.getElementById('fRate').value) || Store.get('defaultRate'),
        joinDate: document.getElementById('fJoin').value || Util.today(),
        status: document.getElementById('fStatus').value,
        notes: document.getElementById('fNotes').value.trim()
      };
      if (id) Store.updateInvestor(id, data); else Store.addInvestor(data);
      UI.closeModal();
      UI.toast(I18n.t('common.saved'), 'ok');
      UI.render();
    },

    openDepositModal: function (prefill, depId) {
      prefill = prefill || {};
      var dep = depId ? Store.getDeposit(depId) : null;
      var inv = dep ? Store.getInvestor(dep.investorId) : (prefill.investorId ? Store.getInvestor(prefill.investorId) : null);
      var opts = Store.state.investors.map(function (i) {
        return '<option value="' + i.id + '"' + (inv && inv.id === i.id ? ' selected' : '') + '>' + Util.esc(i.nameAr || i.nameEn) + ' — ' + Util.esc(i.accountNo) + '</option>';
      }).join('');
      if (!Store.state.investors.length) {
        UI.modal({ title: I18n.t('dep.addTitle'), body: '<p>' + I18n.t('common.none') + '</p>', buttons: [{ label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } }] });
        return;
      }
      var s = Store.settings();
      var body = '<div class="form-grid">' +
        UI.field('المستثمر', 'Investor', '<select id="dInvestor">' + opts + '</select>') +
        UI.field('المبلغ', 'Amount', '<div class="input-group"><input id="dAmount" inputmode="decimal" value="' + (dep ? dep.amount : (prefill.amount || '')) + '" placeholder="0">' + UI.micBtn('dAmount') + '</div>') +
        UI.field('تاريخ التوريد', 'Deposit Date', '<input id="dDate" type="date" value="' + Util.esc(dep ? dep.date : (prefill.date || Util.today())) + '">') +
        UI.field('طريقة الدفع', 'Payment Method', '<select id="dMethod">' +
          ['transfer', 'cash', 'cheque', 'app'].map(function (k) {
            return '<option value="' + k + '"' + (dep && dep.method === k ? ' selected' : '') + '>' + I18n.t('dep.' + k) + '</option>';
          }).join('') + '</select>') +
        UI.field('رقم المرجع', 'Reference No.', '<input id="dRef" value="' + Util.esc(dep ? dep.ref : '') + '">') +
        '<div class="field full"><label>' + I18n.t('common.notes') + '</label><textarea id="dNote" rows="2">' + Util.esc(dep ? dep.note : '') + '</textarea></div>' +
        '</div>' +
        '<div id="dCalc" style="margin-top:14px;background:var(--surface-2);border:1px solid var(--line);border-radius:12px;padding:13px 15px"></div>';

      UI.modal({
        title: dep ? I18n.t('action.edit') + ' — ' + I18n.t('dep.title') : I18n.t('dep.addTitle'),
        body: body,
        buttons: [
          { label: I18n.t('action.cancel'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
          dep ? { label: I18n.t('action.receipt'), cls: 'btn-ghost', onClick: function () { Docs.print(Docs.receipt(dep), I18n.t('dep.title')); } } : null,
          { label: dep ? I18n.t('action.save') : (I18n.t('action.save') + ' + ' + I18n.t('action.receipt')), cls: 'btn-primary', onClick: function () { UI.saveDeposit(depId); } }
        ].filter(Boolean),
        onOpen: function () {
          UI.bindMics();
          var upd = function () { UI.updateDepositCalc(); };
          ['dInvestor', 'dAmount', 'dDate'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) el.addEventListener('input', upd), el.addEventListener('change', upd);
          });
          upd();
        }
      });
    },

    updateDepositCalc: function () {
      var box = document.getElementById('dCalc');
      if (!box) return;
      var iid = document.getElementById('dInvestor').value;
      var amount = Number(document.getElementById('dAmount').value) || 0;
      var date = document.getElementById('dDate').value || Util.today();
      var inv = Store.getInvestor(iid);
      if (!inv) { box.innerHTML = ''; return; }
      var rate = Store.rateOf(inv);
      var lockUntil = Util.addYears(date, Number(Store.get('lockYears')) || 1);
      var monthly = amount * (rate / 100) / 12;
      var daysInMonth = 30;
      var earned = amount * (rate / 100) * (Math.max(0, Util.daysBetween(date, Util.today())) / (Number(Store.get('dayBasis')) || 365));
      box.innerHTML =
        '<div style="display:flex;gap:16px;flex-wrap:wrap">' +
        '<div><div class="tiny muted">' + I18n.t('common.rate') + '</div><div style="font-weight:800;font-size:17px">' + rate + '%</div></div>' +
        '<div><div class="tiny muted">' + I18n.t('dep.profitFrom') + '</div><div style="font-weight:700">' + I18n.date(date) + '</div></div>' +
        '<div><div class="tiny muted">' + I18n.t('dep.lockUntil') + '</div><div style="font-weight:700">' + I18n.date(lockUntil) + '</div></div>' +
        '<div><div class="tiny muted">' + (I18n.lang === 'ar' ? 'أرباح شهرية تقريبية' : 'Est. monthly profit') + '</div><div style="font-weight:700">' + I18n.money(monthly) + '</div></div>' +
        '<div><div class="tiny muted">' + (I18n.lang === 'ar' ? 'مستحق حتى اليوم' : 'Accrued to date') + '</div><div style="font-weight:700;color:var(--ok)">' + I18n.money(earned) + '</div></div>' +
        '</div>' +
        '<div class="tiny muted" style="margin-top:9px">' + I18n.t('dep.multipleNote') + '</div>';
    },

    saveDeposit: function (depId) {
      var iid = document.getElementById('dInvestor').value;
      var amount = Number(document.getElementById('dAmount').value);
      var date = document.getElementById('dDate').value;
      if (!iid) { UI.toast(I18n.t('dep.needInvestor'), 'err'); return; }
      if (!amount || amount <= 0) { UI.toast(I18n.t('dep.needAmount'), 'err'); return; }
      if (!date) { UI.toast(I18n.t('dep.needDate'), 'err'); return; }
      var data = {
        investorId: iid, amount: amount, date: date,
        method: document.getElementById('dMethod').value,
        ref: document.getElementById('dRef').value.trim(),
        note: document.getElementById('dNote').value.trim()
      };
      var dep;
      if (depId) { dep = Store.updateDeposit(depId, data); }
      else { dep = Store.addDeposit(data); }
      UI.closeModal();
      UI.toast(I18n.t('dep.saved'), 'ok');
      UI.render();
      if (!depId) {
        setTimeout(function () {
          UI.modal({
            title: I18n.t('action.receipt') + ' — ' + dep.receiptNo,
            body: '<div style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:4px;overflow:auto;max-height:60vh">' +
              '<div style="transform-origin:top center">' + Docs.receipt(dep) + '</div></div>',
            wide: true,
            buttons: [
              { label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
              { label: I18n.t('action.print'), cls: 'btn-primary', onClick: function () { Docs.print(Docs.receipt(dep), I18n.t('dep.title')); } }
            ]
          });
        }, 260);
      }
    },

    openCycleModal: function () {
      var today = Util.today();
      var mk = Util.monthKey(today);
      var months = [];
      for (var i = -3; i <= 2; i++) months.push(Util.monthKey(Util.addMonths(today, i)));
      var opts = months.map(function (m) { return '<option value="' + m + '"' + (m === mk ? ' selected' : '') + '>' + I18n.monthName(m) + '</option>'; }).join('');
      var body = '<div class="form-grid">' +
        UI.field('شهر الصرف', 'Payout month', '<select id="cMonth">' + opts + '</select>') +
        UI.field('تاريخ الصرف', 'Payout date', '<input id="cDate" type="date" value="' + Util.clampDateToMonth(mk, Number(Store.get('payoutDay')) || 1) + '">') +
        '</div>' +
        '<div id="cList" style="margin-top:16px"></div>';

      UI.modal({
        title: I18n.t('cyc.newTitle'),
        body: body, wide: true,
        buttons: [
          { label: I18n.t('action.cancel'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
          { label: I18n.t('cyc.generated'), cls: 'btn-primary', onClick: function () { UI.generateCycle(); } }
        ],
        onOpen: function () {
          var upd = function () { UI.updateCycleList(); };
          document.getElementById('cMonth').addEventListener('change', function () {
            document.getElementById('cDate').value = Util.clampDateToMonth(document.getElementById('cMonth').value, Number(Store.get('payoutDay')) || 1);
            upd();
          });
          document.getElementById('cDate').addEventListener('change', upd);
          upd();
        }
      });
    },

    updateCycleList: function () {
      var box = document.getElementById('cList');
      if (!box) return;
      var month = document.getElementById('cMonth').value;
      var date = document.getElementById('cDate').value || Util.clampDateToMonth(month, Number(Store.get('payoutDay')) || 1);
      var existing = Store.cycleOf(month);
      if (existing) {
        box.innerHTML = '<div class="chip chip-warn">⚠ ' + I18n.t('cyc.already') + ' (' + existing.no + ')</div>';
        return;
      }
      var list = Calc.eligible(date);
      if (!list.length) { box.innerHTML = '<div class="empty" style="padding:20px">' + I18n.t('cyc.none') + '</div>'; return; }
      var total = 0;
      box.innerHTML = '<div class="table-wrap"><table><thead><tr>' +
        '<th>' + I18n.t('dep.investor') + '</th><th>' + I18n.t('inv.account') + '</th>' +
        '<th style="text-align:end">' + I18n.t('cyc.paidProfit') + '</th>' +
        '<th style="text-align:end">' + I18n.t('cyc.paidPrincipal') + '</th>' +
        '<th style="text-align:end">' + I18n.t('common.total') + '</th>' +
        '<th class="center">' + I18n.t('cyc.paidProfit') + '</th>' +
        '<th class="center">' + I18n.t('cyc.paidPrincipal') + '</th></tr></thead><tbody>' +
        list.map(function (e) {
          total += e.profit;
          return '<tr>' +
            '<td><div class="cell-strong">' + Util.esc(e.investor.nameAr || e.investor.nameEn) + '</div><div class="cell-sub">' + Util.esc(e.investor.phone || '') + '</div></td>' +
            '<td class="mono">' + Util.esc(e.investor.accountNo) + '</td>' +
            '<td class="t-right">' + I18n.money(e.profit) + '</td>' +
            '<td class="t-right">' + (e.principal > 0 ? I18n.money(e.principal) : '—') + '</td>' +
            '<td class="t-right cell-strong">' + I18n.money(e.total) + '</td>' +
            '<td class="center"><input type="checkbox" data-pick="p" data-id="' + e.investor.id + '" checked></td>' +
            '<td class="center"><input type="checkbox" data-pick="c" data-id="' + e.investor.id + '"' + (e.principal > 0 ? '' : ' disabled') + '></td>' +
            '</tr>';
        }).join('') +
        '</tbody><tfoot><tr><td colspan="2">' + I18n.t('common.total') + '</td>' +
        '<td class="t-right">' + I18n.money(total) + '</td><td colspan="3"></td></tr></tfoot></table></div>' +
        '<div class="tiny muted" style="margin-top:8px">' + I18n.t('dep.multipleNote') + '</div>';
    },

    generateCycle: function () {
      var month = document.getElementById('cMonth').value;
      var date = document.getElementById('cDate').value;
      if (!month) { UI.toast(I18n.t('cyc.needMonth'), 'err'); return; }
      if (Store.cycleOf(month)) { UI.toast(I18n.t('cyc.already'), 'warn'); return; }
      var picks = {};
      document.querySelectorAll('#cList input[type=checkbox]').forEach(function (cb) {
        var id = cb.getAttribute('data-id');
        picks[id] = picks[id] || { includeProfit: false, includePrincipal: false };
        if (cb.getAttribute('data-pick') === 'p') picks[id].includeProfit = cb.checked;
        else picks[id].includePrincipal = cb.checked;
      });
      var res = Calc.generateCycle(month, date, picks);
      if (res.error) { UI.toast(I18n.t('cyc.already'), 'warn'); return; }
      UI.closeModal();
      UI.toast(I18n.t('cyc.generatedOk') + ' (' + res.payouts.length + ')', 'ok');
      Store.addNotification({
        key: 'cycle-' + month, kind: 'cycle', ico: '💸',
        titleAr: 'تم إصدار دورة صرف ' + I18n.monthName(month),
        titleEn: 'Payout cycle issued — ' + month,
        textAr: 'عدد السندات: ' + res.payouts.length + ' — إجمالي المصروف: ' + I18n.money(res.payouts.reduce(function (a, p) { return a + p.profit + p.principal; }, 0)),
        textEn: 'Vouchers: ' + res.payouts.length,
        ts: new Date().toISOString()
      });
      UI.go('payouts');
      UI.cycleOpen = res.cycle.id;
      UI.renderCycles();
    },

    openStatement: function (investorId, from, to) {
      var inv = Store.getInvestor(investorId);
      if (!inv) return;
      var html = Docs.statement(investorId, from || null, to || null);
      UI.modal({
        title: I18n.t('st.title') + ' — ' + (inv.nameAr || inv.nameEn),
        body: '<div style="background:#fff;border:1px solid var(--line);border-radius:10px;padding:4px;overflow:auto;max-height:62vh">' + html + '</div>',
        wide: true,
        buttons: [
          { label: I18n.t('action.close'), cls: 'btn-ghost', onClick: function () { UI.closeModal(); } },
          { label: I18n.t('action.speak'), cls: 'btn-ghost', onClick: function () { UI.speakStatement(investorId); } },
          { label: I18n.t('action.exportTxt'), cls: 'btn-ghost', onClick: function () { UI.exportStatementText(investorId, from, to); } },
          { label: I18n.t('action.print'), cls: 'btn-primary', onClick: function () { Docs.print(html, I18n.t('st.title')); } }
        ]
      });
    },

    speakStatement: function (investorId) {
      var s = Calc.summary(investorId, Util.today());
      var inv = Store.getInvestor(investorId);
      var txt = I18n.lang === 'ar'
        ? 'كشف حساب ' + (inv.nameAr || inv.nameEn) + '، رقم الحساب ' + inv.accountNo + '. إجمالي التوريدات ' + s.invested + ' ريال. أرباح مستحقة ' + s.earned + ' ريال. أرباح مصروفة ' + s.paidProfit + ' ريال. أصل متاح للسحب ' + s.available + ' ريال. أصل مقفل ' + s.locked + ' ريال.'
        : 'Statement for ' + (inv.nameEn || inv.nameAr) + ', account ' + inv.accountNo + '. Total invested ' + s.invested + '. Accrued profit ' + s.earned + '. Profit paid ' + s.paidProfit + '. Principal available ' + s.available + '. Principal locked ' + s.locked + '.';
      Voice.speak(txt);
    },

    exportStatementText: function (investorId, from, to) {
      var html = Docs.statement(investorId, from || null, to || null);
      var inv = Store.getInvestor(investorId);
      Docs.download('statement-' + inv.accountNo + '.txt', Docs.toText(html), 'text/plain;charset=utf-8');
      UI.toast(I18n.t('common.saved'), 'ok');
    },

    /* ---------------- mic binding ---------------- */
    bindMics: function () {
      document.querySelectorAll('[data-mic]').forEach(function (b) {
        b.addEventListener('click', function () {
          var el = document.getElementById(b.getAttribute('data-mic'));
          if (!el) return;
          el.focus();
          Voice.dictateInto(el);
        });
      });
    }
  };

  global.UI = UI;
})(window);
