import React, { useState, useMemo } from 'react';
import {
  Users,
  Crown,
  ShieldCheck,
  PlusCircle,
  FileSpreadsheet,
  Trash2,
  Edit,
  DollarSign,
  TrendingUp,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Award,
  Layers,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import {
  Deposit,
  Investor,
  Language,
  Payout,
  Team,
  TeamLeaderPermissions,
  AppUser,
} from '../types';
import { DICTIONARY, formatCurrency, formatDate } from '../lib/i18n';
import { CalcUtil } from '../lib/calc';
import { DEFAULT_TEAM_LEADER_PERMISSIONS } from '../lib/permissions';

interface TeamsViewProps {
  lang: Language;
  teams: Team[];
  investors: Investor[];
  deposits: Deposit[];
  payouts: Payout[];
  currentUser?: AppUser;
  calcEngine?: any;
  onCreateTeam: (teamData: Omit<Team, 'id' | 'createdAt'>) => void;
  onUpdateTeam: (id: string, patch: Partial<Team>) => void;
  onDeleteTeam: (id: string) => void;
  onOpenStatement?: (investorId: string) => void;
  onDepositForInvestor?: (investorId: string) => void;
  onRequestPayoutForInvestor?: (investorId: string) => void;
  onOpenTeamReport?: (teamId: string) => void;
  currentUserId?: string;
  isLeaderView?: boolean;
}

export const TeamsView: React.FC<TeamsViewProps> = ({
  lang,
  teams,
  investors,
  deposits,
  payouts,
  currentUser,
  calcEngine,
  onCreateTeam,
  onUpdateTeam,
  onDeleteTeam,
  onOpenStatement,
  onDepositForInvestor,
  onRequestPayoutForInvestor,
  onOpenTeamReport,
  currentUserId,
  isLeaderView = false,
}) => {
  const t = (k: string) => DICTIONARY[lang][k] || k;

  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);

  // Form state
  const [nameAr, setNameAr] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [code, setCode] = useState('');
  const [leaderId, setLeaderId] = useState('');
  const [selectedMemberIds, setSelectedMemberIds] = useState<string[]>([]);
  const [description, setDescription] = useState('');
  const [leaderPermissions, setLeaderPermissions] = useState<TeamLeaderPermissions>({
    ...DEFAULT_TEAM_LEADER_PERMISSIONS,
  });

  const [expandedTeamId, setExpandedTeamId] = useState<string | null>(null);

  const visibleTeams = useMemo(() => {
    if (isLeaderView && currentUser?.investorId) {
      return teams.filter((tm) => tm.leaderId === currentUser.investorId);
    }
    return teams;
  }, [teams, isLeaderView, currentUser?.investorId]);

  // Calculate stats for each team
  const teamsWithStats = useMemo(() => {
    return visibleTeams.map((team) => {
      const allTeamInvestorIds = Array.from(new Set([team.leaderId, ...team.memberIds]));
      const teamInvestors = investors.filter((inv) => allTeamInvestorIds.includes(inv.id));
      const leader = investors.find((inv) => inv.id === team.leaderId);

      const teamDeposits = deposits.filter((d) => allTeamInvestorIds.includes(d.investorId));
      const totalCapital = teamDeposits.reduce((sum, d) => sum + d.amount, 0);

      // Estimate monthly profit across team
      const monthlyProfit = teamDeposits.reduce((sum, d) => {
        const inv = teamInvestors.find((i) => i.id === d.investorId);
        const rate = inv?.rate || 45;
        return sum + (d.amount * (rate / 100)) / 12;
      }, 0);

      return {
        ...team,
        leader,
        teamInvestors,
        totalCapital,
        monthlyProfit: Math.round(monthlyProfit),
        membersCount: allTeamInvestorIds.length,
      };
    });
  }, [visibleTeams, investors, deposits]);

  const filteredTeams = useMemo(() => {
    if (!searchTerm.trim()) return teamsWithStats;
    const q = searchTerm.toLowerCase();
    return teamsWithStats.filter((tw) => {
      const matchName = tw.nameAr.toLowerCase().includes(q) || tw.nameEn.toLowerCase().includes(q);
      const matchCode = tw.code.toLowerCase().includes(q);
      const matchLeader = tw.leader?.nameAr.toLowerCase().includes(q) || tw.leader?.nameEn.toLowerCase().includes(q);
      return matchName || matchCode || matchLeader;
    });
  }, [teamsWithStats, searchTerm]);

  // Overall statistics
  const totalTeamsCount = visibleTeams.length;
  const totalMembersInTeams = useMemo(() => {
    const ids = new Set<string>();
    visibleTeams.forEach((tm) => {
      if (tm.leaderId) ids.add(tm.leaderId);
      tm.memberIds.forEach((m) => ids.add(m));
    });
    return ids.size;
  }, [visibleTeams]);

  const totalTeamsCapital = useMemo(() => {
    return teamsWithStats.reduce((sum, tm) => sum + tm.totalCapital, 0);
  }, [teamsWithStats]);

  const openCreateModal = () => {
    setEditingTeamId(null);
    setNameAr('');
    setNameEn('');
    setCode(`TEAM-${String(teams.length + 1).padStart(2, '0')}`);
    setLeaderId(investors[0]?.id || '');
    setSelectedMemberIds([]);
    setDescription('');
    setLeaderPermissions({ ...DEFAULT_TEAM_LEADER_PERMISSIONS });
    setIsModalOpen(true);
  };

  const openEditModal = (team: Team) => {
    setEditingTeamId(team.id);
    setNameAr(team.nameAr);
    setNameEn(team.nameEn);
    setCode(team.code);
    setLeaderId(team.leaderId);
    setSelectedMemberIds([...team.memberIds]);
    setDescription(team.description || '');
    setLeaderPermissions(team.leaderPermissions || { ...DEFAULT_TEAM_LEADER_PERMISSIONS });
    setIsModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) {
      alert('يرجى إدخال اسم الفريق');
      return;
    }
    if (!leaderId) {
      alert('يرجى اختيار قائد الفريق من قائمة المستثمرين');
      return;
    }

    if (editingTeamId) {
      onUpdateTeam(editingTeamId, {
        nameAr,
        nameEn: nameEn || nameAr,
        code,
        leaderId,
        memberIds: selectedMemberIds,
        description,
        leaderPermissions,
        updatedAt: new Date().toISOString(),
      });
    } else {
      onCreateTeam({
        nameAr,
        nameEn: nameEn || nameAr,
        code: code || `TEAM-${String(teams.length + 1).padStart(2, '0')}`,
        leaderId,
        memberIds: selectedMemberIds,
        description,
        leaderPermissions,
      });
    }

    setIsModalOpen(false);
  };

  const toggleMemberSelection = (invId: string) => {
    if (invId === leaderId) return; // Leader cannot be in regular member list
    setSelectedMemberIds((prev) =>
      prev.includes(invId) ? prev.filter((id) => id !== invId) : [...prev, invId]
    );
  };

  return (
    <div className="space-y-5" dir="rtl">
      {/* Top Banner & Stats Header */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border border-[#e2e7e4] shadow-xs flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="p-2.5 rounded-2xl bg-gradient-to-tr from-[#0d3b2e] to-[#12503d] text-[#c9a227] shadow-sm">
              <Users className="w-5 h-5 sm:w-6 sm:h-6" />
            </span>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-[#0d3b2e]">
                الفرق والمجموعات الاستثمارية
              </h2>
              <p className="text-xs text-gray-500 mt-0.5">
                إنشاء فرق بقيادة مستثمرين وتعيين صلاحيات قيادية مخصصة لإدارة المحافظ المشتركة
              </p>
            </div>
          </div>
        </div>

        {!isLeaderView && (
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={openCreateModal}
              className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-black bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white hover:brightness-110 active:scale-98 transition shadow-sm border border-[#c9a227]/40 cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#c9a227]" />
              <span>إنشاء فريق استثماري جديد</span>
            </button>
          </div>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-bold text-gray-600">إجمالي الفرق</span>
            <Layers className="w-4 h-4 text-[#c9a227]" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#0d3b2e]">{totalTeamsCount}</div>
          <div className="text-[11px] text-gray-500 mt-1">مجموعة معتمدة</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-bold text-gray-600">أعضاء الفرق</span>
            <Users className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#0d3b2e]">{totalMembersInTeams}</div>
          <div className="text-[11px] text-gray-500 mt-1">مستثمر منضم لفرق</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-bold text-gray-600">رؤوس أموال الفرق</span>
            <DollarSign className="w-4 h-4 text-[#c9a227]" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#0d3b2e]">
            {formatCurrency(totalTeamsCapital, lang)}
          </div>
          <div className="text-[11px] text-gray-500 mt-1">إجمالي التوريدات</div>
        </div>

        <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-xs">
          <div className="flex items-center justify-between text-gray-400 mb-2">
            <span className="text-xs font-bold text-gray-600">قادة الفرق</span>
            <Crown className="w-4 h-4 text-[#c9a227]" />
          </div>
          <div className="text-xl sm:text-2xl font-black text-[#0d3b2e]">{teams.length}</div>
          <div className="text-[11px] text-gray-500 mt-1">بصلاحيات أعلى</div>
        </div>
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-3 border border-gray-100 shadow-xs flex items-center gap-2">
        <Search className="w-4 h-4 text-gray-400 shrink-0 mr-1" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="ابحث عن فريق، قائد الفريق، أو كود الفريق..."
          className="w-full text-xs sm:text-sm outline-hidden placeholder-gray-400"
        />
        {searchTerm && (
          <button
            onClick={() => setSearchTerm('')}
            className="p-1 rounded-md text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Teams Grid / List */}
      {filteredTeams.length === 0 ? (
        <div className="bg-white rounded-3xl p-10 border border-gray-100 shadow-xs text-center space-y-3">
          <div className="w-16 h-16 rounded-3xl bg-emerald-50 text-[#0d3b2e] flex items-center justify-center mx-auto shadow-inner">
            <Users className="w-8 h-8 text-[#c9a227]" />
          </div>
          <h3 className="font-extrabold text-gray-900 text-base">لا توجد فرق استثمارية مسجلة</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto">
            يمكنك إنشاء أول فريق استثماري وتعيين قائد له من بين المستثمرين لتفويضه بمتابعة محفظة أعضائه.
          </p>
          {!isLeaderView && (
            <button
              onClick={openCreateModal}
              className="mt-2 inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-sm"
            >
              <PlusCircle className="w-4 h-4 text-[#c9a227]" />
              <span>إنشاء فريق الآن</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredTeams.map((team) => {
            const isExpanded = expandedTeamId === team.id;
            return (
              <div
                key={team.id}
                className="bg-white rounded-3xl border border-gray-200/80 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
              >
                {/* Team Card Header */}
                <div className="p-5 border-b border-gray-100 bg-gradient-to-r from-gray-50/80 via-white to-gray-50/50">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-[#0d3b2e] to-[#12503d] text-white flex items-center justify-center font-black text-sm shadow-md shrink-0 border border-[#c9a227]/40">
                        <Users className="w-6 h-6 text-[#c9a227]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-black text-base text-gray-900">{team.nameAr}</h3>
                          <span className="px-2 py-0.5 rounded-md bg-[#0d3b2e]/10 text-[#0d3b2e] font-mono font-bold text-[10px]">
                            {team.code}
                          </span>
                        </div>
                        <div className="text-[11px] text-gray-500 font-medium">
                          {team.nameEn}
                        </div>
                      </div>
                    </div>

                    {!isLeaderView && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => openEditModal(team)}
                          className="p-1.5 rounded-lg text-gray-500 hover:text-[#0d3b2e] hover:bg-emerald-50 transition"
                          title="تعديل بيانات الفريق والصلاحيات"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => {
                            if (confirm(`هل أنت متأكد من حذف ${team.nameAr}؟`)) {
                              onDeleteTeam(team.id);
                            }
                          }}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition"
                          title="حذف الفريق"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Leader Card Section */}
                  <div className="mt-4 p-3 rounded-2xl bg-gradient-to-r from-[#0d3b2e] via-[#12503d] to-[#07261d] text-white flex items-center justify-between shadow-xs border border-[#c9a227]/40">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-[#c9a227] text-[#07261d] flex items-center justify-center font-black text-xs shadow-inner shrink-0">
                        <Crown className="w-5 h-5 text-[#07261d]" />
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] px-1.5 py-0.2 rounded-md bg-[#c9a227] text-[#07261d] font-bold">
                            قائد الفريق
                          </span>
                          <span className="font-black text-xs text-white">
                            {team.leader ? (lang === 'ar' ? team.leader.nameAr : team.leader.nameEn) : 'غير معين'}
                          </span>
                        </div>
                        <div className="text-[10px] text-emerald-200 font-mono mt-0.5">
                          رقم الحساب: {team.leader?.accountNo || '—'} · النسبة: {team.leader?.rate}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {team.leader && onOpenStatement && (
                        <button
                          onClick={() => onOpenStatement(team.leader!.id)}
                          className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-[#fbf5e2] text-[10px] font-bold transition flex items-center gap-1 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3 h-3 text-[#c9a227]" />
                          <span>كشف القائد</span>
                        </button>
                      )}
                      {onOpenTeamReport && (!isLeaderView || team.leaderPermissions.canExportTeamReports) && (
                        <button
                          onClick={() => onOpenTeamReport(team.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#c9a227] hover:bg-[#dfbc7e] text-[#07261d] text-[10px] font-black transition flex items-center gap-1 cursor-pointer"
                        >
                          <FileSpreadsheet className="w-3 h-3 text-[#07261d]" />
                          <span>تقرير الفريق</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Team Financial Stats */}
                {(!isLeaderView || team.leaderPermissions.canViewTeamPortfolio) ? (
                  <div className="p-4 grid grid-cols-3 gap-2 text-center bg-gray-50/50 border-b border-gray-100 text-xs">
                    <div>
                      <span className="text-[10px] text-gray-500 block">إجمالي رأس المال</span>
                      <strong className="text-sm font-black text-[#0d3b2e]">
                        {formatCurrency(team.totalCapital, lang)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block">الربح الشهري المقدر</span>
                      <strong className="text-sm font-black text-emerald-700">
                        {formatCurrency(team.monthlyProfit, lang)}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-gray-500 block">عدد الأعضاء</span>
                      <strong className="text-sm font-black text-gray-800">
                        {team.membersCount} مستثمر
                      </strong>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 text-center bg-gray-50/50 border-b border-gray-100 text-[11px] text-gray-500">
                    عدد الأعضاء المسجلين: <strong className="text-[#0d3b2e]">{team.membersCount} مستثمر</strong>
                  </div>
                )}

                {/* Leader Elevated Permissions Pills */}
                <div className="p-4 space-y-2">
                  <div className="text-[11px] font-bold text-gray-700 flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#c9a227]" />
                    <span>صلاحيات قائد الفريق الممنوحة:</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px]">
                    {team.leaderPermissions.canViewTeamPortfolio && (
                      <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                        ✓ محفظة الفريق
                      </span>
                    )}
                    {team.leaderPermissions.canViewMemberStatements && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-800 border border-blue-200 font-medium">
                        ✓ كشوف حساب الأعضاء
                      </span>
                    )}
                    {team.leaderPermissions.canRequestTeamPayouts && (
                      <span className="px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                        ✓ طلبات صرف الأرباح
                      </span>
                    )}
                    {team.leaderPermissions.canRegisterTeamDeposits && (
                      <span className="px-2 py-0.5 rounded-md bg-purple-50 text-purple-800 border border-purple-200 font-medium">
                        ✓ تسجيل توريدات
                      </span>
                    )}
                    {team.leaderPermissions.canExportTeamReports && (
                      <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-medium">
                        ✓ تصدير التقارير
                      </span>
                    )}
                  </div>
                </div>

                {/* Members Accordion */}
                <div className="p-3 bg-white border-t border-gray-100">
                  <button
                    onClick={() => setExpandedTeamId(isExpanded ? null : team.id)}
                    className="w-full flex items-center justify-between text-xs font-bold text-gray-700 hover:text-[#0d3b2e] transition p-1"
                  >
                    <span>أعضاء الفريق ({team.teamInvestors.length} مستثمر)</span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>

                  {isExpanded && (
                    <div className="mt-3 divide-y divide-gray-100 max-h-56 overflow-y-auto">
                      {team.teamInvestors.map((member) => {
                        const isLeader = member.id === team.leaderId;
                        const memberDeps = deposits.filter((d) => d.investorId === member.id);
                        const memberCapital = memberDeps.reduce((s, d) => s + d.amount, 0);
                        const canSeeStatement = !isLeaderView || team.leaderPermissions.canViewMemberStatements || isLeader;
                        const canDeposit = !isLeaderView || team.leaderPermissions.canRegisterTeamDeposits;
                        const canPayout = !isLeaderView || team.leaderPermissions.canRequestTeamPayouts;

                        return (
                          <div
                            key={member.id}
                            className="py-2.5 flex items-center justify-between gap-2 text-xs hover:bg-gray-50/70 px-2 rounded-lg transition"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              {isLeader ? (
                                <Crown className="w-3.5 h-3.5 text-[#c9a227] shrink-0" />
                              ) : (
                                <span className="w-2 h-2 rounded-full bg-gray-300 shrink-0" />
                              )}
                              <div className="truncate">
                                <span className="font-bold text-gray-900">
                                  {lang === 'ar' ? member.nameAr : member.nameEn}
                                </span>
                                <span className="text-[10px] text-gray-500 font-mono mr-1.5">
                                  ({member.accountNo})
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              {(!isLeaderView || team.leaderPermissions.canViewTeamPortfolio || isLeader) && (
                                <span className="font-mono font-black text-[#0d3b2e] ml-1">
                                  {formatCurrency(memberCapital, lang)}
                                </span>
                              )}
                              {onDepositForInvestor && canDeposit && (
                                <button
                                  onClick={() => onDepositForInvestor(member.id)}
                                  className="px-2 py-0.5 rounded bg-emerald-50 text-[#0d3b2e] hover:bg-emerald-100 text-[10px] font-bold transition cursor-pointer"
                                  title="تسجيل توريد للعضو"
                                >
                                  توريد
                                </button>
                              )}
                              {onRequestPayoutForInvestor && canPayout && (
                                <button
                                  onClick={() => onRequestPayoutForInvestor(member.id)}
                                  className="px-2 py-0.5 rounded bg-amber-50 text-amber-800 hover:bg-amber-100 text-[10px] font-bold transition cursor-pointer"
                                  title="إنشاء سند صرف للعضو"
                                >
                                  صرف
                                </button>
                              )}
                              {onOpenStatement && canSeeStatement && (
                                <button
                                  onClick={() => onOpenStatement(member.id)}
                                  className="px-2 py-0.5 rounded bg-gray-100 text-gray-700 hover:bg-gray-200 text-[10px] font-bold transition cursor-pointer"
                                  title="عرض كشف الحساب"
                                >
                                  كشف
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal: Create / Edit Team */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/70 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-gray-200 overflow-hidden my-6">
            <div className="p-5 bg-gradient-to-r from-[#0d3b2e] to-[#07261d] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="p-2.5 rounded-2xl bg-white/10 text-[#c9a227] shadow-inner">
                  <Users className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-black text-base sm:text-lg">
                    {editingTeamId ? 'تعديل بيانات الفريق الاستثماري' : 'إنشاء فريق استثماري جديد'}
                  </h3>
                  <p className="text-xs text-emerald-200 mt-0.5">
                    تحديد قائد الفريق واختيار الأعضاء ومنح الصلاحيات القيادية
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-4 max-h-[78dvh] overflow-y-auto overscroll-contain text-xs sm:text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    اسم الفريق (بالعربي) *
                  </label>
                  <input
                    type="text"
                    required
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: فريق الصارم الأول"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    اسم الفريق (بالإنجليزية)
                  </label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="e.g. Alsarem Alpha Team"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-sans"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  كود الفريق
                </label>
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="TEAM-01"
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-mono"
                />
              </div>

              {/* Team Leader Selector */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 flex items-center gap-1.5">
                  <Crown className="w-4 h-4 text-[#c9a227]" />
                  <span>تعيين قائد الفريق (Team Leader) من بين المستثمرين *</span>
                </label>
                <select
                  required
                  value={leaderId}
                  onChange={(e) => {
                    const newLead = e.target.value;
                    setLeaderId(newLead);
                    // Remove from members if was selected
                    setSelectedMemberIds((prev) => prev.filter((id) => id !== newLead));
                  }}
                  className="w-full px-3 py-2.5 border-2 border-[#c9a227] rounded-xl focus:border-[#0d3b2e] focus:outline-hidden font-bold bg-[#fcf9ee]"
                >
                  <option value="">-- اختر قائد الفريق من المستثمرين --</option>
                  {investors.map((inv) => (
                    <option key={inv.id} value={inv.id}>
                      {inv.nameAr || inv.nameEn} ({inv.accountNo}) — هاتف: {inv.phone || '—'}
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-gray-500 mt-1">
                  سيتم منح هذا المستثمر رتبة «قائد الفريق» مع صلاحيات إضافية أعلى من باقي الأعضاء.
                </p>
              </div>

              {/* Team Members Multi-Select */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  اختيار أعضاء الفريق ({selectedMemberIds.length} مستثمر محدد)
                </label>
                <div className="max-h-40 overflow-y-auto border border-gray-200 rounded-xl p-2 space-y-1 bg-gray-50">
                  {investors
                    .filter((inv) => inv.id !== leaderId)
                    .map((inv) => {
                      const isSelected = selectedMemberIds.includes(inv.id);
                      return (
                        <div
                          key={inv.id}
                          onClick={() => toggleMemberSelection(inv.id)}
                          className={`p-2 rounded-lg flex items-center justify-between cursor-pointer transition text-xs ${
                            isSelected
                              ? 'bg-[#0d3b2e] text-white font-bold'
                              : 'hover:bg-gray-100 text-gray-700'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="accent-[#c9a227]"
                            />
                            <span>{inv.nameAr || inv.nameEn}</span>
                            <span className="text-[10px] font-mono opacity-80">({inv.accountNo})</span>
                          </div>
                          <span className="font-mono text-[11px]">نسبة: {inv.rate}%</span>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Leader Permissions Toggles */}
              <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#0d3b2e]" />
                  <span className="font-black text-xs text-[#0d3b2e]">
                    تخصيص الصلاحيات الممنوحة لقائد الفريق (أعلى من الأعضاء):
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={leaderPermissions.canViewTeamPortfolio}
                      onChange={(e) =>
                        setLeaderPermissions((p) => ({ ...p, canViewTeamPortfolio: e.target.checked }))
                      }
                      className="accent-[#0d3b2e] w-4 h-4 rounded"
                    />
                    <span>عرض محفظة الفريق الإجمالية والأرباح الشهرية التراكمية</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={leaderPermissions.canViewMemberStatements}
                      onChange={(e) =>
                        setLeaderPermissions((p) => ({ ...p, canViewMemberStatements: e.target.checked }))
                      }
                      className="accent-[#0d3b2e] w-4 h-4 rounded"
                    />
                    <span>الاطلاع على كشوف حساب وسندات أعضاء فريقه</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={leaderPermissions.canRequestTeamPayouts}
                      onChange={(e) =>
                        setLeaderPermissions((p) => ({ ...p, canRequestTeamPayouts: e.target.checked }))
                      }
                      className="accent-[#0d3b2e] w-4 h-4 rounded"
                    />
                    <span>رفع طلبات صرف وتوزيع الأرباح لأعضاء فريقه</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={leaderPermissions.canRegisterTeamDeposits}
                      onChange={(e) =>
                        setLeaderPermissions((p) => ({ ...p, canRegisterTeamDeposits: e.target.checked }))
                      }
                      className="accent-[#0d3b2e] w-4 h-4 rounded"
                    />
                    <span>تسجيل توريدات جديدة لأعضاء فريقه وإصدار إشعاراتها</span>
                  </label>

                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={leaderPermissions.canExportTeamReports}
                      onChange={(e) =>
                        setLeaderPermissions((p) => ({ ...p, canExportTeamReports: e.target.checked }))
                      }
                      className="accent-[#0d3b2e] w-4 h-4 rounded"
                    />
                    <span>تصدير وطباعة تقارير الفريق المالية وكشوف المراجعة</span>
                  </label>
                </div>
              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  ملاحظات أو أهداف الفريق (اختياري)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="وصف مختصر لمجموعة الاستثمار وأهدافها..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-xl focus:border-[#0d3b2e] focus:outline-hidden text-xs"
                />
              </div>

              {/* Actions */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-gray-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-gray-600 hover:bg-gray-100 transition"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-xl text-xs font-black bg-[#0d3b2e] text-white hover:bg-[#12503d] transition shadow-md"
                >
                  {editingTeamId ? 'حفظ التعديلات' : 'إنشاء الفريق'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
