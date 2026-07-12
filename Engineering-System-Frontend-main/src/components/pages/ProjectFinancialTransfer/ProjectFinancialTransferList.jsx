import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { confirmProjectFinancialTransfer, getAllProjectFinancialTransfers } from "../../../api/projectFinancialTransferAPI";
import DataTable from "../../common/DataTabel/DataTable";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import ThreeDot from "../../ui/ThreeDot/ThreeDot";
import toast from "react-hot-toast";
import { FaCheckCircle } from "react-icons/fa";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { translateError } from "../../../utils/errorTranslator";

export default function ProjectFinancialTransferList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [globalFilter, setGlobalFilter] = useState("");

  const { data: res, isLoading } = useQuery({
    queryKey: ["projectFinancialTransfers", page, limit, columnFilters, sorting, globalFilter],
    queryFn: () => getAllProjectFinancialTransfers({ 
      page, 
      limit,
      search: globalFilter,
      filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      sortBy: sorting[0]?.id || "createdAt",
      sortOrder: sorting[0]?.desc ? "desc" : "asc"
    }),
  });

  const transfers = res?.data || [];
  const totalTransfers = res?.total || 0;

  const confirmMutation = useMutation({
    mutationFn: confirmProjectFinancialTransfer,
    onSuccess: () => {
      toast.success("تم تأكيد التحويل بنجاح");
      queryClient.invalidateQueries(["projectFinancialTransfers"]);
    },
    onError: (error) => {
      toast.error(translateError(error));
    }
  });

  const columns = [
    {
      id: "from_project",
      header: "من مشروع",
      accessorKey: "from_project.name",
      cell: ({ row }) => row.original.from_project?.name || '-',
      meta: {
        filterType: "text",
      },
    },
    {
      id: "to_project",
      header: "إلى مشروع",
      accessorKey: "to_project.name",
      cell: ({ row }) => row.original.to_project?.name || '-',
      meta: {
        filterType: "text",
      },
    },
    {
      id: "amount_of_transaction",
      header: "المبلغ",
      accessorKey: "amount_of_transaction",
      cell: ({ row }) => row.original.amount_of_transaction?.toLocaleString() || '0',
    },
    {
      id: "date_of_transaction",
      header: "تاريخ التحويل",
      accessorKey: "date_of_transaction",
      cell: ({ row }) => new Date(row.original.date_of_transaction).toLocaleDateString('ar-EG') || '-',
    },
  ];

  if (isLoading) {
    return (
      <div className="h-64 flex justify-center items-center">
        <ThreeDot
          variant="brick-stack"
          color="var(--color-primary-600)"
          size="small"
          text="جاري التحميل ..."
          textColor="var(--color-primary-600)"
        />
      </div>
    );
  }

  return (
    <section>
      <div className="p-4">
        <PageTitle title="سجل التحويلات المالية بين المشاريع" />
      </div>
      <DataTable
        data={transfers}
        columns={columns}
        loading={isLoading}
        pageCount={res?.totalPages || 0}
        totalRecords={totalTransfers}
        pageIndex={page - 1}
        pageSize={limit}
        globalFilter={globalFilter}
        onSearch={(value) => {
          setGlobalFilter(value);
          setPage(1);
        }}
        onPageChange={(p) => setPage(p + 1)}
        onPageSizeChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        columnFilters={columnFilters}
        onColumnFiltersChange={(updater) => {
          setColumnFilters(updater);
          setPage(1);
        }}
        sorting={sorting}
        onSortingChange={setSorting}
      />
    </section>
  );
}
