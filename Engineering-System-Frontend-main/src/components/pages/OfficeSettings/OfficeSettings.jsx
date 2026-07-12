import React, { useState, useMemo } from "react";
import { useQuery, useQueries } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Loading from "../../common/Loading/Loading";
import { getOfficeSubCompletionSettings } from "../../../api/officeSubCompletionSettingsAPI";
import { getUsers } from "../../../api/userAPI";
import { getManagerTasks } from "../../../api/taskWorkflowAPI";
import {
  BiBuilding, BiEdit, BiUser, BiTime, BiTrendingUp, BiCheckCircle,
  BiLoader, BiGroup, BiRefresh, BiSearch, BiFilter, BiSortAlt2,
  BiChevronDown, BiChevronUp, BiBarChartSquare, BiTimer,
} from "react-icons/bi";
import {
  MdOutlineSpeed, MdWorkHistory, MdOutlineBusinessCenter,
  MdOutlinePending, MdOutlineCheckCircle,
} from "react-icons/md";


// ─── Office Configuration ────────────────────────────────────────────────────
const OFFICE_KEYS = [
  { key: "follow_up",   label: "مكتب المتابعة",      color: "from-violet-500 to-purple-700",   light: "bg-violet-50 border-violet-200 text-violet-700",   icon: "📋" },
  { key: "boq_branch",  label: "فرع المقايسات",      color: "from-blue-500 to-cyan-600",       light: "bg-blue-50 border-blue-200 text-blue-700",         icon: "📐" },
  { key: "publishing",  label: "مكتب النشر",         color: "from-pink-500 to-rose-600",       light: "bg-pink-50 border-pink-200 text-pink-700",         icon: "📢" },
  { key: "contracts",   label: "مكتب العقود",        color: "from-amber-500 to-orange-600",    light: "bg-amber-50 border-amber-200 text-amber-700",      icon: "📜" },
  { key: "supplies",    label: "مكتب التوريدات",     color: "from-teal-500 to-emerald-600",    light: "bg-teal-50 border-teal-200 text-teal-700",         icon: "📦" },
  { key: "purchasing",  label: "مكتب المشتروات",     color: "from-indigo-500 to-blue-600",     light: "bg-indigo-50 border-indigo-200 text-indigo-700",   icon: "🛒" },
  { key: "maintenance", label: "مكتب الصيانة",       color: "from-yellow-500 to-amber-600",    light: "bg-yellow-50 border-yellow-200 text-yellow-700",   icon: "🔧" },
  { key: "budget",      label: "مكتب الميزانية",     color: "from-green-500 to-emerald-600",   light: "bg-green-50 border-green-200 text-green-700",      icon: "💰" },
  { key: "accounts",    label: "مكتب الحسابات",      color: "from-red-500 to-rose-600",        light: "bg-red-50 border-red-200 text-red-700",            icon: "🧮" },
];

const OFFICE_KEY_MAP = Object.fromEntries(OFFICE_KEYS.map((o) => [o.key, o]));

// Map office keys to correct manager dashboard routes
const OFFICE_MANAGER_ROUTES = {
  follow_up: "/follow-up-office/manager-dashboard",
  boq_branch: "/boq-branch-office/manager-dashboard",
  publishing: "/publishing-office/manager-dashboard",
  contracts: "/contracts-office/manager-dashboard",
  supplies: "/supplies-office/manager-dashboard",
  purchasing: "/procurement-office/manager-dashboard",
  maintenance: "/maintenance-office/manager-dashboard",
  budget: "/budget-office/manager-dashboard",
  accounts: "/accounting-office/manager-dashboard",
};

// ─── Helpers ─────────────────────────────────────────────────────────────────
const formatDuration = (seconds) => {
  if (!seconds || seconds <= 0) return "—";
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d > 0) return `${d} يوم ${h > 0 ? h + " س" : ""}`;
  if (h > 0) return `${h} س ${m > 0 ? m + " د" : ""}`;
  return `${m} دقيقة`;
};

const getEfficiencyColor = (pct) => {
  if (pct >= 80) return { bar: "bg-emerald-500", text: "text-emerald-600", label: "ممتاز", bg: "bg-emerald-50 border-emerald-200 text-emerald-700" };
  if (pct >= 60) return { bar: "bg-blue-500", text: "text-blue-600", label: "جيد", bg: "bg-blue-50 border-blue-200 text-blue-700" };
  if (pct >= 40) return { bar: "bg-amber-500", text: "text-amber-600", label: "متوسط", bg: "bg-amber-50 border-amber-200 text-amber-700" };
  return { bar: "bg-red-500", text: "text-red-600", label: "يحتاج تحسين", bg: "bg-red-50 border-red-200 text-red-700" };
};

// ─── Mini Sparkline Bar ───────────────────────────────────────────────────────
function MiniBar({ pct, color }) {
  return (
    <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-100 dark:bg-gray-700">
      <div
        className={`absolute inset-y-0 right-0 rounded-full transition-all duration-700 ${color}`}
        style={{ width: `${Math.min(pct, 100)}%` }}
      />
    </div>
  );
}

// ─── Summary Stat Pill ────────────────────────────────────────────────────────
function SummaryPill({ icon: Icon, label, value, colorClass }) {
  return (
    <div className={`flex items-center gap-3 rounded-2xl border px-5 py-4 shadow-sm ${colorClass}`}>
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/60 shadow">
        <Icon className="h-5 w-5" />
      </div>
      <div>
        <p className="text-2xl font-extrabold tracking-tight">{value}</p>
        <p className="text-xs opacity-70">{label}</p>
      </div>
    </div>
  );
}

// ─── Office Card ──────────────────────────────────────────────────────────────
function OfficeCard({ office, users, stats, settingsEntry, onManage, onViewManager, onEmployeeClick }) {
  const [expanded, setExpanded] = useState(false);
  const meta = OFFICE_KEY_MAP[office] || { label: office, color: "from-gray-500 to-gray-700", light: "bg-gray-50 border-gray-200 text-gray-700", icon: "🏢" };

  const employeeCount = users?.length || 0;
  const totalTasks = stats?.total || 0;
  const completedTasks = totalTasks - (stats?.pending || 0);
  const pendingTasks = stats?.pending || 0;
  const avgDurationSec = stats?.avgDuration || 0;
  const efficiency = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null;
  const effStyle = efficiency !== null ? getEfficiencyColor(efficiency) : null;
  const typesCount = (settingsEntry?.types || []).filter((t) => t.isActive !== false).length;
  const lastUpdated = settingsEntry?.updatedAt
    ? new Date(settingsEntry.updatedAt).toLocaleDateString("ar-EG")
    : "—";

  return (
    <div className="group flex flex-col rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-100 dark:ring-gray-700 overflow-hidden hover:shadow-lg transition-shadow duration-300">
      {/* Card Header */}
      <div className={`relative overflow-hidden bg-gradient-to-r ${meta.color} px-5 py-5 text-white`}>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-2xl shadow">
              {meta.icon}
            </div>
            <div>
              <h3 className="text-lg font-extrabold">{meta.label}</h3>
              <p className="text-xs font-medium opacity-80 mt-0.5">مكتب رئيسي</p>
            </div>
          </div>
          {efficiency !== null && (
            <div className={`rounded-xl border px-3 py-1.5 text-xs font-extrabold bg-white/20 border-white/30 text-white`}>
              {efficiency}% كفاءة
            </div>
          )}
        </div>
        {/* Background decorations */}
        <div className="absolute -bottom-5 -left-5 h-20 w-20 rounded-full bg-white/10" />
        <div className="absolute -top-3 -right-3 h-14 w-14 rounded-full bg-white/10" />
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-4 divide-x divide-x-reverse divide-gray-100 dark:divide-gray-700 border-b border-gray-100 dark:border-gray-700">
        {[
          { label: "موظفون", value: employeeCount, icon: BiGroup, color: "text-blue-600" },
          { label: "مهام كلية", value: totalTasks, icon: MdWorkHistory, color: "text-violet-600" },
          { label: "مكتملة", value: completedTasks, icon: MdOutlineCheckCircle, color: "text-emerald-600" },
          { label: "معلقة", value: pendingTasks, icon: MdOutlinePending, color: "text-amber-600" },
        ].map(({ label, value, icon: Ic, color }) => (
          <div key={label} className="flex flex-col items-center py-4">
            <Ic className={`mb-1 text-xl ${color}`} />
            <p className="text-xl font-extrabold text-gray-800 dark:text-gray-100">{value}</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">{label}</p>
          </div>
        ))}
      </div>

      {/* Efficiency Bar */}
      {efficiency !== null && (
        <div className="px-5 pt-4 pb-2">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold text-gray-500 dark:text-gray-400">كفاءة الإنجاز</span>
            <span className={`text-xs font-extrabold ${effStyle.text}`}>{efficiency}% — {effStyle.label}</span>
          </div>
          <MiniBar pct={efficiency} color={effStyle.bar} />
        </div>
      )}

      {/* Duration Row */}
      <div className="flex flex-wrap gap-4 px-5 pt-3 pb-4">
        <div className="flex items-center gap-1.5 text-sm">
          <BiTimer className="text-primary-500" />
          <span className="text-xs text-gray-500">متوسط مدة الشغل:</span>
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{formatDuration(avgDurationSec)}</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <BiBarChartSquare className="text-primary-500" />
          <span className="text-xs text-gray-500">أنواع التمام:</span>
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{typesCount}</span>
        </div>
        <div className="flex items-center gap-1.5 text-sm">
          <BiTime className="text-primary-500" />
          <span className="text-xs text-gray-500">آخر تحديث:</span>
          <span className="text-xs font-bold text-gray-700 dark:text-gray-200">{lastUpdated}</span>
        </div>
      </div>

      {/* Expandable Employees */}
      {employeeCount > 0 && (
        <>
          <button
            className="flex w-full items-center justify-between border-t border-gray-100 dark:border-gray-700 px-5 py-3 text-xs font-semibold text-gray-500 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
            onClick={() => setExpanded((v) => !v)}
          >
            <span className="flex items-center gap-1.5">
              <BiGroup className="text-primary-400" />
              عرض الموظفين ({employeeCount})
            </span>
            {expanded ? <BiChevronUp /> : <BiChevronDown />}
          </button>
          {expanded && (
            <div className="max-h-40 overflow-y-auto border-t border-gray-100 dark:border-gray-700">
              {users.map((u, i) => (
                <div
                  key={u._id}
                  onClick={() => onEmployeeClick(u._id)}
                  className="flex items-center gap-3 px-5 py-2.5 hover:bg-primary-50 dark:hover:bg-gray-700 transition-colors border-b border-gray-50 dark:border-gray-700 last:border-0 cursor-pointer"
                >
                  <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-primary-400 to-primary-600 text-white text-xs font-bold shadow shrink-0">
                    {(u.fullNameArabic || u.username || "؟")[0]}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-gray-700 dark:text-gray-200">{u.fullNameArabic || u.username}</p>
                    <p className="text-[10px] text-gray-400">
                      {u.role === "Manager" ? "مدير" : u.role === "Admin" ? "أدمن" : "موظف"}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    u.role === "Manager" ? "bg-blue-100 text-blue-700" :
                    u.role === "Admin" ? "bg-violet-100 text-violet-700" :
                    "bg-gray-100 text-gray-600"
                  }`}>
                    #{i + 1}
                  </span>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Actions */}
      <div className="mt-auto grid grid-cols-2 gap-2 border-t border-gray-100 dark:border-gray-700 p-4">
        <Button
          size="sm"
          variant="primary"
          icon={<BiEdit />}
          onClick={onManage}
          className="w-full text-xs"
        >
          أنواع التمام
        </Button>
        <Button
          size="sm"
          variant="secondary"
          icon={<MdOutlineSpeed />}
          onClick={onViewManager}
          className="w-full text-xs"
        >
          لوحة المدير
        </Button>
      </div>
    </div>
  );
}

// ─── Main Component ──────────────────────────────────────────────────────────
export default function OfficesPage() {
  const navigate = useNavigate();
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("name");
  const [view, setView] = useState("cards"); // cards | table

  // Office settings (sub-completion types)
  const { data: settingsData, isLoading: settingsLoading } = useQuery({
    queryKey: ["office-sub-completion-settings"],
    queryFn: getOfficeSubCompletionSettings,
  });

  // All users – grouped by office
  const { data: usersData, isLoading: usersLoading } = useQuery({
    queryKey: ["all-users-for-offices"],
    queryFn: () => getUsers({ limit: 1000 }),
    select: (res) => res?.data || [],
  });

  // Per-office task stats via manager tasks endpoint
  const officeTaskQueries = useQueries({
    queries: OFFICE_KEYS.map((o) => ({
      queryKey: ["manager-tasks-count", o.key],
      queryFn: () => getManagerTasks(o.key, { page: 1, limit: 1 }),
      select: (res) => ({
        key: o.key,
        total: res?.data?.totalDocs || 0,
        pending: res?.data?.docs?.filter(d => {
          const step = d.route?.find(s => s.order === (d.currentStepOrder || 1));
          return step?.status === "pending" || step?.status === "in_progress";
        })?.length || 0,
      }),
    })),
  });

  const perOfficeStats = useMemo(() => {
    const map = {};
    officeTaskQueries.forEach(({ data }) => {
      if (data?.key) map[data.key] = data;
    });
    return map;
  }, [officeTaskQueries]);

  const officeSettings = settingsData?.data || [];
  const allUsers = usersData || [];

  // Group users by office
  const usersByOffice = useMemo(() => {
    const map = {};
    allUsers.forEach((u) => {
      if (u.office) {
        if (!map[u.office]) map[u.office] = [];
        map[u.office].push(u);
      }
    });
    return map;
  }, [allUsers]);

  // Map settings by officeKey
  const settingsMap = useMemo(() => {
    const map = {};
    officeSettings.forEach((s) => { map[s.officeKey] = s; });
    return map;
  }, [officeSettings]);

  // Build full office list with stats
  const officesList = useMemo(() => {
    return OFFICE_KEYS.map((o) => ({
      ...o,
      users: usersByOffice[o.key] || [],
      stats: perOfficeStats[o.key] || {},
      settingsEntry: settingsMap[o.key] || null,
    }));
  }, [usersByOffice, perOfficeStats, settingsMap]);

  // Filter & sort
  const filteredOffices = useMemo(() => {
    let list = officesList.filter((o) =>
      o.label.includes(search) || o.key.includes(search.toLowerCase())
    );
    if (sortBy === "employees") list = [...list].sort((a, b) => b.users.length - a.users.length);
    else if (sortBy === "tasks") list = [...list].sort((a, b) => ((b.stats?.completed || 0) + (b.stats?.pending || 0)) - ((a.stats?.completed || 0) + (a.stats?.pending || 0)));
    else if (sortBy === "efficiency") {
      list = [...list].sort((a, b) => {
        const ta = (a.stats?.pending || 0) + (a.stats?.completed || 0);
        const tb = (b.stats?.pending || 0) + (b.stats?.completed || 0);
        const ea = ta > 0 ? (a.stats?.completed || 0) / ta : 0;
        const eb = tb > 0 ? (b.stats?.completed || 0) / tb : 0;
        return eb - ea;
      });
    }
    return list;
  }, [officesList, search, sortBy]);

  // Summary totals – from per-office stats
  const totals = useMemo(() => ({
    employees: allUsers.length,
    offices: OFFICE_KEYS.length,
    totalTasks: officesList.reduce((s, o) => s + (o.stats?.total || 0), 0),
    pending: officesList.reduce((s, o) => s + (o.stats?.pending || 0), 0),
    completed: officesList.reduce((s, o) => s + ((o.stats?.total || 0) - (o.stats?.pending || 0)), 0),
  }), [officesList, allUsers]);

  const globalEfficiency = totals.totalTasks > 0
    ? Math.round((totals.completed / totals.totalTasks) * 100)
    : 0;
  const effStyle = getEfficiencyColor(globalEfficiency);

  const isLoading = settingsLoading || usersLoading;

  if (isLoading && !settingsData && !usersData) return <Loading />;

  return (
    <section dir="rtl" className="min-h-screen space-y-6 p-4">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <PageTitle
          title="متابعة المكاتب"
          subTitle="لوحة متكاملة لمتابعة أداء وكفاءة جميع المكاتب"
        />
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView("cards")}
            className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${view === "cards" ? "bg-primary-500 text-white border-primary-500" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
          >
            بطاقات
          </button>
          <button
            onClick={() => setView("table")}
            className={`rounded-xl border px-3 py-2 text-sm font-semibold transition ${view === "table" ? "bg-primary-500 text-white border-primary-500" : "border-gray-200 text-gray-600 hover:bg-gray-50"}`}
          >
            جدول
          </button>
        </div>
      </div>

      {/* Global Summary */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
        <SummaryPill
          icon={BiBuilding}
          label="إجمالي المكاتب"
          value={totals.offices}
          colorClass="bg-violet-50 border border-violet-200 text-violet-700"
        />
        <SummaryPill
          icon={BiGroup}
          label="إجمالي الموظفين"
          value={totals.employees}
          colorClass="bg-blue-50 border border-blue-200 text-blue-700"
        />
        <SummaryPill
          icon={MdWorkHistory}
          label="إجمالي المهام"
          value={totals.totalTasks}
          colorClass="bg-gray-50 border border-gray-200 text-gray-700"
        />
        <SummaryPill
          icon={MdOutlineCheckCircle}
          label="مكتملة"
          value={totals.completed}
          colorClass="bg-emerald-50 border border-emerald-200 text-emerald-700"
        />
        <SummaryPill
          icon={MdOutlinePending}
          label="معلقة"
          value={totals.pending}
          colorClass="bg-amber-50 border border-amber-200 text-amber-700"
        />
      </div>

      {/* Global Efficiency Banner */}
      <div className={`rounded-2xl border p-5 ${effStyle.bg}`}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <MdOutlineSpeed className="text-3xl" />
            <div>
              <h3 className="font-extrabold text-base">الكفاءة الإجمالية للمنظومة</h3>
              <p className="text-xs opacity-70">{totals.completed} مهمة مكتملة من أصل {totals.totalTasks}</p>
            </div>
          </div>
          <span className="text-3xl font-extrabold">{globalEfficiency}%</span>
        </div>
        <div className="h-3 w-full overflow-hidden rounded-full bg-white/60">
          <div
            className={`h-full rounded-full transition-all duration-1000 ${effStyle.bar}`}
            style={{ width: `${globalEfficiency}%` }}
          />
        </div>
        <p className={`mt-2 text-xs font-semibold`}>
          المستوى: {effStyle.label}
        </p>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-48">
          <BiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="البحث عن مكتب…"
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pe-10 ps-4 text-sm focus:border-primary-500 focus:outline-none dark:bg-gray-800 dark:border-gray-700"
          />
        </div>
        <div className="flex items-center gap-2">
          <BiSortAlt2 className="text-gray-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm focus:border-primary-500 focus:outline-none dark:bg-gray-800 dark:border-gray-700"
          >
            <option value="name">ترتيب: الاسم</option>
            <option value="employees">ترتيب: الموظفون</option>
            <option value="tasks">ترتيب: المهام</option>
            <option value="efficiency">ترتيب: الكفاءة</option>
          </select>
        </div>
        <span className="rounded-full bg-gray-100 dark:bg-gray-700 px-3 py-1.5 text-xs font-bold text-gray-600 dark:text-gray-300">
          {filteredOffices.length} مكتب
        </span>
      </div>

      {/* Cards View */}
      {view === "cards" && (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredOffices.map((office) => (
            <OfficeCard
              key={office.key}
              office={office.key}
              users={office.users}
              stats={office.stats}
              settingsEntry={office.settingsEntry}
              onManage={() => navigate(`/office-settings/${office.settingsEntry?.officeKey || office.key}/sub-completions`)}
              onViewManager={() => navigate(OFFICE_MANAGER_ROUTES[office.key] || `/manager-dashboard/${office.key}`)}
              onEmployeeClick={(id) => navigate(`/employee-task-stats?employeeId=${id}`)}
            />
          ))}
        </div>
      )}

      {/* Table View */}
      {view === "table" && (
        <div className="overflow-hidden rounded-2xl bg-white dark:bg-gray-800 shadow-sm ring-1 ring-gray-100 dark:ring-gray-700">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-right">
              <thead className="border-b border-gray-100 dark:border-gray-700 bg-gray-50 dark:bg-gray-700">
                <tr>
                  {["المكتب", "الموظفون", "إجمالي المهام", "مكتملة", "معلقة", "متوسط المدة", "أنواع التمام", "الكفاءة", "الإجراءات"].map((h) => (
                    <th key={h} className="px-5 py-4 text-xs font-extrabold text-gray-600 dark:text-gray-300">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 dark:divide-gray-700">
                {filteredOffices.map((office) => {
                  const total = office.stats?.total || 0;
                  const pending = office.stats?.pending || 0;
                  const completed = total - pending;
                  const eff = total > 0 ? Math.round((completed / total) * 100) : null;
                  const es = eff !== null ? getEfficiencyColor(eff) : null;
                  return (
                    <tr key={office.key} className="group hover:bg-gray-50/80 dark:hover:bg-gray-700/50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <div className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${office.color} text-white text-xl shadow`}>
                            {office.icon}
                          </div>
                          <span className="font-bold text-gray-800 dark:text-gray-100 text-sm">{office.label}</span>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 px-2.5 py-1 text-xs font-extrabold">
                          <BiGroup className="text-xs" />{office.users.length}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="text-sm font-bold text-gray-700 dark:text-gray-200">{total}</span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 px-2 py-0.5 text-xs font-bold">
                          <MdOutlineCheckCircle />{completed}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 px-2 py-0.5 text-xs font-bold">
                          <MdOutlinePending />{pending}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="text-xs text-gray-600 dark:text-gray-300 font-medium">
                          {formatDuration(office.stats?.avgDuration || 0)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className="rounded-full bg-primary-50 text-primary-700 px-2.5 py-1 text-xs font-extrabold">
                          {(office.settingsEntry?.types || []).filter((t) => t.isActive !== false).length}
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        {eff !== null ? (
                          <div className="flex items-center gap-2">
                            <div className="flex-1">
                              <MiniBar pct={eff} color={es.bar} />
                            </div>
                            <span className={`text-xs font-extrabold ${es.text}`}>{eff}%</span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="primary"
                            icon={<BiEdit />}
                            onClick={() => navigate(`/office-settings/${office.settingsEntry?.officeKey || office.key}/sub-completions`)}
                          >
                            إعدادات
                          </Button>
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<MdOutlineSpeed />}
                            onClick={() => navigate(OFFICE_MANAGER_ROUTES[office.key] || `/manager-dashboard/${office.key}`)}
                          >
                            المدير
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
