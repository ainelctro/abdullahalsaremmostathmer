import React, { useState, useMemo } from 'react';
import {
  Users,
  UserPlus,
  ShieldCheck,
  ShieldAlert,
  Search,
  Edit2,
  Trash2,
  KeyRound,
  CheckCircle2,
  XCircle,
  Lock,
  Unlock,
  UserCheck,
  Check,
  X,
  Phone,
  Mail,
  Sliders,
  Filter,
  Sparkles,
} from 'lucide-react';
import { AppUser, Investor, Language, UserPermissions, UserRole } from '../types';
import {
  FULL_PERMISSIONS,
  PERMISSION_DEFINITIONS,
  ROLE_CONFIGS,
  isSuperAdmin,
} from '../lib/permissions';

interface UsersViewProps {
  lang: Language;
  users: AppUser[];
  investors?: Investor[];
  currentUserId: string;
  onAddUser: (data: Omit<AppUser, 'id' | 'createdAt'>) => void;
  onEditUser: (id: string, patch: Partial<AppUser>) => void;
  onDeleteUser: (id: string) => void;
  onSwitchUser: (id: string) => void;
  currentUser: AppUser;
}

export const UsersView: React.FC<UsersViewProps> = ({
  lang,
  users,
  investors = [],
  currentUserId,
  onAddUser,
  onEditUser,
  onDeleteUser,
  onSwitchUser,
  currentUser,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deletingUserId, setDeletingUserId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState('');

  // Form State for Add / Edit
  const [formData, setFormData] = useState<{
    name: string;
    username: string;
    role: UserRole;
    pin: string;
    email: string;
    phone: string;
    status: 'active' | 'suspended';
    permissions: UserPermissions;
    avatarColor: string;
    investorId?: string;
  }>({
    name: '',
    username: '',
    role: 'accountant',
    pin: '1234',
    email: '',
    phone: '',
    status: 'active',
    permissions: { ...ROLE_CONFIGS.accountant.defaultPermissions },
    avatarColor: '#c9a227',
    investorId: undefined,
  });

  const [formError, setFormError] = useState('');

  // Stats
  const stats = useMemo(() => {
    const total = users.length;
    const admins = users.filter((u) => u.role === 'admin').length;
    const active = users.filter((u) => u.status === 'active').length;
    const financial = users.filter((u) => u.permissions.canManagePayouts || u.permissions.canManageDeposits).length;
    return { total, admins, active, financial };
  }, [users]);

  // Filtered list
  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.username.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (user.email && user.email.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (user.phone && user.phone.includes(searchTerm));
      const matchRole = roleFilter === 'all' || user.role === roleFilter;
      return matchSearch && matchRole;
    });
  }, [users, searchTerm, roleFilter]);

  const openAddModal = () => {
    setFormData({
      name: '',
      username: '',
      role: 'investor',
      pin: '1234',
      email: '',
      phone: '',
      status: 'active',
      permissions: { ...ROLE_CONFIGS.investor.defaultPermissions },
      avatarColor: ['#0d3b2e', '#c9a227', '#1e40af', '#059669', '#7e22ce'][Math.floor(Math.random() * 5)],
      investorId: undefined,
    });
    setFormError('');
    setIsAddModalOpen(true);
  };

  const openEditModal = (user: AppUser) => {
    setEditingUser(user);
    setFormData({
      name: user.name,
      username: user.username,
      role: user.role,
      pin: user.pin,
      email: user.email || '',
      phone: user.phone || '',
      status: user.status,
      permissions: { ...user.permissions },
      avatarColor: user.avatarColor || '#0d3b2e',
      investorId: user.investorId,
    });
    setFormError('');
  };

  const handleRoleChange = (newRole: UserRole) => {
    const preset = ROLE_CONFIGS[newRole];
    setFormData((prev) => ({
      ...prev,
      role: newRole,
      permissions: newRole === 'admin' ? { ...FULL_PERMISSIONS } : { ...preset.defaultPermissions },
    }));
  };

  const handlePermissionToggle = (key: keyof UserPermissions) => {
    if (formData.role === 'admin') return; // Admins retain all permissions
    setFormData((prev) => {
      const nextPerms = { ...prev.permissions, [key]: !prev.permissions[key] };
      return {
        ...prev,
        role: 'custom',
        permissions: nextPerms,
      };
    });
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim()) {
      setFormError('يرجى إدخال اسم المستخدم الكامل.');
      return;
    }
    if (!formData.username.trim()) {
      setFormError('يرجى إدخال اسم الدخول (Username).');
      return;
    }
    if (!formData.pin || formData.pin.length < 4) {
      setFormError('رمز الدخول (PIN) يجب أن يكون 4 أرقام على الأقل.');
      return;
    }

    // Check username uniqueness
    const normalizedUsername = formData.username.trim().toLowerCase();
    const existing = users.find(
      (u) => u.username.toLowerCase() === normalizedUsername && (!editingUser || u.id !== editingUser.id)
    );
    if (existing) {
      setFormError('اسم الدخول هذا مستخدم بالفعل لمستخدم آخر! يرجى اختيار اسم مستخدم آخر.');
      return;
    }

    if (editingUser) {
      onEditUser(editingUser.id, {
        name: formData.name.trim(),
        username: normalizedUsername,
        role: formData.role,
        pin: formData.pin,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        status: formData.status,
        permissions: formData.permissions,
        avatarColor: formData.avatarColor,
        investorId: formData.investorId,
      });
      setEditingUser(null);
    } else {
      onAddUser({
        name: formData.name.trim(),
        username: normalizedUsername,
        role: formData.role,
        pin: formData.pin,
        email: formData.email.trim() || undefined,
        phone: formData.phone.trim() || undefined,
        status: formData.status,
        permissions: formData.permissions,
        avatarColor: formData.avatarColor,
        investorId: formData.investorId,
        lastLoginAt: null,
      });
      setIsAddModalOpen(false);
    }
  };

  const confirmDelete = () => {
    if (!deletingUserId) return;
    if (deletingUserId === currentUserId) {
      setDeleteError('لا يمكنك حذف الحساب النشط حالياً.');
      return;
    }
    const target = users.find((u) => u.id === deletingUserId);
    if (target && isSuperAdmin(target)) {
      setDeleteError('لا يمكن حذف المسؤول الرئيسي للنظام.');
      return;
    }
    onDeleteUser(deletingUserId);
    setDeletingUserId(null);
    setDeleteError('');
  };

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="p-5 sm:p-6 rounded-3xl bg-gradient-to-br from-[#0d3b2e] to-[#07261d] text-white shadow-xl border border-[#c9a227]/30 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#c9a227]/20 border border-[#c9a227]/40 text-[#c9a227] text-xs font-bold mb-2">
            <ShieldCheck className="w-4 h-4" />
            <span>نظام الصلاحيات المتعددة وإدارة الكوادر (RBAC)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white">إدارة المستخدمين والصلاحيات</h2>
          <p className="text-xs sm:text-sm text-emerald-200 mt-1 max-w-2xl leading-relaxed">
            تخصيص وتحديد الصلاحيات الممنوحة من قِبل مسؤول التطبيق لكل موظف، محاسب، أو مدقق لحماية البيانات المالية وضبط العمليات المحاسبية.
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="w-full md:w-auto px-5 py-3 rounded-2xl font-black text-xs sm:text-sm bg-gradient-to-r from-[#c9a227] to-[#e6bc3b] text-[#07261d] hover:brightness-105 active:scale-98 transition shadow-lg flex items-center justify-center gap-2 shrink-0"
        >
          <UserPlus className="w-5 h-5 text-[#07261d]" />
          <span>إضافة مستخدم جديد</span>
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-bold mb-1">إجمالي المستخدمين</div>
          <div className="text-2xl font-black text-[#0d3b2e]">{stats.total}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">حسابات مسجلة بالنظام</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-bold mb-1">المسؤولون العامون</div>
          <div className="text-2xl font-black text-[#c9a227]">{stats.admins}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">صلاحيات كاملة غير مقيدة</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-bold mb-1">الحسابات النشطة</div>
          <div className="text-2xl font-black text-emerald-600">{stats.active}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">متاح لهم تسجيل الدخول</div>
        </div>
        <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs">
          <div className="text-xs text-gray-500 font-bold mb-1">الصلاحيات المالية</div>
          <div className="text-2xl font-black text-blue-600">{stats.financial}</div>
          <div className="text-[11px] text-gray-400 mt-0.5">توريدات واعتماد صرف</div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="p-4 rounded-2xl bg-white border border-gray-200 shadow-xs flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-md">
          <Search className="w-4 h-4 text-gray-400 absolute right-3.5 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="البحث باسم المستخدم، الاسم الكامل، أو الهاتف..."
            className="w-full pl-4 pr-10 py-2 rounded-xl border border-gray-200 text-xs sm:text-sm focus:outline-none focus:border-[#0d3b2e] bg-gray-50/50"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-gray-400 shrink-0" />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="w-full sm:w-auto px-3 py-2 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 bg-gray-50/50 focus:outline-none"
          >
            <option value="all">كافة الأدوار الوظيفية</option>
            <option value="investor">حساب مستثمر (Investor)</option>
            <option value="accountant">محاسب مالي (Accountant)</option>
            <option value="manager">مدير استثمار (Manager)</option>
            <option value="auditor">مدقق ومراجع (Auditor)</option>
            <option value="admin">مسؤول عام (Admin)</option>
            <option value="custom">صلاحيات مخصصة (Custom)</option>
          </select>
        </div>
      </div>

      {/* Users Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredUsers.map((user) => {
          const isCurrent = user.id === currentUserId;
          const roleConfig = ROLE_CONFIGS[user.role] || ROLE_CONFIGS.custom;
          const isRoot = isSuperAdmin(user);
          const isSuspended = user.status === 'suspended';

          return (
            <div
              key={user.id}
              className={`rounded-3xl p-5 border transition-all duration-200 flex flex-col justify-between gap-4 ${
                isCurrent
                  ? 'bg-gradient-to-br from-white to-emerald-50/40 border-[#0d3b2e] shadow-md ring-2 ring-[#0d3b2e]/10'
                  : isSuspended
                  ? 'bg-gray-50 border-gray-200 opacity-70'
                  : 'bg-white border-gray-200 hover:border-gray-300 shadow-xs hover:shadow-sm'
              }`}
            >
              <div>
                {/* User Top Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-black text-sm shadow-md shrink-0"
                      style={{ backgroundColor: user.avatarColor || '#0d3b2e' }}
                    >
                      {user.name.slice(0, 2)}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <h3 className="font-extrabold text-sm sm:text-base text-gray-900 truncate">
                          {user.name}
                        </h3>
                        {isRoot && (
                          <span className="p-1 rounded-md bg-[#c9a227]/20 text-[#c9a227]" title="المسؤول الرئيسي للنظام">
                            <ShieldCheck className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-gray-400 font-mono mt-0.5">
                        @{user.username}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-black border ${roleConfig.badgeBg} ${roleConfig.badgeText} ${roleConfig.border}`}
                    >
                      {roleConfig.labelAr}
                    </span>
                    {isCurrent && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[#0d3b2e] text-[#c9a227]">
                        الجلسة الحالية
                      </span>
                    )}
                    {isSuspended && (
                      <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-red-100 text-red-700">
                        معطّل مؤقتاً
                      </span>
                    )}
                  </div>
                </div>

                {/* Contact info if available */}
                {(user.phone || user.email) && (
                  <div className="mt-3 pt-3 border-t border-gray-100 text-xs text-gray-600 space-y-1">
                    {user.phone && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <Phone className="w-3 h-3 text-gray-400" />
                        <span className="font-mono">{user.phone}</span>
                      </div>
                    )}
                    {user.email && (
                      <div className="flex items-center gap-2 text-[11px]">
                        <Mail className="w-3 h-3 text-gray-400" />
                        <span className="font-mono truncate">{user.email}</span>
                      </div>
                    )}
                  </div>
                )}

                {/* Key Permissions Checklist Pill */}
                <div className="mt-4 pt-3 border-t border-gray-100">
                  <div className="text-[11px] font-extrabold text-gray-700 mb-2 flex items-center justify-between">
                    <span>الصلاحيات الممنوحة:</span>
                    <span className="text-[10px] text-gray-400 font-mono">
                      {user.role === 'admin'
                        ? 'كاملة (10/10)'
                        : `${Object.values(user.permissions).filter(Boolean).length}/10`}
                    </span>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {user.permissions.canManageUsers && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-purple-50 text-purple-800 border border-purple-200">
                        إدارة المستخدمين
                      </span>
                    )}
                    {user.permissions.canManageInvestors && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                        المستثمرون
                      </span>
                    )}
                    {user.permissions.canManageDeposits && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200">
                        سندات القبض
                      </span>
                    )}
                    {user.permissions.canManagePayouts && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                        اعتماد الصرف
                      </span>
                    )}
                    {user.permissions.canViewReports && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-gray-100 text-gray-700">
                        التقارير
                      </span>
                    )}
                    {user.permissions.canEditSettings && (
                      <span className="px-2 py-0.5 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                        إعدادات النظام
                      </span>
                    )}
                  </div>
                </div>

                {/* Linked Investor Profile Badge */}
                {user.investorId && (
                  <div className="mt-3 p-2.5 rounded-xl bg-purple-50 border border-purple-200/80 text-xs flex items-center justify-between">
                    <span className="font-bold text-purple-900 flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-purple-700" />
                      <span>حساب مستثمر مرتبط:</span>
                    </span>
                    <span className="font-extrabold text-[#0d3b2e] bg-white px-2.5 py-0.5 rounded-lg border border-purple-200 shadow-2xs font-mono">
                      {investors.find((i) => i.id === user.investorId)?.nameAr || user.investorId}
                    </span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="pt-3 border-t border-gray-100 flex items-center justify-between gap-2">
                {!isCurrent ? (
                  <button
                    onClick={() => onSwitchUser(user.id)}
                    disabled={isSuspended}
                    className="flex-1 py-1.5 px-3 rounded-xl text-xs font-black bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 active:scale-98 transition flex items-center justify-center gap-1.5 border border-emerald-200 disabled:opacity-40"
                  >
                    <UserCheck className="w-3.5 h-3.5" />
                    <span>تبديل لهذا الحساب</span>
                  </button>
                ) : (
                  <div className="flex-1 py-1.5 text-center text-xs font-bold text-emerald-800 bg-emerald-50 rounded-xl">
                    ✓ أنت تعمل بهذا الحساب الآن
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <button
                    onClick={() => openEditModal(user)}
                    className="p-2 rounded-xl text-gray-600 hover:text-[#0d3b2e] hover:bg-gray-100 transition"
                    title="تعديل المستخدم والصلاحيات"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>

                  {!isRoot && !isCurrent && (
                    <button
                      onClick={() => setDeletingUserId(user.id)}
                      className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                      title="حذف المستخدم"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredUsers.length === 0 && (
        <div className="text-center py-12 bg-white rounded-3xl border border-gray-200">
          <Users className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-gray-700">لم يتم العثور على مستخدمين</h3>
          <p className="text-xs text-gray-400 mt-1">جرب تغيير كلمات البحث أو تصفية الأدوار.</p>
        </div>
      )}

      {/* Add / Edit Modal */}
      {(isAddModalOpen || editingUser) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-2xl shadow-2xl border border-gray-200 overflow-hidden my-6">
            <div className="p-5 sm:p-6 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
              <div>
                <h3 className="font-black text-base sm:text-lg">
                  {editingUser ? 'تعديل المستخدم والصلاحيات الممنوحة' : 'إضافة مستخدم جديد للنظام'}
                </h3>
                <p className="text-xs text-emerald-200 mt-0.5">
                  تمنح الصلاحيات حصراً وتدار من قِبل مسؤول التطبيق
                </p>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingUser(null);
                }}
                className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="p-4 sm:p-6 space-y-5 max-h-[78dvh] overflow-y-auto overscroll-contain">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs font-bold flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Basic Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    الاسم الكامل <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="مثال: خالد المنصور"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    اسم الدخول (Username) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    placeholder="مثال: khalid.acc"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    رمز الدخول (PIN) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    inputMode="numeric"
                    maxLength={6}
                    value={formData.pin}
                    onChange={(e) => setFormData({ ...formData, pin: e.target.value })}
                    placeholder="4 أرقام على الأقل (مثال: 1234)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-extrabold text-gray-700 mb-1">
                    الدور الوظيفي <span className="text-red-500">*</span>
                  </label>
                  <select
                    value={formData.role}
                    onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-bold focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                  >
                    <option value="investor">حساب مستثمر (Investor Portal)</option>
                    <option value="accountant">محاسب مالي (Accountant)</option>
                    <option value="manager">مدير استثمار (Manager)</option>
                    <option value="auditor">مدقق ومراجع (Auditor)</option>
                    <option value="admin">مسؤول عام (Admin)</option>
                    <option value="custom">صلاحيات مخصصة (Custom)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">رقم الجوال (اختياري)</label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="+966 5x xxx xxxx"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">البريد الإلكتروني (اختياري)</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="khalid@alsarem.net"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-gray-300 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                  />
                </div>

                {/* Link to Investor Profile */}
                {formData.role === 'investor' && (
                  <div className="sm:col-span-2 p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-300 space-y-2">
                    <label className="block text-xs font-black text-[#0d3b2e]">
                      ربط حساب المستخدم بملف المستثمر في النظام:
                    </label>
                    <select
                      value={formData.investorId || ''}
                      onChange={(e) => {
                        const invId = e.target.value;
                        const inv = investors.find((i) => i.id === invId);
                        setFormData((prev) => ({
                          ...prev,
                          investorId: invId || undefined,
                          name: inv ? inv.nameAr : prev.name,
                          phone: inv ? inv.phone : prev.phone,
                          email: inv ? inv.email : prev.email,
                          username:
                            inv && (!prev.username || prev.username === 'investor')
                              ? `inv_${inv.accountNo.toLowerCase().replace(/[^a-z0-9]/g, '')}`
                              : prev.username,
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-emerald-300 text-xs sm:text-sm font-bold bg-white focus:outline-none focus:ring-2 focus:ring-[#0d3b2e]"
                    >
                      <option value="">-- اختر المستثمر لربط حسابه --</option>
                      {investors.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {inv.nameAr} ({inv.accountNo}) - {inv.phone}
                        </option>
                      ))}
                    </select>
                    <p className="text-[11px] text-emerald-800 leading-relaxed">
                      💡 سيتاح لهذا المستثمر استعراض محفظته الاستثمارية وسندات القبض ومواعيد صرف أرباحه الخاصة فقط.
                    </p>
                  </div>
                )}
              </div>

              {/* Status Toggle */}
              {editingUser && !isSuperAdmin(editingUser) && (
                <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-gray-800 block">حالة الحساب</span>
                    <span className="text-[11px] text-gray-500">
                      يمكن تعطيل الحساب مؤقتاً لمنع المستخدم من الدخول للنظام.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setFormData({
                        ...formData,
                        status: formData.status === 'active' ? 'suspended' : 'active',
                      })
                    }
                    className={`px-3 py-1.5 rounded-xl text-xs font-black transition flex items-center gap-1.5 ${
                      formData.status === 'active'
                        ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                        : 'bg-red-100 text-red-800 border border-red-300'
                    }`}
                  >
                    {formData.status === 'active' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <XCircle className="w-3.5 h-3.5" />}
                    <span>{formData.status === 'active' ? 'حساب نشط' : 'حساب معطّل'}</span>
                  </button>
                </div>
              )}

              {/* Fine-grained Permissions Matrix */}
              <div className="pt-3 border-t border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <h4 className="text-xs sm:text-sm font-black text-gray-900 flex items-center gap-1.5">
                      <Sliders className="w-4 h-4 text-[#c9a227]" />
                      <span>مصفوفة الصلاحيات التفصيلية:</span>
                    </h4>
                    <p className="text-[11px] text-gray-500 mt-0.5">
                      {formData.role === 'admin'
                        ? 'المسؤول العام يحصل على كافة الصلاحيات حكماً.'
                        : 'يمكنك تفعيل أو إلغاء أي صلاحية بشكل منفرد لهذا المستخدم.'}
                    </p>
                  </div>

                  {formData.role !== 'admin' && (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            role: 'custom',
                            permissions: { ...FULL_PERMISSIONS, canManageUsers: false },
                          })
                        }
                        className="text-[10px] font-bold text-emerald-800 hover:underline"
                      >
                        تحديد الكل
                      </button>
                      <span className="text-gray-300">·</span>
                      <button
                        type="button"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            role: 'custom',
                            permissions: Object.keys(formData.permissions).reduce(
                              (acc, k) => ({ ...acc, [k]: false }),
                              {} as UserPermissions
                            ),
                          })
                        }
                        className="text-[10px] font-bold text-gray-500 hover:underline"
                      >
                        إلغاء الكل
                      </button>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  {PERMISSION_DEFINITIONS.map((perm) => {
                    const isGranted = formData.permissions[perm.key];
                    const isDisabled = formData.role === 'admin';

                    return (
                      <label
                        key={perm.key}
                        className={`p-3 rounded-2xl border transition flex items-start gap-3 cursor-pointer ${
                          isGranted
                            ? 'bg-emerald-50/50 border-emerald-300'
                            : 'bg-white border-gray-200 hover:border-gray-300'
                        } ${isDisabled ? 'opacity-80 cursor-default' : ''}`}
                      >
                        <input
                          type="checkbox"
                          checked={isGranted}
                          disabled={isDisabled}
                          onChange={() => handlePermissionToggle(perm.key)}
                          className="mt-1 w-4 h-4 text-[#0d3b2e] rounded-md focus:ring-0 cursor-pointer disabled:cursor-default"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-gray-900">{perm.titleAr}</span>
                            {perm.category === 'admin' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-purple-100 text-purple-800">
                                مسؤول
                              </span>
                            )}
                            {perm.category === 'financial' && (
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-blue-100 text-blue-800">
                                مالي
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-gray-500 mt-0.5 leading-relaxed">{perm.descAr}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-gray-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-gray-200 text-gray-800 hover:bg-gray-300 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl text-xs font-black bg-[#0d3b2e] text-white hover:bg-[#12503d] active:scale-98 transition shadow-md"
                >
                  {editingUser ? 'حفظ التعديلات' : 'إضافة المستخدم'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingUserId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 bg-black/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-gray-200 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6" />
            </div>
            <h3 className="font-black text-base text-gray-900">تأكيد حذف المستخدم</h3>
            {deleteError ? (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-bold text-red-700">
                {deleteError}
              </div>
            ) : (
              <p className="text-xs text-gray-600 leading-relaxed">
                هل أنت متأكد من رغبتك في حذف هذا المستخدم نهائياً؟ لن يتمكن من تسجيل الدخول للنظام بعد الآن.
              </p>
            )}
            <div className="flex gap-2 justify-center pt-2">
              <button
                onClick={() => {
                  setDeletingUserId(null);
                  setDeleteError('');
                }}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-gray-200 text-gray-800 hover:bg-gray-300"
              >
                {deleteError ? 'إغلاق' : 'إلغاء'}
              </button>
              {!deleteError && (
                <button
                  onClick={confirmDelete}
                  className="px-5 py-2 rounded-xl text-xs font-black bg-red-600 text-white hover:bg-red-700 shadow-sm"
                >
                  تأكيد الحذف
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
