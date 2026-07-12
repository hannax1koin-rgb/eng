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

export default function ExternalTransferPage() {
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
      "external-transfer",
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
        transactionType: "تحويل خارجي",
      }),
    onError: () => {
      toast.error("حدث خطأ أثناء جلب معاملات التحويل الخارجي");
    },
  });
  const { data: filterOptionsRes } = useQuery({
    queryKey: ["materialTransactions", "external-transfer", "filter-options"],
    queryFn: () =>
      getMaterialTransactions({
        page: 1,
        limit: 10000,
        transactionType: "تحويل خارجي",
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
      const baseParams = {
        search: globalFilter,
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        transactionType: "تحويل خارجي",
      };

      const firstPageRes = await getMaterialTransactions({
        ...baseParams,
        page: 1,
        limit: 1000,
      });

      const totalPages = firstPageRes?.pagination?.pages || 1;
      let allRows = [...(firstPageRes?.data || [])];

      if (totalPages > 1) {
        const pageRequests = [];
        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          pageRequests.push(
            getMaterialTransactions({
              ...baseParams,
              page: currentPage,
              limit: 1000,
            }),
          );
        }

        const pageResponses = await Promise.all(pageRequests);
        pageResponses.forEach((response) => {
          allRows = allRows.concat(response?.data || []);
        });
      }

      const rows = allRows.map((row) => ({
        materialType: row.materialType || "-",
        sourceMainUnit: row.sourceMainUnit?.name || "-",
        sourceSubUnit: row.sourceSubUnit?.name || "-",
        sourceProject: row.sourceProject?.name || "-",
        destinationMainUnit: row.destinationMainUnit?.name || "-",
        destinationSubUnit: row.destinationSubUnit?.name || "-",
        destinationProject: row.destinationProject?.name || "-",
        transferQuantity: row.transferQuantity ?? "-",
        authorization: row.authorization?.authorizationNumber || "-",
        procurementOrder: row.procurementOrder?.name || row.procurementOrder?.procurementType || "-",
        diameter: row.diameter || "-",
        cementType: row.cementType || "-",
        cementGrade: row.cementGrade || "-",
        packaging: row.materialType === "اسمنت" ? row.packaging || "-" : "-",
      }));

      if (!rows.length) {
        toast.error("لا توجد بيانات للتصدير");
        return;
      }

      exportToExcel(
        rows,
        [
          { accessorKey: "materialType", header: "نوع الخامة" },
          { accessorKey: "sourceMainUnit", header: "الوحدة الرئيسية (المصدر)" },
          { accessorKey: "sourceSubUnit", header: "الوحدة الفرعية (المصدر)" },
          { accessorKey: "sourceProject", header: "المشروع المصدر" },
          { accessorKey: "destinationMainUnit", header: "الوحدة الرئيسية (الهدف)" },
          { accessorKey: "destinationSubUnit", header: "الوحدة الفرعية (الهدف)" },
          { accessorKey: "destinationProject", header: "المشروع المستهدف" },
          { accessorKey: "transferQuantity", header: "كمية التحويل" },
          { accessorKey: "authorization", header: "التفويض" },
          { accessorKey: "procurementOrder", header: "أمر التوريد" },
          { accessorKey: "diameter", header: "القطر" },
          { accessorKey: "cementType", header: "نوع الأسمنت" },
          { accessorKey: "cementGrade", header: "رتبة الأسمنت" },
          { accessorKey: "packaging", header: "حالة الأسمنت" },
        ],
        "التحويلات_الخارجية",
      );
    } catch {
      toast.error("فشل تصدير البيانات");
    }
  };

  // Table columns
  const columns = useMemo(() => {
    const baseColumns = [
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
        id: "sourceMainUnit",
        header: "الوحدة الرئيسية (المصدر)",
        accessorKey: "sourceMainUnit.name",
        cell: ({ row }) => (
          <span>{row.original.sourceMainUnit?.name || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "sourceSubUnit",
        header: "الوحدة الفرعية (المصدر)",
        accessorKey: "sourceSubUnit.name",
        cell: ({ row }) => (
          <span>{row.original.sourceSubUnit?.name || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "sourceProject",
        header: "المشروع المصدر",
        accessorKey: "sourceProject.name",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.sourceProject?.name || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "destinationMainUnit",
        header: "الوحدة الرئيسية (الهدف)",
        accessorKey: "destinationMainUnit.name",
        cell: ({ row }) => (
          <span>{row.original.destinationMainUnit?.name || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "destinationProject",
        header: "المشروع المستهدف",
        accessorKey: "destinationProject.name",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.destinationProject?.name || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "destinationSubUnit",
        header: "الوحدة الفرعية (الهدف)",
        accessorKey: "destinationSubUnit.name",
        cell: ({ row }) => (
          <span>{row.original.destinationSubUnit?.name || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "transferQuantity",
        header: "كمية التحويل",
        accessorKey: "transferQuantity",
        cell: ({ row }) => (
          <span className="font-mono">
            {row.original.transferQuantity?.toLocaleString() ?? "-"}
          </span>
        ),
      },
      {
        id: "authorization",
        header: "التفويض",
        accessorKey: "authorization.authorizationNumber",
        cell: ({ row }) => (
          <span>{row.original.authorization?.authorizationNumber || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "procurementOrder",
        header: "أمر التوريد",
        accessorKey: "procurementOrder.name",
        cell: ({ row }) => (
          <span>{row.original.procurementOrder?.name || row.original.procurementOrder?.procurementType || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "diameter",
        header: "القطر",
        accessorKey: "diameter",
        cell: ({ row }) => (
          <span>{row.original.diameter || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "cementType",
        header: "نوع الأسمنت",
        accessorKey: "cementType",
        cell: ({ row }) => (
          <span>{row.original.cementType || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "cementGrade",
        header: "رتبة الأسمنت",
        accessorKey: "cementGrade",
        cell: ({ row }) => (
          <span>{row.original.cementGrade || "-"}</span>
        ),
        meta: {
          filterType: "text",
        },
      },
      {
        id: "packaging",
        header: "حالة الأسمنت",
        accessorKey: "packaging",
        cell: ({ row }) => (
          <span>{row.original.materialType === "اسمنت" ? row.original.packaging || "-" : "-"}</span>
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
          title="التحويل الخارجي"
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
              onClick={() => navigate("/materials/external-transfer")}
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
          routeSlug="materials_external-transfer-page"
          tableName="main"
          data={res?.data || []}
          columns={columns}
          columnFilterMode="dropdown"
          filterOptionRows={filterOptionsRes?.data || res?.data || []}
          loading={isLoading}
          pageCount={res?.pagination?.pages || 0}
          totalRecords={res?.pagination?.total || 0}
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
