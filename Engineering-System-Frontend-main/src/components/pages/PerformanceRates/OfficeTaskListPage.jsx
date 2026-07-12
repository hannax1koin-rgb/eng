import React, { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useSearchParams } from "react-router";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import { getPerformanceOfficeTasks } from "../../../api/taskWorkflowAPI";
import { BiArrowBack, BiCheckCircle, BiTime } from "react-icons/bi";
import { MdOutlinePending } from "react-icons/md";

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

export default function OfficeTaskListPage() {
  const { officeKey } = useParams();
  const [searchParams] = useSearchParams();
  const status = searchParams.get("status") || "all";

  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ["performance-office-tasks", officeKey, status, page],
    queryFn: () => getPerformanceOfficeTasks(officeKey, { status, page, limit: 50 }),
  });

  const tasks = data?.data || [];
  const totalDocs = data?.totalDocs || 0;
  const totalPages = data?.totalPages || 0;

  const statusLabels = {
    all: "الكل",
    completed: "مكتمل",
    in_progress: "جاري",
    returned: "استيفاء",
  };

  const statusColors = {
    all: "bg-gray-100 text-gray-700 border-gray-200",
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
    in_progress: "bg-blue-100 text-blue-700 border-blue-200",
    returned: "bg-amber-100 text-amber-700 border-amber-200",
  };

  const formatDate = (d) =>
    d ? new Date(d).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/30 to-purple-50/20 p-5 space-y-6">
      <div className="flex items-center justify-between">
        <PageTitle
          title={`مهام ${OFFICE_LABELS[officeKey] || officeKey}`}
          subTitle={`حالة: ${statusLabels[status] || status}`}
        />
        <span className={`px-3 py-1 rounded-full text-xs font-bold border ${statusColors[status] || statusColors.all}`}>
          {statusLabels[status] || status} ({totalDocs})
        </span>
      </div>

      {isLoading ? (
        <Loading />
      ) : tasks.length === 0 ? (
        <div className="text-center py-20 text-gray-400">
          <BiTask className="size-12 mx-auto mb-3 text-gray-300" />
          <p className="font-medium">لا توجد مهام</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-100 text-gray-600 text-xs font-bold border-b border-gray-200">
                  <th className="px-4 py-3 text-right">#</th>
                  <th className="px-4 py-3 text-right">الاسم</th>
                  <th className="px-4 py-3 text-right">الرقم</th>
                  <th className="px-4 py-3 text-right">الموظف المعيين</th>
                  <th className="px-4 py-3 text-center">تاريخ دخول المكتب</th>
                  <th className="px-4 py-3 text-center">عدد الايام</th>
                  <th className="px-4 py-3 text-right">التمام الحالي</th>
                  <th className="px-4 py-3 text-center">الحاله</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {tasks.map((task, i) => (
                  <tr key={task._id + (task.stepId || i)} className="hover:bg-gray-50/80 transition">
                    <td className="px-4 py-3 text-gray-400 font-mono text-xs">{(page - 1) * 50 + i + 1}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-col">
                        <span className="font-semibold text-gray-800 text-xs">{task.documentName}</span>
                        <span className="text-[10px] text-gray-400">{task.documentTypeLabel}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-mono text-xs">{task.documentNumber}</td>
                    <td className="px-4 py-3 text-xs text-gray-700">{task.assignedEmployee}</td>
                    <td className="px-4 py-3 text-center text-xs text-gray-500">{formatDate(task.receivedAt)}</td>
                    <td className="px-4 py-3 text-center">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-gray-100 text-gray-700 text-xs font-semibold">
                        <BiTime className="size-3" />
                        {task.daysInOffice}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs text-gray-600 max-w-[150px] truncate">{task.currentSubCompletion}</td>
                    <td className="px-4 py-3 text-center">
                      <StatusBadge status={task.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 bg-gray-50">
              <span className="text-xs text-gray-500">إجمالي {totalDocs} مهمة</span>
              <div className="flex items-center gap-2">
                <button
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-semibold disabled:opacity-40 hover:bg-gray-100 transition"
                >
                  السابق
                </button>
                <span className="text-xs text-gray-500">صفحة {page} من {totalPages}</span>
                <button
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1 rounded-lg border border-gray-200 text-xs font-semibold disabled:opacity-40 hover:bg-gray-100 transition"
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }) {
  const config = {
    completed: { label: "مكتمل", class: "bg-emerald-100 text-emerald-700 border-emerald-200" },
    in_progress: { label: "جاري", class: "bg-blue-100 text-blue-700 border-blue-200" },
    pending: { label: "جاري", class: "bg-blue-100 text-blue-700 border-blue-200" },
    returned: { label: "استيفاء", class: "bg-amber-100 text-amber-700 border-amber-200" },
  };
  const c = config[status] || { label: status, class: "bg-gray-100 text-gray-600 border-gray-200" };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-xs font-semibold ${c.class}`}>
      {status === "completed" && <BiCheckCircle className="size-3" />}
      {status === "in_progress" && <MdOutlinePending className="size-3" />}
      {status === "returned" && <BiArrowBack className="size-3" />}
      {c.label}
    </span>
  );
}

function BiTask(props) {
  return (
    <svg {...props} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
    </svg>
  );
}
