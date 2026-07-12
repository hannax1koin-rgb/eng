import React, { useState } from "react";
import { HiMagnifyingGlass } from "react-icons/hi2";
import { FaStar, FaRegStar } from "react-icons/fa";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import EmptyState from "../../common/EmptyState/EmptyState";
import DataTable from "../../common/DataTabel/DataTable";
import { getPaymentStatement, togglePriority } from "../../../api/directorDashboardAPI";
import { canUserAddPriority, getUserPriorityLevel, PRIORITY_COLORS } from "../../../constants/priorityConstants";
import { normalizePaymentStatementRow } from "../../../utils/paymentStatementFields";

export default function ExpenseForms() {
  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const userCanStar = canUserAddPriority(user);
  const userLevel = getUserPriorityLevel(user);
  const levelColor = userLevel ? PRIORITY_COLORS[userLevel] : null;
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["expense-forms", fromDate, toDate],
    queryFn: () => getPaymentStatement({ fromDate, toDate, all: "true" }),
  });

  const rows = Array.isArray(data) ? data.map(normalizePaymentStatementRow) : [];

  const totalValue = rows.reduce(
    (sum, row) => sum + (row.netExtractWithoutMaterials || row.netExtract || row.contractValue || 0),
    0
  );

  const togglePriorityMutation = useMutation({
    mutationFn: togglePriority,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["expense-forms"] });
    },
    onError: (error) => toast.error(error.message),
  });

  const getTypeBadge = (row) => {
    const actionType = row.actionType || "";
    const paymentNumber = row.paymentNumber || "";
    const priorityType = row.priorityType || "";

    if (priorityType) {
      let bg = "bg-blue-50 text-blue-700 border-blue-200";
      let label = priorityType;
      if (priorityType.includes("مستخلص")) {
        bg = "bg-emerald-50 text-emerald-700 border-emerald-200";
      } else if (priorityType.includes("توريد")) {
        bg = "bg-amber-50 text-amber-700 border-amber-200";
      }
      return <span className={`rounded-lg px-2 py-0.5 text-xs font-bold border ${bg}`}>{label}</span>;
    }

    if (actionType === "مستخلص") {
      return <span className="rounded-lg px-2 py-0.5 text-xs font-bold border bg-emerald-50 text-emerald-700 border-emerald-200">استمارة صرف - مستخلص جارى {paymentNumber}</span>;
    }
    if (actionType === "أمر توريد") {
      return <span className="rounded-lg px-2 py-0.5 text-xs font-bold border bg-amber-50 text-amber-700 border-amber-200">استمارة صرف - أمر توريد</span>;
    }
    return <span className="rounded-lg px-2 py-0.5 text-xs font-bold border bg-blue-50 text-blue-700 border-blue-200">{actionType || "-"}</span>;
  };

  const columns = [
    {
      id: "star",
      header: "مميز بنجمه",
      cell: ({ row }) => {
        const priorities = row.original.priorities || [];
        const hasMyPriority = userLevel ? priorities.some((p) => p.level === userLevel) : false;

        // Determine unique levels present
        const levelsPresent = [...new Set(priorities.map((p) => p.level))];

        return (
          <div className="flex items-center gap-1">
            {levelsPresent.length > 0 ? (
              levelsPresent.map((lvl) => {
                const color = PRIORITY_COLORS[lvl];
                return (
                  <div key={lvl} title={`أولوية: ${lvl}`} className={`flex items-center justify-center w-6 h-6 rounded-full border shadow-sm bg-white ${color?.border || "border-amber-200"}`}>
                    <FaStar className={`${color?.star || "text-amber-500"} size-3`} />
                  </div>
                );
              })
            ) : (
              <span className="text-xs text-gray-400">-</span>
            )}
            
            {userCanStar && (
              <button
                onClick={() => togglePriorityMutation.mutate(row.original.docId)}
                className={`mr-2 inline-flex items-center justify-center w-6 h-6 rounded-full border transition hover:opacity-70 cursor-pointer ${
                  hasMyPriority
                    ? "bg-red-50 text-red-600 border-red-200"
                    : "bg-gray-50 text-gray-400 border-gray-200 hover:bg-gray-100"
                }`}
                title={hasMyPriority ? "إزالة الأولوية الخاصة بك" : "تعيين أولوية جديدة"}
              >
                {hasMyPriority ? "-" : "+"}
              </button>
            )}
          </div>
        );
      },
      enableSorting: false,
      meta: {},
    },
    { id: "committeeNum", header: "رقم اللجنه", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد", accessorKey: "contractName", meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold text-sm">{getValue() || "-"}</span>,
    },
    {
      id: "priorityType",
      header: "النوع",
      cell: ({ row }) => getTypeBadge(row.original),
      enableSorting: false,
      meta: {},
    },
    { id: "company", header: "الشركة", accessorFn: (row) => row.company?.companyName || row.company?.name || "-", meta: { filterType: "text" } },
    { id: "organizationalUnit", header: "الوحدة التابعة", accessorFn: (row) => row.organizationalunit || row.organizationalUnit || "-", meta: { filterType: "text" } },
    { id: "project", header: "المشروع", accessorFn: (row) => row.project?.name || "-", meta: { filterType: "text" } },
    {
      id: "netExtractWithoutMaterials",
      header: "القيمه",
      accessorFn: (row) => {
        const val = row.netExtractWithoutMaterials || row.netExtract || row.contractValue || 0;
        return val.toLocaleString();
      },
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-700 font-semibold">{getValue()}</span>,
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold">{getValue()}</span>,
    },
  ];

  return (
    <section className="flex flex-col gap-4" dir="rtl">
      <PageTitle title="استمارات الصرف" />

      <div className="bg-white rounded-xl shadow border border-base-200 p-6">
        <div className="flex flex-wrap items-end gap-4 mb-6 bg-primary-50 p-4 rounded-xl border border-primary-100">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-primary-600">من تاريخ</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="border border-primary-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="text-sm font-bold text-primary-600">إلى تاريخ</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="border border-primary-200 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-400 outline-none"
            />
          </div>
          <button
            onClick={() => refetch()}
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg shadow transition-colors text-sm font-bold flex items-center gap-2 h-[38px]"
          >
            <HiMagnifyingGlass className="size-5" /> عرض البيان
          </button>
        </div>

        {isLoading ? (
          <Loading />
        ) : rows.length === 0 ? (
          <EmptyState title="لا توجد استمارات صرف" description="لم يتم العثور على استمارات صرف في الفترة المحددة" />
        ) : (
          <>
            <DataTable
              data={rows}
              columns={columns}
              loading={isLoading}
              pageIndex={0}
              pageSize={rows.length || 10}
              pageCount={1}
              totalRecords={rows.length}
              columnFilterMode="dropdown"
              showTableToolbar={false}
            />
            <div className="flex items-center justify-between px-4 py-4 bg-primary-50 rounded-b-md border-x border-b border-gray-200 mt-0">
              <span className="text-lg font-bold text-primary-800">إجمالي القيم:</span>
              <span className="text-xl font-bold text-green-700">{totalValue.toLocaleString()}</span>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
