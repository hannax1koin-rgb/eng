import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import { getPerformanceOfficeStats, getPerformanceEmployeeStats } from "../../../api/taskWorkflowAPI";
import { HiUsers } from "react-icons/hi2";
import {
  BiChevronDown, BiChevronUp,
  BiCheckCircle, BiTime, BiCalendar, BiCalendarWeek,
  BiArrowBack,
} from "react-icons/bi";
import { MdOutlinePending, MdOutlineSpeed, MdOutlineBusinessCenter } from "react-icons/md";

const OFFICE_KEYS = [
  { key: "accounts",     label: "مكتب الحسابات" },
  { key: "budget",       label: "مكتب الميزانية" },
  { key: "contracts",    label: "مكتب العقود" },
  { key: "follow_up",    label: "مكتب المتابعة" },
  { key: "maintenance",  label: "مكتب الصيانة" },
  { key: "publishing",   label: "مكتب النشر" },
  { key: "purchasing",   label: "مكتب المشتروات" },
  { key: "supplies",     label: "مكتب التوريدات" },
  { key: "boq_branch",   label: "فرع المقايسات" },
];

function OfficeRow({ office, onNavigate }) {
  const [expanded, setExpanded] = useState(false);
  const [showEmployees, setShowEmployees] = useState(false);

  const { data: empStatsRes, isLoading: empLoading } = useQuery({
    queryKey: ["performance-employee-stats", office.key],
    queryFn: () => getPerformanceEmployeeStats(office.key),
    enabled: showEmployees,
  });

  const employees = empStatsRes?.data || [];

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm transition-all duration-200 hover:shadow-md">
      {/* Main Office Row */}
      <div
        className="flex items-center px-4 py-3 cursor-pointer hover:bg-gray-50 transition gap-2"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <MdOutlineBusinessCenter className="text-primary-500 shrink-0 size-5" />
          <span className="font-bold text-gray-800 text-sm truncate">{office.label}</span>
        </div>

        {/* Clickable cells */}
        <CellBadge
          icon={<HiUsers />}
          label={office.employeeCount}
          tooltip="الموظفين"
          onClick={(e) => { e.stopPropagation(); setShowEmployees(!showEmployees); }}
        />

        <CellBadge
          icon={<BiTask />}
          label={office.totalTasks}
          tooltip="اجمالي المهام"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/tasks?status=all`); }}
        />

        <CellBadge
          icon={<BiCheckCircle />}
          label={office.completed}
          tooltip="مكتمل"
          color="text-emerald-600"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/tasks?status=completed`); }}
        />

        <CellBadge
          icon={<MdOutlinePending />}
          label={office.inProgress}
          tooltip="جاري"
          color="text-blue-600"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/tasks?status=in_progress`); }}
        />

        <CellBadge
          icon={<BiArrowBack />}
          label={office.returned}
          tooltip="استيفاء"
          color="text-amber-600"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/tasks?status=returned`); }}
        />

        <CellBadge
          icon={<BiTime />}
          label="يومي"
          tooltip="معدل الانجاز اليومي"
          color="text-violet-600"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/daily`); }}
        />

        <CellBadge
          icon={<BiCalendarWeek />}
          label="أسبوعي"
          tooltip="معدل الانجاز الاسبوعي"
          color="text-indigo-600"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/weekly`); }}
        />

        <CellBadge
          icon={<BiCalendar />}
          label="شهري"
          tooltip="معدل الانجاز الشهري"
          color="text-rose-600"
          onClick={(e) => { e.stopPropagation(); onNavigate(`/performance-rates/office/${office.key}/monthly`); }}
        />

        <span className="text-gray-400 shrink-0">{expanded ? <BiChevronUp size={20} /> : <BiChevronDown size={20} />}</span>
      </div>

      {/* Employee sub-rows */}
      {showEmployees && (
        <div className="border-t border-gray-100 bg-gray-50/80">
          {empLoading ? (
            <div className="px-6 py-3 text-xs text-gray-400">جار التحميل...</div>
          ) : employees.length === 0 ? (
            <div className="px-6 py-3 text-xs text-gray-400">لا يوجد موظفين</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs whitespace-nowrap">
                <thead>
                  <tr className="bg-gray-100 text-gray-500 font-semibold">
                    <th className="px-3 py-2 text-right">اسم الموظف</th>
                    <th className="px-3 py-2 text-center">اجمالي المهام</th>
                    <th className="px-3 py-2 text-center">مكتمل</th>
                    <th className="px-3 py-2 text-center">جاري</th>
                    <th className="px-3 py-2 text-center">استيفاء</th>
                    <th className="px-3 py-2 text-center">معدل يومي</th>
                    <th className="px-3 py-2 text-center">معدل اسبوعي</th>
                    <th className="px-3 py-2 text-center">معدل شهري</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {employees.map((emp) => (
                    <tr key={emp._id} className="hover:bg-white transition">
                      <td className="px-3 py-2 font-medium text-gray-700">{emp.fullNameArabic}</td>
                      <td className="px-3 py-2 text-center">{emp.totalTasks}</td>
                      <td className="px-3 py-2 text-center text-emerald-600 font-semibold">{emp.completed}</td>
                      <td className="px-3 py-2 text-center text-blue-600 font-semibold">{emp.inProgress}</td>
                      <td className="px-3 py-2 text-center text-amber-600 font-semibold">{emp.returned}</td>
                      <td className="px-3 py-2 text-center">{emp.dailyRate !== null ? `${emp.dailyRate}%` : "—"}</td>
                      <td className="px-3 py-2 text-center">{emp.weeklyRate !== null ? `${emp.weeklyRate}%` : "—"}</td>
                      <td className="px-3 py-2 text-center">{emp.monthlyRate !== null ? `${emp.monthlyRate}%` : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Expanded task details */}
      {expanded && (
        <div className="border-t border-gray-100 px-4 py-3 bg-gray-50/50 space-y-2">
          <div className="grid grid-cols-4 gap-3">
            <MiniStat label="اجمالي المهام" value={office.totalTasks} color="text-gray-700" />
            <MiniStat label="مكتمل" value={office.completed} color="text-emerald-600" />
            <MiniStat label="جاري" value={office.inProgress} color="text-blue-600" />
            <MiniStat label="استيفاء" value={office.returned} color="text-amber-600" />
          </div>
          {office.totalTasks > 0 && (
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-emerald-500 h-2 rounded-full transition-all"
                style={{ width: `${Math.round((office.completed / office.totalTasks) * 100)}%` }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function CellBadge({ icon, label, tooltip, color, onClick }) {
  return (
    <button
      onClick={onClick}
      title={tooltip}
      className={`flex items-center gap-1 px-2 py-1 rounded-lg transition text-xs ${
        color || "text-gray-600"
      } hover:bg-gray-100 shrink-0`}
    >
      <span className="text-sm">{icon}</span>
      <span className="font-bold">{label}</span>
    </button>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div className="bg-white rounded-lg border border-gray-100 px-3 py-2 text-center">
      <p className={`text-lg font-extrabold ${color}`}>{value}</p>
      <p className="text-[10px] text-gray-400">{label}</p>
    </div>
  );
}

export default function PerformanceRatesPage() {
  const navigate = useNavigate();

  const { data: statsRes, isLoading, error } = useQuery({
    queryKey: ["performance-office-stats"],
    queryFn: getPerformanceOfficeStats,
    retry: 1,
  });

  const offices = useMemo(() => {
    const map = {};
    if (statsRes?.data) {
      statsRes.data.forEach((o) => { map[o.officeKey] = o; });
    }
    return OFFICE_KEYS.map((k) => ({
      ...k,
      ...(map[k.key] || {
        employeeCount: 0, employees: [],
        totalTasks: 0, completed: 0, inProgress: 0, returned: 0, pending: 0,
      }),
    }));
  }, [statsRes]);

  const totals = useMemo(() => offices.reduce(
    (acc, o) => ({
      employees: acc.employees + o.employeeCount,
      totalTasks: acc.totalTasks + o.totalTasks,
      completed: acc.completed + o.completed,
      inProgress: acc.inProgress + o.inProgress,
      returned: acc.returned + o.returned,
    }),
    { employees: 0, totalTasks: 0, completed: 0, inProgress: 0, returned: 0 }
  ), [offices]);

  if (isLoading) return <Loading />;

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 p-5 space-y-6">
      <PageTitle
        title="معدلات الأداء"
        subTitle="شجرة فرع التموين - متابعة أداء المكاتب والموظفين"
      />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <SummaryCard icon={<MdOutlineBusinessCenter />} label="المكاتب" value={OFFICE_KEYS.length} color="bg-violet-50 text-violet-700 border-violet-200" />
        <SummaryCard icon={<HiUsers />} label="الموظفين" value={totals.employees} color="bg-blue-50 text-blue-700 border-blue-200" />
        <SummaryCard icon={<BiTask />} label="اجمالي المهام" value={totals.totalTasks} color="bg-gray-50 text-gray-700 border-gray-200" />
        <SummaryCard icon={<BiCheckCircle />} label="مكتمل" value={totals.completed} color="bg-emerald-50 text-emerald-700 border-emerald-200" />
        <SummaryCard icon={<BiArrowBack />} label="استيفاء" value={totals.returned} color="bg-amber-50 text-amber-700 border-amber-200" />
      </div>

      {/* Tree: فرع التموين */}
      <div className="space-y-2">
        <div className="flex items-center gap-2 mb-4">
          <div className="h-8 w-1 bg-gradient-to-b from-primary-500 to-primary-300 rounded-full" />
          <h2 className="text-lg font-black text-gray-700">فرع التموين</h2>
          <span className="text-xs text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{OFFICE_KEYS.length} مكاتب</span>
        </div>

        <div className="space-y-2 pr-4 border-r-2 border-primary-200">
          {offices.map((office) => (
            <OfficeRow
              key={office.key}
              office={office}
              onNavigate={navigate}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

function BiTask(props) {
  return (
    <svg {...props} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}

function SummaryCard({ icon, label, value, color }) {
  return (
    <div className={`flex items-center gap-3 rounded-xl border px-4 py-3 ${color} bg-white shadow-sm`}>
      <div className="text-xl">{icon}</div>
      <div>
        <p className="text-xs opacity-70">{label}</p>
        <p className="text-xl font-extrabold">{value}</p>
      </div>
    </div>
  );
}
