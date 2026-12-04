import { Language } from '../types';

export interface VoiceCommandResult {
  action: 'deposit' | 'statement' | 'payout' | 'eligible' | 'navigate' | 'unknown';
  target?: string;
  name?: string;
  amount?: number;
  raw: string;
  matchedText?: string;
}

const AR_DIGITS: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
};

const AR_WORDS: Record<string, number> = {
  صفر: 0,
  واحد: 1,
  اثنان: 2,
  اثنين: 2,
  ثلاثة: 3,
  ثلاثه: 3,
  أربعة: 4,
  اربعه: 4,
  خمسة: 5,
  خمسه: 5,
  ستة: 6,
  سته: 6,
  سبعة: 7,
  سبعه: 7,
  ثمانية: 8,
  ثمانيه: 8,
  تسعة: 9,
  تسعه: 9,
  عشرة: 10,
  عشره: 10,
  عشرون: 20,
  عشرين: 20,
  ثلاثون: 30,
  ثلاثين: 30,
  أربعون: 40,
  اربعون: 40,
  اربعين: 40,
  خمسون: 50,
  خمسين: 50,
  ستون: 60,
  ستين: 60,
  سبعون: 70,
  سبعين: 70,
  ثمانون: 80,
  ثمانين: 80,
  تسعون: 90,
  تسعين: 90,
  مائة: 100,
  مئة: 100,
  مائتان: 200,
  مئتان: 200,
  مئتين: 200,
  ثلاثمائة: 300,
  أربعمائة: 400,
  خمسمائة: 500,
  ستمائة: 600,
  سبعمائة: 700,
  ثمانمائة: 800,
  تسعمائة: 900,
  ألف: 1000,
  الف: 1000,
  ألفان: 2000,
  الفين: 2000,
  آلاف: 1000,
  الاف: 1000,
  مليون: 1000000,
  مليونان: 2000000,
  ملايين: 1000000,
};

function normalizeDigits(s: string): string {
  return String(s || '').replace(/[٠-٩]/g, (c) => AR_DIGITS[c] || c);
}

export function parseAmountFromSpeech(text: string): number | null {
  const normalized = normalizeDigits(text);

  // Check for digits first (e.g. 50000, 100,000, 10k)
  const kMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(k|ألف|الف)\b/i);
  if (kMatch) {
    return parseFloat(kMatch[1]) * 1000;
  }

  const mMatch = normalized.match(/(\d+(?:\.\d+)?)\s*(m|مليون)\b/i);
  if (mMatch) {
    return parseFloat(mMatch[1]) * 1000000;
  }

  const digitMatch = normalized.match(/(\d{1,3}(?:[,\s]\d{3})+|\d+(?:\.\d+)?)/);
  if (digitMatch) {
    const val = parseFloat(digitMatch[1].replace(/[,\s]/g, ''));
    if (!isNaN(val) && val > 0) return val;
  }

  // Parse written words
  const words = normalized.split(/\s+/);
  let total = 0;
  let current = 0;
  let hasNumber = false;

  for (const w of words) {
    const clean = w.replace(/[ً-ْٰـ]/g, '').replace(/^[و]/, '');
    const val = AR_WORDS[clean] ?? AR_WORDS[w];
    if (val != null) {
      hasNumber = true;
      if (val >= 1000) {
        total += (current || 1) * val;
        current = 0;
      } else if (val === 100) {
        current = (current || 1) * 100;
      } else {
        current += val;
      }
    }
  }

  const result = total + current;
  return hasNumber && result > 0 ? result : null;
}

export function parseVoiceCommand(transcript: string): VoiceCommandResult {
  const t = transcript.trim();
  const lower = t.toLowerCase();

  // 1. Statement command: "كشف حساب محمد" or "statement for Saad"
  if (/كشف\s*حساب|statement\b/i.test(lower)) {
    const name = t
      .replace(/^(?:أريد\s*)?(?:كشف\s*حساب|statement\s*(?:for|of)?)\s*/i, '')
      .replace(/(?:من\s*فضلك|لو\s*سمحت|please)$/i, '')
      .trim();
    return {
      action: 'statement',
      name: name || undefined,
      raw: t,
    };
  }

  // 2. Deposit command: "توريد محمد مائة ألف ريال" or "deposit John 50000"
  if (/توريد|إيداع|ايداع|deposit\b/i.test(lower)) {
    const amount = parseAmountFromSpeech(lower);
    let name = t
      .replace(/^(?:أريد\s*)?(?:توريد|إيداع|ايداع|deposit)\s*/i, '')
      .replace(/(?:بمبلغ|مبلغ|amount|ريال|ريالات|sar|dollar|dollars|\d+.*)$/i, '')
      .trim();

    return {
      action: 'deposit',
      name: name || undefined,
      amount: amount || undefined,
      raw: t,
    };
  }

  // 3. Payout command: "صرف أرباح" or "دورة صرف" or "payout"
  if (/صرف\s*أرباح|دورة\s*صرف|payout\b|pay\s*profits/i.test(lower)) {
    return { action: 'payout', raw: t };
  }

  // 4. Eligible list: "قائمة المستحقين" or "من يستحق الصرف" or "eligible"
  if (/مستحقين|مستحقون|eligible\b/i.test(lower)) {
    return { action: 'eligible', raw: t };
  }

  // 5. Navigation commands
  if (/المستثمر|investors\b/i.test(lower)) {
    return { action: 'navigate', target: 'investors', raw: t };
  }
  if (/التوريدات|deposits\b/i.test(lower)) {
    return { action: 'navigate', target: 'deposits', raw: t };
  }
  if (/الإشعارات|notifications\b/i.test(lower)) {
    return { action: 'navigate', target: 'notifications', raw: t };
  }
  if (/التقارير|reports\b/i.test(lower)) {
    return { action: 'navigate', target: 'reports', raw: t };
  }
  if (/الإعدادات|settings\b/i.test(lower)) {
    return { action: 'navigate', target: 'settings', raw: t };
  }
  if (/الرئيسية|لوحة\s*التحكم|dashboard\b/i.test(lower)) {
    return { action: 'navigate', target: 'dashboard', raw: t };
  }

  return { action: 'unknown', raw: t };
}

export function speakText(text: string, lang: Language = 'ar'): void {
  if (typeof window === 'undefined' || !window.speechSynthesis) return;

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'ar' ? 'ar-SA' : 'en-US';
    utterance.rate = 1.0;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const voice =
      voices.find((v) => (lang === 'ar' ? v.lang.startsWith('ar') : v.lang.startsWith('en'))) ||
      voices[0];
    if (voice) utterance.voice = voice;

    window.speechSynthesis.speak(utterance);
  } catch (e) {
    console.warn('Speech synthesis error:', e);
  }
}
