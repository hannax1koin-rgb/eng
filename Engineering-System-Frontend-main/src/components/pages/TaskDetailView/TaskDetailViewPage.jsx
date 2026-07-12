import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams, useNavigate } from "react-router-dom";
import { HiArrowRight } from "react-icons/hi2";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import DataTable from "../../common/DataTabel/DataTable";
import { getEmployeeDetailedTasks } from "../../../api/workflowActivityAPI";
import { getEmployeeTaskStats } from "../../../api/workflowActivityAPI";

export default function TaskDetailViewPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const employeeId = searchParams.get("employeeId");
  const filterStatus = searchParams.get("filter") || "all";
  const viewType = searchParams.get("view"); // daily, weekly, monthly
  const viewDate = searchParams.get("date");
  const officeName = searchParams.get("officeName");

  const { data: detailData, isLoading: detailLoading } = useQuery({
    queryKey: ["employee-task-detail", employeeId],
    queryFn: () => getEmployeeDetailedTasks(employeeId),
    enabled: !!employeeId,
  });

  const { data: statsData, isLoading: statsLoading } = useQuery({
    queryKey: ["employee-stats-date", officeName || viewDate],
    queryFn: () => getEmployeeTaskStats({ startDate: viewDate, officeKey: officeName }),
    enabled: !!(viewDate || officeName),
  });

  const tasks = useMemo(() => {
    if (detailData?.tasks) return detailData.tasks;
    if (detailData?.data) return detailData.data;
    return [];
  }, [detailData]);

  const employee = detailData?.employee;

  const filteredTasks = useMemo(() => {
    let result = tasks;

    if (filterStatus === "completed") {
      result = result.filter((t) => t.step?.status === "completed");
    } else if (filterStatus === "inProgress") {
      result = result.filter((t) => t.step?.status === "in_progress");
    } else if (filterStatus === "fulfillment") {
      result = result.filter((t) => t.step?.isReturned || t.step?.fulfillmentRequests?.length > 0);
    }

    return result;
  }, [tasks, filterStatus]);

  const columns = [
    {
      id: "type",
      header: "الاسم",
      accessorFn: (row) => row.taskTitle || row.relatedDocumentType || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="font-semibold text-sm">{getValue()}</span>
      ),
    },
    {
      id: "taskId",
      header: "الرقم",
      accessorFn: (row) => row.workflowId || row._id || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="text-xs text-gray-500">{String(getValue()).slice(-8)}</span>
      ),
    },
    {
      id: "assignedTo",
      header: "الموظف المعين",
      accessorFn: (row) => {
        const step = row.step || row;
        if (step.assignedTo?.length) {
          return step.assignedTo.map((a) => a.fullNameArabic || a.name || "").join(", ");
        }
        return "لاتزال لدى رئيس القسم";
      },
      meta: { filterType: "text" },
    },
    {
      id: "receivedAt",
      header: "تاريخ دخول المكتب",
      accessorFn: (row) => {
        const step = row.step || row;
        return step.receivedAt ? new Date(step.receivedAt).toLocaleDateString("ar-EG") : "-";
      },
      meta: { filterType: "text" },
    },
    {
      id: "daysInOffice",
      header: "عدد الأيام",
      accessorFn: (row) => {
        const step = row.step || row;
        if (!step.receivedAt) return "-";
        const start = new Date(step.receivedAt);
        const end = step.completedAt ? new Date(step.completedAt) : new Date();
        const diff = Math.floor((end - start) / (1000 * 60 * 60 * 24));
        return diff;
      },
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-bold">{getValue()}</span>,
    },
    {
      id: "currentCompletion",
      header: "التمام الحالي",
      accessorFn: (row) => {
        const step = row.step || row;
        const trail = step.subCompletionTrail || step.subCompletions || [];
        const last = trail[trail.length - 1];
        if (last) return last.label || last.completion || "-";
        if (!step.completedAt && step.status !== "completed") return "لم يتم العمل عليها بعد";
        return "-";
      },
      meta: { filterType: "text" },
    },
    {
      id: "status",
      header: "الحالة",
      accessorFn: (row) => {
        const step = row.step || row;
        if (step.isReturned || step.fulfillmentRequests?.length > 0) return "استيفاء";
        if (step.status === "completed") return "مكتمل";
        if (step.status === "in_progress") return "جارى";
        return step.status || "-";
      },
      meta: { filterType: "text" },
      cell: ({ getValue }) => {
        const val = getValue();
        const colors = {
          "مكتمل": "text-green-700 bg-green-50",
          "جارى": "text-blue-700 bg-blue-50",
          "استيفاء": "text-red-700 bg-red-50",
        };
        return (
          <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${colors[val] || "text-gray-700 bg-gray-50"}`}>
            {val}
          </span>
        );
      },
    },
  ];

  if (detailLoading || statsLoading) return <Loading />;

  return (
    <section className="space-y-4" dir="rtl">
      <div className="flex items-center gap-3">
        <button onClick={() => navigate(-1)} className="p-2 hover:bg-gray-100 rounded-full transition">
          <HiArrowRight className="size-5 text-gray-600" />
        </button>
        <PageTitle
          title={viewDate ? `مهام يوم ${new Date(viewDate).toLocaleDateString("ar-EG")}` : employee ? `مهام ${employee.fullNameArabic}` : officeName ? `مهام مكتب ${officeName}` : "تفاصيل المهام"}
          subTitle={filterStatus !== "all" ? `الفلتر: ${filterStatus}` : ""}
        />
      </div>

      {/* Statistics summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
          <p className="text-xs text-blue-600">دخل المكتب</p>
          <p className="text-xl font-bold text-blue-800">{filteredTasks.length}</p>
        </div>
        <div className="bg-green-50 rounded-lg p-3 border border-green-200">
          <p className="text-xs text-green-600">خلص</p>
          <p className="text-xl font-bold text-green-800">
            {filteredTasks.filter((t) => { const s = t.step || t; return s.status === "completed"; }).length}
          </p>
        </div>
        <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
          <p className="text-xs text-blue-600">جارى</p>
          <p className="text-xl font-bold text-blue-800">
            {filteredTasks.filter((t) => { const s = t.step || t; return s.status === "in_progress"; }).length}
          </p>
        </div>
        <div className="bg-red-50 rounded-lg p-3 border border-red-200">
          <p className="text-xs text-red-600">استيفاء</p>
          <p className="text-xl font-bold text-red-800">
            {filteredTasks.filter((t) => { const s = t.step || t; return s.isReturned || s.fulfillmentRequests?.length > 0; }).length}
          </p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        {filteredTasks.length === 0 && !employeeId && officeName ? (
          <div className="p-8 text-center text-gray-500">اختر موظفاً من شجرة معدلات الأداء لعرض مهامه</div>
        ) : filteredTasks.length === 0 ? (
          <div className="p-8 text-center text-gray-500">لا توجد مهام</div>
        ) : (
          <DataTable
            data={filteredTasks}
            columns={columns}
            loading={detailLoading}
            pageIndex={0}
            pageSize={filteredTasks.length || 10}
            pageCount={1}
            totalRecords={filteredTasks.length}
            columnFilterMode="dropdown"
            showTableToolbar={false}
          />
        )}
      </div>
    </section>
  );
}
