import React, { useState } from 'react';
import {
  Users,
  ShieldCheck,
  Check,
  KeyRound,
  X,
  UserCheck,
  Lock,
  Sparkles,
  LogIn,
} from 'lucide-react';
import { AppUser } from '../types';
import { ROLE_CONFIGS } from '../lib/permissions';

interface UserSwitchModalProps {
  isOpen: boolean;
  onClose: () => void;
  users: AppUser[];
  currentUserId: string;
  onSwitchUser: (userId: string) => void;
  onOpenUserManagement?: () => void;
  onOpenLogin?: () => void;
  canManageUsers?: boolean;
}

export const UserSwitchModal: React.FC<UserSwitchModalProps> = ({
  isOpen,
  onClose,
  users,
  currentUserId,
  onSwitchUser,
  onOpenUserManagement,
  onOpenLogin,
  canManageUsers,
}) => {
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [quickSwitchMode, setQuickSwitchMode] = useState(false);

  if (!isOpen) return null;

  const currentUser = users.find((u) => u.id === currentUserId) || users[0];
  const selectedUser = users.find((u) => u.id === selectedUserId);

  const handleSelectUser = (user: AppUser) => {
    if (user.id === currentUserId) return;
    if (user.status === 'suspended') {
      setPinError('هذا الحساب معطّل مؤقتاً، يرجى مراجعة مسؤول النظام لتفعيله.');
      return;
    }

    if (quickSwitchMode || !user.pin) {
      onSwitchUser(user.id);
      onClose();
      return;
    }

    setSelectedUserId(user.id);
    setPinInput('');
    setPinError('');
  };

  const handleConfirmPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;

    if (selectedUser.pin && pinInput !== selectedUser.pin) {
      setPinError('رمز الدخول (PIN) غير صحيح! حاول مرة أخرى.');
      return;
    }

    onSwitchUser(selectedUser.id);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-gray-200 overflow-hidden my-6">
        {/* Header */}
        <div className="p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-2xl bg-white/10 text-[#c9a227] shadow-inner">
              <UserCheck className="w-5 h-5" />
            </span>
            <div>
              <h3 className="font-black text-base sm:text-lg">تبديل المستخدم الحالي</h3>
              <p className="text-xs text-emerald-200 mt-0.5">
                تغيير جلسة العمل لتطبيق الصلاحيات المخصصة لكل دور
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 sm:p-5 space-y-5 max-h-[76dvh] overflow-y-auto overscroll-contain">
          {/* Active User Card */}
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-md"
                style={{ backgroundColor: currentUser?.avatarColor || '#0d3b2e' }}
              >
                {currentUser?.name.slice(0, 2) || 'م'}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold text-sm text-[#0d3b2e]">{currentUser?.name}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-[#0d3b2e] text-[#c9a227]">
                    نشط الآن
                  </span>
                </div>
                <div className="text-xs text-gray-500 font-mono mt-0.5">
                  @{currentUser?.username} · {ROLE_CONFIGS[currentUser?.role || 'custom']?.labelAr}
                </div>
              </div>
            </div>
          </div>

          {/* Login with Username & Password Button */}
          {onOpenLogin && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLogin();
              }}
              className="w-full py-2.5 px-3 rounded-2xl bg-gradient-to-r from-[#0d3b2e] to-[#12503d] text-white font-bold text-xs flex items-center justify-center gap-2 hover:brightness-110 active:scale-98 transition shadow-xs border border-[#c9a227]/40"
            >
              <LogIn className="w-4 h-4 text-[#c9a227]" />
              <span>تسجيل الدخول باسم مستخدم وكلمة مرور</span>
            </button>
          )}

          {/* User PIN Prompt Modal if selecting user */}
          {selectedUser ? (
            <form onSubmit={handleConfirmPin} className="p-4 rounded-2xl bg-gray-50 border border-gray-200 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-gray-700 flex items-center gap-1.5">
                  <KeyRound className="w-4 h-4 text-[#c9a227]" />
                  <span>أدخل رمز الدخول (PIN) لحساب: <strong>{selectedUser.name}</strong></span>
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedUserId(null)}
                  className="text-xs text-gray-400 hover:text-gray-600 font-bold"
                >
                  إلغاء
                </button>
              </div>

              <div>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={6}
                  value={pinInput}
                  onChange={(e) => {
                    setPinInput(e.target.value);
                    setPinError('');
                  }}
                  autoFocus
                  placeholder={`رمز PIN المكون من 4 أرقام (الافتراضي: ${selectedUser.pin || '1234'})`}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-[#0d3b2e] text-center font-mono text-lg tracking-widest"
                />
                {pinError && <p className="text-xs text-red-600 mt-1 font-bold">{pinError}</p>}
                <p className="text-[11px] text-gray-400 mt-1 text-center">
                  رمز الدخول التجريبي الافتراضي: <code className="font-bold text-gray-700">{selectedUser.pin}</code>
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-xs"
                >
                  تأكيد وتسجيل الدخول
                </button>
                <button
                  type="button"
                  onClick={() => {
                    // Quick bypass for ease of demonstration
                    onSwitchUser(selectedUser.id);
                    onClose();
                  }}
                  className="px-3 py-2.5 rounded-xl font-bold text-xs bg-amber-100 text-amber-900 hover:bg-amber-200 transition"
                  title="دخول مباشر بدون إدخال الرمز"
                >
                  دخول سريع
                </button>
              </div>
            </form>
          ) : (
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-xs font-black text-gray-700">اختر المستخدم المطلوب للتبديل إليه:</span>
                <button
                  type="button"
                  onClick={() => setQuickSwitchMode(!quickSwitchMode)}
                  className="text-[11px] text-emerald-800 hover:underline font-bold flex items-center gap-1"
                >
                  <Sparkles className="w-3 h-3 text-[#c9a227]" />
                  <span>{quickSwitchMode ? 'تفعيل طلب PIN' : 'التبديل الفوري بدون PIN'}</span>
                </button>
              </div>

              <div className="space-y-2">
                {users.map((user) => {
                  const isCurrent = user.id === currentUserId;
                  const roleConfig = ROLE_CONFIGS[user.role] || ROLE_CONFIGS.custom;
                  const isSuspended = user.status === 'suspended';

                  return (
                    <button
                      key={user.id}
                      type="button"
                      disabled={isCurrent || isSuspended}
                      onClick={() => handleSelectUser(user)}
                      className={`w-full p-3.5 rounded-2xl border text-right transition flex items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-emerald-50/40 border-emerald-300 opacity-80 cursor-default'
                          : isSuspended
                          ? 'bg-gray-100 border-gray-200 opacity-60 cursor-not-allowed'
                          : 'bg-white border-gray-200 hover:border-[#0d3b2e] hover:shadow-md cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-white font-black text-xs shrink-0 shadow-xs"
                          style={{ backgroundColor: user.avatarColor || '#0d3b2e' }}
                        >
                          {user.name.slice(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-extrabold text-xs sm:text-sm text-gray-900 truncate">
                              {user.name}
                            </span>
                            {user.role === 'admin' && (
                              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                            <span className="text-[11px] text-gray-400 font-mono">@{user.username}</span>
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${roleConfig.badgeBg} ${roleConfig.badgeText}`}>
                              {roleConfig.labelAr}
                            </span>
                            {user.role === 'investor' && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-md font-bold text-purple-700 bg-purple-50 border border-purple-200">
                                بوابة مستثمر
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="shrink-0 text-left">
                        {isCurrent ? (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-100/70 px-2.5 py-1 rounded-lg">
                            <Check className="w-3.5 h-3.5" />
                            <span>الحالي</span>
                          </span>
                        ) : isSuspended ? (
                          <span className="text-[11px] font-bold text-gray-500 bg-gray-200 px-2 py-1 rounded-lg">
                            معطّل
                          </span>
                        ) : (
                          <span className="text-xs font-bold text-[#0d3b2e] bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-lg hover:bg-emerald-100">
                            تبديل ←
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
          {canManageUsers && onOpenUserManagement ? (
            <button
              onClick={() => {
                onClose();
                onOpenUserManagement();
              }}
              className="text-xs font-black text-[#0d3b2e] hover:underline flex items-center gap-1.5"
            >
              <Users className="w-4 h-4 text-[#c9a227]" />
              <span>إدارة كافة المستخدمين والصلاحيات ←</span>
            </button>
          ) : (
            <span className="text-[11px] text-gray-400">
              صلاحية إدارة المستخدمين مقتصرة على مسؤول النظام
            </span>
          )}

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-bold bg-gray-200 text-gray-800 hover:bg-gray-300 transition"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
