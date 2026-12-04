/* ============================================================
   voice.js — voice input (Web Speech) + voice output (TTS)
   ============================================================ */
(function (global) {
  'use strict';

  var AR_DIGITS = { '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4', '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9', '۰': '0', '۱': '1', '۲': '2', '۳': '3', '۴': '4', '۵': '5', '۶': '6', '۷': '7', '۸': '8', '۹': '9' };

  var AR_WORDS = {
    'صفر': 0, 'صفره': 0,
    'واحد': 1, 'واحده': 1, 'اثنان': 2, 'اثنين': 2, 'اثنا': 2,
    'ثلاثه': 3, 'اربعه': 4, 'خمسه': 5, 'سته': 6, 'سبعه': 7, 'ثمانيه': 8, 'تسعه': 9,
    'عشره': 10, 'عشرون': 20, 'ثلاثون': 30, 'اربعون': 40, 'اربعون': 40,
    'خمسون': 50, 'ستون': 60, 'سبعون': 70, 'ثمانون': 80, 'تسعون': 90,
    'مائه': 100, 'مئه': 100, 'مائتان': 200, 'مئتان': 200, 'مائتين': 200,
    'ثلاثمائه': 300, 'اربعمايه': 400, 'خمسمائه': 500, 'ستمائه': 600,
    'سبعمائه': 700, 'ثمانمائه': 800, 'تسعمائه': 900,
    'مليون': 1000000, 'مليونان': 2000000, 'مليارات': 1000000000
  };
  /* un-normalised variants (before ة→ه) */
  var AR_WORDS_RAW = {
    'صفر': 0, 'واحد': 1, 'اثنان': 2, 'اثنين': 2, 'اثنا': 2, 'ثلاثة': 3, 'أربعة': 4, 'خمسة': 5,
    'ستة': 6, 'سبعة': 7, 'ثمانية': 8, 'تسعة': 9, 'عشرة': 10, 'مائة': 100, 'مئة': 100,
    'ثلاثمائة': 300, 'أربعمائة': 400, 'خمسمائة': 500, 'ستمائة': 600, 'سبعمائة': 700,
    'ثمانمائة': 800, 'تسعمائة': 900
  };
  var EN_WORDS = {
    'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5, 'six': 6, 'seven': 7, 'eight': 8, 'nine': 9,
    'ten': 10, 'eleven': 11, 'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15, 'sixteen': 16,
    'seventeen': 17, 'eighteen': 18, 'nineteen': 19, 'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50,
    'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90, 'hundred': 100, 'thousand': 1000,
    'million': 1000000, 'billion': 1000000000
  };
  var AR_SCALES = { 'ألف': 1000, 'الف': 1000, 'آلاف': 1000, 'الاف': 1000, 'ألفا': 2000, 'الفان': 2000, 'الافان': 2000 };
  var AR_SCALES_RAW = { 'ألف': 1000, 'آلاف': 1000, 'ألفا': 2000, 'الفان': 2000, 'الاف': 1000, 'الافان': 2000 };
  var EN_SCALES = { 'k': 1000, 'thousand': 1000, 'million': 1000000, 'billion': 1000000000, 'hundred': 100 };

  function normalizeDigits(s) {
    return String(s || '').replace(/[٠-٩۰-۹]/g, function (c) { return AR_DIGITS[c] || c; });
  }
  function stripTashkeel(s) {
    return String(s || '').replace(/[ً-ْٰـ]/g, '').replace(/[إأآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');
  }
  function norm(s) { return stripTashkeel(normalizeDigits(s)).toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim(); }

  function wordsToNumber(tokens, dict, scales, raw, rawScales) {
    var total = 0, current = 0, matched = 0;
    for (var i = 0; i < tokens.length; i++) {
      var tRaw = tokens[i];
      var t = stripTashkeel(tRaw);
      if (!t || t === 'و' || t === 'and') continue;
      if (t === 'half' || t === 'ونصف' || t === 'نصف') { current += 0.5; matched++; continue; }
      var sc = (scales && scales[t] != null) ? scales[t] : (rawScales && rawScales[tRaw] != null ? rawScales[tRaw] : null);
      if (sc != null) {
        if (sc === 100) current = (current || 1) * 100;
        else { total += (current || 1) * sc; current = 0; }
        matched++;
        continue;
      }
      var v = (dict[t] != null) ? dict[t] : (raw && raw[tRaw] != null ? raw[tRaw] : null);
      if (v != null) { current += v; matched++; continue; }
    }
    return matched ? total + current : null;
  }

  /* look a word up in the raw map first, then the normalised map */
  function wordValue(w, dict, raw) {
    if (dict[w] != null) return dict[w];
    if (raw && raw[w] != null) return raw[w];
    return null;
  }

  function extractAmount(text) {
    var t = normalizeDigits(text);
    // suffix multipliers: 10k / 10 thousand  (checked BEFORE plain digits)
    var m2 = t.match(/(\d+(?:\.\d+)?)\s*(k|m|b)\b/);
    if (m2) {
      var mult = m2[2] === 'k' ? 1000 : (m2[2] === 'm' ? 1000000 : 1000000000);
      return { value: parseFloat(m2[1]) * mult, matched: m2[0] };
    }
    // explicit digit sequence (with separators)
    var m = t.match(/(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)/);
    if (m) {
      var v = parseFloat(m[1].replace(/[,\s]/g, ''));
      if (!isNaN(v)) return { value: v, matched: m[1] };
    }
    // words
    var tokens = t.split(' ').filter(Boolean);
    var isAr = /[؀-ۿ]/.test(t);
    var dict = isAr ? AR_WORDS : EN_WORDS;
    var raw = isAr ? AR_WORDS_RAW : null;
    var scales = isAr ? AR_SCALES : EN_SCALES;
    var rawScales = isAr ? AR_SCALES_RAW : null;
    var best = null;
    for (var i = 0; i < tokens.length; i++) {
      var tRaw = tokens[i], tNorm = stripTashkeel(tRaw);
      var isNum = (dict[tNorm] != null) || (raw && raw[tRaw] != null) ||
        (scales[tNorm] != null) || (rawScales && rawScales[tRaw] != null);
      if (!isNum) continue;
      for (var j = i; j < Math.min(tokens.length, i + 6); j++) {
        var jRaw = tokens[j], jNorm = stripTashkeel(jRaw);
        var okWord = (dict[jNorm] != null) || (raw && raw[jRaw] != null) ||
          (scales[jNorm] != null) || (rawScales && rawScales[jRaw] != null) ||
          jNorm === 'و' || jNorm === 'and';
        if (!okWord) break;
        var slice = tokens.slice(i, j + 1);
        var val = wordsToNumber(slice, dict, scales, raw, rawScales);
        if (val != null && val > 0) {
          if (!best || val > best.value) best = { value: val, matched: slice.join(' ') };
        }
      }
    }
    return best;
  }

  function extractDate(text) {
    var t = normalizeDigits(text);
    var m = t.match(/(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/);
    if (m) {
      var y = +m[1], mo = +m[2], d = +m[3];
      if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return Util.toISO(new Date(y, mo - 1, d));
    }
    var m2 = t.match(/(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{4})/);
    if (m2) {
      var d2 = +m2[1], mo2 = +m2[2], y2 = +m2[3];
      if (mo2 >= 1 && mo2 <= 12 && d2 >= 1 && d2 <= 31) return Util.toISO(new Date(y2, mo2 - 1, d2));
    }
    if (/\bاليوم\b|Today/.test(t)) return Util.today();
    if (/\bأمس\b|\bغدا\b|\bغداً\b|Yesterday|Tomorrow/.test(t)) {
      if (/غد|غدا|غداً|Tomorrow/.test(t)) return Util.addDays(Util.today(), 1);
      return Util.addDays(Util.today(), -1);
    }
    return null;
  }

  function extractRate(text) {
    var t = normalizeDigits(text);
    var m = t.match(/(\d{1,2}(?:\.\d+)?)\s*(?:%|بالمئه|بالمية|percent|بالمائة|بالمئه)/);
    if (m) return parseFloat(m[1]);
    var m2 = t.match(/(?:بنسبة|نسبة|rate|at)\s*(\d{1,2}(?:\.\d+)?)/);
    if (m2) return parseFloat(m2[1]);
    return null;
  }

  var CUES = {
    deposit: ['توريد', 'توريدا', 'ايداع', 'ايداع', 'إيداع', 'استثمار', 'المبلغ', 'deposit', 'deposited', 'invest'],
    statement: ['كشف حساب', 'كشف', 'كشفالحساب', 'statement', 'accountstatement'],
    payout: ['صرف', 'دفع', 'سحب', 'دورة', 'payout', 'pay', 'payment', 'withdraw'],
    search: ['ابحث', 'بحث', 'search', 'find'],
    list: ['قائمة', 'المستحقين', 'list', 'eligible'],
    help: ['مساعدة', 'help', 'commands']
  };

  function detectIntent(text) {
    var t = norm(text);
    if (CUES.help.some(function (c) { return t.indexOf(c) !== -1; })) return 'help';
    if (CUES.statement.some(function (c) { return t.indexOf(c) !== -1; })) return 'statement';
    if (CUES.deposit.some(function (c) { return t.indexOf(c) !== -1; })) return 'deposit';
    if (CUES.payout.some(function (c) { return t.indexOf(c) !== -1; })) return 'payout';
    if (CUES.search.some(function (c) { return t.indexOf(c) !== -1; })) return 'search';
    return 'unknown';
  }

  function stripCues(text) {
    var t = normalizeDigits(text);
    var all = [].concat(CUES.deposit, CUES.statement, CUES.payout, CUES.search, CUES.list, CUES.help,
      ['بمبلغ', 'مبلغ', 'من', 'الى', 'إلى', 'الان', 'اليوم', 'بتاريخ', 'في', 'بنسبة', 'نسبة', 'ريال', 'ريالات', 'راليال',
        'سعر', 'دولار', 'account', 'amount', 'on', 'at', 'with', 'for', 'to', 'of', 'riyals', 'rial', 'sr', 'usd', 'percent', 'rate', 'the']);
    all.forEach(function (c) {
      var re = new RegExp('(^|\\s)' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(\\s|$)', 'g');
      t = t.replace(re, ' ');
    });
    return t.replace(/\s+/g, ' ').trim();
  }

  function matchInvestor(text) {
    var nname = norm(text);
    if (!nname) return null;
    var best = null;
    Store.state.investors.forEach(function (inv) {
      var ar = norm(inv.nameAr || ''), en = norm(inv.nameEn || '');
      var acc = norm(inv.accountNo || '');
      var score = 0;
      if (acc && nname.indexOf(acc) !== -1) score = 100;
      else {
        [ar, en].forEach(function (cand) {
          if (!cand) return;
          if (nname === cand) score = Math.max(score, 95);
          else if (nname.indexOf(cand) !== -1 || cand.indexOf(nname) !== -1) score = Math.max(score, 80);
          else {
            var a = cand.split(' '), hit = a.filter(function (w) { return w.length > 2 && nname.indexOf(w) !== -1; }).length;
            if (hit && hit >= Math.min(2, a.length)) score = Math.max(score, 55 + hit * 5);
          }
        });
      }
      if (!best || score > best.score) best = { inv: inv, score: score };
    });
    return (best && best.score >= 55) ? best.inv : null;
  }

  /* ---------------- speech recognition ---------------- */
  var SR = global.SpeechRecognition || global.webkitSpeechRecognition || null;
  var rec = null, listening = false;

  var Voice = {
    supported: !!SR,
    onResult: null,

    init: function () {
      var self = this;
      var mic = document.getElementById('voiceMic');
      var stop = document.getElementById('voiceStop');
      var close = document.getElementById('voiceClose');
      var panel = document.getElementById('voicePanel');

      if (!SR) {
        if (mic) mic.disabled = true;
        var hint = document.getElementById('voiceHint');
        if (hint) hint.textContent = I18n.t('voice.unsupported');
      }
      if (mic) mic.addEventListener('click', function () { self.toggle(); });
      if (stop) stop.addEventListener('click', function () { self.stop(); });
      if (close) close.addEventListener('click', function () { self.stop(); panel.classList.add('hidden'); });
      var read = document.getElementById('voiceRead');
      if (read) read.addEventListener('click', function () { self.speakCurrent(); });
      this.renderCommands();
    },

    renderCommands: function () {
      var box = document.getElementById('voiceCmds');
      if (!box) return;
      var ex = I18n.lang === 'ar'
        ? ['توريد محمد أحمد 10 آلاف', 'كشف حساب محمد أحمد', 'صرف أرباح الشهر', 'قائمة المستحقين']
        : ['deposit Mohammed Ahmed 10k', 'statement Mohammed Ahmed', 'pay this month', 'list eligible'];
      box.innerHTML = '<span class="tiny muted" style="width:100%">' + I18n.t('voice.examples') + '</span>' +
        ex.map(function (e) { return '<button data-cmd="' + Util.esc(e) + '">' + Util.esc(e) + '</button>'; }).join('');
      box.querySelectorAll('button[data-cmd]').forEach(function (b) {
        b.addEventListener('click', function () {
          var t = document.getElementById('voiceTranscript');
          if (t) t.textContent = b.getAttribute('data-cmd');
          Voice.run(b.getAttribute('data-cmd'));
        });
      });
    },

    toggle: function () {
      if (listening) this.stop(); else this.start();
    },

    start: function () {
      if (!SR) { UI.toast(I18n.t('voice.unsupported'), 'err'); return; }
      var self = this;
      try { rec = new SR(); } catch (e) { UI.toast(String(e), 'err'); return; }
      rec.lang = I18n.lang === 'ar' ? 'ar-SA' : 'en-US';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      var tEl = document.getElementById('voiceTranscript');
      var pulse = document.getElementById('voicePulse');
      document.getElementById('voicePanel').classList.remove('hidden');

      rec.onstart = function () {
        listening = true;
        if (pulse) pulse.classList.add('rec');
        document.getElementById('voiceMic').classList.add('rec');
        if (tEl && !tEl.textContent) tEl.innerHTML = '<span class="ph">' + I18n.t('voice.hint') + '</span>';
      };
      rec.onresult = function (ev) {
        var finalTxt = '', interim = '';
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          if (ev.results[i].isFinal) finalTxt += ev.results[i][0].transcript;
          else interim += ev.results[i][0].transcript;
        }
        if (tEl) tEl.innerHTML = Util.esc(finalTxt) + (interim ? '<span class="interim">' + Util.esc(interim) + '</span>' : '');
        self._last = finalTxt;
        if (finalTxt) self.run(finalTxt);
      };
      rec.onerror = function (ev) {
        listening = false;
        if (pulse) pulse.classList.remove('rec');
        document.getElementById('voiceMic').classList.remove('rec');
        if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') UI.toast(I18n.t('voice.unsupported'), 'err');
        else if (ev.error !== 'no-speech') UI.toast(ev.error, 'err');
      };
      rec.onend = function () {
        listening = false;
        if (pulse) pulse.classList.remove('rec');
        var m = document.getElementById('voiceMic');
        if (m) m.classList.remove('rec');
      };
      try { rec.start(); } catch (e) { listening = false; }
    },

    stop: function () {
      try { if (rec && listening) rec.stop(); } catch (e) {}
      listening = false;
    },

    /* dictation into a specific field */
    dictateInto: function (el) {
      if (!SR) { UI.toast(I18n.t('voice.unsupported'), 'err'); return; }
      var r = new SR();
      r.lang = I18n.lang === 'ar' ? 'ar-SA' : 'en-US';
      r.continuous = false; r.interimResults = true;
      var base = el.value ? el.value + ' ' : '';
      r.onresult = function (ev) {
        var txt = '';
        for (var i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript;
        if (r.results[0] && r.results[0].isFinal) {
          el.value = (base + txt).trim();
          el.dispatchEvent(new Event('input', { bubbles: true }));
          el.dispatchEvent(new Event('change', { bubbles: true }));
        }
      };
      r.onerror = function () {};
      try { r.start(); } catch (e) {}
    },

    /* ---------------- command execution ---------------- */
    run: function (text) {
      if (!text || !text.trim()) return;
      var intent = detectIntent(text);
      var amount = extractAmount(text);
      var date = extractDate(text);
      var rate = extractRate(text);
      var nameText = stripCues(text);
      if (amount) nameText = nameText.replace(amount.matched, ' ');
      if (date) nameText = nameText.replace(date, ' ');
      nameText = nameText.replace(/\s+/g, ' ').trim();
      var inv = matchInvestor(nameText) || matchInvestor(text);

      switch (intent) {
        case 'deposit': {
          var payload = { name: inv ? (inv.nameAr || inv.nameEn) : nameText, amount: amount ? amount.value : null, date: date || Util.today() };
          if (inv) payload.investorId = inv.id;
          if (rate) payload.rate = rate;
          UI.openDepositModal(payload);
          break;
        }
        case 'statement': {
          if (!inv) { UI.toast(I18n.lang === 'ar' ? 'لم يتم العثور على مستثمر بهذا الاسم' : 'No investor matched that name', 'warn'); break; }
          UI.openStatement(inv.id);
          break;
        }
        case 'payout': {
          UI.openCycleModal();
          break;
        }
        case 'list': {
          UI.go('notifications');
          break;
        }
        case 'search': {
          if (inv) { UI.openStatement(inv.id); break; }
          UI.go('investors');
          var s = document.getElementById('invSearch');
          if (s) { s.value = nameText; s.dispatchEvent(new Event('input', { bubbles: true })); }
          break;
        }
        case 'help': {
          this.speak(this.helpText());
          UI.toast(I18n.t('voice.hint'), 'ok');
          break;
        }
        default: {
          if (amount) { UI.openDepositModal({ name: nameText, amount: amount.value, date: date || Util.today() }); }
          else UI.toast(I18n.t('voice.noSpeech'), 'warn');
        }
      }
    },

    helpText: function () {
      return I18n.lang === 'ar'
        ? 'يمكنك القول: توريد محمد أحمد عشرة آلاف ريال. أو: كشف حساب محمد أحمد. أو: صرف أرباح. أو: قائمة المستحقين.'
        : 'You can say: deposit Mohammed Ahmed ten thousand riyals. Or: statement Mohammed Ahmed. Or: pay this month. Or: list eligible.';
    },

    /* ---------------- text to speech ---------------- */
    speak: function (text) {
      try {
        if (!global.speechSynthesis) { UI.toast('TTS not supported', 'warn'); return; }
        global.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(text);
        u.lang = I18n.lang === 'ar' ? 'ar-SA' : 'en-US';
        u.rate = 1;
        global.speechSynthesis.speak(u);
      } catch (e) { UI.toast('TTS error', 'err'); }
    },

    speakCurrent: function () {
      var t = document.getElementById('voiceTranscript');
      var txt = t ? t.textContent : '';
      if (!txt.trim()) { this.speak(this.helpText()); return; }
      this.speak(txt);
    },

    /* speak a table-ish list aloud */
    speakList: function (items) {
      var s = I18n.lang === 'ar'
        ? 'المستحقون للصرف: ' + items.map(function (i) { return i.name + '، حساب ' + i.account + '، بمبلغ ' + i.amount; }).join('، و ')
        : 'Eligible for payout: ' + items.map(function (i) { return i.name + ', account ' + i.account + ', amount ' + i.amount; }).join(', and ');
      this.speak(s);
    },

    extract: { amount: extractAmount, date: extractDate, rate: extractRate, intent: detectIntent, name: matchInvestor }
  };

  global.Voice = Voice;
})(window);
