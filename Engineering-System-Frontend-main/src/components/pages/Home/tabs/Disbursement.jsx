import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import Loading from "../../../common/Loading/Loading";
import EmptyState from "../../../common/EmptyState/EmptyState";
import DataTable from "../../../common/DataTabel/DataTable";
import StarButton from "../../../common/StarButton/StarButton";
import { getPaymentStatement } from "../../../../api/directorDashboardAPI";
import { PRIORITY_COLORS, getVisiblePriorityLevels } from "../../../../constants/priorityConstants";
import { normalizePaymentStatementRow } from "../../../../utils/paymentStatementFields";

export default function Disbursement() {
  const { user } = useSelector((state) => state.auth);
  const visibleLevels = useMemo(() => getVisiblePriorityLevels(user), [user]);

  const { data, isLoading } = useQuery({
    queryKey: ["disbursement-table"],
    queryFn: () => getPaymentStatement({}),
    refetchInterval: 60000,
  });

  const items = useMemo(
    () => Array.isArray(data) ? data.map(normalizePaymentStatementRow) : [],
    [data]
  );

  const getPriorityLevel = (row) => {
    const levels = (row.priorities || []).map((p) => p.level);
    for (const lvl of visibleLevels) {
      if (levels.includes(lvl)) return lvl;
    }
    return null;
  };

  const columns = useMemo(() => [
    {
      id: "star",
      header: "",
      cell: ({ row }) => (
        <StarButton
          docId={row.original.docId}
          priorities={row.original.priorities || []}
          size="sm"
        />
      ),
      enableSorting: false,
      meta: {},
    },
    {
      id: "committeeNum",
      header: "رقم اللجنة",
      accessorKey: "committeeNum",
      meta: { filterType: "text" },
    },
    {
      id: "contractName",
      header: "اسم العقد",
      accessorKey: "contractName",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold text-sm truncate block max-w-[200px]">{getValue()}</span>,
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "totalCompanyPayments6Months",
      header: "اجمالي صرف الشركة اخر 6 شهور",
      accessorFn: (row) => (row.totalCompanyPayments6Months || 0).toLocaleString(),
      meta: { filterType: "text" },
    },
    {
      id: "organizationalUnit",
      header: "الوحدة التابعة",
      accessorKey: "organizationalUnit",
      meta: { filterType: "text" },
    },
    {
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي المستخلص بدون خامات",
      accessorFn: (row) => (row.netExtractWithoutMaterials || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-600 font-bold">{getValue()}</span>,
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
      id: "notes",
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-[150px] truncate block" title={getValue()}>{getValue()}</span>
      ),
    },
  ], [visibleLevels]);

  const tableData = useMemo(() => {
    return items.map((item) => {
      const level = getPriorityLevel(item);
      return {
        ...item,
        _priorityLevel: level,
        _priorityColors: level ? PRIORITY_COLORS[level] : null,
      };
    });
  }, [items]);

  return (
    <section className="p-4" dir="rtl">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        المنصرف
      </h2>
      {isLoading ? (
        <Loading />
      ) : !tableData.length ? (
        <EmptyState title="لا توجد بيانات منصرفة" description="لم يتم صرف أي مبالغ بعد" />
      ) : (
        <DataTable
          data={tableData}
          columns={columns}
          loading={isLoading}
          pageIndex={0}
          pageSize={tableData.length || 10}
          pageCount={1}
          totalRecords={tableData.length}
          columnFilterMode="dropdown"
        disableServerSuggestions={true}
          showTableToolbar={false}
        />
      )}
    </section>
  );
}

