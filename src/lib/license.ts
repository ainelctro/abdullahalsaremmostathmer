import { ActivationRequest, Language, LicenseInfo, LicensePlan } from '../types';

export const MANAGER_EMAIL = 'malek.arr2006@gmail.com';
export const TRIAL_DAYS = 14;

const DEVICE_ID_KEY = 'alsarem.device.id.v1';
const LICENSE_CACHE_KEY = 'alsarem.license.v1';

export function getOrCreateDeviceId(): string {
  if (typeof window === 'undefined') return 'ALS-SERVER-0001';
  try {
    const existing = localStorage.getItem(DEVICE_ID_KEY);
    if (existing && /^ALS-[A-Z0-9]{4,12}(-[A-Z0-9]{4,12})?$/.test(existing)) {
      return existing;
    }
    const bytes = new Uint8Array(4);
    if (window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < bytes.length; i++) {
        bytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const hex = Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
      .join('');
    const newId = `ALS-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
    localStorage.setItem(DEVICE_ID_KEY, newId);
    return newId;
  } catch {
    return 'ALS-LOCAL-0001';
  }
}

function addDaysIso(isoDate: string, days: number): string {
  const d = new Date(isoDate);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString();
}

function evaluateCachedLicense(lic: LicenseInfo): LicenseInfo {
  const nowMs = Date.now();
  const lastMs = lic.lastCheckedAt ? new Date(lic.lastCheckedAt).getTime() : 0;
  // Guard against manual system clock rollback
  const effectiveNowMs = Math.max(nowMs, lastMs);

  if (lic.status === 'activated') {
    if (lic.licenseExpiresAt) {
      const expMs = new Date(lic.licenseExpiresAt).getTime();
      if (expMs <= effectiveNowMs) {
        return {
          ...lic,
          status: 'expired',
          daysRemaining: 0,
          lastCheckedAt: new Date(effectiveNowMs).toISOString(),
        };
      }
      return {
        ...lic,
        daysRemaining: Math.ceil((expMs - effectiveNowMs) / (1000 * 60 * 60 * 24)),
        lastCheckedAt: new Date(effectiveNowMs).toISOString(),
      };
    }
    return {
      ...lic,
      daysRemaining: 36500,
      lastCheckedAt: new Date(effectiveNowMs).toISOString(),
    };
  }

  const trialExpMs = new Date(lic.trialExpiresAt).getTime();
  if (trialExpMs <= effectiveNowMs) {
    return {
      ...lic,
      status: 'expired',
      daysRemaining: 0,
      lastCheckedAt: new Date(effectiveNowMs).toISOString(),
    };
  }

  return {
    ...lic,
    status: 'trial',
    daysRemaining: Math.ceil((trialExpMs - effectiveNowMs) / (1000 * 60 * 60 * 24)),
    lastCheckedAt: new Date(effectiveNowMs).toISOString(),
  };
}

export function getLocalLicenseSnapshot(): LicenseInfo {
  const deviceId = getOrCreateDeviceId();
  const nowIso = new Date().toISOString();
  const fallback: LicenseInfo = {
    deviceId,
    status: 'trial',
    plan: 'trial',
    trialDaysTotal: TRIAL_DAYS,
    trialStartedAt: nowIso,
    trialExpiresAt: addDaysIso(nowIso, TRIAL_DAYS),
    daysRemaining: TRIAL_DAYS,
    activatedAt: null,
    licenseExpiresAt: null,
    activationCode: null,
    payerName: null,
    paymentRef: null,
    lastCheckedAt: nowIso,
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = localStorage.getItem(LICENSE_CACHE_KEY);
    if (!raw) {
      localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw) as LicenseInfo;
    const evaluated = evaluateCachedLicense({
      ...fallback,
      ...parsed,
      deviceId,
    });
    localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify(evaluated));
    return evaluated;
  } catch {
    return fallback;
  }
}

export function saveLocalLicenseSnapshot(lic: LicenseInfo): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LICENSE_CACHE_KEY, JSON.stringify(lic));
  } catch {
    // ignore storage errors
  }
}

export async function syncLicenseStatus(): Promise<LicenseInfo> {
  const local = getLocalLicenseSnapshot();
  try {
    const res = await fetch(`/api/license/status?deviceId=${encodeURIComponent(local.deviceId)}`);
    if (!res.ok) return local;
    const data = await res.json();
    if (data?.license) {
      const serverLic = data.license as LicenseInfo;
      saveLocalLicenseSnapshot(serverLic);
      return serverLic;
    }
  } catch {
    // Offline fallback: evaluate local snapshot
  }
  return local;
}

export async function submitActivationRequest(params: {
  deviceId: string;
  companyName: string;
  payerName: string;
  paymentRef: string;
  contactEmail?: string;
  notes?: string;
}): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await fetch('/api/license/request', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data?.error || 'تعذر تسجيل طلب التفعيل.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'تعذر الاتصال بالخادم. يمكنك إرسال الطلب عبر البريد مباشرة.' };
  }
}

export async function activateLicenseKey(params: {
  deviceId: string;
  activationKey: string;
  payerName?: string;
  paymentRef?: string;
}): Promise<{ ok: boolean; license?: LicenseInfo; error?: string }> {
  try {
    const res = await fetch('/api/license/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok || !data?.license) {
      return { ok: false, error: data?.error || 'رمز التفعيل غير صالح.' };
    }
    const license = data.license as LicenseInfo;
    saveLocalLicenseSnapshot(license);
    return { ok: true, license };
  } catch {
    return {
      ok: false,
      error: 'يتطلب التحقق من رمز التفعيل الاتصال بالخادم. تأكد من اتصالك بالإنترنت ثم أعد المحاولة.',
    };
  }
}

export function buildActivationEmailContent(params: {
  deviceId: string;
  companyName: string;
  payerName?: string;
  paymentRef?: string;
  notes?: string;
  lang?: Language;
}) {
  const isAr = (params.lang || 'ar') === 'ar';
  const subject = isAr
    ? `طلب تفعيل تطبيق الصارم الاستثمارية - ${params.deviceId}`
    : `Activation Request - Alsarem Investment App - ${params.deviceId}`;

  const body = isAr
    ? [
        'السلام عليكم ورحمة الله وبركاته،',
        'أرجو تزويدي برمز تفعيل التطبيق بعد تسديد الرسوم المقررة.',
        '',
        `• معرف الجهاز (Device ID): ${params.deviceId}`,
        `• اسم المنشأة: ${params.companyName}`,
        `• اسم المودِع / العميل: ${params.payerName || '—'}`,
        `• رقم مرجع التحويل / السداد: ${params.paymentRef || '—'}`,
        params.notes ? `• ملاحظات: ${params.notes}` : '',
        '',
        'شكراً لكم.',
      ]
        .filter(Boolean)
        .join('\n')
    : [
        'Hello,',
        'Please provide an activation key for the application after fee payment.',
        '',
        `- Device ID: ${params.deviceId}`,
        `- Organization: ${params.companyName}`,
        `- Payer Name: ${params.payerName || '-'}`,
        `- Payment Reference: ${params.paymentRef || '-'}`,
        params.notes ? `- Notes: ${params.notes}` : '',
        '',
        'Thank you.',
      ]
        .filter(Boolean)
        .join('\n');

  const mailtoUrl = `mailto:${MANAGER_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailtoUrl };
}

// ==================== MANAGER PORTAL API HELPERS ====================

export async function getManagerAuthStatus(): Promise<{ configured: boolean; usingEnvPasscode: boolean }> {
  const res = await fetch('/api/license/manager/auth-status');
  if (!res.ok) throw new Error('Failed to check manager auth status');
  return res.json();
}

export async function bootstrapManagerPasscode(passcode: string): Promise<{ ok: boolean; token?: string; error?: string }> {
  const res = await fetch('/api/license/manager/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data?.error || 'تعذر حفظ كلمة المرور.' };
  return { ok: true, token: data.token };
}

export async function loginManagerPortal(passcode: string): Promise<{ ok: boolean; token?: string; error?: string }> {
  const res = await fetch('/api/license/manager/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data?.error || 'فشل تسجيل الدخول.' };
  return { ok: true, token: data.token };
}

export async function fetchManagerOverview(token: string): Promise<{
  requests: ActivationRequest[];
  devices: LicenseInfo[];
  issuedKeysCount: number;
}> {
  const res = await fetch('/api/license/manager/overview', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data?.error || 'Unauthorized');
  }
  return res.json();
}

export async function issueActivationKey(
  token: string,
  params: {
    targetDeviceId: string;
    plan: Exclude<LicensePlan, 'trial'>;
    payerName?: string;
    paymentRef?: string;
    activateImmediately?: boolean;
  }
): Promise<{
  ok: boolean;
  activationCode?: string;
  license?: LicenseInfo | null;
  error?: string;
}> {
  const res = await fetch('/api/license/manager/issue', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(params),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data?.error || 'تعذر إصدار رمز التفعيل.' };
  if (data.license) {
    saveLocalLicenseSnapshot(data.license as LicenseInfo);
  }
  return {
    ok: true,
    activationCode: data.activationCode,
    license: data.license || null,
  };
}

export async function managerSetDeviceTrial(
  token: string,
  targetDeviceId: string,
  action: 'reset' | 'expire'
): Promise<{ ok: boolean; license?: LicenseInfo; error?: string }> {
  const res = await fetch('/api/license/manager/set-trial', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ targetDeviceId, action }),
  });
  const data = await res.json();
  if (!res.ok) return { ok: false, error: data?.error || 'تعذر تحديث الفترة التجريبية.' };
  if (data.license) {
    saveLocalLicenseSnapshot(data.license as LicenseInfo);
  }
  return { ok: true, license: data.license };
}
