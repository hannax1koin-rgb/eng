import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getEmployeeTaskStats } from "../../../api/workflowActivityAPI";
import Loading from "../../common/Loading/Loading";
import {
  HiUsers,
  HiCheckCircle,
  HiClock,
  HiExclamationCircle,
  HiArrowUturnLeft,
  HiBuildingOffice2,
  HiChevronDown,
  HiChevronUp,
  HiMagnifyingGlass,
  HiFunnel,
  HiXMark,
} from "react-icons/hi2";
import { MdOutlinePending, MdRefresh } from "react-icons/md";

// ──────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────
const OFFICE_LABELS = {
  follow_up: "مكتب المتابعة",
  boq_branch: "فرع المقايسات",
  publishing: "مكتب النشر",
  contracts: "مكتب العقود",
  supplies: "مكتب التوريدات",
  purchasing: "مكتب المشتروات",
  maintenance: "مكتب الصيانة",
  budget: "مكتب الميزانية",
  accounts: "مكتب الحسابات",
};

const OFFICE_KEYS = Object.keys(OFFICE_LABELS);

const formatDuration = (ms) => {
  if (!ms || ms <= 0) return "—";
  const totalMinutes = Math.floor(ms / 60000);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);

  if (totalDays >= 1) {
    const remHours = totalHours % 24;
    return remHours > 0
      ? `${totalDays} يوم و ${remHours} ساعة`
      : `${totalDays} يوم`;
  }
  if (totalHours >= 1) {
    const remMins = totalMinutes % 60;
    return remMins > 0
      ? `${totalHours} ساعة و ${remMins} دقيقة`
      : `${totalHours} ساعة`;
  }
  return `${totalMinutes} دقيقة`;
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

const stepStatusConfig = {
  completed: { label: "مُنجزة", bg: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  returned: { label: "مُرتجعة", bg: "bg-amber-100 text-amber-700 border-amber-200" },
  in_progress: { label: "جارية", bg: "bg-blue-100 text-blue-700 border-blue-200" },
  pending: { label: "معلقة", bg: "bg-gray-100 text-gray-600 border-gray-200" },
};

// ──────────────────────────────────────────
// Stat Card
// ──────────────────────────────────────────
const StatCard = ({ icon, label, value, color }) => (
  <div className={`flex items-center gap-3 px-4 py-3 rounded-xl border ${color} bg-white shadow-sm`}>
    <span className="text-2xl">{icon}</span>
    <div>
      <p className="text-xs text-gray-500 font-medium">{label}</p>
      <p className="text-xl font-bold text-gray-800">{value ?? "—"}</p>
    </div>
  </div>
);

// ──────────────────────────────────────────
// Employee Row
// ──────────────────────────────────────────
const EmployeeRow = ({ emp, index, onViewDetails }) => {
  const [expanded, setExpanded] = useState(false);
  const [taskFilter, setTaskFilter] = useState("all");

  const tasks = emp.tasks || [];
  const filteredTasks = useMemo(() => {
    if (taskFilter === "all") return tasks;
    return tasks.filter((t) => t.stepStatus === taskFilter);
  }, [tasks, taskFilter]);

  const completionRate =
    emp.totalAssigned > 0
      ? Math.round((emp.totalCompleted / emp.totalAssigned) * 100)
      : 0;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden transition-all duration-200 hover:shadow-md">
      {/* Header row */}
      <div
        className="flex items-center gap-4 px-5 py-4 cursor-pointer select-none hover:bg-gray-50 transition"
        onClick={() => setExpanded((e) => !e)}
      >
        {/* Rank */}
        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 text-white text-sm font-bold flex items-center justify-center shrink-0">
          {index + 1}
        </div>

        {/* Name + office */}
        <div className="flex-1 min-w-0">
          <p className="font-bold text-gray-800 text-base truncate">{emp.fullNameArabic}</p>
          <p className="text-xs text-gray-400 flex items-center gap-1 mt-0.5">
            <HiBuildingOffice2 className="size-3" />
            {OFFICE_LABELS[emp.office] || emp.office || "—"}
            <span className="mx-1">·</span>
            <span className="text-gray-500">{emp.username}</span>
          </p>
        </div>

        {/* Stats pills */}
        <div className="hidden md:flex items-center gap-2 flex-wrap justify-end">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-xs font-semibold">
            <HiUsers className="size-3" />
            {emp.totalAssigned} مهمة
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold">
            <HiCheckCircle className="size-3" />
            {emp.totalCompleted} منجزة
          </span>
          {emp.totalFulfillmentReturns > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
              <HiArrowUturnLeft className="size-3" />
              {emp.totalFulfillmentReturns} استيفاء
            </span>
          )}
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold">
            <HiClock className="size-3" />
            {emp.avgCompletionMs ? formatDuration(emp.avgCompletionMs) : "لا يوجد"}
          </span>
        </div>

        {/* Completion bar */}
        <div className="hidden lg:flex flex-col items-end gap-1 min-w-[80px]">
          <span className="text-xs text-gray-500 font-medium">{completionRate}%</span>
          <div className="w-20 h-2 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{
                width: `${completionRate}%`,
                background:
                  completionRate >= 80
                    ? "linear-gradient(90deg,#10b981,#059669)"
                    : completionRate >= 50
                    ? "linear-gradient(90deg,#f59e0b,#d97706)"
                    : "linear-gradient(90deg,#ef4444,#dc2626)",
              }}
            />
          </div>
        </div>

        {/* Expand icon */}
        <span className="text-gray-400 shrink-0">
          {expanded ? <HiChevronUp className="size-5" /> : <HiChevronDown className="size-5" />}
        </span>
      </div>

      {/* Expanded detail */}
      {expanded && (
        <div className="border-t border-gray-100 px-5 py-4 bg-gray-50/60">
          {/* View Details Button */}
          <div className="flex justify-end mb-3">
            <button
              onClick={(e) => { e.stopPropagation(); onViewDetails?.(emp._id); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold transition shadow-sm"
            >
              عرض التفاصيل الكاملة
            </button>
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
            <StatCard icon="📋" label="إجمالي المهام" value={emp.totalAssigned} color="border-blue-200" />
            <StatCard icon="✅" label="منجزة" value={emp.totalCompleted} color="border-emerald-200" />
            <StatCard icon="⏳" label="جارية" value={emp.totalInProgress} color="border-sky-200" />
            <StatCard icon="🕐" label="معلقة" value={emp.totalPending} color="border-gray-200" />
            <StatCard icon="↩️" label="استيفاء" value={emp.totalFulfillmentReturns} color="border-red-200" />
            <StatCard
              icon="⏱️"
              label="متوسط وقت الإنجاز"
              value={emp.avgCompletionMs ? formatDuration(emp.avgCompletionMs) : "—"}
              color="border-violet-200"
            />
          </div>

          {/* Task filter tabs */}
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {[
              { key: "all", label: "الكل", count: tasks.length },
              { key: "completed", label: "منجزة", count: emp.totalCompleted },
              { key: "in_progress", label: "جارية", count: emp.totalInProgress },
              { key: "returned", label: "مرتجعة", count: emp.totalReturned },
              { key: "pending", label: "معلقة", count: emp.totalPending },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={(e) => { e.stopPropagation(); setTaskFilter(tab.key); }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  taskFilter === tab.key
                    ? "bg-indigo-600 text-white border-indigo-600 shadow"
                    : "bg-white text-gray-600 border-gray-200 hover:border-indigo-300"
                }`}
              >
                {tab.label}
                <span className={`ml-1.5 px-1.5 py-0.5 rounded-full text-xs ${
                  taskFilter === tab.key ? "bg-white/20" : "bg-gray-100"
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Tasks table */}
          {filteredTasks.length === 0 ? (
            <p className="text-center text-gray-400 py-6 text-sm">لا توجد مهام في هذا التصنيف</p>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="bg-gray-100 text-gray-600 text-xs font-bold">
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">اسم المهمة</th>
                    <th className="px-4 py-3">المكتب</th>
                    <th className="px-4 py-3">الحالة</th>
                    <th className="px-4 py-3">تاريخ الاستلام</th>
                    <th className="px-4 py-3">تاريخ الإنجاز</th>
                    <th className="px-4 py-3">المدة</th>
                    <th className="px-4 py-3">استيفاء</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {filteredTasks.map((task, i) => {
                    const cfg = stepStatusConfig[task.stepStatus] || stepStatusConfig.pending;
                    return (
                      <tr key={i} className="hover:bg-indigo-50/40 transition">
                        <td className="px-4 py-3 text-gray-400 font-mono text-xs">{i + 1}</td>
                        <td className="px-4 py-3 font-semibold text-gray-800 max-w-[220px] truncate" title={task.taskTitle}>
                          {task.taskTitle}
                          {task.isReturned && (
                            <span className="mr-2 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700 text-xs border border-amber-200">
                              <HiArrowUturnLeft className="size-3" /> مُرتجعة
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                          {OFFICE_LABELS[task.officeKey] || task.officeName || "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-semibold ${cfg.bg}`}>
                            {cfg.label}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(task.receivedAt)}</td>
                        <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{formatDate(task.completedAt)}</td>
                        <td className="px-4 py-3 text-gray-700 font-medium whitespace-nowrap">
                          {task.durationMs ? formatDuration(task.durationMs) : "—"}
                        </td>
                        <td className="px-4 py-3">
                          {task.fulfillmentRequests > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-50 border border-red-200 text-red-700 text-xs font-bold">
                              <HiArrowUturnLeft className="size-3" />
                              {task.fulfillmentRequests}
                            </span>
                          ) : (
                            <span className="text-gray-300 text-xs">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ──────────────────────────────────────────
// Main Page
// ──────────────────────────────────────────
export default function EmployeeTaskStats() {
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ officeKey: "", startDate: "", endDate: "" });
  const [applied, setApplied] = useState({ officeKey: "", startDate: "", endDate: "" });
  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("totalCompleted");

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["employee-task-stats", applied],
    queryFn: () => getEmployeeTaskStats(applied),
    staleTime: 60_000,
  });

  const employees = data?.data || [];

  const filtered = useMemo(() => {
    let list = [...employees];
    if (search.trim()) {
      const s = search.trim().toLowerCase();
      list = list.filter(
        (e) =>
          e.fullNameArabic?.toLowerCase().includes(s) ||
          e.username?.toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => {
      if (sortBy === "avgTime") {
        const av = a.avgCompletionMs ?? Infinity;
        const bv = b.avgCompletionMs ?? Infinity;
        return av - bv;
      }
      return (b[sortBy] ?? 0) - (a[sortBy] ?? 0);
    });
    return list;
  }, [employees, search, sortBy]);

  const totals = useMemo(() => ({
    assigned: employees.reduce((s, e) => s + e.totalAssigned, 0),
    completed: employees.reduce((s, e) => s + e.totalCompleted, 0),
    fulfillment: employees.reduce((s, e) => s + e.totalFulfillmentReturns, 0),
    returned: employees.reduce((s, e) => s + e.totalReturned, 0),
  }), [employees]);

  const handleApply = () => setApplied({ ...filters });
  const handleReset = () => {
    setFilters({ officeKey: "", startDate: "", endDate: "" });
    setApplied({ officeKey: "", startDate: "", endDate: "" });
    setSearch("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 p-5" dir="rtl">
      {/* Page Header */}
      <div className="mb-6">
        <div className="flex items-center gap-3 mb-1">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-200">
            <HiUsers className="size-5 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-gray-800">أداء الموظفين في سير العمل</h1>
            <p className="text-sm text-gray-500">متوسط وقت الإنجاز · المهام المُسندة · الاستيفاءات · التفاصيل الكاملة</p>
          </div>
        </div>
      </div>

      {/* Filters bar */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm px-5 py-4 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <HiFunnel className="size-4 text-indigo-500" />
          <span className="text-sm font-bold text-gray-700">تصفية النتائج</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">المكتب</label>
            <select
              value={filters.officeKey}
              onChange={(e) => setFilters((p) => ({ ...p, officeKey: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            >
              <option value="">كل المكاتب</option>
              {OFFICE_KEYS.map((k) => (
                <option key={k} value={k}>{OFFICE_LABELS[k]}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">من تاريخ</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((p) => ({ ...p, startDate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">إلى تاريخ</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((p) => ({ ...p, endDate: e.target.value }))}
              className="w-full px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
            />
          </div>
          <div className="flex items-end gap-2">
            <button
              onClick={handleApply}
              disabled={isFetching}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-bold transition disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {isFetching ? <MdRefresh className="size-4 animate-spin" /> : <HiFunnel className="size-4" />}
              تطبيق
            </button>
            <button
              onClick={handleReset}
              className="px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-500 hover:bg-gray-50 transition"
              title="إعادة ضبط"
            >
              <HiXMark className="size-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Summary top cards */}
      {employees.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {[
            { icon: <HiUsers className="size-5 text-indigo-600" />, label: "إجمالي المهام المُسندة", value: totals.assigned, bg: "from-indigo-50 to-indigo-100/50 border-indigo-200" },
            { icon: <HiCheckCircle className="size-5 text-emerald-600" />, label: "مهام مُنجزة", value: totals.completed, bg: "from-emerald-50 to-emerald-100/50 border-emerald-200" },
            { icon: <HiArrowUturnLeft className="size-5 text-red-500" />, label: "استيفاءات مُرتجعة", value: totals.fulfillment, bg: "from-red-50 to-red-100/50 border-red-200" },
            { icon: <HiExclamationCircle className="size-5 text-amber-500" />, label: "خطوات مُرتجعة", value: totals.returned, bg: "from-amber-50 to-amber-100/50 border-amber-200" },
          ].map((c, i) => (
            <div key={i} className={`bg-gradient-to-br ${c.bg} border rounded-2xl p-4 flex items-center gap-3 shadow-sm`}>
              <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center">{c.icon}</div>
              <div>
                <p className="text-xs text-gray-500 font-medium">{c.label}</p>
                <p className="text-2xl font-black text-gray-800">{c.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Search + sort bar */}
      {employees.length > 0 && (
        <div className="flex flex-col sm:flex-row gap-3 mb-4">
          <div className="relative flex-1">
            <HiMagnifyingGlass className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 size-4" />
            <input
              type="text"
              placeholder="ابحث باسم الموظف أو اسم المستخدم..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pr-9 pl-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white"
            />
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-3 py-2 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400 bg-white min-w-[180px]"
          >
            <option value="totalCompleted">ترتيب: الأكثر إنجازاً</option>
            <option value="totalAssigned">ترتيب: الأكثر مهاماً</option>
            <option value="totalFulfillmentReturns">ترتيب: الأكثر استيفاء</option>
            <option value="avgTime">ترتيب: الأسرع إنجازاً</option>
          </select>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 transition flex items-center gap-2"
          >
            <MdRefresh className={`size-4 ${isFetching ? "animate-spin text-indigo-500" : ""}`} />
            تحديث
          </button>
        </div>
      )}

      {/* States */}
      {isLoading && <Loading />}

      {error && (
        <div className="text-center py-16">
          <HiExclamationCircle className="size-12 text-red-400 mx-auto mb-3" />
          <p className="text-red-600 font-semibold">حدث خطأ أثناء تحميل البيانات</p>
          <p className="text-gray-500 text-sm mt-1">{error?.response?.data?.message || error?.message}</p>
          <button onClick={() => refetch()} className="mt-4 px-5 py-2 bg-red-600 text-white rounded-xl text-sm hover:bg-red-700 transition">
            إعادة المحاولة
          </button>
        </div>
      )}

      {!isLoading && !error && employees.length === 0 && (
        <div className="text-center py-20">
          <div className="w-20 h-20 rounded-full bg-indigo-50 flex items-center justify-center mx-auto mb-4">
            <HiUsers className="size-10 text-indigo-300" />
          </div>
          <p className="text-gray-500 font-semibold text-lg">لا توجد بيانات</p>
          <p className="text-gray-400 text-sm mt-1">اضغط "تطبيق" لجلب إحصائيات الموظفين</p>
        </div>
      )}

      {!isLoading && !error && filtered.length === 0 && employees.length > 0 && (
        <div className="text-center py-12 text-gray-400">
          <HiMagnifyingGlass className="size-10 mx-auto mb-2 text-gray-300" />
          <p className="font-medium">لا توجد نتائج للبحث "{search}"</p>
        </div>
      )}

      {/* Employee list */}
      {!isLoading && !error && filtered.length > 0 && (
        <div className="flex flex-col gap-3">
          <p className="text-xs text-gray-400 font-medium mb-1">
            {filtered.length} موظف · اضغط على أي موظف لعرض تفاصيل مهامه
          </p>
          {filtered.map((emp, i) => (
            <EmployeeRow key={emp._id} emp={emp} index={i} onViewDetails={(id) => navigate(`/employee-task-detail/${id}`)} />
          ))}
        </div>
      )}
    </div>
  );
}
