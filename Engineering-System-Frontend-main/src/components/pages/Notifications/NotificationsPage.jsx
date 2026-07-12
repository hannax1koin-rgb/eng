import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import { HiOutlineTrash } from "react-icons/hi2";
import { FaTasks, FaStar, FaRegStar, FaClipboardCheck } from "react-icons/fa";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import EmptyState from "../../common/EmptyState/EmptyState";
import DataTable from "../../common/DataTabel/DataTable";
import {
  getNotifications,
  getPriorities,
  getPaymentStatement,
  getEstifaTasks,
  getAllDocuments,
  clearNotification,
  clearAllNotifications,
} from "../../../api/directorDashboardAPI";
import { PRIORITY_COLORS, getVisiblePriorityLevels } from "../../../constants/priorityConstants";
import { normalizePaymentStatementRow } from "../../../utils/paymentStatementFields";

const tabs = [
  { id: "tasks", label: "المهام", icon: FaTasks },
  { id: "urgentUpdate", label: "تحديث تمام العاجل", icon: FaStar },
  { id: "disbursement", label: "المنصرف", icon: FaClipboardCheck },
  { id: "estifa", label: "الاستيفاء", icon: FaClipboardCheck },
];

export default function NotificationsPage() {
  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState("tasks");

  const visibleLevels = useMemo(() => getVisiblePriorityLevels(user), [user]);

  const { data: notificationsData, isLoading: isLoadingNotifications } = useQuery({
    queryKey: ["notifications"],
    queryFn: getNotifications,
    refetchInterval: 30000,
  });

  const { data: prioritiesData, isLoading: isLoadingPriorities } = useQuery({
    queryKey: ["priorities", { hidePaid: "false" }],
    queryFn: () => getPriorities({ hidePaid: "false" }),
    refetchInterval: 30000,
  });

  const { data: paymentData, isLoading: isLoadingPayment } = useQuery({
    queryKey: ["payment-statement-notifications"],
    queryFn: () => getPaymentStatement(),
    refetchInterval: 30000,
  });

  const { data: estifaData, isLoading: isLoadingEstifa } = useQuery({
    queryKey: ["estifa-notifications"],
    queryFn: () => getEstifaTasks(),
    refetchInterval: 30000,
  });

  const { data: allDocumentsData, isLoading: isLoadingAllDocuments } = useQuery({
    queryKey: ["all-documents", "notifications-page"],
    queryFn: () => getAllDocuments({ limit: 5000 }),
    refetchInterval: 30000,
  });

  const getPriorityLevel = (row) => {
    const priorities = row.priorities || [];
    const levels = priorities.map((p) => p.level);
    for (const lvl of visibleLevels) {
      if (levels.includes(lvl)) return lvl;
    }
    return null;
  };

  const tabFilteredData = useMemo(() => {
    const notifications = Array.isArray(notificationsData) ? notificationsData : [];
    const priorities = Array.isArray(prioritiesData) ? prioritiesData : [];
    const allDocuments = Array.isArray(allDocumentsData?.docs || allDocumentsData)
      ? (allDocumentsData?.docs || allDocumentsData)
      : [];

    if (activeTab === "urgentUpdate") {
      return [...notifications, ...priorities].filter((n) => n.isUrgent);
    }
    if (activeTab === "disbursement") {
      return Array.isArray(paymentData) ? paymentData.map(normalizePaymentStatementRow) : [];
    }
    if (activeTab === "estifa") {
      return Array.isArray(estifaData) ? estifaData : [];
    }
    return allDocuments;
  }, [activeTab, allDocumentsData, estifaData, notificationsData, paymentData, prioritiesData]);

  const clearSingleMutation = useMutation({
    mutationFn: (id) => clearNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
      toast.success("تم مسح الإشعار");
    },
    onError: () => toast.error("حدث خطأ أثناء مسح الإشعار"),
  });

  const clearAllMutation = useMutation({
    mutationFn: clearAllNotifications,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notification-count"] });
      toast.success("تم مسح جميع الإشعارات");
    },
    onError: () => toast.error("حدث خطأ أثناء مسح الإشعارات"),
  });

  const getTaskTypeBadgeColor = (actionType) => {
    const colorMap = {
      "مقايسة": "bg-blue-50 text-blue-700 border-blue-200",
      "مستخلص": "bg-emerald-50 text-emerald-700 border-emerald-200",
      "عقد": "bg-purple-50 text-purple-700 border-purple-200",
      "أمر توريد": "bg-amber-50 text-amber-700 border-amber-200",
      "طلب تدبير": "bg-sky-50 text-sky-700 border-sky-200",
      "تسوية عهد": "bg-rose-50 text-rose-700 border-rose-200",
      "تفويض": "bg-indigo-50 text-indigo-700 border-indigo-200",
    };
    return colorMap[actionType] || "bg-gray-50 text-gray-700 border-gray-200";
  };

  const commonColumns = [
    {
      id: "actionType",
      header: "النوع",
      accessorKey: "actionType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className={`rounded-lg px-2 py-0.5 text-xs font-bold border ${getTaskTypeBadgeColor(getValue())}`}>
          {getValue() || "-"}
        </span>
      ),
    },
    {
      id: "committeeNum",
      header: "رقم اللجنة",
      accessorKey: "committeeNum",
      meta: { filterType: "text" },
    },
    {
      id: "contractName",
      header: "الاسم",
      accessorKey: "contractName",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="font-semibold text-sm">{getValue() || "-"}</span>
      ),
    },
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "consultantValue",
      header: "القيمة",
      accessorFn: (row) => (row.consultantValue ? row.consultantValue.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "paymentNumber",
      header: "رقم الدفعة",
      accessorKey: "paymentNumber",
      meta: { filterType: "text" },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || row.mainCompletion || "-",
      meta: { filterType: "text" },
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || row.subCompletion || "-",
      meta: { filterType: "text" },
    },
  ];

  const tasksColumns = [
    ...commonColumns,
    {
      id: "createdAt",
      header: "التاريخ",
      accessorFn: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleDateString("ar-EG") : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "actions",
      header: "إجراءات",
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => { if (row.original._id) clearSingleMutation.mutate(row.original._id); }}
            className="text-red-500 hover:text-red-700 transition-colors p-1 rounded-lg hover:bg-red-50"
            title="مسح الإشعار"
          >
            <HiOutlineTrash className="size-5" />
          </button>
        </div>
      ),
      enableSorting: false,
    },
  ];

  const urgentUpdateColumns = [
    ...commonColumns,
    {
      id: "updateStatus",
      header: "حالة التحديث",
      cell: ({ row }) => {
        const n = row.original;
        const actionType = n.actionType || "";
        const committeeNum = n.committeeNum || "";
        const contractName = n.contractName || "";
        return (
          <span className="text-amber-600 font-bold text-xs flex items-center gap-1">
            <FaStar className="size-3 shrink-0" />
            <span>{actionType} {committeeNum} {contractName} تم الإرسال إلى الإدارة</span>
          </span>
        );
      },
      enableSorting: false,
    },
  ];

  const isLoadingTabData = activeTab === "tasks"
    ? isLoadingAllDocuments
    : activeTab === "urgentUpdate"
      ? isLoadingNotifications || isLoadingPriorities
      : activeTab === "disbursement"
        ? isLoadingPayment
        : isLoadingEstifa;

  const disbursementColumns = [
    {
      id: "star",
      header: "مميز بالنجمة",
      cell: ({ row }) => {
        const level = getPriorityLevel(row.original);
        let content = <FaRegStar className="text-gray-300 size-4" />;
        
        if (level) {
          const colors = PRIORITY_COLORS[level];
          content = (
            <div className={`flex gap-0.5 ${colors?.star}`}>
              <FaStar className="size-4" />
            </div>
          );
        } else if (row.original.isUrgent) {
            content = <FaStar className="text-amber-500 size-4" title="عاجل" />;
        }
        return content;
      },
      enableSorting: false,
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد", accessorKey: "contractName", meta: { filterType: "text" } },
    {
      id: "type",
      header: "النوع",
      accessorFn: (row) => {
        let baseType = "استمارة صرف";
        let detail = row.actionType || row.docType || "";
        if (detail.includes("مستخلص")) {
           return `${baseType} (${detail} ${row.paymentNumber ? 'رقم ' + row.paymentNumber : ''})`;
        }
        if (detail.includes("توريد")) {
           return `${baseType} (${detail})`;
        }
        return `${baseType} (${detail})`;
      },
      meta: { filterType: "text" }
    },
    { id: "company", header: "الشركة", accessorFn: (row) => row.company?.companyName || row.company?.name || "-", meta: { filterType: "text" } },
    { id: "organizationalunit", header: "الوحدة التابعة", accessorKey: "organizationalunit", meta: { filterType: "text" } },
    { id: "project", header: "المشروع", accessorFn: (row) => row.project?.name || "-", meta: { filterType: "text" } },
    { id: "value", header: "القيمة", accessorFn: (row) => {
        const val = row.netExtractWithoutMaterials || row.paidExcludingMaterials || row.lastPaymentValue || row.actualPaid || row.consultantValue || 0;
        return val.toLocaleString();
      }, meta: { filterType: "text" } 
    },
    { id: "subUnit", header: "التمام الفرعي", accessorFn: (row) => row.subUnit || row.subCompletion || "-", meta: { filterType: "text" } },
    { id: "mainUnit", header: "التمام الرئيسي", accessorFn: (row) => row.mainUnit || row.mainCompletion || "-", meta: { filterType: "text" } },
    {
      id: "disbursementStatus",
      header: "حالة المنصرف",
      cell: () => (
        <span className="text-green-600 font-bold text-xs flex items-center gap-1">
          <FaClipboardCheck className="size-3 shrink-0" />
          <span>تم الصرف</span>
        </span>
      ),
      enableSorting: false,
    },
    {
      id: "actions",
      header: "إجراءات",
      cell: ({ row }) => (
        <button
          onClick={() => { if (row.original._id) clearSingleMutation.mutate(row.original._id); }}
          className="text-red-500 hover:text-red-700 transition-colors p-1"
          title="مسح الإشعار"
        >
          <HiOutlineTrash className="size-5" />
        </button>
      ),
      enableSorting: false,
    },
  ];

  const getActiveColumns = () => {
    switch (activeTab) {
      case "tasks": return tasksColumns;
      case "urgentUpdate": return urgentUpdateColumns;
      case "disbursement": return disbursementColumns;
      case "estifa": return tasksColumns;
      default: return tasksColumns;
    }
  };

  const starCount = visibleLevels.length;
  const isLoading = isLoadingNotifications || isLoadingPriorities || isLoadingPayment || isLoadingEstifa;
  const canClearActiveTab = activeTab === "tasks" || activeTab === "urgentUpdate";

  return (
    <section className="flex flex-col gap-4" dir="rtl">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-3">
          <PageTitle title="الإشعارات" />
          <div className="flex items-center gap-1 text-sm text-gray-500 bg-gray-50 px-3 py-1 rounded-full border">
            <span className="text-xs">مستوى الرؤية:</span>
            {visibleLevels.map((level) => (
              <FaStar key={level} className={`size-3 ${PRIORITY_COLORS[level]?.star || "text-gray-300"}`} />
            ))}
            <span className="text-xs text-gray-400 mr-1">
              ({starCount} {starCount === 1 ? "نجمة" : "نجوم"})
            </span>
          </div>
        </div>
        {canClearActiveTab && tabFilteredData.length > 0 && (
          <button
            onClick={() => clearAllMutation.mutate()}
            disabled={clearAllMutation.isPending}
            className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-red-100 transition"
          >
            <HiOutlineTrash className="size-4" /> مسح الكل
          </button>
        )}
      </div>

      <div className="flex gap-2 border-b border-base-200">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-bold transition border-b-2 ${
                activeTab === tab.id
                  ? "border-primary-600 text-primary-600"
                  : "border-transparent text-gray-500 hover:text-gray-700"
              }`}
            >
              <Icon className="size-4" /> {tab.label}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        {isLoading ? (
          <Loading />
        ) : tabFilteredData.length === 0 ? (
          <EmptyState
            title={activeTab === "estifa" ? "لا يوجد استيفاء" : activeTab === "urgentUpdate" ? "لا توجد تحديثات عاجلة" : "لا توجد إشعارات"}
            description="ستظهر الإشعارات هنا عند توفرها"
          />
        ) : (
          <DataTable
            data={tabFilteredData}
            columns={getActiveColumns()}
            loading={isLoading}
            pageIndex={0}
            pageSize={tabFilteredData.length || 10}
            pageCount={1}
            totalRecords={tabFilteredData.length}
            columnFilterMode="dropdown"
            showTableToolbar={false}
          />
        )}
      </div>
    </section>
  );
}
