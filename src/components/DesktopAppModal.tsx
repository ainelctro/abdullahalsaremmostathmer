import React, { useState } from 'react';
import {
  Monitor,
  Download,
  Terminal,
  CheckCircle2,
  X,
  Sparkles,
  ExternalLink,
  Laptop,
  Layers,
  FileCode,
  Shield,
  HelpCircle,
  FolderArchive,
  ArrowDownToLine,
} from 'lucide-react';

interface DesktopAppModalProps {
  isOpen: boolean;
  onClose: () => void;
  isInstallable: boolean;
  onInstallPwa: () => void;
  downloadUrl?: string;
}

export const DesktopAppModal: React.FC<DesktopAppModalProps> = ({
  isOpen,
  onClose,
  isInstallable,
  onInstallPwa,
  downloadUrl = '/downloads/alsarem-desktop-app.zip',
}) => {
  const [activeTab, setActiveTab] = useState<'windows' | 'mac' | 'electron'>('windows');

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-md overflow-y-auto select-none"
      dir="rtl"
    >
      <div className="relative w-full max-w-2xl my-auto bg-gradient-to-b from-[#0e271f] via-[#0b1e18] to-[#071510] border-2 border-[#c9a227]/40 rounded-3xl p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.8)] text-white overflow-hidden">
        {/* Ambient Glow */}
        <div className="absolute top-0 right-1/2 translate-x-1/2 w-80 h-32 bg-gradient-to-b from-[#c9a227]/20 to-transparent blur-2xl pointer-events-none" />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-5 left-5 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition text-xs"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="flex items-center gap-3.5 mb-6 relative z-10">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-[#0b1422] to-[#12503d] border-2 border-[#c9a227] p-2 flex items-center justify-center shadow-lg shrink-0">
            <Monitor className="w-7 h-7 text-[#c9a227]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-[#fbf5e2] to-[#c9a227]">
                تطبيق سطح المكتب (Desktop App)
              </h2>
              <span className="px-2 py-0.5 rounded-full bg-[#c9a227] text-[#07261d] font-black text-[10px]">
                v1.0.0
              </span>
            </div>
            <p className="text-xs text-emerald-200/80 mt-0.5">
              عبدالله الصارم الاستثمارية — شاشة مستقلة، سرعة فائقة، وعمل كامل بدون إنترنت
            </p>
          </div>
        </div>

        {/* Highlight 1-Click PWA Desktop Install */}
        <div className="p-4 rounded-2xl bg-gradient-to-r from-[#0d3b2e] to-[#145946] border border-[#c9a227]/50 shadow-md mb-6 relative z-10 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#c9a227]/20 flex items-center justify-center text-[#c9a227] shrink-0 border border-[#c9a227]/30">
              <Laptop className="w-5 h-5" />
            </div>
            <div>
              <div className="font-extrabold text-sm text-white flex items-center gap-1.5">
                <span>تثبيت فوري كتطبيق مستقل على الويندوز والماك</span>
                <span className="text-[10px] px-2 py-0.2 rounded-md bg-[#c9a227] text-black font-bold">موصى به</span>
              </div>
              <div className="text-[11px] text-emerald-100/80 mt-0.5">
                يعمل كنافذة مستقلة بدون شريط متصفح، مع أيقونة على شريط المهام وسطح المكتب
              </div>
            </div>
          </div>
          {isInstallable ? (
            <button
              onClick={() => {
                onInstallPwa();
                onClose();
              }}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a227] via-[#e2be52] to-[#c9a227] text-[#07261d] font-black text-xs hover:brightness-110 active:scale-98 transition shadow-md flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#07261d]" />
              <span>تثبيت الآن</span>
            </button>
          ) : (
            <div className="text-[11px] text-[#c9a227] font-bold px-3 py-1.5 rounded-lg bg-black/30 border border-[#c9a227]/30 shrink-0 text-center">
              جاهز للتثبيت عبر قائمة المتصفح (تثبيت التطبيق)
            </div>
          )}
        </div>

        {/* OS Selection Tabs */}
        <div className="flex border-b border-white/10 mb-5 relative z-10">
          <button
            onClick={() => setActiveTab('windows')}
            className={`pb-2.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
              activeTab === 'windows'
                ? 'border-[#c9a227] text-[#c9a227]'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <span>نظام Windows (ويندوز)</span>
          </button>
          <button
            onClick={() => setActiveTab('mac')}
            className={`pb-2.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
              activeTab === 'mac'
                ? 'border-[#c9a227] text-[#c9a227]'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <span>نظام Mac & Linux</span>
          </button>
          <button
            onClick={() => setActiveTab('electron')}
            className={`pb-2.5 px-4 text-xs sm:text-sm font-bold border-b-2 transition flex items-center gap-2 ${
              activeTab === 'electron'
                ? 'border-[#c9a227] text-[#c9a227]'
                : 'border-transparent text-gray-400 hover:text-white'
            }`}
          >
            <span>مشروع Electron الكامل</span>
          </button>
        </div>

        {/* Tab 1: Windows Portable */}
        {activeTab === 'windows' && (
          <div className="space-y-4 relative z-10 text-xs">
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <FolderArchive className="w-4 h-4 text-[#c9a227]" />
                <span>حزمة سطح المكتب المحمولة لويندوز (Windows Portable)</span>
              </div>
              <p className="text-gray-300 leading-relaxed">
                تحتوي الحزمة على المشغّل المباشر <strong>run-windows.bat</strong> الذي يفتح النظام فوراً في نافذة سطح مكتب حقيقية بدون شريط عناوين المتصفح، مع كامل قاعدة البيانات المحلية وحفظ التقارير كـ PDF.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] pt-1">
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-[#c9a227] shrink-0" />
                  <span>يعمل على Windows 10 و Windows 11</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-[#c9a227] shrink-0" />
                  <span>لا يحتاج إلى اتصال بالإنترنت (100% Offline)</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-[#c9a227] shrink-0" />
                  <span>طباعة مباشرة وسندات A4 رسمية</span>
                </div>
                <div className="flex items-center gap-2 text-emerald-300">
                  <CheckCircle2 className="w-4 h-4 text-[#c9a227] shrink-0" />
                  <span>حجم خفيف جداً: 125 كيلوبايت فقط</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap gap-2">
                <a
                  href={downloadUrl}
                  download="alsarem-desktop-app.zip"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a227] via-[#dfbc7e] to-[#c9a227] text-[#07261d] font-black text-xs hover:brightness-110 active:scale-98 transition shadow-md inline-flex items-center gap-2"
                >
                  <ArrowDownToLine className="w-4 h-4 text-[#07261d]" />
                  <span>تحميل حزمة ويندوز (ZIP - 125 KB)</span>
                </a>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-[11px] text-gray-300 space-y-1">
              <span className="font-bold text-[#c9a227] block">طريقة التشغيل السريعة:</span>
              <p>1. فك ضغط ملف <code>alsarem-desktop-app.zip</code> في أي مجلد على جهازك.</p>
              <p>2. اضغط مرتين على ملف <code>run-windows.bat</code> ليفتح التطبيق في نافذة سطح مكتب كاملة فوراً.</p>
            </div>
          </div>
        )}

        {/* Tab 2: Mac & Linux */}
        {activeTab === 'mac' && (
          <div className="space-y-4 relative z-10 text-xs">
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <Laptop className="w-4 h-4 text-[#c9a227]" />
                <span>مشغّل سطح المكتب لأجهزة Mac & Linux</span>
              </div>
              <p className="text-gray-300 leading-relaxed">
                ملف تشغيل مخصص لأنظمة الماك ولينكس <strong>run-mac-linux.sh</strong> لفتح المنظومة الاستثمارية في نافذة تطبيق مخصصة ومستقلة تماماً.
              </p>

              <div className="p-3 rounded-xl bg-black/60 font-mono text-[11px] text-emerald-400 border border-white/10">
                <div className="text-gray-500 mb-1"># أوامر التشغيل عبر التيرمنال:</div>
                <div>unzip alsarem-desktop-app.zip -d alsarem-desktop</div>
                <div>cd alsarem-desktop</div>
                <div>chmod +x run-mac-linux.sh && ./run-mac-linux.sh</div>
              </div>

              <div className="pt-1">
                <a
                  href={downloadUrl}
                  download="alsarem-desktop-app.zip"
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#c9a227] via-[#dfbc7e] to-[#c9a227] text-[#07261d] font-black text-xs hover:brightness-110 active:scale-98 transition shadow-md inline-flex items-center gap-2"
                >
                  <ArrowDownToLine className="w-4 h-4 text-[#07261d]" />
                  <span>تحميل الحزمة (ZIP)</span>
                </a>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: Electron Build */}
        {activeTab === 'electron' && (
          <div className="space-y-4 relative z-10 text-xs">
            <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
              <div className="font-bold text-white text-sm flex items-center gap-2">
                <FileCode className="w-4 h-4 text-[#c9a227]" />
                <span>بناء ملف التثبيت الرسمي (.exe / .dmg / .AppImage) عبر Electron</span>
              </div>
              <p className="text-gray-300 leading-relaxed">
                الحزمة مجهزة بملفات <code>main.js</code> و <code>package.json</code> وأدوات <code>electron-builder</code> لتوليد برنامج تثبيت تنفيذي كامل لأي نظام تشغيل.
              </p>

              <div className="p-3 rounded-xl bg-black/60 font-mono text-[11px] text-emerald-300 border border-white/10 space-y-1">
                <div className="text-gray-500"># خطوات بناء برنامج التثبيت:</div>
                <div>npm install</div>
                <div>npm start             <span className="text-gray-500"># تشغيل تجريبي</span></div>
                <div>npm run build:win     <span className="text-gray-500"># توليد ملف Alsarem-Setup.exe</span></div>
                <div>npm run build:mac     <span className="text-gray-500"># توليد ملف Alsarem-Setup.dmg</span></div>
              </div>
            </div>
          </div>
        )}

        {/* Footer info */}
        <div className="mt-5 pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-gray-400 relative z-10">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#c9a227]" />
            <span>نظام تخزين محلي آمن ومحمي بكلمة مرور</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
