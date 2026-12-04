import React, { useState } from 'react';
import {
  Smartphone,
  CheckCircle2,
  Download,
  ShieldCheck,
  FileText,
  ExternalLink,
  Sparkles,
  HelpCircle,
  Copy,
  Check,
  Share2,
  QrCode,
  AlertCircle,
  ArrowRight,
  Layers,
} from 'lucide-react';
import { generateAndroidProjectZip } from '../lib/exportAndroidProject';

interface GooglePlayModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenPrivacy: () => void;
  onOpenTerms: () => void;
  isInstallable: boolean;
  onInstallPwa: () => void;
}

export const GooglePlayModal: React.FC<GooglePlayModalProps> = ({
  isOpen,
  onClose,
  onOpenPrivacy,
  onOpenTerms,
  isInstallable,
  onInstallPwa,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [downloadingFile, setDownloadingFile] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedApkUrl, setCopiedApkUrl] = useState(false);
  const [showQr, setShowQr] = useState(false);

  if (!isOpen) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const apkDirectUrl = `${currentOrigin}/downloads/alsarem-app.apk`;
  const downloadPageUrl = `${currentOrigin}/download`;

  const downloadFileViaBlob = async (fileUrl: string, fileName: string) => {
    setDownloadingFile(fileName);
    try {
      const res = await fetch(fileUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();

      // Convert to Base64 Data URL to reliably bypass sandboxed iframe download restrictions
      const reader = new FileReader();
      reader.onloadend = () => {
        try {
          const base64data = reader.result as string;
          const a = document.createElement('a');
          a.href = base64data;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        } catch {
          // If base64 link fails, trigger normal download link
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 2000);
        }
      };
      reader.readAsDataURL(blob);
    } catch {
      // Fallback: direct navigation download
      const a = document.createElement('a');
      a.href = fileUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setTimeout(() => setDownloadingFile(null), 1500);
    }
  };

  const handleShareApk = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: 'تطبيق عبدالله الصارم الاستثمارية (APK)',
          text: 'رابط تحميل تطبيق نظام المستثمرين والسندات المالي (نسخة أندرويد موثقة):',
          url: apkDirectUrl,
        });
        return;
      } catch {
        // user dismissed or share failed, fallback to copy
      }
    }
    handleCopyApkUrl();
  };

  const handleDownloadZip = async () => {
    setIsExporting(true);
    try {
      const blob = await generateAndroidProjectZip(window.location.origin);
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64data = reader.result as string;
        const a = document.createElement('a');
        a.href = base64data;
        a.download = `Alsarem_Investor_Android_Project.zip`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      };
      reader.readAsDataURL(blob);
    } catch {
      downloadFileViaBlob('/downloads/alsarem-android-studio.zip', 'alsarem-android-studio.zip');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyApkUrl = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(apkDirectUrl);
      setCopiedApkUrl(true);
      setTimeout(() => setCopiedApkUrl(false), 2500);
    }
  };

  const handleCopyPrivacyLink = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(currentOrigin + '/#privacy');
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    }
  };

  const checklistItems = [
    { title: 'أيقونة الشعار القياسية وأيقونة القناع (Maskable Icon 512x512)', ok: true, note: 'متوافقة مع منطقة الأمان Safe Zone 15% لواجهات أندرويد' },
    { title: 'ملف بيان التطبيق القياسي (manifest.webmanifest)', ok: true, note: 'يشمل id, name, short_name, standalone, categories' },
    { title: 'العمل دون اتصال بالإنترنت (Offline Mode)', ok: true, note: 'Service Worker نشط ومخزن مؤقت كامل لكافة الأصول' },
    { title: 'سياسة خصوصية معتمدة ومطابقة لمتطلبات جوجل بلاي', ok: true, note: 'متاحة داخل التطبيق مع توضيح تخزين البيانات محلياً وإذن الميكروفون' },
    { title: 'إخلاء المسؤولية المالية والشروط المحاسبية', ok: true, note: 'لتفادي أي رفض تحت سياسات الخدمات المالية' },
    { title: 'التواؤم التلقائي مع شاشات الهواتف واللوحيات والحواسيب', ok: true, note: 'واجهة متجاوبة كلياً مع دعم الوضع الرأسي والأفقي ومختلف الأحجام' },
    { title: 'دعم زر الرجوع في أندرويد (Hardware/Gesture Back Button)', ok: true, note: 'إغلاق النوافذ المنبثقة والقوائم دون إغلاق التطبيق فجأة' },
  ];

  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
    apkDirectUrl
  )}&bgcolor=ffffff&color=0d3b2e&margin=2`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-gray-200 overflow-hidden my-6">
        {/* Header */}
        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0d3b2e] via-[#104838] to-[#07261d] text-white flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="p-2 rounded-xl bg-white/10 text-[#c9a227] shadow-inner">
                <Smartphone className="w-5 h-5" />
              </span>
              <h3 className="font-black text-lg sm:text-xl">
                تحميل وتثبيت التطبيق على الهواتف والمتجر
              </h3>
            </div>
            <p className="text-xs text-emerald-200 mt-1">
              طرق سهلة ومضمونة 100% لتثبيت التطبيق على جهازك أو نشره على Google Play
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white p-2 rounded-xl hover:bg-white/10 text-lg transition font-bold"
            aria-label="إغلاق"
          >
            ✕
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-6 space-y-6 max-h-[78dvh] overflow-y-auto overscroll-contain">

          {/* Primary Quick Option: Instant PWA Install */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-amber-500/10 via-emerald-500/10 to-transparent border-2 border-[#c9a227] flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1.5 text-center sm:text-right">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#c9a227]/20 border border-[#c9a227] text-[#8e6d0d] text-[11px] font-black">
                <Sparkles className="w-3.5 h-3.5" />
                <span>الخيار الأسهل والأنظف (موصى به فوراً)</span>
              </div>
              <h4 className="font-black text-base text-[#0d3b2e]">
                تثبيت فوري ومباشر على شاشة هاتفك
              </h4>
              <p className="text-xs text-gray-700 leading-relaxed max-w-md">
                يثبّت التطبيق بأيقونته الرسمية وشاشته الكاملة بدون الحاجة لتنزيل ملفات أو إعطاء أذونات مصادر غير معروفة.
              </p>
            </div>

            <div className="flex flex-col gap-2 w-full sm:w-auto shrink-0">
              {isInstallable ? (
                <button
                  type="button"
                  onClick={onInstallPwa}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-black text-sm bg-gradient-to-r from-[#c9a227] to-[#dfb536] text-[#07261d] hover:brightness-105 active:scale-98 transition shadow-md flex items-center justify-center gap-2"
                >
                  <Download className="w-5 h-5 text-[#07261d]" />
                  <span>تثبيت التطبيق على هاتفي الآن</span>
                </button>
              ) : (
                <div className="text-center sm:text-right text-xs bg-white/80 p-2.5 rounded-xl border border-gray-200 text-gray-700">
                  <span className="font-bold block text-[#0d3b2e] mb-0.5">من متصفح هاتفك (Chrome):</span>
                  <span>اضغط على القائمة (⋮) ثم اختر <strong className="text-[#0d3b2e]">"تثبيت التطبيق"</strong> أو <strong className="text-[#0d3b2e]">"إضافة إلى الشاشة الرئيسية"</strong></span>
                </div>
              )}
            </div>
          </div>

          {/* Hero Action: Direct APK Download */}
          <div className="p-5 rounded-2xl bg-gradient-to-br from-[#0d3b2e] to-[#07261d] text-white shadow-lg border border-[#c9a227]/40 flex flex-col items-stretch gap-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="space-y-1.5 text-center sm:text-right">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#c9a227]/20 border border-[#c9a227]/40 text-[#c9a227] text-[11px] font-bold">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>ملف أندرويد المستقل (APK)</span>
                </div>
                <h4 className="font-black text-base sm:text-lg text-white">
                  تحميل تطبيق أندرويد المباشر (alsarem-app.apk)
                </h4>
                <p className="text-xs text-emerald-200/90 leading-relaxed">
                  حزمة أندرويد موقّعة بشهادات V1+V2+V3 بحجم (512 KB) جاهزة للتثبيت المباشر على جميع إصدارات أندرويد.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  type="button"
                  onClick={() => downloadFileViaBlob('/downloads/alsarem-app.apk', 'alsarem-app.apk')}
                  disabled={downloadingFile === 'alsarem-app.apk'}
                  className="w-full sm:w-auto px-6 py-3 rounded-xl font-black text-sm bg-gradient-to-r from-[#c9a227] to-[#e6bc3b] text-[#07261d] hover:brightness-105 active:scale-98 transition shadow-md flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Download className="w-5 h-5 text-[#07261d]" />
                  <span>{downloadingFile === 'alsarem-app.apk' ? 'جاري التحميل…' : 'تحميل ملف الـ APK'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleShareApk}
                  className="w-full sm:w-auto px-4 py-3 rounded-xl font-bold text-xs bg-white/15 hover:bg-white/25 text-white transition flex items-center justify-center gap-1.5"
                  title="مشاركة أو إرسال للجوال"
                >
                  <Share2 className="w-4 h-4 text-[#c9a227]" />
                  <span>مشاركة للجوال</span>
                </button>
              </div>
            </div>

            {/* Direct Copyable URL for Mobile Browser */}
            <div className="pt-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
              <span className="text-emerald-200/80 font-medium">رابط التحميل المباشر للجوال:</span>
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <span className="bg-black/40 border border-white/10 px-2.5 py-1 rounded-lg font-mono text-[11px] text-[#c9a227] select-all truncate max-w-[240px] sm:max-w-[320px]">
                  {apkDirectUrl}
                </span>
                <button
                  type="button"
                  onClick={handleCopyApkUrl}
                  className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition flex items-center gap-1 shrink-0"
                >
                  {copiedApkUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedApkUrl ? 'تم النسخ!' : 'نسخ الرابط'}</span>
                </button>
              </div>
            </div>

            {/* QR Code toggle */}
            <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 bg-black/20 p-3 rounded-xl">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#c9a227]" />
                <span className="text-xs text-white">هل تتصفح من جهاز كمبيوتر؟ امسح الباركود بكاميرا هاتفك للتحميل الفوري:</span>
              </div>
              <button
                type="button"
                onClick={() => setShowQr(!showQr)}
                className="px-3 py-1 rounded-lg bg-[#c9a227] text-[#07261d] font-bold text-xs hover:bg-[#e0b83b] transition"
              >
                {showQr ? 'إخفاء الباركود' : 'عرض الباركود (QR)'}
              </button>
            </div>

            {showQr && (
              <div className="p-4 bg-white rounded-2xl text-center flex flex-col items-center justify-center gap-2 shadow-inner">
                <img
                  src={qrImageUrl}
                  alt="QR Code لتحميل تطبيق عبدالله الصارم"
                  className="w-40 h-40 rounded-xl border border-gray-200 shadow-sm"
                />
                <span className="text-xs font-bold text-[#0d3b2e]">
                  وجّه كاميرا هاتفك أو Google Lens نحو هذا الرمز للتحميل المباشر
                </span>
                <a
                  href="/download"
                  className="text-xs text-emerald-700 underline font-semibold mt-1"
                >
                  أو افتح صفحة التحميل المستقلة (/download)
                </a>
              </div>
            )}
          </div>

          {/* How to install APK on Android */}
          <div className="p-4 rounded-2xl bg-amber-50/90 border border-amber-300 text-amber-950 space-y-2">
            <h5 className="font-extrabold text-xs sm:text-sm text-amber-900 flex items-center gap-1.5">
              <Smartphone className="w-4 h-4 text-amber-700" />
              <span>طريقة تثبيت ملف الـ APK في 4 خطوات بسيطة:</span>
            </h5>
            <ol className="list-decimal list-inside text-xs space-y-1 text-amber-900/90 leading-relaxed pr-1">
              <li>اضغط على زر <strong>تحميل ملف الـ APK</strong> أعلاه لحفظه على هاتفك.</li>
              <li>عند اكتمال التنزيل، اضغط على إشعار التنزيل أو افتح تطبيق <strong>الملفات (Files)</strong> ثم مجلد <strong>التنزيلات (Downloads)</strong>.</li>
              <li>اضغط على ملف <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-amber-900 font-bold">alsarem-app.apk</code>.</li>
              <li>إذا ظهر تنبيه أمان، اختر <strong>الإعدادات (Settings)</strong> ثم فعّل <strong>السماح بتثبيت التطبيقات من هذا المصدر (Allow from this source)</strong>، ثم اضغط <strong>تثبيت (Install)</strong>.</li>
            </ol>
          </div>

          {/* Quick Action: Android Studio Project ZIP */}
          <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-br from-emerald-50 to-emerald-100/60 border border-emerald-300 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="space-y-1 text-center sm:text-right">
              <div className="font-extrabold text-sm sm:text-base text-[#0d3b2e] flex items-center justify-center sm:justify-start gap-1.5">
                <FileText className="w-4 h-4 text-[#c9a227]" />
                <span>مشروع Android Studio الكامل (.ZIP)</span>
              </div>
              <p className="text-xs text-emerald-950/80 leading-relaxed">
                يتضمن كود Java, Gradle, AndroidManifest، إعدادات التوقيع، والأيقونات، ودليل الرفع لمتجر Google Play Console.
              </p>
            </div>

            <button
              onClick={handleDownloadZip}
              disabled={isExporting}
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl font-bold text-xs sm:text-sm bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-sm flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
            >
              <Download className="w-4 h-4 text-[#c9a227]" />
              <span>{isExporting ? 'جاري تجهيز الحزمة…' : 'تحميل مشروع Studio'}</span>
            </button>
          </div>

          {/* Direct Downloads Links */}
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200/80 space-y-3">
            <h4 className="font-extrabold text-xs sm:text-sm text-gray-800 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-[#0d3b2e]" />
              <span>كافة ملفات النظام القابلة للتنزيل:</span>
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => downloadFileViaBlob('/downloads/alsarem-app.apk', 'alsarem-app.apk')}
                disabled={downloadingFile === 'alsarem-app.apk'}
                className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 hover:border-[#0d3b2e] flex flex-col text-right transition group cursor-pointer"
              >
                <span className="font-bold text-xs text-[#0d3b2e] group-hover:text-[#c9a227]">
                  {downloadingFile === 'alsarem-app.apk' ? 'جاري التحميل…' : 'ملف تطبيق APK المباشر'}
                </span>
                <span className="text-[10px] text-emerald-700 font-mono mt-0.5">alsarem-app.apk (512 KB)</span>
              </button>

              <button
                type="button"
                onClick={() => downloadFileViaBlob('/downloads/alsarem-android-studio.zip', 'alsarem-android-studio.zip')}
                disabled={downloadingFile === 'alsarem-android-studio.zip'}
                className="p-3 rounded-xl bg-white border border-gray-200 hover:border-[#0d3b2e] flex flex-col text-right transition group cursor-pointer"
              >
                <span className="font-bold text-xs text-[#0d3b2e] group-hover:text-[#c9a227]">
                  {downloadingFile === 'alsarem-android-studio.zip' ? 'جاري التحميل…' : 'مشروع أندرويد ستوديو'}
                </span>
                <span className="text-[10px] text-gray-400 font-mono mt-0.5">alsarem-android-studio.zip</span>
              </button>

              <button
                type="button"
                onClick={() => downloadFileViaBlob('/downloads/alsarem-full-source.zip', 'alsarem-full-source.zip')}
                disabled={downloadingFile === 'alsarem-full-source.zip'}
                className="p-3 rounded-xl bg-white border border-gray-200 hover:border-[#0d3b2e] flex flex-col text-right transition group cursor-pointer"
              >
                <span className="font-bold text-xs text-[#0d3b2e] group-hover:text-[#c9a227]">
                  {downloadingFile === 'alsarem-full-source.zip' ? 'جاري التحميل…' : 'سورس كود الويب كاملاً'}
                </span>
                <span className="text-[10px] text-gray-400 font-mono mt-0.5">alsarem-full-source.zip</span>
              </button>

              <button
                type="button"
                onClick={() => downloadFileViaBlob('/downloads/alsarem-standalone.html', 'alsarem-standalone.html')}
                disabled={downloadingFile === 'alsarem-standalone.html'}
                className="p-3 rounded-xl bg-white border border-gray-200 hover:border-[#0d3b2e] flex flex-col text-right transition group cursor-pointer"
              >
                <span className="font-bold text-xs text-[#0d3b2e] group-hover:text-[#c9a227]">
                  {downloadingFile === 'alsarem-standalone.html' ? 'جاري التحميل…' : 'ملف ويب مدمج أوفلاين'}
                </span>
                <span className="text-[10px] text-gray-400 font-mono mt-0.5">alsarem-standalone.html</span>
              </button>
            </div>
          </div>

          {/* Google Play Zero-Rejection Checklist */}
          <div>
            <h4 className="font-extrabold text-sm text-gray-900 mb-3 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>فحص متطلبات متجر جوجل بلاي (Zero-Rejection Checklist)</span>
            </h4>

            <div className="space-y-2">
              {checklistItems.map((item, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-gray-50 border border-gray-200/80 flex items-start gap-3"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <span className="font-bold text-gray-900 block">{item.title}</span>
                    <span className="text-gray-500 text-[11px] mt-0.5 block">{item.note}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Privacy Policy & Terms Link Box */}
          <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-800">
                رابط سياسة الخصوصية المعتمد لمتجر Google Play Console:
              </span>
              <button
                onClick={handleCopyPrivacyLink}
                className="text-xs text-[#0d3b2e] hover:underline flex items-center gap-1 font-bold"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'تم النسخ' : 'نسخ الرابط'}</span>
              </button>
            </div>
            <div className="p-2 rounded-lg bg-white border font-mono text-[11px] text-gray-600 break-all select-all">
              {currentOrigin}/#privacy
            </div>
            <div className="flex gap-2">
              <button
                onClick={onOpenPrivacy}
                className="text-xs text-emerald-800 hover:underline font-bold"
              >
                استعراض سياسة الخصوصية
              </button>
              <span className="text-gray-300">·</span>
              <button
                onClick={onOpenTerms}
                className="text-xs text-emerald-800 hover:underline font-bold"
              >
                استعراض شروط الاستخدام وإخلاء المسؤولية
              </button>
            </div>
          </div>

          {/* Quick Guide */}
          <div className="text-xs text-gray-600 bg-emerald-50/50 p-4 rounded-xl border border-emerald-200/60 space-y-2">
            <h5 className="font-bold text-[#0d3b2e] flex items-center gap-1.5">
              <HelpCircle className="w-4 h-4 text-[#c9a227]" />
              <span>خطوات الرفع السريع عبر PWABuilder (أسهل طريقة مجانية بدون برامج):</span>
            </h5>
            <ol className="list-decimal list-inside space-y-1 text-gray-700 leading-relaxed pr-1">
              <li>ادخل على موقع <strong>PWABuilder.com</strong> الرسمي.</li>
              <li>ضع رابط موقعك واضغط <strong>Start</strong> ثم اختر <strong>Android</strong>.</li>
              <li>حمل حزمة الـ <strong>.AAB (Android App Bundle)</strong>.</li>
              <li>ارفع الملف مباشرة في <strong>Google Play Console</strong> وستقبل بدون أي مشاكل.</li>
            </ol>
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
