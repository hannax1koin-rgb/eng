import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { getAllFinancialTransactions } from "../../../api/financialTransactionAPI";
import DataTable from "../../common/DataTabel/DataTable";

export default function FinancialTransactions() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});

  const { data, isLoading, error } = useQuery({
    queryKey: ["financial-transactions", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () => getAllFinancialTransactions({ page: pageIndex + 1, limit: pageSize, search: globalFilter }),
  });

  const transactions = data?.data?.financialTransactions || data?.data?.docs || data?.data || [];
  const totalAmount = useMemo(
    () => transactions.reduce((sum, item) => sum + (Number(item.amount) || 0), 0),
    [transactions],
  );

  const projectName = useMemo(() => {
    const project = transactions[0]?.project;
    if (!project) return "-";
    if (typeof project === "string") return project;
    return project.projectName || project.name || project.projectCode || "-";
  }, [transactions]);

  const columns = useMemo(() => [
    {
      id: "projectName",
      header: "المشروع",
      accessorKey: "project.projectName",
      meta: { filterType: "text" },
      cell: ({ row }) => {
        const project = row.original.project;
        if (!project) return <span>-</span>;
        if (typeof project === "string") return <span>{project}</span>;
        return <span>{project.projectName || project.name || project.projectCode || "-"}</span>;
      },
    },
    {
      id: "company",
      header: "اسم الشركة",
      accessorKey: "company",
      meta: { filterType: "text" },
      cell: ({ row }) => <span>{row.original.company || "-"}</span>,
    },
    {
      id: "contractNumber",
      header: "رقم العقد",
      accessorKey: "contractNumber",
      meta: { filterType: "text" },
      cell: ({ row }) => <span>{row.original.contractNumber || "-"}</span>,
    },
    {
      id: "status",
      header: "الحالة",
      accessorKey: "status",
      meta: { filterType: "text" },
      cell: ({ row }) => <span>{row.original.status || "-"}</span>,
    },
    {
      id: "createdAt",
      header: "التاريخ",
      accessorKey: "createdAt",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span>{row.original.createdAt ? new Date(row.original.createdAt).toLocaleDateString("ar-EG") : "-"}</span>
      ),
    },
    {
      id: "amount",
      header: "المبلغ",
      accessorKey: "amount",
      meta: { filterType: "number" },
      cell: ({ row }) => (
        <span className="font-mono font-semibold">{row.original.amount ? Number(row.original.amount).toLocaleString("ar-EG") : "-"}</span>
      ),
    },
   ], []);

  if (error) {
    return (
      <div className="text-center py-10 text-red-600">
        {error?.response?.data?.message || error?.message || "حدث خطأ أثناء تحميل البيانات"}
      </div>
    );
  }

  return (
    <div>
      <div className="bg-primary-600 text-white p-4 text-center mb-6">
        <h1 className="text-2xl font-bold">الخردوات المالية</h1>
      </div>

      <div className="bg-white shadow rounded-lg mb-6">
        <div className="border-b p-4 flex flex-col gap-4 md:flex-row md:items-center md:justify-between text-sm">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:gap-8">
            <div>
              <span className="text-gray-600">اسم المشروع: </span>
              <span className="font-semibold">{projectName}</span>
            </div>
            <div>
              <span className="text-gray-600">عدد السجلات: </span>
              <span className="font-semibold">{transactions.length}</span>
            </div>
            <div>
              <span className="text-gray-600">إجمالي المبلغ: </span>
              <span className="font-semibold">{totalAmount.toLocaleString("ar-EG")}</span>
            </div>
          </div>
        </div>

        <div className="p-6">
          <DataTable
            showTableToolbar
            routeSlug="financial-transactions"
            tableName="main"
            data={transactions}
            columns={columns}
            columnFilterMode="dropdown"
            filterOptionRows={transactions}
            loading={isLoading}
            pageCount={data?.totalPages || 1}
            totalRecords={transactions.length}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            columnFilters={columnFilters}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
            onPageChange={setPageIndex}
            onPageSizeChange={setPageSize}
            onSortingChange={setSorting}
            onSearch={setGlobalFilter}
            onColumnFiltersChange={(updater) => {
              setColumnFilters(updater);
              setPageIndex(0);
            }}
          />
        </div>
      </div>
    </div>
  );
}
