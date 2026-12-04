import React, { useState, useEffect } from 'react';
import {
  Lock,
  KeyRound,
  Mail,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
  CheckCircle2,
  Send,
  Clock,
  X,
  UserCog,
  RefreshCw,
  LogOut,
  FileCheck2,
} from 'lucide-react';
import { ActivationRequest, Language, LicenseInfo, LicensePlan } from '../types';
import {
  MANAGER_EMAIL,
  activateLicenseKey,
  bootstrapManagerPasscode,
  buildActivationEmailContent,
  fetchManagerOverview,
  getManagerAuthStatus,
  issueActivationKey,
  loginManagerPortal,
  managerSetDeviceTrial,
  submitActivationRequest,
} from '../lib/license';

interface TrialActivationModalProps {
  isOpen: boolean;
  canDismiss: boolean;
  onClose?: () => void;
  lang: Language;
  license: LicenseInfo;
  companyAr: string;
  companyEn: string;
  logoSrc: string;
  onLicenseUpdated: (next: LicenseInfo) => void;
}

export const TrialActivationModal: React.FC<TrialActivationModalProps> = ({
  isOpen,
  canDismiss,
  onClose,
  lang,
  license,
  companyAr,
  companyEn,
  logoSrc,
  onLicenseUpdated,
}) => {
  const isAr = lang === 'ar';
  const [activeTab, setActiveTab] = useState<'activate' | 'manager'>('activate');

  // Activation form states
  const [payerName, setPayerName] = useState(license.payerName || '');
  const [paymentRef, setPaymentRef] = useState(license.paymentRef || '');
  const [notes, setNotes] = useState('');
  const [activationKey, setActivationKey] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'error' | 'success' | 'info'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Manager portal states (token kept strictly in React memory)
  const [managerToken, setManagerToken] = useState<string | null>(null);
  const [managerAuthConfigured, setManagerAuthConfigured] = useState<boolean>(true);
  const [managerPasscode, setManagerPasscode] = useState('');
  const [managerConfirmPasscode, setManagerConfirmPasscode] = useState('');
  const [managerError, setManagerError] = useState('');
  const [isManagerLoading, setIsManagerLoading] = useState(false);
  const [managerRequests, setManagerRequests] = useState<ActivationRequest[]>([]);
  const [managerDevices, setManagerDevices] = useState<LicenseInfo[]>([]);
  const [targetDeviceId, setTargetDeviceId] = useState(license.deviceId);
  const [issuePlan, setIssuePlan] = useState<Exclude<LicensePlan, 'trial'>>('lifetime');
  const [issuePayerName, setIssuePayerName] = useState('');
  const [issuePaymentRef, setIssuePaymentRef] = useState('');
  const [activateImmediately, setActivateImmediately] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  useEffect(() => {
    setTargetDeviceId(license.deviceId);
  }, [license.deviceId]);

  useEffect(() => {
    if (isOpen && activeTab === 'manager' && !managerToken) {
      getManagerAuthStatus()
        .then((res) => setManagerAuthConfigured(res.configured))
        .catch(() => {});
    }
  }, [isOpen, activeTab, managerToken]);

  if (!isOpen) return null;

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2200);
  };

  const { body: emailBody, mailtoUrl } = buildActivationEmailContent({
    deviceId: license.deviceId,
    companyName: isAr ? companyAr : companyEn,
    payerName,
    paymentRef,
    notes,
    lang,
  });

  const handleRequestAndEmail = async () => {
    setFeedback(null);
    if (!payerName.trim()) {
      setFeedback({
        type: 'error',
        text: isAr
          ? 'يرجى كتابة اسم المودِع أو العميل قبل إرسال طلب التفعيل.'
          : 'Please enter the payer or client name before sending the request.',
      });
      return;
    }

    setIsSubmittingRequest(true);
    const result = await submitActivationRequest({
      deviceId: license.deviceId,
      companyName: isAr ? companyAr : companyEn,
      payerName: payerName.trim(),
      paymentRef: paymentRef.trim(),
      notes: notes.trim(),
    });
    setIsSubmittingRequest(false);

    if (result.ok) {
      setFeedback({
        type: 'info',
        text: isAr
          ? `تم تسجيل طلبك وحفظه. سيتم فتح تطبيق البريد لمراسلة مدير التطبيق (${MANAGER_EMAIL})، أو يمكنك نسخ نص الرسالة أدناه وإرساله يدوياً.`
          : `Request recorded. Your email client will open to contact ${MANAGER_EMAIL}, or you can copy the message below.`,
      });
      const link = document.createElement('a');
      link.href = mailtoUrl;
      link.click();
    } else {
      setFeedback({
        type: 'info',
        text: result.error || (isAr ? 'يمكنك نسخ نص الرسالة وإرساله إلى مدير التطبيق.' : 'Copy the message and email the manager.'),
      });
    }
  };

  const handleActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!activationKey.trim()) {
      setFeedback({
        type: 'error',
        text: isAr ? 'يرجى إدخال رمز التفعيل المستلم من مدير التطبيق.' : 'Please enter the activation key.',
      });
      return;
    }

    setIsActivating(true);
    const res = await activateLicenseKey({
      deviceId: license.deviceId,
      activationKey: activationKey.trim(),
      payerName: payerName.trim() || undefined,
      paymentRef: paymentRef.trim() || undefined,
    });
    setIsActivating(false);

    if (res.ok && res.license) {
      onLicenseUpdated(res.license);
      setActivationKey('');
      setFeedback({
        type: 'success',
        text: isAr
          ? 'تم تفعيل النسخة الكاملة بنجاح! شكراً لثقتكم.'
          : 'Application activated successfully! Thank you.',
      });
    } else {
      setFeedback({
        type: 'error',
        text: res.error || (isAr ? 'فشل التحقق من رمز التفعيل.' : 'Activation failed.'),
      });
    }
  };

  const loadManagerOverview = async (token: string) => {
    try {
      const data = await fetchManagerOverview(token);
      setManagerRequests(data.requests || []);
      setManagerDevices(data.devices || []);
    } catch (err: any) {
      setManagerToken(null);
      setManagerError(err?.message || 'انتهت جلسة المدير.');
    }
  };

  const handleManagerBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setManagerError('');
    if (managerPasscode.length < 6) {
      setManagerError('يجب أن تكون كلمة المرور 6 أحرف أو أرقام على الأقل.');
      return;
    }
    if (managerPasscode !== managerConfirmPasscode) {
      setManagerError('كلمتا المرور غير متطابقتين.');
      return;
    }
    setIsManagerLoading(true);
    const res = await bootstrapManagerPasscode(managerPasscode);
    setIsManagerLoading(false);
    if (res.ok && res.token) {
      setManagerToken(res.token);
      setManagerAuthConfigured(true);
      setManagerPasscode('');
      setManagerConfirmPasscode('');
      await loadManagerOverview(res.token);
    } else {
      setManagerError(res.error || 'تعذر تعيين كلمة المرور.');
    }
  };

  const handleManagerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setManagerError('');
    setIsManagerLoading(true);
    const res = await loginManagerPortal(managerPasscode);
    setIsManagerLoading(false);
    if (res.ok && res.token) {
      setManagerToken(res.token);
      setManagerPasscode('');
      await loadManagerOverview(res.token);
    } else {
      setManagerError(res.error || 'كلمة المرور غير صحيحة.');
    }
  };

  const handleIssueKey = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!managerToken) return;
    setManagerError('');
    setGeneratedCode(null);
    setIsManagerLoading(true);
    const res = await issueActivationKey(managerToken, {
      targetDeviceId: targetDeviceId.trim().toUpperCase(),
      plan: issuePlan,
      payerName: issuePayerName.trim(),
      paymentRef: issuePaymentRef.trim(),
      activateImmediately,
    });
    setIsManagerLoading(false);
    if (res.ok && res.activationCode) {
      setGeneratedCode(res.activationCode);
      if (res.license && res.license.deviceId === license.deviceId) {
        onLicenseUpdated(res.license);
      }
      await loadManagerOverview(managerToken);
    } else {
      setManagerError(res.error || 'تعذر إصدار المفتاح.');
    }
  };

  const handleTrialSimulation = async (action: 'reset' | 'expire') => {
    if (!managerToken) return;
    setManagerError('');
    setIsManagerLoading(true);
    const res = await managerSetDeviceTrial(managerToken, license.deviceId, action);
    setIsManagerLoading(false);
    if (res.ok && res.license) {
      onLicenseUpdated(res.license);
      await loadManagerOverview(managerToken);
    } else {
      setManagerError(res.error || 'تعذر تعديل حالة التجربة.');
    }
  };

  const isExpired = license.status === 'expired';
  const isActivated = license.status === 'activated';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md overflow-y-auto"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      <div className="relative w-full max-w-2xl my-auto bg-white border border-[#e2e7e4] rounded-3xl shadow-2xl overflow-hidden text-[#141a17]">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white px-5 py-4 sm:px-6 sm:py-5 border-b border-[#c9a227]/40 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-white/10 border border-[#c9a227]/50 p-1.5 flex items-center justify-center shrink-0">
              <img src={logoSrc} alt={companyAr} className="w-full h-full object-contain" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-black text-white truncate">
                {isExpired
                  ? isAr
                    ? 'انتهت الفترة التجريبية — التفعيل مطلوب'
                    : 'Trial Period Ended — Activation Required'
                  : isActivated
                  ? isAr
                    ? 'تفاصيل الترخيص المفعّل'
                    : 'Active License Details'
                  : isAr
                  ? 'تفعيل النسخة الكاملة بعد الفترة التجريبية'
                  : 'Full Version Activation'}
              </h2>
              <p className="text-xs text-emerald-100/80 truncate mt-0.5">
                {isAr ? companyAr : companyEn} ·{' '}
                <span className="font-mono text-[#c9a227]" dir="ltr">
                  {MANAGER_EMAIL}
                </span>
              </p>
            </div>
          </div>

          {canDismiss && onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition shrink-0 cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Tab Switcher */}
        <div className="px-5 pt-4 sm:px-6">
          <div className="flex items-center gap-1 p-1 bg-gray-100 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('activate')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'activate'
                  ? 'bg-white text-[#0d3b2e] shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <KeyRound className="w-3.5 h-3.5 text-[#c9a227]" />
              <span>{isAr ? 'تفعيل النسخة والتواصل' : 'Activation & Contact'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('manager')}
              className={`flex-1 py-2 px-3 rounded-lg text-xs font-extrabold transition flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                activeTab === 'manager'
                  ? 'bg-white text-[#0d3b2e] shadow-xs'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <UserCog className="w-3.5 h-3.5 text-[#0d3b2e]" />
              <span>{isAr ? 'بوابة مدير التطبيق' : 'App Manager Portal'}</span>
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[78dvh] overflow-y-auto">
          {activeTab === 'activate' && (
            <>
              {/* Status Summary Box */}
              <div
                className={`p-4 rounded-2xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isActivated
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                    : isExpired
                    ? 'bg-red-50 border-red-200 text-red-950'
                    : 'bg-amber-50/70 border-amber-200 text-amber-950'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                      isActivated
                        ? 'bg-emerald-100 text-emerald-700'
                        : isExpired
                        ? 'bg-red-100 text-red-700'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {isActivated ? (
                      <ShieldCheck className="w-5 h-5" />
                    ) : isExpired ? (
                      <Lock className="w-5 h-5" />
                    ) : (
                      <Clock className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <div className="text-sm font-black">
                      {isActivated
                        ? isAr
                          ? 'التطبيق مفعّل بالكامل'
                          : 'Application Fully Activated'
                        : isExpired
                        ? isAr
                          ? 'انتهت الفترة التجريبية (14 يوم)'
                          : '14-Day Trial Period Expired'
                        : isAr
                        ? `الفترة التجريبية نشطة · متبقي ${license.daysRemaining} يوم`
                        : `Trial Active · ${license.daysRemaining} days left`}
                    </div>
                    <p className="text-xs opacity-80 mt-0.5 leading-relaxed">
                      {isActivated
                        ? isAr
                          ? `الخطة: ${license.plan === 'lifetime' ? 'دائمة مدى الحياة' : license.plan === 'annual' ? 'سنوية' : 'شهرية'} · رمز الترخيص: ${license.activationCode || 'معتمد'}`
                          : `Plan: ${license.plan} · Key: ${license.activationCode || 'Verified'}`
                        : isAr
                        ? 'يتطلب استمرار العمل بعد انتهاء الفترة التجريبية تسديد الرسوم والتواصل مع مدير التطبيق لتفعيل نسختك.'
                        : 'To continue using the app after the trial, pay the fees and contact the app manager for activation.'}
                    </p>
                  </div>
                </div>

                {/* Device ID */}
                <div className="bg-white/90 border border-gray-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2 shrink-0">
                  <div>
                    <div className="text-[10px] font-bold text-gray-500">
                      {isAr ? 'معرف الجهاز' : 'Device ID'}
                    </div>
                    <div className="font-mono text-xs font-black text-[#0d3b2e] tabular-nums" dir="ltr">
                      {license.deviceId}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyText(license.deviceId, 'device_id')}
                    className="p-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition cursor-pointer"
                    title={isAr ? 'نسخ معرف الجهاز' : 'Copy Device ID'}
                  >
                    {copiedKey === 'device_id' ? (
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* Feedback message */}
              {feedback && (
                <div
                  className={`p-3.5 rounded-xl border text-xs font-bold flex items-start gap-2.5 ${
                    feedback.type === 'error'
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : feedback.type === 'success'
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-blue-50 border-blue-200 text-blue-900'
                  }`}
                >
                  {feedback.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  )}
                  <span className="leading-relaxed">{feedback.text}</span>
                </div>
              )}

              {!isActivated && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Step 1: Payment & Contact Manager */}
                  <div className="p-4 rounded-2xl border border-[#e2e7e4] bg-[#fafbfa] space-y-3">
                    <div className="flex items-center gap-2 text-sm font-black text-[#0d3b2e]">
                      <Mail className="w-4 h-4 text-[#c9a227]" />
                      <span>
                        {isAr ? '1. تسديد الرسوم ومراسلة المدير' : '1. Fee Payment & Contact'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-white border border-gray-200 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold text-gray-500">
                          {isAr ? 'بريد مدير التطبيق' : 'Manager Email'}
                        </div>
                        <div className="font-mono text-xs font-black text-[#0d3b2e] truncate" dir="ltr">
                          {MANAGER_EMAIL}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyText(MANAGER_EMAIL, 'mgr_email')}
                        className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                      >
                        {copiedKey === 'mgr_email' ? (
                          <Check className="w-3 h-3 text-emerald-600" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{isAr ? 'نسخ' : 'Copy'}</span>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'اسم المودِع / العميل *' : 'Payer / Client Name *'}
                        </label>
                        <input
                          type="text"
                          value={payerName}
                          onChange={(e) => setPayerName(e.target.value)}
                          placeholder={isAr ? 'مثال: عبدالله الصارم' : 'e.g. Abdullah Alsarem'}
                          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'رقم مرجع الحوالة / السداد' : 'Payment / Transfer Reference'}
                        </label>
                        <input
                          type="text"
                          value={paymentRef}
                          onChange={(e) => setPaymentRef(e.target.value)}
                          placeholder={isAr ? 'رقم الحوالة أو الإيصال' : 'Transfer / Receipt No.'}
                          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'ملاحظات إضافية (اختياري)' : 'Notes (Optional)'}
                        </label>
                        <input
                          type="text"
                          value={notes}
                          onChange={(e) => setNotes(e.target.value)}
                          placeholder={isAr ? 'باقة سنوية / دائمة...' : 'Annual / Lifetime plan...'}
                          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleRequestAndEmail}
                        disabled={isSubmittingRequest}
                        className="w-full py-2.5 px-3 rounded-xl text-xs font-black bg-[#0d3b2e] hover:bg-[#12503d] text-white transition flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        <Send className="w-3.5 h-3.5 text-[#c9a227]" />
                        <span>
                          {isAr
                            ? 'إرسال طلب التفعيل لمدير التطبيق'
                            : 'Send Activation Request'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => copyText(emailBody, 'req_body')}
                        className="w-full py-2 px-3 rounded-xl text-xs font-bold bg-white hover:bg-gray-100 text-gray-700 border border-gray-200 transition flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        {copiedKey === 'req_body' ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-emerald-700">
                              {isAr ? 'تم نسخ نص الرسالة!' : 'Message Copied!'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-gray-500" />
                            <span>{isAr ? 'نسخ رسالة الطلب جاهزة' : 'Copy Request Message'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Step 2: Enter Activation Code */}
                  <form
                    onSubmit={handleActivate}
                    className="p-4 rounded-2xl border border-[#e2e7e4] bg-white flex flex-col justify-between space-y-4"
                  >
                    <div className="space-y-3">
                      <div className="flex items-center gap-2 text-sm font-black text-[#0d3b2e]">
                        <KeyRound className="w-4 h-4 text-[#c9a227]" />
                        <span>{isAr ? '2. إدخال رمز التفعيل' : '2. Enter Activation Key'}</span>
                      </div>

                      <p className="text-xs text-gray-600 leading-relaxed">
                        {isAr
                          ? `بعد تأكيد سداد الرسوم عبر البريد (${MANAGER_EMAIL})، أدخل رمز التفعيل المرسل إليك لتفعيل النظام فوراً.`
                          : `After fee payment is confirmed via ${MANAGER_EMAIL}, enter the activation key sent to you.`}
                      </p>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1.5">
                          {isAr ? 'رمز التفعيل (Activation Key)' : 'Activation Key'}
                        </label>
                        <input
                          type="text"
                          value={activationKey}
                          onChange={(e) => setActivationKey(e.target.value.toUpperCase())}
                          placeholder="ALS-PRO-XXXXXX-XXXXXX"
                          dir="ltr"
                          className="w-full px-3.5 py-2.5 text-sm font-mono font-bold text-center tracking-wider border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:ring-2 focus:ring-[#0d3b2e]/15 focus:outline-hidden uppercase"
                        />
                      </div>
                    </div>

                    <div className="space-y-2 pt-2">
                      <button
                        type="submit"
                        disabled={isActivating}
                        className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-black bg-[#c9a227] hover:bg-[#dcb84a] text-[#07261d] transition flex items-center justify-center gap-2 shadow-xs cursor-pointer disabled:opacity-60"
                      >
                        <FileCheck2 className="w-4 h-4" />
                        <span>
                          {isActivating
                            ? isAr
                              ? 'جاري التحقق والتفعيل...'
                              : 'Verifying...'
                            : isAr
                            ? 'تفعيل التطبيق الآن'
                            : 'Activate Application Now'}
                        </span>
                      </button>

                      {canDismiss && onClose && (
                        <button
                          type="button"
                          onClick={onClose}
                          className="w-full py-2 px-3 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition cursor-pointer"
                        >
                          {isAr ? 'متابعة الفترة التجريبية مؤقتاً' : 'Continue Trial'}
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              )}

              {isActivated && (
                <div className="p-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <div className="text-gray-500 font-bold">{isAr ? 'تاريخ التفعيل' : 'Activated At'}</div>
                    <div className="font-mono font-bold text-[#0d3b2e] mt-0.5">
                      {license.activatedAt ? license.activatedAt.slice(0, 10) : '—'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 font-bold">{isAr ? 'صلاحية الترخيص' : 'License Validity'}</div>
                    <div className="font-bold text-[#0d3b2e] mt-0.5">
                      {license.licenseExpiresAt
                        ? `${license.licenseExpiresAt.slice(0, 10)} (${license.daysRemaining} يوم)`
                        : isAr
                        ? 'ترخيص دائم (مدى الحياة)'
                        : 'Lifetime License'}
                    </div>
                  </div>
                  <div>
                    <div className="text-gray-500 font-bold">{isAr ? 'المستفيد / المودِع' : 'Licensed To'}</div>
                    <div className="font-bold text-gray-900 mt-0.5">{license.payerName || companyAr}</div>
                  </div>
                  <div>
                    <div className="text-gray-500 font-bold">{isAr ? 'مرجع السداد' : 'Payment Ref'}</div>
                    <div className="font-mono font-bold text-gray-900 mt-0.5">{license.paymentRef || '—'}</div>
                  </div>
                </div>
              )}
            </>
          )}

          {/* Manager Key-Issuance Portal */}
          {activeTab === 'manager' && (
            <div className="space-y-4">
              {managerError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{managerError}</span>
                </div>
              )}

              {!managerToken ? (
                !managerAuthConfigured ? (
                  <form
                    onSubmit={handleManagerBootstrap}
                    className="p-5 rounded-2xl border border-[#e2e7e4] bg-[#fafbfa] space-y-3.5 max-w-md mx-auto"
                  >
                    <div className="text-center space-y-1">
                      <h3 className="text-sm font-black text-[#0d3b2e]">
                        {isAr ? 'إعداد كلمة مرور مدير التطبيق لأول مرة' : 'First-Run Manager Passcode Setup'}
                      </h3>
                      <p className="text-xs text-gray-600 leading-relaxed">
                        {isAr
                          ? 'عيّن كلمة مرور خاصة بمدير التطبيق (malek.arr2006@gmail.com) لحماية إصدار مفاتيح التفعيل.'
                          : 'Set the App Manager passcode to protect activation key issuance.'}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        {isAr ? 'كلمة المرور الجديدة (6 أحرف على الأقل)' : 'New Passcode (min 6 chars)'}
                      </label>
                      <input
                        type="password"
                        value={managerPasscode}
                        onChange={(e) => setManagerPasscode(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        {isAr ? 'تأكيد كلمة المرور' : 'Confirm Passcode'}
                      </label>
                      <input
                        type="password"
                        value={managerConfirmPasscode}
                        onChange={(e) => setManagerConfirmPasscode(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-gray-300 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isManagerLoading}
                      className="w-full py-2.5 rounded-xl text-xs font-black bg-[#0d3b2e] hover:bg-[#12503d] text-white transition cursor-pointer disabled:opacity-60"
                    >
                      {isAr ? 'حفظ والدخول لبوابة المدير' : 'Save & Open Manager Portal'}
                    </button>
                  </form>
                ) : (
                  <form
                    onSubmit={handleManagerLogin}
                    className="p-5 rounded-2xl border border-[#e2e7e4] bg-[#fafbfa] space-y-3.5 max-w-md mx-auto"
                  >
                    <div className="text-center space-y-1">
                      <h3 className="text-sm font-black text-[#0d3b2e]">
                        {isAr ? 'تسجيل دخول مدير التطبيق' : 'App Manager Sign In'}
                      </h3>
                      <p className="text-xs text-gray-500 font-mono" dir="ltr">
                        {MANAGER_EMAIL}
                      </p>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-gray-700 mb-1">
                        {isAr ? 'كلمة مرور مدير التطبيق' : 'Manager Passcode'}
                      </label>
                      <input
                        type="password"
                        value={managerPasscode}
                        onChange={(e) => setManagerPasscode(e.target.value)}
                        placeholder="••••••••"
                        className="w-full px-3 py-2.5 text-sm border border-gray-300 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={isManagerLoading}
                      className="w-full py-2.5 rounded-xl text-xs font-black bg-[#0d3b2e] hover:bg-[#12503d] text-white transition cursor-pointer disabled:opacity-60"
                    >
                      {isAr ? 'دخول بوابة إصدار التفعيل' : 'Sign In to Issue Keys'}
                    </button>
                  </form>
                )
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100">
                    <div className="text-xs font-black text-[#0d3b2e]">
                      {isAr ? 'لوحة مدير التطبيق · إصدار مفاتيح التفعيل' : 'Manager Portal · Issue Keys'}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => loadManagerOverview(managerToken)}
                        className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-xs font-bold text-gray-700 flex items-center gap-1 cursor-pointer"
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>{isAr ? 'تحديث' : 'Refresh'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setManagerToken(null)}
                        className="px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-xs font-bold text-red-700 flex items-center gap-1 cursor-pointer"
                      >
                        <LogOut className="w-3 h-3" />
                        <span>{isAr ? 'خروج' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Issue Key Form */}
                  <form
                    onSubmit={handleIssueKey}
                    className="p-4 rounded-2xl border border-[#e2e7e4] bg-[#fafbfa] space-y-3"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'معرف الجهاز المستهدف' : 'Target Device ID'}
                        </label>
                        <input
                          type="text"
                          value={targetDeviceId}
                          onChange={(e) => setTargetDeviceId(e.target.value.toUpperCase())}
                          dir="ltr"
                          className="w-full px-3 py-2 text-xs font-mono font-bold border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'باقة التفعيل' : 'License Plan'}
                        </label>
                        <select
                          value={issuePlan}
                          onChange={(e) => setIssuePlan(e.target.value as Exclude<LicensePlan, 'trial'>)}
                          className="w-full px-3 py-2 text-xs font-bold border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                        >
                          <option value="lifetime">{isAr ? 'دائم (مدى الحياة)' : 'Lifetime'}</option>
                          <option value="annual">{isAr ? 'سنوي (365 يوم)' : 'Annual (365 days)'}</option>
                          <option value="monthly">{isAr ? 'شهري (30 يوم)' : 'Monthly (30 days)'}</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'اسم العميل المسدد' : 'Client Name'}
                        </label>
                        <input
                          type="text"
                          value={issuePayerName}
                          onChange={(e) => setIssuePayerName(e.target.value)}
                          className="w-full px-3 py-2 text-xs border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-gray-700 mb-1">
                          {isAr ? 'مرجع السداد' : 'Payment Ref'}
                        </label>
                        <input
                          type="text"
                          value={issuePaymentRef}
                          onChange={(e) => setIssuePaymentRef(e.target.value)}
                          className="w-full px-3 py-2 text-xs font-mono border border-gray-200 rounded-xl bg-white focus:border-[#0d3b2e] focus:outline-hidden"
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={activateImmediately}
                        onChange={(e) => setActivateImmediately(e.target.checked)}
                        className="accent-[#0d3b2e]"
                      />
                      <span>{isAr ? 'تفعيل الجهاز مباشرة عند الإصدار' : 'Activate target device immediately'}</span>
                    </label>

                    <button
                      type="submit"
                      disabled={isManagerLoading}
                      className="w-full py-2.5 rounded-xl text-xs font-black bg-[#c9a227] hover:bg-[#dcb84a] text-[#07261d] transition cursor-pointer"
                    >
                      {isAr ? 'إصدار رمز التفعيل المعتمد' : 'Generate Activation Key'}
                    </button>

                    {generatedCode && (
                      <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2">
                        <div>
                          <div className="text-[10px] font-bold text-emerald-800">
                            {isAr ? 'تم إصدار رمز التفعيل بنجاح:' : 'Generated Activation Key:'}
                          </div>
                          <div className="font-mono text-sm font-black text-[#0d3b2e] select-all mt-0.5" dir="ltr">
                            {generatedCode}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => copyText(generatedCode, 'gen_code')}
                          className="px-3 py-1.5 rounded-lg bg-[#0d3b2e] text-white text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                        >
                          {copiedKey === 'gen_code' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{isAr ? 'نسخ' : 'Copy'}</span>
                        </button>
                      </div>
                    )}
                  </form>

                  {/* Pending Requests */}
                  <div className="space-y-2">
                    <div className="text-xs font-black text-gray-800">
                      {isAr ? `طلبات التفعيل الواردة (${managerRequests.length})` : `Activation Requests (${managerRequests.length})`}
                    </div>
                    {managerRequests.length === 0 ? (
                      <div className="p-4 rounded-xl border border-gray-200 text-center text-xs text-gray-500">
                        {isAr ? 'لا توجد طلبات تفعيل مسجلة بعد.' : 'No activation requests recorded yet.'}
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden max-h-40 overflow-y-auto">
                        {managerRequests.map((req) => (
                          <div key={req.id} className="p-2.5 bg-white flex items-center justify-between gap-2 text-xs">
                            <div className="min-w-0">
                              <div className="font-bold text-gray-900 truncate">
                                {req.payerName} · <span className="font-mono text-[#0d3b2e]">{req.deviceId}</span>
                              </div>
                              <div className="text-[11px] text-gray-500 truncate">
                                {isAr ? 'المرجع:' : 'Ref:'} {req.paymentRef} · {req.status === 'issued' ? 'تم الإصدار' : 'قيد الانتظار'}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setTargetDeviceId(req.deviceId);
                                setIssuePayerName(req.payerName);
                                setIssuePaymentRef(req.paymentRef);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] text-[11px] font-bold shrink-0 cursor-pointer"
                            >
                              {isAr ? 'اختيار' : 'Select'}
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Trial Testing Controls for Manager */}
                  <div className="p-3.5 rounded-xl border border-gray-200 bg-gray-50 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-gray-700">
                      {isAr
                        ? `التحكم بالفترة التجريبية للجهاز الحالي (${managerDevices.length} جهاز مسجل)`
                        : `Current Device Trial Controls (${managerDevices.length} devices)`}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTrialSimulation('expire')}
                        className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 text-[11px] font-bold cursor-pointer"
                      >
                        {isAr ? 'إنهاء التجربة (معاينة القفل)' : 'Expire Trial (Preview Lock)'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTrialSimulation('reset')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-[#0d3b2e] border border-emerald-200 text-[11px] font-bold cursor-pointer"
                      >
                        {isAr ? 'تجديد التجربة (14 يوم)' : 'Reset Trial (14 Days)'}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
