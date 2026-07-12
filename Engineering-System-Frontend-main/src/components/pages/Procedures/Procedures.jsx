import React, { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getProcedures, deleteProcedure } from "../../../api/proceduresAPI";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Modal from "../../ui/Modal/Modal";
import toast from "react-hot-toast";
import CreateProcedureForm from "./CreateProcedureForm";
import Can from "../../common/Can/Can";
import DataTable from "../../common/DataTabel/DataTable";
import { FaPlus } from "react-icons/fa";
import { BsEye, BsTrash2 } from "react-icons/bs";
import { NavLink } from "react-router-dom";
import Swal from "sweetalert2";
import { translateError } from "../../../utils/errorTranslator";

const PROCEDURE_TYPE_LABELS = {
  company_offers: "عروض الشركات",
  technical_resolution: "البت التقني",
  financial_proposal: "المقترح المالي",
};

export default function Procedures() {
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["procedures", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () => getProcedures({ page: pageIndex + 1, limit: pageSize, search: globalFilter }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProcedure,
    onSuccess: () => {
      toast.success("تم حذف الإجراء بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف هذا الإجراء؟",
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

  const procedures = data?.data?.procedures || [];

  const columns = useMemo(() => [
    {
      id: "procedureType",
      header: "نوع الإجراء",
      accessorKey: "procedureType",
      meta: { filterType: "select", filterOptions: Object.entries(PROCEDURE_TYPE_LABELS).map(([value, label]) => ({ value, label })) },
      cell: ({ row }) => (
        <span>{PROCEDURE_TYPE_LABELS[row.original.procedureType] || row.original.procedureType}</span>
      ),
    },
    {
      id: "financialYear",
      header: "السنة المالية",
      accessorKey: "project.financialYear",
      meta: { filterType: "text" },
      cell: ({ row }) => <span>{row.original.project?.financialYear || "-"}</span>,
    },
    {
      id: "projectName",
      header: "المشروع",
      accessorKey: "project.projectName",
      meta: { filterType: "text" },
      cell: ({ row }) => <span>{row.original.project?.projectName || "-"}</span>,
    },
    {
      id: "projectCode",
      header: "كود المشروع",
      accessorKey: "project.projectCode",
      meta: { filterType: "text" },
      cell: ({ row }) => <span>{row.original.project?.projectCode || "-"}</span>,
    },
    {
      id: "createdAt",
      header: "تاريخ الإنشاء",
      accessorKey: "createdAt",
      meta: { filterType: "text" },
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
        const formatted = new Intl.DateTimeFormat("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
        return <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{formatted}</span>;
      },
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-1">
          <Can action="procedures:read">
            <NavLink to={`/procedures/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><BsEye className="w-4 h-4" /></button>
            </NavLink>
          </Can>
          <Can action="procedures:delete">
            <button onClick={() => handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors"><BsTrash2 className="w-4 h-4" /></button>
          </Can>
        </div>
      ),
    },
  ], []);

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600">حدث خطأ أثناء تحميل البيانات</p>
        <p className="text-gray-600">{error.response?.data?.message || error.message}</p>
      </div>
    );
  }

  return (
    <div>
      <PageTitle title="الإجراءات" />
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <div />
          <Can action="procedures:create">
            <Button onClick={() => setIsCreateModalOpen(true)} icon={<FaPlus />}>إضافة إجراء جديد</Button>
          </Can>
        </div>

        {procedures.length > 0 ? (
          <DataTable
            showTableToolbar
            routeSlug="procedures"
            tableName="main"
            data={procedures}
            columns={columns}
            columnFilterMode="dropdown"
            filterOptionRows={procedures}
            loading={isLoading}
            pageCount={data?.data?.totalPages || 0}
            totalRecords={data?.data?.total || 0}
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
        ) : (
          <div className="flex flex-col items-center justify-center h-40 bg-gray-50 border border-gray-200 rounded-lg">
            <span className="text-gray-500 text-sm">لا توجد إجراءات</span>
          </div>
        )}
      </div>

      <Modal isOpen={isCreateModalOpen} onClose={() => setIsCreateModalOpen(false)} title="إضافة إجراء جديد" size="lg">
        <CreateProcedureForm onSuccess={() => { setIsCreateModalOpen(false); refetch(); }} />
      </Modal>
    </div>
  );
}
