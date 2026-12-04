import React from 'react';
import { ShieldCheck, Lock, Smartphone, Database } from 'lucide-react';
import { Language } from '../types';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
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
            <ShieldCheck className="w-5 h-5 text-[#c9a227]" />
            <h3 className="font-black text-base sm:text-lg">
              {lang === 'ar' ? 'سياسة الخصوصية — عبدالله الصارم الاستثمارية' : 'Privacy Policy — Alsarem Investment'}
            </h3>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white p-1">
            ✕
          </button>
        </div>

        <div className="p-4 sm:p-6 space-y-4 max-h-[78dvh] overflow-y-auto overscroll-contain text-xs sm:text-sm text-gray-700 leading-relaxed">
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[#0d3b2e] font-semibold">
            {lang === 'ar'
              ? 'تلتزم مؤسسة عبدالله الصارم الاستثمارية بحماية خصوصية مستخدمي نظام حسابات المستثمرين وتأمين كافة بياناتهم المالية والمحاسبية.'
              : 'Abdullah Alsarem Investment is committed to protecting the privacy of investor accounting data.'}
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              1. تخزين البيانات وحمايتها (Local Data Storage)
            </h4>
            <p>
              جميع بيانات المستثمرين، وسجلات التوريدات، وكشوف الحساب، وسندات القبض والدفع تُخزَّن
              <strong> محلياً على جهاز المستخدم حصرياً (Local Device Storage)</strong>. لا يتم إرسال
              أي بيانات مالية إلى أي خوادم خارجية أو أطراف ثالثة دون إذنك، ويتمتع المستخدم بالتحكم
              الكامل في تصدير واستيراد وحذف بياناته في أي وقت.
            </p>
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              2. الأذونات المطلوبة (App Permissions)
            </h4>
            <ul className="list-disc list-inside space-y-1 text-gray-600">
              <li>
                <strong>إذن الميكروفون (RECORD_AUDIO):</strong> يُستخدم اختيارياً وبطلب صريح من المستخدم
                فقط عند الضغط على زر الميكروفون لتنفيذ الأوامر الصوتية الذكية وتعبئة الحقول. لا يتم تسجيل
                أو تخزين أي مقاطع صوتية على الإطلاق.
              </li>
              <li>
                <strong>إذن التخزين والإنترنت:</strong> يُستخدم لتحميل الخطوط الرسمية وحفظ النسخ الاحتياطية بصيغة JSON وطباعة السندات كملفات PDF.
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              3. عدم جمع بيانات التتبع أو الإعلانات (No Tracking & No Ads)
            </h4>
            <p>
              التطبيق خالٍ تماماً من أي إعلانات تجارية، ولا يحتوي على أي أدوات تتبع (Trackers) أو أدوات
              تحليلية تنتهك خصوصية المستخدم، وهو متوافق تماماً مع إرشادات متجر Google Play للأمان والخصوصية.
            </p>
          </div>

          <div>
            <h4 className="font-extrabold text-[#0d3b2e] text-sm mb-1">
              4. التواصل والدعم
            </h4>
            <p>
              لأي استفسارات حول سياسة الخصوصية، يرجى التواصل عبر البريد الإلكتروني الرسمي للمنشأة:
              <br />
              <strong className="font-mono text-emerald-800">info@abdullahalsarem.net</strong>
            </p>
          </div>

          <div className="pt-2 text-gray-400 text-[11px] border-t border-gray-100">
            تاريخ آخر تحديث: أكتوبر 2026 — معتمد ومطابق لسياسات Google Play Developer Policy.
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
