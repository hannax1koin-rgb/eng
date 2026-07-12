import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import PageTitle from "../../ui/PageTitle/PageTitle";
import DataTable from "../../common/DataTabel/DataTable";
import { getEmployeeTasks } from "../../../api/taskWorkflowAPI";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { toEnglishDigits } from "../../../utils/tablePreferences";
import { useAuth } from "../../../hooks/useAuth";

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

const getCurrentStep = (task) => task.route?.find((step) => step.order === (task.currentStepOrder || 1));

const getCurrentSubCompletion = (step) =>
  step?.subCompletionType?.label ||
  step?.subCompletionTrail?.at(-1)?.label ||
  "-";

const STEP_STATUS_LABELS = {
  pending: "قيد الانتظار",
  in_progress: "قيد العمل",
  completed: "مكتمل",
  returned: "تم الإرجاع",
};

const getStepStatusLabel = (status) => STEP_STATUS_LABELS[status] || status || "-";

const formatStepDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return date.toLocaleDateString("ar-EG");
};

export default function EmployeeDashboard({ officeKey }) {
  const { user } = useAuth();
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const navigate = useNavigate();

  const { data: res, isLoading } = useQuery({
    queryKey: ["employee-tasks", officeKey, pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () =>
      getEmployeeTasks(officeKey, {
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        sortBy: sorting[0]?.id || "updatedAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
  });

  const columns = useMemo(
    () => [
      {
        id: "taskTitle",
        header: "عنوان المهمة",
        accessorKey: "taskTitle",
        cell: ({ row }) => (
          <div className="flex flex-col items-start">
            <span className="font-bold text-primary cursor-pointer hover:underline" onClick={() => navigate(`/employee-dashboard/${officeKey}/task/${row.original._id}`)}>
              {row.original.taskTitle}
            </span>
            {row.original.description && (
              <span className="text-xs text-gray-500 truncate max-w-xs">{row.original.description}</span>
            )}
          </div>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "relatedDocumentType",
        header: "نوع المهمة",
        accessorKey: "relatedDocumentType",
        cell: ({ row }) => {
          const types = {
            Contract: "عقود",
            ExtractAdvance: "مستخلصات",
            BillOfQuantities: "مقايسات",
            BillOfQuantitie: "مقايسات",
            Subprocurement: "طلبات تدبير",
            Procurement: "أوامر توريد",
          };
          return <span>{types[row.original.relatedDocumentType] || row.original.relatedDocumentType || "-"}</span>;
        },
        meta: { 
          filterType: "select",
          filterOptions: [
            { value: "Contract", label: "عقود" },
            { value: "ExtractAdvance", label: "مستخلصات" },
            { value: "BillOfQuantities", label: "مقايسات" },
            { value: "Subprocurement", label: "طلبات تدبير" },
            { value: "Procurement", label: "أوامر توريد" },
          ]
        },
      },
      {
        id: "relatedDocumentName",
        header: "المستند المرتبط",
        accessorKey: "relatedDocumentId.name",
        cell: ({ row }) => {
          const doc = row.original.relatedDocumentId;
          if (!doc) return "-";
          return <span>{doc.name || doc.projectName || doc.contractName || doc.projectCode || "مستند"}</span>;
        },
        meta: { filterType: "text" },
      },
      {
        id: "currentOffice",
        header: "المكتب الحالي",
        accessorKey: "route",
        cell: ({ row }) => {
          const currentStep = getCurrentStep(row.original);
          return <span>{currentStep?.officeName || "-"}</span>;
        },
        enableSorting: false,
      },
      {
        id: "currentSubCompletion",
        header: "التمام الفرعي",
        accessorKey: "route",
        cell: ({ row }) => {
          const currentStep = getCurrentStep(row.original);
          return <span>{getCurrentSubCompletion(currentStep)}</span>;
        },
        enableSorting: false,
        meta: { filterType: "text" },
      },
      {
        id: "assignedTo",
        header: "الموظف المكلف",
        accessorKey: "route",
        cell: ({ row }) => {
          const currentStep = row.original.route.find(s => s.order === (row.original.currentStepOrder || 1));
          if (!currentStep || !currentStep.assignedTo || currentStep.assignedTo.length === 0) {
            return <span className="text-red-500 font-medium italic">غير مكلف</span>;
          }
          
          return (
            <div className="flex flex-wrap gap-1 justify-center">
              {currentStep.assignedTo.map((emp, idx) => (
                <span 
                  key={emp._id || idx} 
                  className={`${(emp._id || emp) === user?._id ? 'bg-primary text-white ring-2 ring-primary/20' : 'bg-blue-100 text-blue-800'} text-[10px] px-1.5 py-0.5 rounded transition-all`}
                >
                  {emp.fullNameArabic}
                </span>
              ))}
            </div>
          );
        },
        enableSorting: false,
      },
      {
        id: "receivedAt",
        header: "تاريخ الاستلام",
        accessorKey: "route",
        cell: ({ row }) => {
          const currentStep = row.original.route.find(s => s.order === (row.original.currentStepOrder || 1));
          if (!currentStep?.receivedAt) return "-";
          return <span>{new Date(currentStep.receivedAt).toLocaleDateString("ar-EG")}</span>;
        },
        meta: {
          filterType: "text",
          filterValue: (row) => getCurrentStep(row)?.receivedAt || "",
          filterLabel: (row) => formatStepDate(getCurrentStep(row)?.receivedAt),
        },
      },
      {
        id: "status",
        header: "حالة الخطوة",
        accessorKey: "route",
        cell: ({ row }) => {
          const currentStep = row.original.route.find(s => s.order === (row.original.currentStepOrder || 1));
          const statusMap = {
            pending: { label: "قيد الانتظار", class: "bg-yellow-100 text-yellow-800" },
            in_progress: { label: "قيد العمل", class: "bg-blue-100 text-blue-800" },
            completed: { label: "مكتمل", class: "bg-green-100 text-green-800" },
            returned: { label: "تم الإرجاع", class: "bg-red-100 text-red-800" },
          };
          const status = statusMap[currentStep?.status] || { label: currentStep?.status, class: "bg-gray-100 text-gray-800" };
          return <span className={`px-2 py-1 rounded text-xs ${status.class}`}>{status.label}</span>;
        },
        meta: {
          filterType: "text",
          filterValue: (row) => getCurrentStep(row)?.status || "",
          filterLabel: (row) => getStepStatusLabel(getCurrentStep(row)?.status),
        },
      },
      {
        id: "updatedAt",
        header: "آخر تحديث",
        accessorKey: "updatedAt",
        cell: ({ row }) => (
          <span>{row.original.updatedAt ? new Date(row.original.updatedAt).toLocaleDateString("ar-EG") : "-"}</span>
        ),
      },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        cell: ({ row }) => (
          <button 
            className="text-primary font-bold hover:bg-primary-100 px-4 py-2 rounded-lg border border-primary/20 transition-all flex items-center gap-2"
            onClick={() => navigate(`/employee-dashboard/${officeKey}/task/${row.original._id}`)}
          >
            <span>عرض المهمة</span>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
          </button>
        ),
      },
    ],
    [officeKey, navigate, user?._id]
  );

  const filterOptionRows = useMemo(
    () =>
      (res?.data?.docs || []).map((row) => ({
        taskTitle: row.taskTitle || "",
        relatedDocumentType: row.relatedDocumentType || "",
        relatedDocumentName: row.relatedDocumentId?.name || row.relatedDocumentId?.projectName || "",
        currentSubCompletion: getCurrentSubCompletion(getCurrentStep(row)),
        route: row.route || [],
        currentStepOrder: row.currentStepOrder,
      })),
    [res?.data?.docs]
  );

  return (
    <div className="p-4 space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-end border-b pb-4">
        <PageTitle 
          title={`صفحة الموظف - ${OFFICE_LABELS[officeKey] || officeKey}`} 
          subTitle="المهام المسندة لمكتبك والتي يمكنك العمل عليها"
        />
        <div className="flex flex-col items-end gap-1">
          <div className="text-sm text-gray-500 bg-gray-50 px-3 py-1 rounded-full border">
            إجمالي مهام المكتب: <span className="font-bold text-primary">{toEnglishDigits(res?.data?.totalDocs || 0)}</span>
          </div>
          <p className="text-[10px] text-gray-400">مرحباً، {user?.fullNameArabic}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {res?.data?.docs?.length > 0 ? (
          <DataTable
            showTableToolbar
            routeSlug={`employee-dashboard-${officeKey}`}
            tableName="main"
            data={res?.data?.docs || []}
            columns={columns}
            loading={isLoading}
            pageCount={res?.data?.totalPages || 0}
            totalRecords={res?.data?.totalDocs || 0}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            onPageChange={setPageIndex}
            onPageSizeChange={setPageSize}
            onSortingChange={setSorting}
            onSearch={setGlobalFilter}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
            columnFilters={columnFilters}
            onColumnFiltersChange={(updater) => {
              setColumnFilters(updater);
              setPageIndex(0);
            }}
            columnFilterMode="dropdown"
            filterOptionRows={filterOptionRows}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-20 text-gray-400 space-y-4">
            <div className="w-16 h-16 bg-gray-50 rounded-full flex items-center justify-center">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <p className="text-lg font-medium">لا توجد مهام نشطة حالياً لهذا المكتب</p>
          </div>
        )}
      </div>
    </div>
  );
}
