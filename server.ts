import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

let cachedAi: GoogleGenAI | null = null;
let cachedTtsAi: GoogleGenAI | null = null;
let cachedApiKey: string | undefined;

function getAiClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured. Please add your Gemini API key in Settings > Secrets.');
  }
  if (!cachedAi || !cachedTtsAi || cachedApiKey !== apiKey) {
    cachedApiKey = apiKey;
    cachedAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
    cachedTtsAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return { ai: cachedAi, ttsAi: cachedTtsAi };
}

async function generateSpeechWavBase64(
  ttsAi: GoogleGenAI,
  text: string,
  lang: 'ar' | 'en' = 'ar',
  voiceName: string = 'Kore',
  voiceStyle?: string
): Promise<string | null> {
  const cleanText = text
    .replace(/[*_`#>-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 1800);

  if (!cleanText) return null;

  const customStyle = voiceStyle?.trim();
  const model = customStyle ? 'gemini-3.8-flash-tts' : 'gemini-3.8-flash-lite-tts';

  const response = await ttsAi.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts: [
          {
            text: cleanText,
            speechMetadata: {
              style:
                customStyle ||
                (lang === 'ar'
                  ? 'Clear, warm, natural Modern Standard Arabic financial advisor'
                  : 'Clear, warm, articulate assistant'),
            },
          },
        ],
      },
    ],
    config: {
      responseModalities: ['AUDIO'],
      speechConfig: {
        voiceConfig: {
          prebuiltVoiceConfig: {
            voiceName: voiceName || 'Kore',
          },
        },
      },
    },
  });

  return response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null;
}

function withTimeout<T>(promise: Promise<T>, ms: number, timeoutMessage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      const err: any = new Error(timeoutMessage);
      err.status = 504;
      reject(err);
    }, ms);
    promise.then(
      (val) => {
        clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

function extractAiErrorInfo(err: any, lang: 'ar' | 'en' = 'ar'): { status: number; message: string } {
  let status = err?.status && Number.isInteger(err.status) ? err.status : 500;
  let rawMessage = typeof err?.message === 'string' ? err.message : String(err || '');

  // Unwrap JSON error payloads returned as strings by the SDK
  if (rawMessage.trim().startsWith('{')) {
    try {
      const parsed = JSON.parse(rawMessage);
      const inner = parsed?.error || parsed;
      if (inner?.code && Number.isInteger(inner.code)) {
        status = inner.code;
      }
      if (typeof inner?.message === 'string' && inner.message.trim()) {
        rawMessage = inner.message.trim();
      }
    } catch {
      // keep rawMessage
    }
  }

  if (status === 503 || /high demand|unavailable/i.test(rawMessage)) {
    return {
      status: 503,
      message:
        lang === 'ar'
          ? 'خادم الذكاء الاصطناعي مزدحم مؤقتاً. يرجى إعادة المحاولة بعد لحظات.'
          : 'The AI model is temporarily experiencing high demand. Please try again in a moment.',
    };
  }
  if (status === 429 || /quota|rate limit|resource_exhausted/i.test(rawMessage)) {
    return {
      status: 429,
      message:
        lang === 'ar'
          ? 'تم تجاوز الحد المؤقت للطلبات. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى.'
          : 'Rate limit reached temporarily. Please wait a moment and try again.',
    };
  }
  if (status === 504 || /timed out|timeout/i.test(rawMessage)) {
    return {
      status: 504,
      message:
        lang === 'ar'
          ? 'استغرقت الاستجابة وقتاً أطول من المعتاد. يرجى المحاولة مرة أخرى.'
          : 'The request took too long to complete. Please try again.',
    };
  }

  return {
    status,
    message: rawMessage || (lang === 'ar' ? 'حدث خطأ غير متوقع في الخادم.' : 'Unexpected server error.'),
  };
}

const MANAGER_EMAIL = 'malek.arr2006@gmail.com';
const TRIAL_DAYS = 14;
const LICENSE_STORE_PATH = process.env.LICENSE_STORE_PATH?.trim()
  ? path.resolve(process.env.LICENSE_STORE_PATH.trim())
  : path.resolve(__dirname, '.alsarem-license-store.json');
const IN_MEMORY_SIGNING_KEY = crypto.randomBytes(32).toString('hex');

function getLicenseSigningKey(): string {
  return process.env.LICENSE_SIGNING_SECRET?.trim() || IN_MEMORY_SIGNING_KEY;
}

interface StoredDeviceLicense {
  deviceId: string;
  status: 'trial' | 'expired' | 'activated';
  plan: 'trial' | 'monthly' | 'annual' | 'lifetime';
  trialStartedAt: string;
  trialExpiresAt: string;
  activatedAt?: string | null;
  licenseExpiresAt?: string | null;
  activationCodeMasked?: string | null;
  payerName?: string | null;
  paymentRef?: string | null;
  lastCheckedAt: string;
}

interface StoredIssuedKey {
  id: string;
  codeHash: string;
  codePreview: string;
  deviceId: string;
  plan: 'monthly' | 'annual' | 'lifetime';
  payerName?: string;
  paymentRef?: string;
  issuedAt: string;
  expiresAt: string | null;
  redeemedAt: string | null;
}

interface StoredActivationRequest {
  id: string;
  deviceId: string;
  companyName: string;
  payerName: string;
  paymentRef: string;
  contactEmail?: string;
  notes?: string;
  status: 'pending' | 'issued';
  issuedCode?: string;
  createdAt: string;
}

interface LicenseStore {
  managerAuth: {
    salt: string;
    passcodeHash: string;
    claimedAt: string;
  } | null;
  devices: Record<string, StoredDeviceLicense>;
  issuedKeys: StoredIssuedKey[];
  requests: StoredActivationRequest[];
}

function readLicenseStore(): LicenseStore {
  try {
    if (fs.existsSync(LICENSE_STORE_PATH)) {
      const raw = fs.readFileSync(LICENSE_STORE_PATH, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        managerAuth: parsed.managerAuth || null,
        devices: parsed.devices || {},
        issuedKeys: Array.isArray(parsed.issuedKeys) ? parsed.issuedKeys : [],
        requests: Array.isArray(parsed.requests) ? parsed.requests : [],
      };
    }
  } catch (err) {
    console.error('Error reading license store:', err);
  }
  return { managerAuth: null, devices: {}, issuedKeys: [], requests: [] };
}

function writeLicenseStore(store: LicenseStore): void {
  try {
    fs.mkdirSync(path.dirname(LICENSE_STORE_PATH), { recursive: true });
    fs.writeFileSync(LICENSE_STORE_PATH, JSON.stringify(store, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error writing license store:', err);
  }
}

function normalizeDeviceId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw.trim().toUpperCase();
  if (!/^ALS-[A-Z0-9]{4,12}(-[A-Z0-9]{4,12})?$/.test(cleaned)) return null;
  return cleaned;
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function computeDaysRemaining(expiresIso: string): number {
  const diff = new Date(expiresIso).getTime() - Date.now();
  if (diff <= 0) return 0;
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function buildClientLicensePayload(dev: StoredDeviceLicense) {
  const now = new Date();
  let status = dev.status;
  let daysRemaining = 0;

  if (status === 'activated') {
    if (dev.licenseExpiresAt) {
      const exp = new Date(dev.licenseExpiresAt);
      if (exp.getTime() <= now.getTime()) {
        status = 'expired';
        daysRemaining = 0;
      } else {
        daysRemaining = computeDaysRemaining(dev.licenseExpiresAt);
      }
    } else {
      daysRemaining = 36500; // lifetime
    }
  } else {
    const trialExp = new Date(dev.trialExpiresAt);
    if (trialExp.getTime() <= now.getTime()) {
      status = 'expired';
      daysRemaining = 0;
    } else {
      status = 'trial';
      daysRemaining = computeDaysRemaining(dev.trialExpiresAt);
    }
  }

  return {
    deviceId: dev.deviceId,
    status,
    plan: dev.plan,
    trialDaysTotal: TRIAL_DAYS,
    trialStartedAt: dev.trialStartedAt,
    trialExpiresAt: dev.trialExpiresAt,
    daysRemaining,
    activatedAt: dev.activatedAt || null,
    licenseExpiresAt: dev.licenseExpiresAt || null,
    activationCode: dev.activationCodeMasked || null,
    payerName: dev.payerName || null,
    paymentRef: dev.paymentRef || null,
    lastCheckedAt: now.toISOString(),
  };
}

function hashActivationCode(code: string): string {
  return crypto.createHash('sha256').update(code.trim().toUpperCase()).digest('hex');
}

function safeComparePasscode(input: string, expected: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(expected).digest();
  return crypto.timingSafeEqual(a, b);
}

const managerSessions = new Map<string, { expiresAt: number }>();

function issueManagerSessionToken(): string {
  const token = crypto.randomBytes(32).toString('hex');
  managerSessions.set(token, { expiresAt: Date.now() + 2 * 60 * 60 * 1000 });
  return token;
}

function verifyManagerSession(req: express.Request): boolean {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) return false;
  const token = authHeader.slice(7).trim();
  if (!token) return false;
  const session = managerSessions.get(token);
  if (!session) return false;
  if (Date.now() > session.expiresAt) {
    managerSessions.delete(token);
    return false;
  }
  return true;
}

async function createServer() {
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '15mb' }));

  app.use('/api', (req, res, next) => {
    // Do NOT apply wildcard CORS on authenticated manager endpoints
    if (!req.path.startsWith('/license/manager')) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    } else {
      const origin = req.headers.origin;
      const rawHost = req.headers['x-forwarded-host'] || req.headers.host;
      const host = typeof rawHost === 'string' ? rawHost.split(',')[0].trim() : '';
      if (origin && host) {
        try {
          const originHost = new URL(origin).host;
          if (originHost === host) {
            res.setHeader('Access-Control-Allow-Origin', origin);
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
          }
        } catch {
          // ignore malformed origin
        }
      }
    }
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // ==================== TRIAL & LICENSE ENDPOINTS ====================

  app.get('/api/license/status', (req, res) => {
    const deviceId = normalizeDeviceId(req.query.deviceId);
    if (!deviceId) {
      return res.status(400).json({ error: 'Invalid or missing deviceId.' });
    }

    const store = readLicenseStore();
    let dev = store.devices[deviceId];

    if (!dev) {
      const nowIso = new Date().toISOString();
      dev = {
        deviceId,
        status: 'trial',
        plan: 'trial',
        trialStartedAt: nowIso,
        trialExpiresAt: addDaysIso(nowIso, TRIAL_DAYS),
        lastCheckedAt: nowIso,
      };
      store.devices[deviceId] = dev;
      writeLicenseStore(store);
    } else {
      const evaluated = buildClientLicensePayload(dev);
      if (evaluated.status !== dev.status) {
        dev.status = evaluated.status;
        dev.lastCheckedAt = evaluated.lastCheckedAt;
        writeLicenseStore(store);
      }
    }

    return res.json({
      license: buildClientLicensePayload(dev),
      managerEmail: MANAGER_EMAIL,
    });
  });

  app.post('/api/license/request', (req, res) => {
    const deviceId = normalizeDeviceId(req.body?.deviceId);
    if (!deviceId) {
      return res.status(400).json({ error: 'Invalid deviceId.' });
    }

    const companyName = String(req.body?.companyName || '').trim().slice(0, 120);
    const payerName = String(req.body?.payerName || '').trim().slice(0, 120);
    const paymentRef = String(req.body?.paymentRef || '').trim().slice(0, 120);
    const contactEmail = String(req.body?.contactEmail || '').trim().slice(0, 120);
    const notes = String(req.body?.notes || '').trim().slice(0, 400);

    if (!payerName) {
      return res.status(400).json({ error: 'يرجى إدخال اسم العميل أو المودِع.' });
    }

    const store = readLicenseStore();
    const newReq: StoredActivationRequest = {
      id: `req_${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      deviceId,
      companyName: companyName || 'عبدالله الصارم الاستثمارية',
      payerName,
      paymentRef: paymentRef || 'بانتظار التأكيد',
      contactEmail,
      notes,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };

    store.requests.unshift(newReq);
    store.requests = store.requests.slice(0, 100);
    writeLicenseStore(store);

    return res.json({ ok: true, request: newReq, managerEmail: MANAGER_EMAIL });
  });

  app.post('/api/license/activate', (req, res) => {
    const deviceId = normalizeDeviceId(req.body?.deviceId);
    const rawCode = typeof req.body?.activationKey === 'string' ? req.body.activationKey.trim().toUpperCase() : '';
    const payerName = typeof req.body?.payerName === 'string' ? req.body.payerName.trim().slice(0, 120) : '';
    const paymentRef = typeof req.body?.paymentRef === 'string' ? req.body.paymentRef.trim().slice(0, 120) : '';

    if (!deviceId) {
      return res.status(400).json({ error: 'معرف الجهاز غير صالح.' });
    }
    if (!rawCode || rawCode.length < 8) {
      return res.status(400).json({ error: 'يرجى إدخال رمز تفعيل صحيح.' });
    }

    const store = readLicenseStore();
    const codeHash = hashActivationCode(rawCode);
    const matchedKey = store.issuedKeys.find(
      (k) => k.codeHash === codeHash && (k.deviceId === deviceId || k.deviceId === '*')
    );

    if (!matchedKey) {
      return res.status(400).json({
        error: `رمز التفعيل غير صحيح أو غير مخصص لهذا الجهاز. يرجى سداد الرسوم والتواصل مع مدير التطبيق (${MANAGER_EMAIL}).`,
      });
    }

    if (matchedKey.redeemedAt && matchedKey.deviceId !== deviceId) {
      return res.status(400).json({ error: 'تم استخدام رمز التفعيل هذا مسبقاً على جهاز آخر.' });
    }

    const nowIso = new Date().toISOString();
    let licenseExpiresAt: string | null = null;
    if (matchedKey.plan === 'monthly') {
      licenseExpiresAt = addDaysIso(nowIso, 30);
    } else if (matchedKey.plan === 'annual') {
      licenseExpiresAt = addDaysIso(nowIso, 365);
    }

    const existingDev = store.devices[deviceId];
    const updatedDev: StoredDeviceLicense = {
      deviceId,
      status: 'activated',
      plan: matchedKey.plan,
      trialStartedAt: existingDev?.trialStartedAt || nowIso,
      trialExpiresAt: existingDev?.trialExpiresAt || addDaysIso(nowIso, TRIAL_DAYS),
      activatedAt: nowIso,
      licenseExpiresAt,
      activationCodeMasked: matchedKey.codePreview,
      payerName: payerName || matchedKey.payerName || existingDev?.payerName || null,
      paymentRef: paymentRef || matchedKey.paymentRef || existingDev?.paymentRef || null,
      lastCheckedAt: nowIso,
    };

    store.devices[deviceId] = updatedDev;
    matchedKey.redeemedAt = nowIso;
    store.requests.forEach((r) => {
      if (r.deviceId === deviceId && r.status === 'pending') {
        r.status = 'issued';
        r.issuedCode = matchedKey.codePreview;
      }
    });
    writeLicenseStore(store);

    return res.json({
      ok: true,
      license: buildClientLicensePayload(updatedDev),
    });
  });

  // ==================== APP MANAGER PORTAL ENDPOINTS ====================

  app.get('/api/license/manager/auth-status', (_req, res) => {
    const envPasscode = process.env.LICENSE_ADMIN_PASSCODE?.trim();
    const store = readLicenseStore();
    return res.json({
      configured: Boolean(envPasscode || store.managerAuth?.passcodeHash),
      usingEnvPasscode: Boolean(envPasscode),
    });
  });

  app.post('/api/license/manager/bootstrap', (req, res) => {
    const envPasscode = process.env.LICENSE_ADMIN_PASSCODE?.trim();
    if (envPasscode) {
      return res.status(409).json({ error: 'تم ضبط كلمة مرور المدير مسبقاً في إعدادات الخادم.' });
    }

    const store = readLicenseStore();
    if (store.managerAuth?.passcodeHash) {
      return res.status(409).json({ error: 'تم إعداد كلمة مرور مدير التطبيق مسبقاً. يرجى تسجيل الدخول بها.' });
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 6) {
      return res.status(400).json({ error: 'يجب أن تكون كلمة مرور مدير التطبيق 6 أحرف أو أرقام على الأقل.' });
    }

    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(passcode, salt, 64).toString('hex');
    store.managerAuth = {
      salt,
      passcodeHash: derived,
      claimedAt: new Date().toISOString(),
    };
    writeLicenseStore(store);

    const token = issueManagerSessionToken();
    return res.json({ ok: true, token });
  });

  app.post('/api/license/manager/login', (req, res) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      return res.status(400).json({ error: 'يرجى إدخال كلمة مرور مدير التطبيق.' });
    }

    const envPasscode = process.env.LICENSE_ADMIN_PASSCODE?.trim();
    const store = readLicenseStore();

    if (envPasscode) {
      if (!safeComparePasscode(passcode, envPasscode)) {
        return res.status(401).json({ error: 'كلمة مرور مدير التطبيق غير صحيحة.' });
      }
      return res.json({ ok: true, token: issueManagerSessionToken() });
    }

    if (!store.managerAuth?.passcodeHash || !store.managerAuth?.salt) {
      return res.status(412).json({ error: 'لم يتم إعداد كلمة مرور المدير بعد.' });
    }

    const derived = crypto.scryptSync(passcode, store.managerAuth.salt, 64);
    const storedBuf = Buffer.from(store.managerAuth.passcodeHash, 'hex');
    if (derived.length !== storedBuf.length || !crypto.timingSafeEqual(derived, storedBuf)) {
      return res.status(401).json({ error: 'كلمة مرور مدير التطبيق غير صحيحة.' });
    }

    return res.json({ ok: true, token: issueManagerSessionToken() });
  });

  app.get('/api/license/manager/overview', (req, res) => {
    if (!verifyManagerSession(req)) {
      return res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول كمدير للتطبيق.' });
    }
    const store = readLicenseStore();
    return res.json({
      managerEmail: MANAGER_EMAIL,
      requests: store.requests,
      devices: Object.values(store.devices).map(buildClientLicensePayload),
      issuedKeysCount: store.issuedKeys.length,
    });
  });

  app.post('/api/license/manager/issue', (req, res) => {
    if (!verifyManagerSession(req)) {
      return res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول كمدير للتطبيق.' });
    }

    const targetDeviceId = normalizeDeviceId(req.body?.targetDeviceId);
    const planRaw = req.body?.plan;
    const plan: 'monthly' | 'annual' | 'lifetime' =
      planRaw === 'monthly' || planRaw === 'annual' ? planRaw : 'lifetime';
    const payerName = typeof req.body?.payerName === 'string' ? req.body.payerName.trim().slice(0, 120) : '';
    const paymentRef = typeof req.body?.paymentRef === 'string' ? req.body.paymentRef.trim().slice(0, 120) : '';
    const activateImmediately = Boolean(req.body?.activateImmediately);

    if (!targetDeviceId) {
      return res.status(400).json({ error: 'معرف الجهاز المستهدف غير صالح.' });
    }

    const planTag = plan === 'lifetime' ? 'PRO' : plan === 'annual' ? '1YR' : '30D';
    const randPart = crypto.randomBytes(3).toString('hex').toUpperCase();
    const sigPart = crypto
      .createHmac('sha256', getLicenseSigningKey())
      .update(`${targetDeviceId}:${plan}:${randPart}`)
      .digest('hex')
      .slice(0, 6)
      .toUpperCase();
    const activationCode = `ALS-${planTag}-${randPart}-${sigPart}`;
    const codePreview = `${activationCode.slice(0, 11)}••••${activationCode.slice(-3)}`;

    const nowIso = new Date().toISOString();
    let expiresAt: string | null = null;
    if (plan === 'monthly') expiresAt = addDaysIso(nowIso, 30);
    if (plan === 'annual') expiresAt = addDaysIso(nowIso, 365);

    const store = readLicenseStore();
    store.issuedKeys.unshift({
      id: `key_${Date.now()}`,
      codeHash: hashActivationCode(activationCode),
      codePreview,
      deviceId: targetDeviceId,
      plan,
      payerName,
      paymentRef,
      issuedAt: nowIso,
      expiresAt,
      redeemedAt: activateImmediately ? nowIso : null,
    });

    let updatedLicense = null;
    if (activateImmediately) {
      const existingDev = store.devices[targetDeviceId];
      const updatedDev: StoredDeviceLicense = {
        deviceId: targetDeviceId,
        status: 'activated',
        plan,
        trialStartedAt: existingDev?.trialStartedAt || nowIso,
        trialExpiresAt: existingDev?.trialExpiresAt || addDaysIso(nowIso, TRIAL_DAYS),
        activatedAt: nowIso,
        licenseExpiresAt: expiresAt,
        activationCodeMasked: codePreview,
        payerName: payerName || existingDev?.payerName || null,
        paymentRef: paymentRef || existingDev?.paymentRef || null,
        lastCheckedAt: nowIso,
      };
      store.devices[targetDeviceId] = updatedDev;
      updatedLicense = buildClientLicensePayload(updatedDev);
    }

    store.requests.forEach((r) => {
      if (r.deviceId === targetDeviceId && r.status === 'pending') {
        r.status = 'issued';
        r.issuedCode = codePreview;
      }
    });

    writeLicenseStore(store);

    return res.json({
      ok: true,
      activationCode,
      codePreview,
      plan,
      expiresAt,
      license: updatedLicense,
    });
  });

  app.post('/api/license/manager/set-trial', (req, res) => {
    if (!verifyManagerSession(req)) {
      return res.status(401).json({ error: 'غير مصرح. يرجى تسجيل الدخول كمدير للتطبيق.' });
    }

    const targetDeviceId = normalizeDeviceId(req.body?.targetDeviceId);
    const action = req.body?.action;
    if (!targetDeviceId || (action !== 'reset' && action !== 'expire')) {
      return res.status(400).json({ error: 'بيانات الطلب غير صالحة.' });
    }

    const store = readLicenseStore();
    const nowIso = new Date().toISOString();
    const existing = store.devices[targetDeviceId];

    if (action === 'expire') {
      const expiredIso = new Date(Date.now() - 60 * 1000).toISOString();
      const updatedDev: StoredDeviceLicense = {
        deviceId: targetDeviceId,
        status: 'expired',
        plan: 'trial',
        trialStartedAt: existing?.trialStartedAt || addDaysIso(nowIso, -TRIAL_DAYS),
        trialExpiresAt: expiredIso,
        activatedAt: null,
        licenseExpiresAt: null,
        activationCodeMasked: null,
        lastCheckedAt: nowIso,
      };
      store.devices[targetDeviceId] = updatedDev;
      writeLicenseStore(store);
      return res.json({ ok: true, license: buildClientLicensePayload(updatedDev) });
    } else {
      const updatedDev: StoredDeviceLicense = {
        deviceId: targetDeviceId,
        status: 'trial',
        plan: 'trial',
        trialStartedAt: nowIso,
        trialExpiresAt: addDaysIso(nowIso, TRIAL_DAYS),
        activatedAt: null,
        licenseExpiresAt: null,
        activationCodeMasked: null,
        lastCheckedAt: nowIso,
      };
      store.devices[targetDeviceId] = updatedDev;
      writeLicenseStore(store);
      return res.json({ ok: true, license: buildClientLicensePayload(updatedDev) });
    }
  });

  // AI Agent Chat + Optional TTS Audio Response
  app.post('/api/ai/chat', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ai, ttsAi } = getAiClients();
      const {
        message,
        history = [],
        contextSummary = '',
        speak = false,
        voiceName = 'Kore',
        voiceStyle,
      } = req.body || {};

      if (!message || typeof message !== 'string' || !message.trim()) {
        return res.status(400).json({ error: 'Message text is required.' });
      }

      const normalizeAgentNames = (text: string) =>
        text
          .replace(/محمد\s+عبدالله\s+الصارم/g, 'عبدالله الصارم')
          .replace(/Mohammed\s+Abdullah\s+Al-?sarem/gi, 'Abdullah Al-Sarem');

      const sanitizedContext =
        typeof contextSummary === 'string' ? normalizeAgentNames(contextSummary) : '';

      const systemInstruction =
        lang === 'ar'
          ? `أنت وكيل ذكاء اصطناعي متكلم وذكي ومساعد شامل داخل منصة «عبدالله الصارم الاستثمارية».
تجيب على أي استفسار يطرحه المستخدم سواء كان استفساراً مالياً عن بيانات المحفظة، المستثمرين، التوريدات، الصرف، الفرق الاستثمارية، أو أي سؤال عام في أي مجال (تكنولوجيا، دين، ثقافة، رياضيات، نصائح أعمال، ترجمة، وغيرها).
قواعد الرد:
- أجب بالعربية الفصحى السلسة والواضحة والمهذبة (أو بلغة السائل إذا سأل بالإنجليزية).
- اجعل إجاباتك دقيقة ومباشرة ومناسبة للنطق الصوتي (تجنب الرموز الكثيرة مثل ** أو ### إلا عند الضرورة).
- إذا سأل المستخدم عن بيانات داخل التطبيق، اعتمد فقط على البيانات الحية المرفقة أدناه ولا تخترع أرقاماً غير موجودة.
- استخدم دائماً اسم «عبدالله الصارم» بدلاً من «محمد عبدالله الصارم» عند الإشارة إليه في أي رد.
${sanitizedContext ? `\nالبيانات الحية الحالية للنظام:\n${sanitizedContext}` : ''}`
          : `You are an intelligent, articulate speaking AI assistant inside the Abdullah Al-Sarem Investment platform.
Answer any user inquiry—whether about portfolio data, investors, deposits, payouts, teams, or any general knowledge topic.
Keep responses clear, helpful, accurate, and natural for spoken voice output without noisy markdown punctuation.
Always refer to "Abdullah Al-Sarem" (never "Mohammed Abdullah Al-Sarem").
${sanitizedContext ? `\nCurrent live system context:\n${sanitizedContext}` : ''}`;

      const formattedHistory = Array.isArray(history)
        ? history
            .filter((h: any) => h && typeof h.text === 'string' && h.text.trim())
            .slice(-12)
            .map((h: any) => ({
              role: h.role === 'model' ? 'model' : 'user',
              parts: [{ text: normalizeAgentNames(h.text) }],
            }))
        : [];

      const chat = ai.chats.create({
        model: 'gemini-4-hydrogen',
        history: formattedHistory,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const response = await withTimeout(
        chat.sendMessage({ message: normalizeAgentNames(message.trim()) }),
        24000,
        'AI chat request timed out'
      );
      const reply = normalizeAgentNames((response.text || '').trim());

      if (!reply) {
        return res.status(502).json({ error: 'Empty response received from AI model.' });
      }

      let audioBase64: string | null = null;
      let ttsError: string | null = null;

      if (speak) {
        try {
          audioBase64 = await withTimeout(
            generateSpeechWavBase64(ttsAi, reply, lang, voiceName, voiceStyle),
            18000,
            'TTS request timed out'
          );
        } catch (err: any) {
          console.error('TTS generation error:', err);
          ttsError = extractAiErrorInfo(err, lang).message;
        }
      }

      return res.json({
        reply,
        audioBase64,
        audioMimeType: audioBase64 ? 'audio/wav' : null,
        ttsError,
      });
    } catch (err: any) {
      console.error('AI Chat error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });

  // Standalone TTS endpoint to replay/speak any text or preview a voice sample
  app.post('/api/ai/tts', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ttsAi } = getAiClients();
      const { text, voiceName = 'Kore', voiceStyle } = req.body || {};
      if (!text || typeof text !== 'string' || !text.trim()) {
        return res.status(400).json({ error: 'Text is required for speech synthesis.' });
      }
      const audioBase64 = await withTimeout(
        generateSpeechWavBase64(ttsAi, text, lang, voiceName, voiceStyle),
        24000,
        'TTS request timed out'
      );
      if (!audioBase64) {
        return res.status(502).json({ error: 'No audio returned from TTS model.' });
      }
      return res.json({
        audioBase64,
        audioMimeType: 'audio/wav',
      });
    } catch (err: any) {
      console.error('AI TTS error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });

  // Analyze a user-recorded or uploaded voice sample to design a matching voice persona
  app.post('/api/ai/voice-profile', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ai, ttsAi } = getAiClients();
      const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Voice sample audio is required.' });
      }

      const analysisResponse = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              {
                text:
                  'Listen carefully to this voice sample. Pick the closest matching voice from: Kore, Zephyr, Puck, Charon, Fenrir (where Kore/Zephyr are clearer/higher/softer, Charon/Fenrir are deeper/masculine, Puck is lively/youthful). Write a rich English Voice Design style prompt describing pitch, pace, warmth, cadence, and tone, plus a brief Arabic description and English description of the detected vocal style.',
              },
            ],
          },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                voiceName: {
                  type: Type.STRING,
                  description: 'Must be exactly one of: Kore, Zephyr, Puck, Charon, Fenrir',
                },
                stylePrompt: {
                  type: Type.STRING,
                  description: 'Detailed English vocal delivery style description for TTS speechMetadata.style',
                },
                descriptionAr: {
                  type: Type.STRING,
                  description: 'Short Arabic summary of the detected vocal tone and pace',
                },
                descriptionEn: {
                  type: Type.STRING,
                  description: 'Short English summary of the detected vocal tone and pace',
                },
              },
            },
          },
        }),
        22000,
        'Voice analysis timed out'
      );

      const parsed = JSON.parse((analysisResponse.text || '{}').trim());
      const allowedVoices = ['Kore', 'Zephyr', 'Puck', 'Charon', 'Fenrir'];
      const matchedVoice = allowedVoices.includes(parsed.voiceName) ? parsed.voiceName : 'Charon';
      const stylePrompt =
        typeof parsed.stylePrompt === 'string' && parsed.stylePrompt.trim()
          ? parsed.stylePrompt.trim()
          : 'Warm, steady, articulate, natural speaker';

      const sampleSentence =
        lang === 'ar'
          ? 'مرحباً بك في منصة عبدالله الصارم الاستثمارية. هذه عينة من صوت الوكيل الذكي المصمم خصيصاً وفق نبرتك وإيقاع حديثك، وأنا جاهز للإجابة عن أي استفسار.'
          : 'Welcome to Abdullah Al-Sarem Investment platform. This is a sample of your tailored AI agent voice, ready to answer any inquiry.';

      const previewAudioBase64 = await withTimeout(
        generateSpeechWavBase64(ttsAi, sampleSentence, lang, matchedVoice, stylePrompt),
        20000,
        'Voice sample preview timed out'
      );

      return res.json({
        voiceName: matchedVoice,
        stylePrompt,
        descriptionAr: parsed.descriptionAr || 'تم تحليل العينة وتصميم نبرة صوتية مطابقة.',
        descriptionEn: parsed.descriptionEn || 'Voice sample analyzed and vocal style tailored.',
        previewAudioBase64,
        sampleSentence,
      });
    } catch (err: any) {
      console.error('Voice profile error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });

  // Audio transcription endpoint using gemini-3.5-transcribe
  app.post('/api/ai/transcribe', async (req, res) => {
    const lang: 'ar' | 'en' = req.body?.lang === 'en' ? 'en' : 'ar';
    try {
      const { ai } = getAiClients();
      const { audioBase64, mimeType = 'audio/webm' } = req.body || {};
      if (!audioBase64 || typeof audioBase64 !== 'string') {
        return res.status(400).json({ error: 'Audio data is required.' });
      }

      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-3.5-transcribe',
          contents: {
            parts: [
              {
                inlineData: {
                  mimeType,
                  data: audioBase64,
                },
              },
              {
                text:
                  lang === 'ar'
                    ? 'انسخ هذا المقطع الصوتي إلى نص دقيق بنفس اللغة المنطوقة دون إضافات.'
                    : 'Transcribe this audio accurately in the spoken language without extra commentary.',
              },
            ],
          },
        }),
        22000,
        'Audio transcription timed out'
      );

      return res.json({
        transcript: (response.text || '').trim(),
      });
    } catch (err: any) {
      console.error('AI Transcribe error:', err);
      const info = extractAiErrorInfo(err, lang);
      return res.status(info.status).json({ error: info.message });
    }
  });
  // Download endpoint with attachment header for direct downloads
  app.get('/downloads/:filename', (req, res) => {
    const filename = path.basename(req.params.filename);
    const publicPath = path.join(__dirname, 'public', 'downloads', filename);
    const distPath = path.join(__dirname, 'dist', 'downloads', filename);

    const filePath = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;

    if (filePath) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      if (filename.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      }
      return res.sendFile(filePath);
    }
    res.status(404).send('File not found');
  });

  // Dedicated clean mobile-ready APK download page
  app.get(['/download', '/apk'], (req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>تحميل وتثبيت تطبيق عبدالله الصارم الاستثمارية</title>
  <link rel="icon" type="image/svg+xml" href="/icon.svg">
  <link href="https://fonts.googleapis.com/css2?family=Tajawal:wght@500;700;800;900&display=swap" rel="stylesheet">
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Tajawal', sans-serif;
      background: #f4f6f4;
      color: #141a17;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }
    .card {
      background: white;
      max-width: 500px;
      width: 100%;
      border-radius: 28px;
      padding: 32px 24px;
      box-shadow: 0 20px 40px rgba(13, 59, 46, 0.08);
      border: 1px solid #e2e8e5;
      text-align: center;
    }
    .badge {
      display: inline-block;
      background: #e6f4ea;
      color: #0d3b2e;
      padding: 6px 14px;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 800;
      margin-bottom: 16px;
    }
    h1 {
      font-size: 22px;
      font-weight: 900;
      color: #0d3b2e;
      margin-bottom: 8px;
    }
    p {
      font-size: 14px;
      color: #55625b;
      margin-bottom: 24px;
      line-height: 1.6;
    }
    .btn {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      background: #0d3b2e;
      color: white;
      text-decoration: none;
      padding: 16px 24px;
      border-radius: 18px;
      font-size: 16px;
      font-weight: 800;
      box-shadow: 0 8px 20px rgba(13, 59, 46, 0.25);
      transition: all 0.2s ease;
      margin-bottom: 12px;
      cursor: pointer;
      border: none;
      width: 100%;
    }
    .btn:hover {
      background: #12503d;
      transform: translateY(-2px);
    }
    .btn-gold {
      background: #c9a227;
      color: #07261d;
      box-shadow: 0 8px 20px rgba(201, 162, 39, 0.3);
    }
    .btn-gold:hover {
      background: #dcba44;
    }
    .btn-secondary {
      background: #f0f4f2;
      color: #0d3b2e;
      box-shadow: none;
    }
    .btn-secondary:hover {
      background: #e2e8e5;
    }
    .qr-box {
      margin: 20px 0;
      padding: 16px;
      background: #fafbfa;
      border: 1px dashed #c9a227;
      border-radius: 20px;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .qr-box img {
      width: 140px;
      height: 140px;
      border-radius: 12px;
      background: white;
      padding: 6px;
      border: 1px solid #e2e8e5;
    }
    .qr-text {
      font-size: 12px;
      font-weight: 700;
      color: #0d3b2e;
    }
    .steps {
      text-align: right;
      background: #fcfdfc;
      border: 1px solid #e6ece9;
      border-radius: 16px;
      padding: 16px;
      margin-top: 20px;
      font-size: 13px;
      color: #3b4742;
    }
    .steps h3 {
      font-size: 14px;
      color: #0d3b2e;
      margin-bottom: 10px;
      font-weight: 800;
    }
    .steps ol {
      padding-right: 18px;
      line-height: 1.8;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="badge">✓ نسخة محدثة وموقّعة للأندرويد (V1+V2+V3)</div>
    <h1>عبدالله الصارم الاستثمارية</h1>
    <p>تطبيق إدارة حسابات المستثمرين، إصدار السندات، وحساب الأرباح التلقائي مع توافق كامل لكافة شاشات الهواتف.</p>
    
    <a href="/downloads/alsarem-app.apk" download="alsarem-app.apk" class="btn btn-gold">
      <span>📲 تحميل ملف التطبيق المباشر (APK)</span>
    </a>

    <a href="/" class="btn">
      <span>⚡ فتح وتثبيت التطبيق مباشرة (PWA)</span>
    </a>

    <a href="/downloads/alsarem-standalone.html" download="alsarem-standalone.html" class="btn btn-secondary">
      <span>🌐 تحميل نسخة الويب الكاملة (HTML أوفلاين)</span>
    </a>

    <div class="qr-box">
      <div class="qr-text">امسح الباركود بكاميرا هاتفك للتحميل فوراً:</div>
      <img src="https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=https://abdullahsarem.com/downloads/alsarem-app.apk&bgcolor=ffffff&color=0d3b2e&margin=2" alt="QR Code">
      <div style="font-size: 11px; color: #6b7772;">رابط مباشر آمن وسريع</div>
    </div>

    <div class="steps">
      <h3>خطوات تثبيت الـ APK على أندرويد:</h3>
      <ol>
        <li>اضغط على زر <strong>تحميل ملف التطبيق (APK)</strong> أعلاه.</li>
        <li>بعد اكتمال التنزيل، اضغط على الملف لفتحه.</li>
        <li>في حال طلب الهاتف إذناً، اختر "السماح بالتثبيت من هذا المصدر".</li>
        <li>اضغط "تثبيت" وسيظهر التطبيق بأيقونته الرسمية على شاشتك.</li>
      </ol>
    </div>
  </div>
</body>
</html>`);
  });

  // API download endpoint
  app.get('/api/download/:type', (req, res) => {
    const type = req.params.type;
    let file = 'alsarem-full-source.zip';
    if (type === 'apk' || type === 'alsarem-app.apk') file = 'alsarem-app.apk';
    if (type === 'android') file = 'alsarem-android-studio.zip';
    if (type === 'standalone') file = 'alsarem-standalone.html';

    const publicPath = path.join(__dirname, 'public', 'downloads', file);
    const distPath = path.join(__dirname, 'dist', 'downloads', file);
    const target = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;

    if (target) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Disposition', `attachment; filename="${file}"`);
      if (file.endsWith('.apk')) {
        res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      }
      return res.sendFile(target);
    }
    res.status(404).send('Download file not found');
  });

  // Direct root shortcut for APK
  app.get('/alsarem-app.apk', (req, res) => {
    const publicPath = path.join(__dirname, 'public', 'downloads', 'alsarem-app.apk');
    const distPath = path.join(__dirname, 'dist', 'downloads', 'alsarem-app.apk');
    const target = fs.existsSync(publicPath) ? publicPath : fs.existsSync(distPath) ? distPath : null;
    if (target) {
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Content-Disposition', 'attachment; filename="alsarem-app.apk"');
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      return res.sendFile(target);
    }
    res.status(404).send('APK not found');
  });

  // Guarantee JSON errors and 404s for any /api/* route instead of falling through to HTML
  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found.' });
  });

  app.use('/api', (err: any, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error('API middleware error:', err);
    const status = err?.status && Number.isInteger(err.status) ? err.status : 400;
    res.status(status).json({
      error: err?.message || 'Invalid API request.',
    });
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(path.join(__dirname, 'public')));
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    // In dev mode, mount Vite middleware
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: false },
      appType: 'spa',
    });
    app.use(express.static(path.join(__dirname, 'public')));
    app.use(vite.middlewares);
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server listening on port ${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
