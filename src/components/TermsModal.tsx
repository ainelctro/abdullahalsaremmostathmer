import React from 'react';
import { FileText, AlertTriangle, Scale } from 'lucide-react';
import { Language } from '../types';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onClose,
  lang,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-gray-200 overflow-hidden my-6">
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Scale className="w-5 h-5 text-[#c9a227]" />
            <h3 className="font-black text-base sm:text-lg">
              {lang === 'ar' ? 'شروط الاستخدام وإخلاء المسؤولية المحاسبية' : 'Terms of Service & Financial Disclaimer'}
            </h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white p-1">
            ✕
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 max-h-[78dvh] overflow-y-auto overscroll-contain text-xs sm:text-sm text-gray-700 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <span>
              نظام "عبدالله الصارم الاستثمارية" هو تطبيق إداري ومحاسبي مخصص لتنظيم دفاتر الحسابات،
              واحتساب نسب الأرباح، وتوثيق السندات المالية الخاصة بين المنشأة ومستثمريها.
            </span>
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              1. طبيعة النظام والخدمة
            </h4>
            <p>
              يقدم التطبيق آليات حسابية دقيقة لمعادلة (Actual/365) اليومية لنسب أرباح 40%–45%، وقفل
              الشرائح الاستثمارية لمدة عام كامل، وإصدار سندات القبض والصرف، ولا يُعد التطبيق منصة تداول
              أو محفظة عملات رقمية، ولا يقدم قروضاً مصرفية.
            </p>
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              2. مسؤولية حفظ البيانات
            </h4>
            <p>
              المستخدم مسؤول عن الاحتفاظ بنسخ احتياطية دورية لبياناته عبر خيار "تصدير نسخة احتياطية
              (JSON)" المتاح في صفحة الإعدادات، لضمان عدم فقدان البيانات في حال مسح ذاكرة المتصفح أو
              تغيير الجهاز.
            </p>
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              3. حقوق الملكية الفكرية
            </h4>
            <p>
              جميع الحقوق الفكرية للشعار والاسم التجاري والهوية البصرية محفوظة لصالح "عبدالله الصارم
              الاستثمارية".
            </p>
          </div>

          <div className="pt-2 text-gray-400 text-[11px] border-t border-gray-100">
            ساري المفعول لعام 2026 وما بعده.
          </div>
        </div>

        <div className="p-4 bg-gray-50 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl text-xs sm:text-sm font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d]"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
