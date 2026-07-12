import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { getMaterialTransactions, deleteMaterialTransaction, updateMaterialTransaction } from "../../../api/materialsAPI";
import { useNavigate } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Can from "../../common/Can/Can";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { exportToExcel } from "../../../utils/excelExport";

export default function InternalTransferPage() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { data: res, isLoading, refetch } = useQuery({
    queryKey: [
      "materialTransactions",
      "internal-transfer",
      pageIndex,
      pageSize,
      globalFilter,
      columnFilters,
      sorting,
    ],
    queryFn: () =>
      getMaterialTransactions({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        transactionType: "تحويل داخلي",
      }),
    onSuccess: () => {
      toast.success("تم جلب معاملات التحويل الداخلي بنجاح");
    },
    onError: () => {
      toast.error("حدث خطأ أثناء جلب معاملات التحويل الداخلي");
    },
  });
  const { data: filterOptionsRes } = useQuery({
    queryKey: ["materialTransactions", "internal-transfer", "filter-options"],
    queryFn: () =>
      getMaterialTransactions({
        page: 1,
        limit: 10000,
        transactionType: "تحويل داخلي",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMaterialTransaction,
    onSuccess: () => {
      toast.success("تم حذف المعاملة بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف المعاملة");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateMaterialTransaction(id, { status }),
    onSuccess: () => {
      toast.success("تم تحديث حالة المعاملة بنجاح");
      queryClient.invalidateQueries(["materialTransactions"]);
    },
    onError: (error) => {
      toast.error("فشل تحديث حالة المعاملة");
    },
  });

  const handleUpdateStatus = (id, currentStatus) => {
    let nextStatus = '';
    let confirmText = '';

    if (currentStatus === 'pending') {
      nextStatus = 'approved';
      confirmText = 'هل أنت متأكد من اعتماد هذه المعاملة؟';
    } else {
      toast.error("لا يمكن تغيير حالة المعاملة إلا إذا كانت 'معلق'");
      return;
    }

    Swal.fire({
      title: confirmText,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      cancelButtonText: "إلغاء",
      confirmButtonText: "تأكيد",
    }).then((result) => {
      if (result.isConfirmed) {
        updateStatusMutation.mutate({ id, status: nextStatus });
      }
    });
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف المعاملة؟",
      text: "لا يمكنك التراجع عن هذا الحذف",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      cancelButtonText: "إلغاء",
      confirmButtonText: "حذف",
    }).then((result) => {
      if (result.isConfirmed) {
        deleteMutation.mutate(id);
      }
    });
  };

  const handlePrint = () => window.print();

  const handleExport = async () => {
    try {
      const commonParams = {
        search: globalFilter,
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        transactionType: "تحويل داخلي",
      };

      const firstPageRes = await getMaterialTransactions({
        ...commonParams,
        page: 1,
        limit: 200,
      });

      const totalPages = Math.max(1, Number(firstPageRes?.totalPages || 1));
      let allTransactions = [...(firstPageRes?.data || [])];

      if (totalPages > 1) {
        const pageRequests = [];
        for (let page = 2; page <= totalPages; page += 1) {
          pageRequests.push(
            getMaterialTransactions({
              ...commonParams,
              page,
              limit: 200,
            }),
          );
        }

        const pagesResponses = await Promise.all(pageRequests);
        pagesResponses.forEach((pageRes) => {
          if (Array.isArray(pageRes?.data)) {
            allTransactions = allTransactions.concat(pageRes.data);
          }
        });
      }

      const rows = allTransactions.map((row) => ({
        project: row.project?.name || "-",
        permitNumber: row.internalTransferPermitNumber || "-",
        transferDate: row.transferDate
          ? new Date(row.transferDate).toLocaleDateString("ar-EG")
          : "-",
        materialType: row.materialType || "-",
        quantity: row.transferQuantity ? `${row.transferQuantity} ${row.unit || ""}`.trim() : (row.quantity ? `${row.quantity} ${row.unit || ""}`.trim() : "-"),
        indicativeValue: row.indicativeValue ?? "-",
        recipientName: row.recipientName || "-",
        value: row.value ?? "-",
        fromProject: row.fromProject?.name || "-",
        toProject: row.toProject?.name || "-",
        fromCompany: row.fromCompany?.companyName || "-",
        toCompany: row.toCompany?.companyName || "-",
      }));

      if (!rows.length) {
        toast.error("لا توجد بيانات للتصدير");
        return;
      }

      exportToExcel(
        rows,
        [
          { accessorKey: "project", header: "المشروع" },
          { accessorKey: "permitNumber", header: "رقم إذن التحويل" },
          { accessorKey: "transferDate", header: "تاريخ التحويل" },
          { accessorKey: "materialType", header: "نوع الخامة" },
          { accessorKey: "quantity", header: "الكمية" },
          { accessorKey: "indicativeValue", header: "الفئة الاسترشادية" },
          { accessorKey: "recipientName", header: "اسم المستلم" },
          { accessorKey: "value", header: "القيمة" },
          { accessorKey: "fromProject", header: "من مشروع" },
          { accessorKey: "toProject", header: "إلي مشروع" },
          { accessorKey: "fromCompany", header: "من شركة" },
          { accessorKey: "toCompany", header: "إلي شركة" },
        ],
        "internal_transfer",
      );
    } catch {
      toast.error("فشل تصدير البيانات");
    }
  };

  // Table columns
  const columns = useMemo(() => {
    const baseColumns = [
      {
        id: "project",
        header: "المشروع",
        accessorKey: "project.name",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.project?.name || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "internalTransferPermitNumber",
        header: "رقم إذن التحويل",
        accessorKey: "internalTransferPermitNumber",
        cell: ({ row }) => (
          <span className="font-mono">
            {row.original.internalTransferPermitNumber || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "transferDate",
        header: "تاريخ التحويل",
        accessorKey: "transferDate",
        cell: ({ row }) => (
          <span>
            {row.original.transferDate
              ? new Date(row.original.transferDate).toLocaleDateString("ar-EG")
              : "-"}
          </span>
        ),
      },
      {
        id: "materialType",
        header: "نوع الخامة",
        accessorKey: "materialType",
        cell: ({ row }) => (
          <span className="font-semibold text-primary">
            {row.original.materialType}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "quantity",
        header: "الكمية",
        accessorKey: "transferQuantity",
        cell: ({ row }) => (
          <span className="font-mono">
            {row.original.transferQuantity?.toLocaleString() ?? row.original.quantity?.toLocaleString() ?? "-"}
          </span>
        ),
      },
      {
        id: "indicativeValue",
        header: "الفئة الاسترشادية",
        accessorKey: "indicativeValue",
        cell: ({ row }) => (
          <span className="font-mono text-amber-700">
            {row.original.indicativeValue != null
              ? row.original.indicativeValue.toLocaleString()
              : "-"}
          </span>
        ),
      },
      {
        id: "recipientName",
        header: "اسم المستلم",
        accessorKey: "recipientName",
        cell: ({ row }) => (
          <span>
            {row.original.recipientName || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "fromCompany",
        header: "من شركة",
        accessorKey: "fromCompany.companyName",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.fromCompany?.companyName || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "toCompany",
        header: "إلي شركة",
        accessorKey: "toCompany.companyName",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.toCompany?.companyName || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        meta: {
          className: "sticky left-0 z-20 bg-white dark:bg-slate-950 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]",
        },
        cell: ({ row }) => (
          <ActionButtons
            row={row.original}
            viewUrl={`/materials/read/${row.original._id}`}
            onDelete={(id) => handleDelete(id)}
            permissionPrefix="materials"
            showDropdown={false}
          />
        ),
      },
    ];

    return baseColumns;
  }, []);

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="التحويل الداخلي"
        />
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<FaDownload />}
            onClick={handleExport}
          >
            تصدير إكسل
          </Button>
          <Can action="materials:create">
            <Button
              onClick={() => navigate("/materials/internal-transfer")}
              icon={<FaPlus />}
            >
              إضافة تحويل
            </Button>
          </Can>
        </div>
      </div>
      {/* Table */}
      <div>
        <DataTable
          showTableToolbar
          routeSlug="materials_internal-transfer-page"
          tableName="main"
          data={res?.data || []}
          columns={columns}
          columnFilterMode="dropdown"
          filterOptionRows={filterOptionsRes?.data || res?.data || []}
          loading={isLoading}
          pageCount={res?.totalPages || res?.pagination?.pages || 0}
          totalRecords={res?.total || res?.pagination?.total || 0}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          globalFilter={globalFilter}
          columnFilters={columnFilters}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onSearch={setGlobalFilter}
        />
      </div>
    </>
  );
}
