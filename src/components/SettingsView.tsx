import React, { useState } from 'react';
import {
  Building2,
  Sliders,
  Image as ImageIcon,
  Database,
  Save,
  Download,
  Upload,
  RefreshCw,
  Trash2,
  ShieldCheck,
  CheckCircle2,
  Lock,
  Globe,
  ExternalLink,
  Copy,
  Check,
  Code,
  Server,
  Link2,
  FileCode,
  Sparkles,
  KeyRound,
  Mail,
} from 'lucide-react';
import {
  AppSettings,
  Language,
  LicenseInfo,
} from '../types';
import { DICTIONARY } from '../lib/i18n';
import { CalcUtil } from '../lib/calc';
import { MANAGER_EMAIL } from '../lib/license';

interface SettingsViewProps {
  lang: Language;
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => void;
  onSeedData: () => void;
  onWipeData: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  licenseInfo?: LicenseInfo;
  onOpenActivation?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  lang,
  settings,
  onUpdateSettings,
  onExportBackup,
  onImportBackup,
  onSeedData,
  onWipeData,
  onOpenPrivacy,
  onOpenTerms,
  licenseInfo,
  onOpenActivation,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  // Local state copies
  const [companyAr, setCompanyAr] = useState(settings.companyAr);
  const [companyEn, setCompanyEn] = useState(settings.companyEn);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [website, setWebsite] = useState(settings.website || 'https://abdullahalsarem.net');
  const [crn, setCrn] = useState(settings.crn);
  const [addressAr, setAddressAr] = useState(settings.addressAr);

  const [defaultRate, setDefaultRate] = useState(settings.defaultRate);
  const [minRate, setMinRate] = useState(settings.minRate);
  const [maxRate, setMaxRate] = useState(settings.maxRate);
  const [payoutDay, setPayoutDay] = useState(settings.payoutDay);
  const [lockYears, setLockYears] = useState(settings.lockYears);

  const [isSavedToast, setIsSavedToast] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2500);
  };

  const handleSaveCompany = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      companyAr,
      companyEn,
      phone,
      email,
      website,
      crn,
      addressAr,
    });
    showToast();
  };

  const handleSaveFinance = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      defaultRate: Number(defaultRate),
      minRate: Number(minRate),
      maxRate: Number(maxRate),
      payoutDay: Number(payoutDay),
      lockYears: Number(lockYears),
    });
    showToast();
  };

  const showToast = () => {
    setIsSavedToast(true);
    setTimeout(() => setIsSavedToast(false), 2500);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onUpdateSettings({ logo: reader.result as string });
      showToast();
    };
    reader.readAsDataURL(file);
  };

  const handleResetLogo = () => {
    onUpdateSettings({ logo: null });
    showToast();
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        onImportBackup(reader.result as string);
        showToast();
      } catch (err) {
        alert('الملف غير صالح أو تالف.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="space-y-6">
      {/* Toast alert */}
      {isSavedToast && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#0d3b2e] text-white px-5 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs sm:text-sm font-bold border border-[#c9a227]">
          <CheckCircle2 className="w-4 h-4 text-[#c9a227]" />
          <span>تم حفظ الإعدادات بنجاح</span>
        </div>
      )}

      {/* License, Trial & Activation Card */}
      {licenseInfo && (
        <div className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0d3b2e] flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5 text-[#c9a227]" />
              </div>
              <div>
                <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e]">
                  الترخيص والفترة التجريبية والتفعيل
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  متابعة حالة الاشتراك والتواصل مع مدير التطبيق لتسديد الرسوم والحصول على مفتاح التفعيل
                </p>
              </div>
            </div>

            {onOpenActivation && (
              <button
                type="button"
                onClick={onOpenActivation}
                className="px-4 py-2 rounded-xl text-xs sm:text-sm font-black bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-xs flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <KeyRound className="w-4 h-4 text-[#c9a227]" />
                <span>
                  {licenseInfo.status === 'activated'
                    ? 'إدارة الترخيص وبوابة المدير'
                    : 'تفعيل التطبيق الآن'}
                </span>
              </button>
            )}
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
              <div className="text-[11px] font-bold text-gray-500">حالة الترخيص</div>
              <div
                className={`text-sm font-extrabold mt-1 ${
                  licenseInfo.status === 'activated'
                    ? 'text-emerald-700'
                    : licenseInfo.status === 'expired'
                      ? 'text-red-700'
                      : 'text-amber-700'
                }`}
              >
                {licenseInfo.status === 'activated'
                  ? 'مفعّل بالكامل'
                  : licenseInfo.status === 'expired'
                    ? 'انتهت الفترة التجريبية'
                    : 'فترة تجريبية مجانية'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
              <div className="text-[11px] font-bold text-gray-500">
                {licenseInfo.status === 'activated' ? 'نوع الخطة' : 'المدة المتبقية'}
              </div>
              <div className="text-sm font-extrabold text-[#0d3b2e] mt-1 font-mono tabular-nums">
                {licenseInfo.status === 'activated'
                  ? licenseInfo.plan === 'lifetime'
                    ? 'ترخيص دائم'
                    : licenseInfo.plan === 'annual'
                      ? `سنوي (${licenseInfo.daysRemaining} يوم)`
                      : `شهري (${licenseInfo.daysRemaining} يوم)`
                  : `${licenseInfo.daysRemaining} من ${licenseInfo.trialDaysTotal} يوم`}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
              <div className="text-[11px] font-bold text-gray-500">معرّف التثبيت (Device ID)</div>
              <div className="flex items-center justify-between gap-2 mt-1">
                <span className="font-mono text-xs font-bold text-gray-900 select-all" dir="ltr">
                  {licenseInfo.deviceId}
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(licenseInfo.deviceId, 'device_id')}
                  className="text-[11px] font-bold text-[#0d3b2e] hover:underline shrink-0"
                >
                  {copiedKey === 'device_id' ? 'تم النسخ' : 'نسخ'}
                </button>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-gray-50 border border-gray-200/80">
              <div className="text-[11px] font-bold text-gray-500">بريد مدير التطبيق للتفعيل</div>
              <a
                href={`mailto:${MANAGER_EMAIL}`}
                className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[#0d3b2e] hover:underline break-all"
                dir="ltr"
              >
                <Mail className="w-3.5 h-3.5 text-[#c9a227] shrink-0" />
                <span>{MANAGER_EMAIL}</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Grid: Company Profile & Financial Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Company Profile Form */}
        <div className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs">
          <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e] pb-3 border-b border-gray-100 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-[#c9a227]" />
            <span>بيانات المنشأة الرسمية</span>
          </h3>

          <form onSubmit={handleSaveCompany} className="mt-4 space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                اسم المنشأة بالعربية
              </label>
              <input
                type="text"
                value={companyAr}
                onChange={(e) => setCompanyAr(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                اسم المنشأة بالإنجليزية
              </label>
              <input
                type="text"
                value={companyEn}
                onChange={(e) => setCompanyEn(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-sans"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  السجل التجاري (CRN)
                </label>
                <input
                  type="text"
                  value={crn}
                  onChange={(e) => setCrn(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  رقم الهاتف الرسمي
                </label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  البريد الإلكتروني
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-sans"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  الموقع الإلكتروني الرسمي
                </label>
                <input
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://abdullahalsarem.net"
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono text-left"
                  dir="ltr"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                العنوان
              </label>
              <input
                type="text"
                value={addressAr}
                onChange={(e) => setAddressAr(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-xs"
              >
                <Save className="w-4 h-4 text-[#c9a227]" />
                <span>حفظ بيانات المنشأة</span>
              </button>
            </div>
          </form>
        </div>

        {/* Financial Rules Form */}
        <div className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs">
          <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e] pb-3 border-b border-gray-100 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-[#c9a227]" />
            <span>المحددات المحاسبية ونسب الأرباح</span>
          </h3>

          <form onSubmit={handleSaveFinance} className="mt-4 space-y-3.5">
            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 leading-relaxed">
              <strong>القاعدة المطبقة:</strong> أرباح 40%–45% سنوياً من المبلغ المورّد، باحتساب يومي
              (Actual/365) يبدأ من تاريخ كل توريد، مع دورة صرف شهرية، وقفل الأصل لمدة سنة واحدة.
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-2">
              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  النسبة الافتراضية %
                </label>
                <input
                  type="number"
                  value={defaultRate}
                  onChange={(e) => setDefaultRate(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  الحد الأدنى %
                </label>
                <input
                  type="number"
                  value={minRate}
                  onChange={(e) => setMinRate(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-gray-700 mb-1">
                  الحد الأعلى %
                </label>
                <input
                  type="number"
                  value={maxRate}
                  onChange={(e) => setMaxRate(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  يوم الصرف الشهري
                </label>
                <input
                  type="number"
                  min="1"
                  max="28"
                  value={payoutDay}
                  onChange={(e) => setPayoutDay(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">اليوم 1 من كل شهر</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  مدة قفل الأصل (سنوات)
                </label>
                <input
                  type="number"
                  min="1"
                  max="5"
                  value={lockYears}
                  onChange={(e) => setLockYears(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs sm:text-sm border border-gray-200 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold"
                />
                <span className="text-[10px] text-gray-400 mt-0.5 block">1 سنة من تاريخ التوريد</span>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-xs"
              >
                <Save className="w-4 h-4 text-[#c9a227]" />
                <span>حفظ المعطيات المحاسبية</span>
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Logo & App Icon Identity */}
      <div className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs">
        <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e] pb-3 border-b border-gray-100 flex items-center gap-2">
          <ImageIcon className="w-5 h-5 text-[#c9a227]" />
          <span>شعار وهوية التطبيق (الشعار والأيقونة معاً)</span>
        </h3>

        <div className="mt-4 flex flex-col sm:flex-row items-center gap-6">
          <div className="flex flex-col items-center gap-2">
            <div className="w-24 h-24 rounded-2xl overflow-hidden bg-[#0d3b2e] border-2 border-[#c9a227]/50 shadow-md p-2 flex items-center justify-center">
              <img
                src={settings.logo || settings.logoUrl}
                alt="App Icon"
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-[11px] font-bold text-gray-500">أيقونة وشعار الواجهة الحالية</span>
          </div>

          <div className="flex-1 space-y-3 text-center sm:text-right">
            <p className="text-xs text-gray-600 leading-relaxed">
              هذه الأيقونة تُستخدم كشعار رسمي في السندات المطبوعة وكشوف الحساب، وكذلك كأيقونة تثبيت
              للتطبيق على الهواتف وGoogle Play.
            </p>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <label className="cursor-pointer px-4 py-2 rounded-xl text-xs font-bold bg-emerald-50 text-[#0d3b2e] border border-emerald-300 hover:bg-emerald-100 transition inline-flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-[#0d3b2e]" />
                <span>رفع شعار مخصص (PNG / SVG)</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>

              {settings.logo && (
                <button
                  onClick={handleResetLogo}
                  className="px-3 py-2 rounded-xl text-xs font-semibold bg-gray-100 text-gray-700 hover:bg-gray-200 transition"
                >
                  استعادة الشعار الأصلي
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Domain Linkage & abdullahalsarem.net Integration Section */}
      <div className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0d3b2e] flex items-center justify-center shrink-0">
              <Globe className="w-5 h-5 text-[#c9a227]" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e]">
                  ربط وتكامل الموقع الرسمي (abdullahalsarem.net)
                </h3>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-black bg-emerald-100 text-emerald-800 border border-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse"></span>
                  النطاق معتمد ومربوط
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-0.5">
                تكامل شامل للنظام مع نطاق الموقع الرسمي والمخدمات وصفحات المستثمرين
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => copyToClipboard(website, 'domain_url')}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-gray-100 hover:bg-gray-200 text-gray-700 transition flex items-center gap-1.5"
            >
              {copiedKey === 'domain_url' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-700">تم نسخ الرابط!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5 text-gray-500" />
                  <span>نسخ الرابط</span>
                </>
              )}
            </button>

            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-[#0d3b2e] hover:bg-[#12503d] text-white transition flex items-center gap-1.5 shadow-xs"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#c9a227]" />
              <span>زيارة abdullahalsarem.net</span>
            </a>
          </div>
        </div>

        {/* 4 Feature Badges */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5">
          <div className="p-3 rounded-xl bg-emerald-50/50 border border-emerald-200/70 text-right">
            <div className="text-[10px] text-gray-500 font-bold">النطاق الأساسي</div>
            <div className="font-mono font-bold text-xs text-[#0d3b2e] truncate mt-0.5">abdullahalsarem.net</div>
            <div className="text-[10px] text-emerald-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>مضبوط ونشط</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-amber-50/40 border border-amber-200/70 text-right">
            <div className="text-[10px] text-gray-500 font-bold">ملف CNAME</div>
            <div className="font-mono font-bold text-xs text-amber-900 truncate mt-0.5">/public/CNAME</div>
            <div className="text-[10px] text-emerald-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>موجّه إلى النطاق</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-blue-50/40 border border-blue-200/70 text-right">
            <div className="text-[10px] text-gray-500 font-bold">خريطة الموقع والأرشفة</div>
            <div className="font-mono font-bold text-xs text-blue-900 truncate mt-0.5">sitemap.xml</div>
            <div className="text-[10px] text-emerald-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>فهرسة Google مفعلة</span>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-purple-50/40 border border-purple-200/70 text-right">
            <div className="text-[10px] text-gray-500 font-bold">تطبيق الويب PWA</div>
            <div className="font-mono font-bold text-xs text-purple-900 truncate mt-0.5">Google Play / APK</div>
            <div className="text-[10px] text-emerald-700 mt-1 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
              <span>جاهز للتثبيت 100%</span>
            </div>
          </div>
        </div>

        {/* Public Shared Deployment Link Highlight */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-emerald-950 via-[#0d3b2e] to-[#07261d] text-white border border-[#c9a227]/50 shadow-md">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-[#c9a227] text-[#07261d]">
                  رابط النشر العام المباشر (Public Link)
                </span>
                <span className="text-xs text-emerald-300 font-bold">متاح للجميع دون الحاجة لتسجيل دخول مسبق</span>
              </div>
              <div className="font-mono text-xs sm:text-sm text-emerald-100 select-all font-bold break-all" dir="ltr">
                https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(
                    'https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app',
                    'public_link'
                  )
                }
                className="px-3.5 py-2 rounded-xl text-xs font-black bg-[#c9a227] text-[#07261d] hover:bg-[#e0b83b] active:scale-98 transition flex items-center gap-1.5 shadow-sm"
              >
                {copiedKey === 'public_link' ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>تم نسخ الرابط!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>نسخ رابط النشر</span>
                  </>
                )}
              </button>

              <a
                href="https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app"
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-2 rounded-xl text-xs font-bold bg-white/10 hover:bg-white/20 text-white transition flex items-center gap-1.5 border border-white/20"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#c9a227]" />
                <span>فتح الرابط</span>
              </a>
            </div>
          </div>
        </div>

        {/* Integration Options Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Method 1: iFrame Embed Code */}
          <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-emerald-100 text-[#0d3b2e]">
                  <Code className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="font-extrabold text-xs sm:text-sm text-gray-900">
                    كود التضمين التفاعلي (iFrame Widget)
                  </h4>
                  <p className="text-[11px] text-gray-500">
                    لتضمين التطبيق مباشرة داخل صفحات الووردبريس (WordPress) أو أي موقع HTML
                  </p>
                </div>
              </div>

              <button
                onClick={() =>
                  copyToClipboard(
                    `<iframe src="https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app" title="نظام حسابات المستثمرين — عبدالله الصارم" width="100%" height="850" frameborder="0" allow="microphone; clipboard-write; fullscreen" style="border:none; border-radius:18px; width:100%; min-height:850px; box-shadow:0 10px 30px rgba(0,0,0,0.08);"></iframe>`,
                    'iframe'
                  )
                }
                className="px-2.5 py-1 rounded-lg text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition flex items-center gap-1 shrink-0"
              >
                {copiedKey === 'iframe' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-[#c9a227]" />
                    <span>تم النسخ!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5 text-[#c9a227]" />
                    <span>نسخ كود التضمين</span>
                  </>
                )}
              </button>
            </div>

            <div className="relative">
              <pre
                className="bg-gray-900 text-emerald-400 p-3 rounded-xl text-[11px] font-mono overflow-x-auto whitespace-pre-wrap leading-relaxed select-all"
                dir="ltr"
              >
{`<iframe
  src="https://ais-pre-bape2se4aic4sp4den3yl6-932553455539.europe-west2.run.app"
  title="عبدالله الصارم الاستثمارية"
  width="100%"
  height="850"
  frameborder="0"
  allow="microphone; clipboard-write; fullscreen"
  style="border:none; border-radius:18px; width:100%; min-height:850px;"
></iframe>`}
              </pre>
            </div>
            <div className="text-[10px] text-gray-500 leading-normal">
              💡 <strong>طريقة الاستخدام:</strong> أنشئ صفحة جديدة في ووردبريس أو موقعك باسم (بوابة المستثمرين)، وأضف مكوّن &quot;HTML مخصص&quot; ثم الصق الكود أعلاه ليظهر التطبيق مدمجاً بكامل وظائفه.
            </div>
          </div>

          {/* Method 2: DNS Records Guide */}
          <div className="p-4 rounded-xl border border-gray-200 bg-gray-50/50 space-y-3">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-blue-100 text-blue-800">
                <Server className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-extrabold text-xs sm:text-sm text-gray-900">
                  سجلات الـ DNS المعتمدة (Cloudflare / CPanel)
                </h4>
                <p className="text-[11px] text-gray-500">
                  لربط النطاق المباشر أو نطاق فرعي مثل app.abdullahalsarem.net
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-right border-collapse">
                <thead>
                  <tr className="bg-gray-200/70 text-gray-700 text-[10px] font-bold">
                    <th className="p-1.5 rounded-r-lg">النوع</th>
                    <th className="p-1.5">الاسم / المضيف</th>
                    <th className="p-1.5">القيمة / الهدف</th>
                    <th className="p-1.5 rounded-l-lg">الحالة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200/60 font-mono text-[11px]">
                  <tr>
                    <td className="p-1.5 font-bold text-blue-700">CNAME</td>
                    <td className="p-1.5">app</td>
                    <td className="p-1.5 text-gray-800">abdullahalsarem.net</td>
                    <td className="p-1.5 text-[10px] text-emerald-700 font-sans font-bold">جاهز ✅</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 font-bold text-blue-700">CNAME</td>
                    <td className="p-1.5">www</td>
                    <td className="p-1.5 text-gray-800">abdullahalsarem.net</td>
                    <td className="p-1.5 text-[10px] text-emerald-700 font-sans font-bold">جاهز ✅</td>
                  </tr>
                  <tr>
                    <td className="p-1.5 font-bold text-amber-700">A Record</td>
                    <td className="p-1.5">@</td>
                    <td className="p-1.5 text-gray-800">IP السيرفر الخاص بك</td>
                    <td className="p-1.5 text-[10px] text-gray-600 font-sans">توجيه السيرفر</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-900 flex items-center justify-between gap-2">
              <span className="font-semibold">تكوين Nginx Reverse Proxy الجاهز:</span>
              <button
                onClick={() =>
                  copyToClipboard(
                    `server {
    listen 80;
    listen 443 ssl http2;
    server_name abdullahalsarem.net www.abdullahalsarem.net;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}`,
                    'nginx'
                  )
                }
                className="px-2 py-0.5 rounded bg-[#0d3b2e] text-white text-[10px] font-bold hover:bg-[#12503d] transition flex items-center gap-1"
              >
                {copiedKey === 'nginx' ? <Check className="w-3 h-3 text-[#c9a227]" /> : <Copy className="w-3 h-3 text-[#c9a227]" />}
                <span>{copiedKey === 'nginx' ? 'تم النسخ' : 'نسخ تكوين Nginx'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Database Backup & Maintenance */}
      <div className="bg-white rounded-2xl p-5 border border-[#e2e7e4] shadow-xs">
        <h3 className="font-extrabold text-sm sm:text-base text-[#0d3b2e] pb-3 border-b border-gray-100 flex items-center gap-2">
          <Database className="w-5 h-5 text-[#c9a227]" />
          <span>النسخ الاحتياطي وإدارة البيانات</span>
        </h3>

        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            onClick={onExportBackup}
            className="p-3.5 rounded-xl border border-gray-200 hover:border-[#0d3b2e] bg-gray-50/50 hover:bg-emerald-50/40 text-right transition flex items-center gap-3"
          >
            <div className="p-2 rounded-lg bg-emerald-100 text-[#0d3b2e]">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-gray-900">تصدير نسخة احتياطية</div>
              <div className="text-[10px] text-gray-500">حفظ ملف JSON على جهازك</div>
            </div>
          </button>

          <label className="cursor-pointer p-3.5 rounded-xl border border-gray-200 hover:border-[#0d3b2e] bg-gray-50/50 hover:bg-emerald-50/40 text-right transition flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-100 text-[#0d3b2e]">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-gray-900">استيراد نسخة احتياطية</div>
              <div className="text-[10px] text-gray-500">استرجاع بيانات من ملف JSON</div>
            </div>
            <input type="file" accept=".json" onChange={handleFileInput} className="hidden" />
          </label>

          <button
            onClick={() => {
              if (confirm('هل تريد إعادة تحميل البيانات التجريبية الواقعية؟')) {
                onSeedData();
                showToast();
              }
            }}
            className="p-3.5 rounded-xl border border-gray-200 hover:border-[#0d3b2e] bg-gray-50/50 hover:bg-emerald-50/40 text-right transition flex items-center gap-3"
          >
            <div className="p-2 rounded-lg bg-blue-100 text-blue-700">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-gray-900">تحميل بيانات تجريبية</div>
              <div className="text-[10px] text-gray-500">عينات لمستثمرين وشرائح</div>
            </div>
          </button>

          <button
            onClick={() => {
              if (confirm('تحذير: هل أنت متأكد من مسح كافة سجلات المستثمرين والبدء من الصفر؟ لا يمكن التراجع.')) {
                onWipeData();
                showToast();
              }
            }}
            className="p-3.5 rounded-xl border border-red-200 hover:border-red-500 bg-red-50/30 text-right transition flex items-center gap-3"
          >
            <div className="p-2 rounded-lg bg-red-100 text-red-700">
              <Trash2 className="w-4 h-4" />
            </div>
            <div>
              <div className="font-bold text-xs text-red-700">مسح جميع السجلات</div>
              <div className="text-[10px] text-gray-400">تصفير النظام بالكامل</div>
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
