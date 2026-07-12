import React, { useState } from "react";
import { FaStar, FaRegStar, FaFileExcel } from "react-icons/fa";
import { BsEye } from "react-icons/bs";
import { HiOutlineArrowDownTray } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import Loading from "../../../common/Loading/Loading";
import DataTable from "../../../common/DataTabel/DataTable";
import {
  getAllDocuments,
  getPaymentStatement,
  toggleUrgentStar,
} from "../../../../api/directorDashboardAPI";
import {
  URGENT_STAR_COLORS,
  URGENT_STAR_LABELS,
  formatUrgentStarTooltip,
} from "../../../../constants/urgentStarConstants";
import { exportToExcel } from "../../../../utils/excelExport";
import { normalizePaymentStatementRow } from "../../../../utils/paymentStatementFields";
import { getLastOrganizationalUnitName } from "../../../../utils/organizationalUnitDisplay";
import { translateError } from "../../../../utils/errorTranslator";
import { useAuth } from "../../../../hooks/useAuth";
import { getUrgentStarColorClass } from "../../../../constants/urgentStarConstants";
const DISBURSED_SUB_UNIT = "تم الصرف";
const isDisbursedRow = (row) => Boolean(
  row?.isDisbursed ||
  String(row?.subUnit || "").trim() === "تم الصرف" ||
  String(row?.unitSub || "").trim() === "تم الصرف" ||
  String(row?.subUnit || "").trim() === DISBURSED_SUB_UNIT ||
  String(row?.unitSub || "").trim() === DISBURSED_SUB_UNIT
);

export default function DirectorHomeTab({ searchTerm }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
    searchTerm: searchTerm || "",
  });
  const [sorting, setSorting] = useState([]);
  const activeSearchTerm = searchTerm || "";
  const pageIndex = pagination.searchTerm === activeSearchTerm ? pagination.pageIndex : 0;
  const pageSize = pagination.pageSize;

  const sortParam = sorting[0]
    ? `${sorting[0].id}:${sorting[0].desc ? "desc" : "asc"}`
    : "latestUrgentStarAt:desc";

  const handlePageChange = (nextPageIndex) => {
    setPagination((previous) => ({
      ...previous,
      searchTerm: activeSearchTerm,
      pageIndex: nextPageIndex,
    }));
  };

  const handlePageSizeChange = (nextPageSize) => {
    setPagination({
      searchTerm: activeSearchTerm,
      pageIndex: 0,
      pageSize: nextPageSize,
    });
  };

  const { data: allDocumentsResponse, isLoading: isLoadingMain } = useQuery({
    queryKey: ["director-star-table-documents", user?._id || "anon"],
    queryFn: () => getAllDocuments({ limit: 1000 }),
    enabled: Boolean(user?._id),
    staleTime: 15_000,
  });

  const mainData = Array.isArray(allDocumentsResponse?.docs)
    ? allDocumentsResponse.docs.filter((row) => {
        const visibleUrgentStars = Array.isArray(row?.urgentStars) ? row.urgentStars.length : 0;
        return visibleUrgentStars > 0;
      })
    : [];
  const totalDocs = mainData.length;
  const totalPages = Math.max(1, Math.ceil(totalDocs / pageSize));

  const toggleUrgentStarMutation = useMutation({
    mutationFn: toggleUrgentStar,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["director-urgent-star-tasks"] });
      queryClient.invalidateQueries({ queryKey: ["director-star-table-documents"] });
      toast.success("تم تحديث النجمة العاجلة");
    },
    onError: (error) => toast.error(translateError(error) || "تعذر تحديث النجمة العاجلة"),
  });

  // إشعارات المنصرف تبقى من مسار payment-statement الحالي؛ الجدول الرئيسي فقط يعتمد على urgent-stars.
  const { data: paymentsData, isLoading: isLoadingPayments } = useQuery({
    queryKey: ["director-home-payments"],
    queryFn: () => getPaymentStatement({}),
    enabled: !searchTerm,
  });

  const recentPayments = Array.isArray(paymentsData)
    ? paymentsData.slice(0, 20).map(normalizePaymentStatementRow)
    : [];

  const getDocViewUrl = (row) => {
    const docType = row.docType;
    const docId = row.docId;
    if (docType === "BillOfQuantitie" || docType === "BillOfQuantities") return `/bill-of-quantitie/${docId}`;
    if (docType === "Contract") return `/contracts/read/${docId}`;
    if (docType === "ExtractAdvance") return `/extract-advances/${docId}`;
    if (docType === "Procurement") return `/procurements/read/${docId}`;
    if (docType === "Subprocurement") return `/subprocurements/read/${docId}`;
    return null;
  };

  const renderUrgentStarButton = (row, allowToggle = true) => {
    const urgentStars = Array.isArray(row.urgentStars) ? row.urgentStars : [];
    const docKey = `${row.docType || ""}-${row.docId || ""}`;
    const pendingDocKey = toggleUrgentStarMutation.isPending
      ? `${toggleUrgentStarMutation.variables?.docType || ""}-${toggleUrgentStarMutation.variables?.docId || ""}`
      : "";
    const isPending = pendingDocKey === docKey;
    const isDisbursed = isDisbursedRow(row);
    const userStarColorClass = getUrgentStarColorClass(user, "text-amber-500");
    const canToggle = Boolean(
      allowToggle &&
      row.canToggleUrgentStar &&
      !isDisbursed &&
      row.docType &&
      row.docId &&
      !isPending,
    );
    const tooltip = urgentStars.length
      ? urgentStars.map(formatUrgentStarTooltip).join("\n\n")
      : canToggle
      ? "إضافة النجمة العاجلة"
      : isDisbursed
      ? "لا يمكن تعديل النجمة بعد تمام الصرف"
      : "لا توجد نجوم عاجلة مرئية";

    return (
      <button
        type="button"
        onClick={() => canToggle && toggleUrgentStarMutation.mutate({ docType: row.docType, docId: row.docId })}
        disabled={!canToggle}
        className={`inline-flex items-center justify-center min-w-[2.25rem] h-8 px-1.5 rounded-full border shadow-sm transition ${
          canToggle
            ? `${userStarColorClass.replace("text-", "border-")} ${userStarColorClass} bg-white hover:${userStarColorClass.replace("text-", "bg-")} hover:text-white cursor-pointer`
            : "border-gray-100 bg-gray-50 cursor-default opacity-80"
        }`}
        title={tooltip}
      >
        {urgentStars.length ? (
          <span className="flex items-center justify-center gap-0.5">
            {urgentStars.map((star, index) => (
              <FaStar
                key={star._id || `${star.level}-${star.user || index}`}
                className={`size-4 ${URGENT_STAR_COLORS[star.level] || userStarColorClass}`}
              />
            ))}
          </span>
        ) : (
          <FaRegStar className={`${userStarColorClass} size-4`} />
        )}
      </button>
    );
  };

  const paymentTableColumns = [
    {
      id: "star",
      header: "النجمة العاجلة",
      cell: ({ row }) => renderUrgentStarButton(row.original, false),
      enableSorting: false,
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد", accessorKey: "contractName", meta: { filterType: "text" } },
    {
      id: "type",
      header: "النوع",
      accessorFn: (row) => {
        const baseType = "استمارة صرف";
        const detail = row.actionType || row.docType || "";
        if (detail.includes("مستخلص")) {
          return `${baseType} (${detail} ${row.paymentNumber ? `رقم ${row.paymentNumber}` : ""})`;
        }
        return `${baseType} (${detail})`;
      },
      meta: { filterType: "text" },
    },
    { id: "company", header: "الشركة", accessorFn: (row) => row.company?.companyName || row.company?.name || "-", meta: { filterType: "text" } },
    { id: "organizationalUnit", header: "الوحدة التابعة", accessorKey: "organizationalUnit", meta: { filterType: "text" } },
    { id: "project", header: "المشروع", accessorFn: (row) => row.project?.name || "-", meta: { filterType: "text" } },
    {
      id: "value",
      header: "القيمة",
      accessorFn: (row) => {
        const val = row.netExtractWithoutMaterials || row.paidExcludingMaterials || row.lastPaymentValue || row.actualPaid || 0;
        return val.toLocaleString();
      },
      meta: { filterType: "text" },
    },
    { id: "subUnit", header: "التمام الفرعي", accessorFn: (row) => row.subUnit || row.subCompletion || "-", meta: { filterType: "text" } },
    { id: "mainUnit", header: "التمام الرئيسي", accessorFn: (row) => row.mainUnit || row.mainCompletion || "-", meta: { filterType: "text" } },
  ];

  const starTableColumns = [
    {
      id: "star",
      header: "النجمة العاجلة",
      cell: ({ row }) => renderUrgentStarButton(row.original, true),
      enableSorting: false,
      meta: {},
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد / امر التوريد", accessorKey: "contractName", meta: { filterType: "text" } },
    {
      id: "actionType",
      header: "نوع الإجراء",
      accessorKey: "actionType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-amber-50 text-amber-700 rounded px-2 py-0.5 text-[10px] font-bold inline-block">
          {getValue()}
        </span>
      ),
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "organizationalUnit",
      header: "الوحدة الفرعية",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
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
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "consultantValue",
      header: "قيمة مراجعة الاستشاري/قيمة المقايسة",
      accessorFn: (row) => (row.consultantValue ? row.consultantValue.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "contractValue",
      header: "قيمة التعاقد",
      accessorFn: (row) => (row.contractValue ? row.contractValue.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "actualPaid",
      header: "المنصرف",
      accessorFn: (row) => (row.actualPaid ? row.actualPaid.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "paidExcludingMaterials",
      header: "المنصرف غير شامل خامات",
      accessorFn: (row) => (row.paidExcludingMaterials ? row.paidExcludingMaterials.toLocaleString() : "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-orange-600 font-semibold">{getValue()}</span>,
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي آخر مستخلص",
      accessorFn: (row) => (row.netExtractWithoutMaterials ? row.netExtractWithoutMaterials.toLocaleString() : "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "availableToPay",
      header: "قيمة المتاح للصرف",
      accessorFn: (row) => (row.availableToPay ? row.availableToPay.toLocaleString() : "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-600 font-bold">{getValue()}</span>,
    },
    { id: "paymentNumber", header: "رقم الدفعة / حالة التسوية", accessorKey: "paymentNumber", meta: { filterType: "text" } },
    { id: "mainCompletion", header: "اكتمال رئيسي", accessorFn: (row) => row.mainCompletion || row.mainUnit || "-", meta: { filterType: "text" } },
    { id: "subCompletion", header: "اكتمال فرعي", accessorFn: (row) => row.subCompletion || row.subUnit || "-", meta: { filterType: "text" } },
    {
      id: "notes",
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-xs truncate block" title={getValue()}>
          {getValue()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "الإجراءات",
      cell: ({ row }) => {
        const url = getDocViewUrl(row.original);
        return (
          <div className="flex items-center gap-1">
            {url && (
              <button
                onClick={() => navigate(url)}
                className="p-1.5 rounded-md hover:bg-blue-50 text-blue-600 transition-colors"
                title="عرض"
              >
                <BsEye className="size-4" />
              </button>
            )}
          </div>
        );
      },
      enableSorting: false,
      meta: {},
    },
  ];

  const columns = [
    {
      id: "star",
      header: "النجمة العاجلة",
      cell: ({ row }) => renderUrgentStarButton(row.original, true),
      enableSorting: false,
      meta: {},
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد / امر التوريد", accessorKey: "contractName", meta: { filterType: "text" } },
    {
      id: "actionType",
      header: "نوع الإجراء",
      accessorKey: "actionType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-blue-50 text-blue-700 rounded px-2 py-0.5 text-[10px] font-bold inline-block">
          {getValue()}
        </span>
      ),
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "organizationalUnit",
      header: "الوحدة الفرعية",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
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
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "consultantValue",
      header: "قيمة مراجعة الاستشاري/قيمة المقايسة",
      accessorFn: (row) => (row.consultantValue ? row.consultantValue.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "contractValue",
      header: "قيمة التعاقد",
      accessorFn: (row) => (row.contractValue ? row.contractValue.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "actualPaid",
      header: "المنصرف",
      accessorFn: (row) => (row.actualPaid ? row.actualPaid.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "paidExcludingMaterials",
      header: "المنصرف غير شامل خامات",
      accessorFn: (row) => (row.paidExcludingMaterials ? row.paidExcludingMaterials.toLocaleString() : "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-orange-600 font-semibold">{getValue()}</span>,
    },
    {
      id: "actualPaid2",
      header: "المنصرف الفعلي",
      accessorFn: (row) => (row.actualPaid ? row.actualPaid.toLocaleString() : "-"),
      meta: { filterType: "text" },
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي آخر مستخلص",
      accessorFn: (row) => (row.netExtractWithoutMaterials ? row.netExtractWithoutMaterials.toLocaleString() : "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "availableToPay",
      header: "قيمة المتاح للصرف",
      accessorFn: (row) => (row.availableToPay ? row.availableToPay.toLocaleString() : "-"),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-600 font-bold">{getValue()}</span>,
    },
    { id: "paymentNumber", header: "رقم الدفعة / حالة التسوية", accessorKey: "paymentNumber", meta: { filterType: "text" } },
    { id: "mainCompletion", header: "اكتمال رئيسي", accessorFn: (row) => row.mainCompletion || row.mainUnit || "-", meta: { filterType: "text" } },
    { id: "subCompletion", header: "اكتمال فرعي", accessorFn: (row) => row.subCompletion || row.subUnit || "-", meta: { filterType: "text" } },
    {
      id: "notes",
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-xs truncate block" title={getValue()}>
          {getValue()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "الإجراءات",
      cell: ({ row }) => {
        const url = getDocViewUrl(row.original);
        return (
          <div className="flex items-center gap-1">
            {url && (
              <button
                onClick={() => navigate(url)}
                className="p-1.5 rounded-md hover:bg-blue-50 text-blue-600 transition-colors"
                title="عرض"
              >
                <BsEye className="size-4" />
              </button>
            )}
          </div>
        );
      },
      enableSorting: false,
      meta: {},
    },
  ];

  if (isLoadingMain) return <Loading />;

  return (
    <div className="flex flex-col gap-6">
      <div className="bg-white rounded-xl shadow border border-amber-300 overflow-hidden">
        <div className="p-4 bg-gradient-to-l from-amber-400 via-amber-500 to-amber-600 border-b border-amber-400 flex justify-between items-center">
          <div className="flex flex-col gap-1">
            <h3 className="font-bold text-white">
              {searchTerm ? "نتائج البحث في النجوم" : "جدول النجوم العاجلة"}
            </h3>
            {!searchTerm && (
              <p className="text-xs text-amber-100">هذا الجدول منفصل عن أولويات المستوى ويعرض العناصر المميزة بالنجمة حسب الوحدة التنظيمية</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => exportToExcel(mainData, starTableColumns, "نجوم_العاجلة")}
              className="bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition"
              title="تصدير إكسل"
            >
              <FaFileExcel className="size-3" /> تصدير إكسل
            </button>
            <span className="bg-white/20 text-white rounded-full px-3 py-1 text-xs font-bold">
              {totalDocs} عنصر
            </span>
          </div>
        </div>
        <DataTable
          data={mainData}
          columns={starTableColumns}
          loading={isLoadingMain}
          pageIndex={pageIndex}
          pageSize={pageSize}
          pageCount={Math.max(totalPages, 1)}
          totalRecords={totalDocs}
          sorting={sorting}
          onSortingChange={(nextSorting) => {
            setSorting(nextSorting);
            handlePageChange(0);
          }}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          columnFilterMode="dropdown"
        />
      </div>

      {!searchTerm && (
        <div className="bg-white rounded-xl shadow border border-emerald-200 overflow-hidden">
          <div className="p-4 bg-gradient-to-l from-emerald-400 via-emerald-500 to-emerald-600 border-b border-emerald-400 flex justify-between items-center">
            <h3 className="font-bold text-white flex items-center gap-2">
              <HiOutlineArrowDownTray className="size-5" />
              إشعارات المنصرف
            </h3>
            <div className="flex items-center gap-2">
              <button
                onClick={() => exportToExcel(recentPayments, paymentTableColumns, "اشعارات_المنصرف")}
                className="bg-white/20 hover:bg-white/30 text-white px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1 transition"
                title="تصدير إكسل"
              >
                <FaFileExcel className="size-3" /> تصدير إكسل
              </button>
              <span className="bg-white/20 text-white rounded-full px-3 py-1 text-xs font-bold">
                {recentPayments.length} عملية صرف
              </span>
            </div>
          </div>
          {isLoadingPayments ? (
            <Loading />
          ) : recentPayments.length === 0 ? (
            <div className="p-6 text-center text-gray-500">لا توجد عمليات صرف حديثة</div>
          ) : (
            <DataTable
              data={recentPayments}
              columns={paymentTableColumns}
              loading={isLoadingPayments}
              pageIndex={0}
              pageSize={recentPayments.length || 10}
              pageCount={1}
              totalRecords={recentPayments.length}
              columnFilterMode="dropdown"
            />
          )}
        </div>
      )}
    </div>
  );
}
