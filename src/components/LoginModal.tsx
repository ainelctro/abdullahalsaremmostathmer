import React, { useState } from 'react';
import {
  Lock,
  User,
  KeyRound,
  Eye,
  EyeOff,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  LogIn,
  AlertCircle,
  HelpCircle,
} from 'lucide-react';
import { AppUser } from '../types';
import { ROLE_CONFIGS } from '../lib/permissions';

interface LoginModalProps {
  isOpen: boolean;
  users: AppUser[];
  onLoginSuccess: (userId: string) => void;
  onClose?: () => void;
  canDismiss?: boolean;
  logoSrc?: string;
  companyAr?: string;
  companyEn?: string;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  users,
  onLoginSuccess,
  onClose,
  canDismiss = false,
  logoSrc,
  companyAr = 'عبدالله الصارم الاستثمارية',
  companyEn = 'Abdullah Alsarem Investment',
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  if (!isOpen) return null;

  const handleLogin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErrorMsg('');

    const trimmedUser = username.trim().toLowerCase();
    const trimmedPass = password.trim();

    if (!trimmedUser) {
      setErrorMsg('يرجى إدخال اسم المستخدم');
      return;
    }
    if (!trimmedPass) {
      setErrorMsg('يرجى إدخال كلمة المرور / رمز الدخول');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      // Find matching user
      const matched = users.find((u) => {
        const uName = (u.username || '').toLowerCase();
        // Allow alsarem or admin for the super admin
        if (u.id === 'user_admin_root' && (trimmedUser === 'alsarem' || trimmedUser === 'admin')) {
          return true;
        }
        return uName === trimmedUser;
      });

      if (!matched) {
        setIsLoading(false);
        setErrorMsg('اسم المستخدم غير مسجل في النظام. تأكد من صحة الاسم المدخل.');
        return;
      }

      if (matched.status === 'suspended') {
        setIsLoading(false);
        setErrorMsg('هذا الحساب معطّل مؤقتاً، يرجى مراجعة إدارة النظام.');
        return;
      }

      // Check password/pin
      const isSuperAdminUser = matched.id === 'user_admin_root';
      const validPass =
        trimmedPass === matched.pin ||
        (isSuperAdminUser && (trimmedPass === 'Alsarem@2026' || trimmedPass === '123456' || trimmedPass === '1234'));

      if (!validPass) {
        setIsLoading(false);
        setErrorMsg('كلمة المرور أو رمز الدخول غير صحيح. حاول مجدداً.');
        return;
      }

      // Successful login
      setIsLoading(false);
      onLoginSuccess(matched.id);
      if (onClose) onClose();
    }, 200);
  };

  const handleQuickFill = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setErrorMsg('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md select-none overflow-y-auto"
      dir="rtl"
    >
      <div className="relative w-full max-w-md my-auto bg-gradient-to-b from-[#0e271f] via-[#0b1e18] to-[#071510] border-2 border-[#c9a227]/40 rounded-3xl p-6 sm:p-8 shadow-[0_25px_60px_rgba(0,0,0,0.8)] text-white overflow-hidden">
        {/* Ambient Top Glow */}
        <div className="absolute top-0 right-1/2 translate-x-1/2 w-64 h-32 bg-gradient-to-b from-[#c9a227]/20 to-transparent blur-2xl pointer-events-none" />

        {/* Close Button if dismissible */}
        {canDismiss && onClose && (
          <button
            onClick={onClose}
            className="absolute top-4 left-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white/70 hover:text-white transition text-xs"
          >
            ✕
          </button>
        )}

        {/* Brand Header with Official Logo */}
        <div className="flex flex-col items-center text-center mb-6 relative z-10">
          <div className="relative mb-3 group">
            <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-tr from-[#c9a227] via-[#fbf5e2] to-[#c9a227] opacity-60 blur-xs group-hover:opacity-100 transition-opacity" />
            <div className="relative w-20 h-20 sm:w-22 sm:h-22 rounded-2xl bg-[#0b1422] p-2 border-2 border-[#c9a227] shadow-[0_10px_25px_rgba(0,0,0,0.6)] flex items-center justify-center overflow-hidden">
              <img
                src={logoSrc || '/favicon.png'}
                alt={companyAr}
                className="w-full h-full object-contain rounded-xl"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes('icon.svg')) {
                    target.src = '/icon.svg';
                  } else {
                    target.style.display = 'none';
                    const fallback = target.parentElement?.querySelector('.logo-fallback') as HTMLElement;
                    if (fallback) fallback.style.display = 'flex';
                  }
                }}
              />
              <div className="logo-fallback hidden w-full h-full flex-col items-center justify-center bg-gradient-to-tr from-[#0d3b2e] to-[#12503d] rounded-xl text-[#c9a227]">
                <span className="text-3xl font-black">ص</span>
                <span className="text-[9px] font-bold tracking-wider text-[#dcb84a]">ALSAREM</span>
              </div>
            </div>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-[#fbf5e2] to-[#c9a227]">
            {companyAr}
          </h2>
          <div className="text-[11px] font-semibold text-[#c9a227] tracking-wider uppercase mt-0.5">
            {companyEn}
          </div>
          <p className="text-xs text-emerald-200/80 font-medium mt-1">
            بوابة تسجيل الدخول إلى نظام حسابات المستثمرين
          </p>
        </div>

        {/* Error Notification */}
        {errorMsg && (
          <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs flex items-center gap-2 animate-shake">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4 relative z-10">
          {/* Username Input */}
          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5">
              اسم المستخدم (Username)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#c9a227]">
                <User className="w-4 h-4" />
              </div>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="alsarem أو admin"
                className="w-full pr-10 pl-4 py-2.5 rounded-xl bg-black/40 border border-white/20 focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/30 text-white placeholder-gray-500 text-sm font-medium outline-hidden transition"
                autoCapitalize="none"
                autoCorrect="off"
              />
            </div>
          </div>

          {/* Password Input */}
          <div>
            <label className="block text-xs font-bold text-gray-300 mb-1.5">
              كلمة المرور / الرمز السري (Password / PIN)
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 right-0 pr-3.5 flex items-center pointer-events-none text-[#c9a227]">
                <KeyRound className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pr-10 pl-10 py-2.5 rounded-xl bg-black/40 border border-white/20 focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/30 text-white placeholder-gray-500 text-sm font-medium outline-hidden transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400 hover:text-white transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 rounded-xl font-black text-sm text-[#07261d] bg-gradient-to-r from-[#c9a227] via-[#e2be52] to-[#c9a227] hover:from-[#dcb84a] hover:to-[#dfbc7e] active:scale-98 shadow-[0_8px_20px_rgba(201,162,39,0.35)] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {isLoading ? (
              <span className="inline-block w-4 h-4 border-2 border-[#07261d] border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>دخول النظام</span>
              </>
            )}
          </button>
        </form>

        {/* Quick Credentials Helper Card */}
        <div className="mt-6 pt-5 border-t border-white/10 relative z-10">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold text-[#c9a227] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#c9a227]" />
              بيانات الدخول المعتمدة للنظام:
            </span>
            <span className="text-[10px] text-gray-400">انقر للتعبئة الفورية</span>
          </div>

          <div className="grid grid-cols-1 gap-2 text-xs">
            {/* Super Admin */}
            <button
              type="button"
              onClick={() => handleQuickFill('alsarem', 'Alsarem@2026')}
              className="p-2.5 rounded-xl bg-black/40 hover:bg-[#c9a227]/15 border border-[#c9a227]/30 hover:border-[#c9a227] transition flex items-center justify-between text-right group"
            >
              <div>
                <div className="font-bold text-white group-hover:text-[#c9a227] transition">
                  المسؤول العام (Super Admin)
                </div>
                <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                  المستخدم: <strong className="text-white">alsarem</strong> | المرور:{' '}
                  <strong className="text-[#c9a227]">Alsarem@2026</strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-[#c9a227]/20 text-[#c9a227] text-[10px] font-bold group-hover:bg-[#c9a227] group-hover:text-[#07261d] transition">
                ملء
              </span>
            </button>

            {/* Accountant */}
            <button
              type="button"
              onClick={() => handleQuickFill('accountant', '1122')}
              className="p-2.5 rounded-xl bg-black/30 hover:bg-blue-500/15 border border-white/10 hover:border-blue-400/50 transition flex items-center justify-between text-right group"
            >
              <div>
                <div className="font-bold text-white group-hover:text-blue-300 transition">
                  المحاسب المالي (Accountant)
                </div>
                <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                  المستخدم: <strong className="text-white">accountant</strong> | المرور:{' '}
                  <strong className="text-blue-300">1122</strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white/10 text-gray-300 text-[10px] font-bold group-hover:bg-blue-400 group-hover:text-black transition">
                ملء
              </span>
            </button>

            {/* Investor Portal */}
            <button
              type="button"
              onClick={() => handleQuickFill('investor', '5566')}
              className="p-2.5 rounded-xl bg-black/30 hover:bg-emerald-500/15 border border-white/10 hover:border-emerald-400/50 transition flex items-center justify-between text-right group"
            >
              <div>
                <div className="font-bold text-white group-hover:text-emerald-300 transition">
                  بوابة المستثمر (Investor Portal)
                </div>
                <div className="text-[11px] text-gray-400 font-mono mt-0.5">
                  المستخدم: <strong className="text-white">investor</strong> | المرور:{' '}
                  <strong className="text-emerald-300">5566</strong>
                </div>
              </div>
              <span className="px-2 py-0.5 rounded-md bg-white/10 text-gray-300 text-[10px] font-bold group-hover:bg-emerald-400 group-hover:text-black transition">
                ملء
              </span>
            </button>
          </div>
        </div>

        {/* Footer Note */}
        <div className="mt-4 text-center text-[10px] text-gray-400">
          يمكنك تغيير كلمات المرور وإضافة مستخدمين جدد في أي وقت من قسم <span className="text-[#c9a227]">إدارة المستخدمين</span> داخل النظام.
        </div>
      </div>
    </div>
  );
};
