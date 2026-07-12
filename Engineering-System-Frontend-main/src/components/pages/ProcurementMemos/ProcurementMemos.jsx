import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { getProcurements, deleteProcurement, exportProcurements } from "../../../api/procurementsAPI";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus } from "react-icons/fa";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import Can from "../../common/Can/Can";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const STATUS_COLORS = {
  "قيد الانتظار": "bg-amber-100 text-amber-800",
  "تم التعاقد": "bg-green-100 text-green-800",
  ملغاة: "bg-red-100 text-red-700",
  منتهية: "bg-gray-100 text-gray-700",
};

export default function ProcurementMemos() {
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const navigate = useNavigate();

  const { data: res, isLoading, refetch } = useQuery({
    queryKey: ["procurements", pageIndex, pageSize, globalFilter, columnFilters, sorting],
    queryFn: () =>
      getProcurements({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProcurement,
    onSuccess: () => {
      toast.success("تم حذف أمر التوريد بنجاح");
      refetch();
    },
    onError: () => toast.error("فشل حذف أمر التوريد"),
  });

  const excelMutation = useMutation({
    mutationKey: ["export-procurements"],
    mutationFn: () =>
      exportProcurements({
        search: globalFilter,
        filters: serializeColumnFilters(columnFilters),
      }),
    onSuccess: () => toast.success("تم تصدير الملف بنجاح!"),
    onError: (error) => {
      if (error.response?.status === 404) {
        toast.error("لا توجد بيانات للتصدير بناءً على الفلاتر الحالية");
      } else {
        toast.error("فشل في تصدير الملف");
      }
    },
  });

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف أمر التوريد؟",
      text: "لا يمكنك التراجع عن هذا الحذف",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      cancelButtonText: "إلغاء",
      confirmButtonText: "حذف",
    }).then((result) => {
      if (result.isConfirmed) deleteMutation.mutate(id);
    });
  };

  const columns = useMemo(
    () => [
      {
        id: "name",
        header: "رقم أمر التوريد",
        accessorKey: "name",
        meta: { filterType: "text", useServerSuggestions: true },
        cell: ({ row }) => (
          <span className="font-semibold text-primary">{row.original.name || "----"}</span>
        ),
      },
      {
        id: "project",
        header: "المشروع",
        accessorKey: "project.name",
        meta: { filterType: "text", useServerSuggestions: true },
        cell: ({ row }) => (
          <span>{row.original.project?.name || "----"}</span>
        ),
      },
      {
        id: "procurementType",
        header: "نوع التوريد",
        accessorKey: "procurementType",
        meta: { filterType: "select", options: [{ value: "حديد", label: "حديد" }, { value: "اسمنت", label: "اسمنت" }], useServerSuggestions: true },
        cell: ({ row }) => (
          <span className="font-medium">{row.original.procurementType || "----"}</span>
        ),
      },
      {
        id: "mainUnit",
        header: "التمام الرئيسي",
        accessorKey: "mainUnit",
        meta: { filterType: "text", useServerSuggestions: true },
        cell: ({ row }) => (
          <span>{row.original.mainUnit || "إدارة الأشغال"}</span>
        ),
      },
      {
        id: "subUnit",
        header: "التمام الفرعي",
        accessorKey: "subUnit",
        meta: { filterType: "text", useServerSuggestions: true },
        cell: ({ row }) => (
          <span className={`font-semibold ${row.original.subUnit === "تم التعاقد" ? "text-green-600" : ""}`}>
            {row.original.subUnit || "تم التعاقد"}
          </span>
        ),
      },
      {
        id: "status",
        header: "الحالة",
        accessorKey: "status",
        meta: { filterType: "select", options: Object.entries(STATUS_COLORS).map(([value]) => ({ value, label: value })), useServerSuggestions: true },
        cell: ({ row }) => {
          const status = row.original.status;
          return (
            <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[status] || "bg-gray-100 text-gray-600"}`}>
              {status || "----"}
            </span>
          );
        },
      },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        cell: ({ row }) => (
          <ActionButtons
            row={row.original}
            viewUrl={`/procurements/read/${row.original._id}`}
            editUrl={`/procurements/update/${row.original._id}`}
            onDelete={(id) => handleDelete(id)}
            permissionPrefix="procurements"
            showDropdown={false}
          />
        ),
      },
    ],
    [handleDelete]
  );

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle title="أوامر التوريد" />
        <div className="flex gap-2">
          <Button variant="secondary" icon={<FaDownload />} onClick={() => excelMutation.mutate()} disabled={excelMutation.isPending}>
            {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
          </Button>
          <Can action="procurements:create">
            <Button onClick={() => navigate("/procurements/create")} icon={<FaPlus />}>إضافة أمر توريد</Button>
          </Can>
        </div>
      </div>
      <div>
        <DataTable
          showTableToolbar
          routeSlug="procurement-memos"
          tableName="main"
          data={res?.data || []}
          columns={columns}
          columnFilterMode="dropdown"
          filterOptionRows={res?.data || []}
          loading={isLoading}
          pageCount={res?.totalPages || 0}
          totalRecords={res?.total || 0}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          globalFilter={globalFilter}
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
    </>
  );
}