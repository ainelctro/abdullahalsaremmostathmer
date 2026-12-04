/* ============================================================
   app.js — bootstrap + event wiring
   ============================================================ */
(function (global) {
  'use strict';

  function $(id) { return document.getElementById(id); }

  /* ---------------- language ---------------- */
  function setLang(lang) {
    I18n.set(lang);
    I18n.apply(document);
    var lbl = $('langLabel');
    if (lbl) lbl.textContent = lang === 'ar' ? 'English' : 'العربية';
    var t = $('viewTitle');
    if (t) {
      var map = { dashboard: 'nav.dashboard', investors: 'nav.investors', deposits: 'nav.deposits', payouts: 'nav.payouts', notifications: 'nav.notifications', reports: 'nav.reports', settings: 'nav.settings' };
      t.textContent = I18n.t(map[UI.view] || 'nav.dashboard');
    }
    if (Voice.renderCommands) Voice.renderCommands();
    UI.render();
    UI.renderBanner();
  }

  /* ---------------- delegated actions ---------------- */
  function handleAction(el) {
    var act = el.getAttribute('data-act');
    var id = el.getAttribute('data-id');
    switch (act) {
      case 'newCycle': UI.openCycleModal(); break;
      case 'printPayoutList': {
        var d = el.getAttribute('data-date') || Calc.nextPayout();
        var c = Store.cycleForDate(d);
        Docs.print(Docs.reportPayoutList(c ? c.id : null, d), I18n.t('rep.payoutList'));
        break;
      }
      case 'goNotif': UI.go('notifications'); break;
      case 'readNotif': Store.markRead(id); UI.renderNotifications(); UI.renderBadges(); UI.renderBanner(); break;
      case 'printNotif': {
        var nt = Store.state.notifications.filter(function (x) { return x.id === id; })[0];
        if (nt) {
          var cyc = nt.date ? Store.cycleForDate(nt.date) : null;
          Docs.print(Docs.reportPayoutList(cyc ? cyc.id : null, nt.date), I18n.t('rep.payoutList'));
        }
        break;
      }
      case 'speakNotif': {
        var n2 = Store.state.notifications.filter(function (x) { return x.id === id; })[0];
        if (n2) Voice.speakList(n2.items || []);
        break;
      }
      case 'depositFor': UI.openDepositModal({ investorId: id }); break;
      case 'statement': UI.openStatement(id); break;
      case 'editInv': UI.openInvestorModal(id); break;
      case 'delInv': {
        var inv = Store.getInvestor(id);
        UI.confirm(I18n.t('inv.delConfirm') + (inv ? ' (' + (inv.nameAr || inv.nameEn) + ')' : ''), function () {
          Store.deleteInvestor(id); UI.toast(I18n.t('common.deleted'), 'ok'); UI.render();
        }, true);
        break;
      }
      case 'receipt': { var dep = Store.getDeposit(id); if (dep) Docs.print(Docs.receipt(dep), I18n.t('dep.title')); break; }
      case 'editDep': UI.openDepositModal(null, id); break;
      case 'delDep': {
        UI.confirm(I18n.t('inv.delConfirm'), function () { Store.deleteDeposit(id); UI.toast(I18n.t('common.deleted'), 'ok'); UI.render(); }, true);
        break;
      }
      case 'cycleDetail': UI.cycleOpen = id; UI.renderCycleDetail(id); UI.renderCycles(); break;
      case 'printCycle': {
        var c2 = Store.getCycle(id);
        if (c2) Docs.print(Docs.reportPayoutList(id, c2.date), I18n.t('rep.payoutList'));
        break;
      }
      case 'payment': {
        var p = Store.state.payouts.filter(function (x) { return x.id === id; })[0];
        if (p) Docs.print(Docs.payment(p), I18n.t('pay.title'));
        break;
      }
    }
  }

  /* ---------------- settings persistence ---------------- */
  function bindSettings() {
    function setOn(id, key, transform) {
      var el = $(id);
      if (!el) return;
      var ev = (el.type === 'checkbox' || el.tagName === 'SELECT') ? 'change' : 'input';
      el.addEventListener(ev, function () {
        var v = el.type === 'checkbox' ? el.checked : el.value;
        Store.set(key, transform ? transform(v) : v);
        UI.render();
        applyBrand();
      });
    }    setOn('stCompanyAr', 'companyAr');
    setOn('stCompanyEn', 'companyEn');
    setOn('stAddress', 'addressAr');
    setOn('stPhone', 'phone');
    setOn('stEmail', 'email');
    setOn('stCrn', 'crn');
    setOn('stRate', 'defaultRate', Number);
    setOn('stMin', 'minRate', Number);
    setOn('stMax', 'maxRate', Number);
    setOn('stDay', 'payoutDay', Number);
    setOn('stLock', 'lockYears', Number);
    setOn('stBasis', 'dayBasis', Number);
    setOn('stCur', 'currency');
    setOn('stCurAr', 'currencyAr');
    setOn('stAuto', 'autoNotify');
    setOn('stDaysBefore', 'notifyDaysBefore', Number);
    setOn('stBrowser', 'browserNotify', function (v) {
      if (v && global.Notification && Notification.permission !== 'granted') Notification.requestPermission();
      return v;
    });

    var lf = $('stLogoFile');
    if (lf) lf.addEventListener('change', function () {
      var f = lf.files && lf.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        Store.set('logo', rd.result);
        applyBrand();
        UI.renderSettings();
        UI.toast(I18n.t('common.saved'), 'ok');
      };
      rd.readAsDataURL(f);
    });

    var apply = $('stLogoApply');
    if (apply) apply.addEventListener('click', function () {
      var u = $('stLogoUrl').value.trim();
      if (!u) return;
      Store.set('logoUrl', u); Store.set('logo', null);
      applyBrand(); UI.renderSettings();
    });

    var reset = $('stLogoReset');
    if (reset) reset.addEventListener('click', function () {
      Store.set('logo', null); Store.set('logoUrl', 'assets/logo.svg');
      applyBrand(); UI.renderSettings();
    });

    var fromSite = $('stLogoFromSite');
    if (fromSite) fromSite.addEventListener('click', function () { fetchSiteLogo(); });

    var ex = $('stExport');
    if (ex) ex.addEventListener('click', function () {
      Docs.download('alsarem-backup-' + Util.today() + '.json', Store.exportJSON(), 'application/json');
    });

    var imp = $('stImport');
    if (imp) imp.addEventListener('click', function () { $('stImportFile').click(); });
    var impf = $('stImportFile');
    if (impf) impf.addEventListener('change', function () {
      var f = impf.files && impf.files[0];
      if (!f) return;
      var rd = new FileReader();
      rd.onload = function () {
        try { Store.importJSON(rd.result); UI.toast(I18n.t('common.saved'), 'ok'); UI.render(); }
        catch (e) { UI.toast('Invalid backup file', 'err'); }
      };
      rd.readAsText(f);
    });

    var csv = $('stCsv');
    if (csv) csv.addEventListener('click', function () { exportAllCSV(); });

    var seed = $('stSeed');
    if (seed) seed.addEventListener('click', function () {
      UI.confirm(I18n.lang === 'ar' ? 'سيتم استبدال البيانات الحالية ببيانات تجريبية. متابعة؟' : 'Replace current data with sample data?', function () {
        Store.seed(); UI.toast(I18n.t('common.saved'), 'ok'); UI.render();
      });
    });

    var wipe = $('stWipe');
    if (wipe) wipe.addEventListener('click', function () {
      UI.confirm(I18n.lang === 'ar' ? 'سيتم مسح جميع البيانات نهائياً. متابعة؟' : 'Erase all data permanently?', function () {
        Store.reset(); UI.toast(I18n.t('common.deleted'), 'ok'); UI.render();
      }, true);
    });
  }

  /* the settings panel is re-rendered on every change → expose the binder */
  UI.bindSettings = bindSettings;

  function exportAllCSV() {
    var rows = [['Investor', 'Account', 'Name AR', 'Phone', 'Rate %', 'Invested', 'Accrued Profit', 'Paid Profit', 'Available', 'Locked', 'Join Date']];
    Store.state.investors.forEach(function (inv) {
      var s = Calc.summary(inv.id, Util.today());
      rows.push([inv.accountNo, inv.accountNo, inv.nameAr, inv.phone, s.tranches.length ? s.tranches[0].rate : Store.rateOf(inv),
        s.invested, s.earned, s.paidProfit, s.available, s.locked, inv.joinDate]);
    });
    Docs.downloadCSV('investors-' + Util.today() + '.csv', rows);
  }

  /* ---------------- try to pull the logo from the website ---------------- */
  var SITE_CANDIDATES = [
    'https://abdullahalsarem.net/assets/logo.svg',
    'https://abdullahalsarem.net/logo.svg',
    'https://abdullahalsarem.net/assets/images/logo.svg',
    'https://abdullahalsarem.net/images/logo.png',
    'https://abdullahalsarem.net/assets/logo.png',
    'https://abdullahalsarem.net/logo.png',
    'https://www.abdullahalsarem.net/logo.png',
    'https://www.abdullahalsarem.net/assets/logo.svg'
  ];
  function fetchSiteLogo() {
    UI.toast(I18n.lang === 'ar' ? 'جاري تجربة روابط الشعار…' : 'Trying logo URLs…', 'warn');
    var i = 0;
    function next() {
      if (i >= SITE_CANDIDATES.length) {
        UI.toast(I18n.lang === 'ar'
          ? 'تعذّر تحميل الشعار من الموقع (الموقع لا يسمح بالتحميل المباشر). استخدم "رفع شعار من جهازك".'
          : 'Could not load the logo from the site (CORS blocked). Use "Upload logo from device".', 'err');
        return;
      }
      var url = SITE_CANDIDATES[i++];
      fetch(url, { mode: 'cors' }).then(function (r) {
        if (!r.ok) throw new Error('bad');
        return r.blob();
      }).then(function (b) {
        var rd = new FileReader();
        rd.onload = function () {
          Store.set('logo', rd.result);
          applyBrand(); UI.renderSettings();
          UI.toast(I18n.t('common.saved'), 'ok');
        };
        rd.readAsDataURL(b);
      }).catch(function () { setTimeout(next, 120); });
    }
    next();
  }

  /* ---------------- brand ---------------- */
  function applyBrand() {
    var src = Store.get('logo') || Store.get('logoUrl') || 'assets/logo.svg';
    var img = $('brandLogoImg');
    if (img) img.src = src;
    var ar = document.querySelector('.brand-ar'), en = document.querySelector('.brand-en');
    if (ar) ar.textContent = Store.get('companyAr');
    if (en) en.textContent = Store.get('companyEn');
    var fav = document.querySelector('link[rel="icon"]');
    if (fav) fav.href = src;
  }

  /* ---------------- boot ---------------- */
  function boot() {
    Store.init();

    var savedLang = 'ar';
    try { savedLang = localStorage.getItem('alsarem.lang') || 'ar'; } catch (e) {}
    I18n.set(savedLang === 'en' ? 'en' : 'ar');

    I18n.apply(document);
    var lbl = $('langLabel');
    if (lbl) lbl.textContent = I18n.lang === 'ar' ? 'English' : 'العربية';

    applyBrand();
    bindSettings();
    Voice.init();

    /* nav */
    document.querySelectorAll('.nav-item').forEach(function (b) {
      b.addEventListener('click', function () { UI.go(b.getAttribute('data-view')); });
    });
    $('langToggle').addEventListener('click', function () { setLang(I18n.lang === 'ar' ? 'en' : 'ar'); });
    $('menuBtn').addEventListener('click', function () { $('sidebar').classList.toggle('open'); });
    $('quickDepositBtn').addEventListener('click', function () { UI.openDepositModal(); });
    $('voiceBtn').addEventListener('click', function () { $('voicePanel').classList.toggle('hidden'); });
    $('notifBtn').addEventListener('click', function () { UI.go('notifications'); });
    $('invAddBtn').addEventListener('click', function () { UI.openInvestorModal(); });
    $('depAddBtn').addEventListener('click', function () { UI.openDepositModal(); });
    $('cycleAddBtn').addEventListener('click', function () { UI.openCycleModal(); });
    $('cyclePrintList').addEventListener('click', function () {
      var c = Store.state.cycles.slice().sort(function (a, b) { return a.month < b.month ? 1 : -1; })[0];
      Docs.print(Docs.reportPayoutList(c ? c.id : null, c ? c.date : Util.today()), I18n.t('rep.payoutList'));
    });
    $('notifReadAll').addEventListener('click', function () { Store.markAllRead(); UI.renderNotifications(); UI.renderBadges(); UI.renderBanner(); });
    $('notifGenerate').addEventListener('click', function () { UI.runNotificationCheck(true); });
    $('invSearch').addEventListener('input', function () { UI.renderInvestors(); });
    $('invFilter').addEventListener('change', function () { UI.renderInvestors(); });
    $('depSearch').addEventListener('input', function () { UI.renderDeposits(); });
    $('depFilterInvestor').addEventListener('change', function () { UI.renderDeposits(); });
    $('invExportCsv').addEventListener('click', exportAllCSV);
    $('depExportCsv').addEventListener('click', function () {
      var rows = [['Date', 'Investor', 'Account', 'Voucher', 'Amount', 'Rate', 'Unlock Date']];
      Store.state.deposits.forEach(function (d) {
        var inv = Store.getInvestor(d.investorId);
        rows.push([d.date, inv ? (inv.nameAr || inv.nameEn) : '', inv ? inv.accountNo : '', d.receiptNo, d.amount,
          Calc.rateOfDeposit(d), Util.addYears(d.date, Number(Store.get('lockYears')) || 1)]);
      });
      Docs.downloadCSV('deposits-' + Util.today() + '.csv', rows);
    });

    /* delegated clicks */
    document.addEventListener('click', function (e) {
      var act = e.target.closest ? e.target.closest('[data-act]') : null;
      if (act) { handleAction(act); return; }
      var rep = e.target.closest ? e.target.closest('[data-report]') : null;
      if (rep) { UI.openReport(rep.getAttribute('data-report')); return; }
      if (e.target.closest && e.target.closest('[data-close]')) { UI.closeModal(); return; }
      var mic = e.target.closest ? e.target.closest('[data-mic]') : null;
      if (mic) {
        var el = document.getElementById(mic.getAttribute('data-mic'));
        if (el) { el.focus(); Voice.dictateInto(el); }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        if (!$('modalRoot').classList.contains('hidden')) UI.closeModal();
        else $('voicePanel').classList.add('hidden');
      }
    });

    /* first render */
    UI.go('dashboard');
    UI.runNotificationCheck(false);

    /* re-check notifications when the tab regains focus (daily-use behaviour) */
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) { UI.runNotificationCheck(false); UI.render(); }
    });

    Store.on(function () { /* store-driven re-render is manual via UI.render() */ });

    /* offline support (PWA) */
    if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
      window.addEventListener('load', function () {
        navigator.serviceWorker.register('sw.js').catch(function () { /* offline mode unavailable */ });
      });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})(window);
