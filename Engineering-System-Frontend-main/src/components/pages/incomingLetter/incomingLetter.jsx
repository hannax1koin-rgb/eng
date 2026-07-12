import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus, FaPrint } from "react-icons/fa";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  deleteIncomingLetter,
  exportIncomingLetters,
  getAllIncomingLetters,
} from "../../../api/incomingLettersAPI";
import { BsEye, BsTrash2 } from "react-icons/bs";
import { BiEdit } from "react-icons/bi";
import { NavLink, useNavigate } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import { FiRefreshCcw } from "react-icons/fi";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import Loading from "../../common/Loading/Loading";
import AttachmentsModal from "../../common/AttachmentsModal/AttachmentsModal";
import ColumnSelector from "../../common/ColumnSelector/ColumnSelector";
import Can from "../../common/Can/Can";
import SearchBar from "../../ui/SearchBar/SearchBar";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const fields = [
  { value: "registrationNumber", label: "رقم القيد" },
  { value: "registrationType", label: "نوع المكاتبة" },
  { value: "subject", label: "الموضوع" },
];

export default function IncomingLetter() {
  const [isAttachmentsModalOpen, setIsAttachmentsModalOpen] = useState(false);
  const [currentAttachments, setCurrentAttachments] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const navigate = useNavigate();

  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["incomingLetters", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () =>
      getAllIncomingLetters({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteIncomingLetter,
    onSuccess: () => {
      toast.success("تم حذف الخطاب الوارد بنجاح");
      refetch();
    },
    onError: () => toast.error("فشل حذف الخطاب الوارد"),
  });

  const excelMutation = useMutation({
    mutationFn: () =>
      exportIncomingLetters({
        search: globalFilter,
        filters: serializeColumnFilters(columnFilters),
        columns: columns
          .filter((column) => column.id && column.id !== "actions" && column.id !== "select")
          .filter((column) => columnVisibility[column.id] !== false)
          .map((column) => column.id),
      }),
    onSuccess: () => toast.success("تم تصدير الملف بنجاح"),
    onError: (error) => {
      if (error?.response?.status === 404) toast.error("لا توجد بيانات للتصدير");
      else toast.error("فشل تصدير الملف");
    },
  });

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف الخطاب الوارد؟",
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

  const tableData = useMemo(
    () => (res?.data || []).map((row) => ({ ...row, projectName: row.projectId?.name || "" })),
    [res?.data],
  );
  
  const columns = useMemo(
    () => [
      {
        id: "registrationNumber",
        header: "رقم القيد",
        accessorKey: "registrationNumber",
        cell: ({ row }) => <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{row.original.registrationNumber}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "registrationType",
        header: "نوع المكاتبة",
        accessorKey: "registrationType",
        meta: { filterType: "text" },
      },
      {
        id: "projectName",
        header: "اسم المشروع",
        accessorKey: "projectName",
        cell: ({ row }) => <span className="text-sm">{row.original.projectId?.name || "—"}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "subject",
        header: "الموضوع",
        accessorKey: "subject",
        meta: { filterType: "text" },
      },
      {
        id: "createdAt",
        header: "تاريخ الإنشاء",
        accessorKey: "createdAt",
        cell: ({ row }) => {
          const date = new Date(row.original.createdAt);
          const formatted = new Intl.DateTimeFormat("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
          return <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{formatted}</span>;
        },
        meta: { filterType: "text" },
      },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        meta: {
          className: "sticky left-0 z-20 bg-white dark:bg-slate-950 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)]",
        },
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-1">
            <Can action="incoming-letters:read">
              <NavLink to={`/incoming-letters/read/${row.original._id}`}>
                <button className="p-2 rounded-md hover:bg-muted" title="عرض"><BsEye className="w-4 h-4" /></button>
              </NavLink>
            </Can>
            <Can action="incoming-letters:update">
              <NavLink to={`/incoming-letters/update/${row.original._id}`}>
                <button className="p-2 rounded-md hover:bg-primary/10 text-primary" title="تعديل"><BiEdit className="w-4 h-4" /></button>
              </NavLink>
            </Can>
            <Can action="incoming-letters:delete">
              <button onClick={() => handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive" title="حذف"><BsTrash2 className="w-4 h-4" /></button>
            </Can>
          </div>
        ),
      },
    ],
    [],
  );

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle title="إدارة الخطابات الواردة"/>
        <div className="flex gap-2">
          <Button variant="outline" icon={<FaDownload />} onClick={() => excelMutation.mutate()} disabled={excelMutation.isPending}>
            {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
          </Button>
          <Can action="incoming-letters:create">
            <Button onClick={() => navigate("/incoming-letters/create")} icon={<FaPlus />}>اضافة خطاب وارد</Button>
          </Can>
        </div>
      </div>

      <div>
        {tableData.length > 0 ? (
          <DataTable
            showTableToolbar
            routeSlug="incoming-letters"
            tableName="main"
            data={tableData}
            columns={columns}
            columnFilterMode="dropdown"
            filterOptionRows={tableData}
            loading={isLoading}
            pageCount={res?.totalPages || 0}
            totalRecords={res?.total || 0}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            onPageChange={setPageIndex}
            onPageSizeChange={setPageSize}
            onSortingChange={setSorting}
            onSearch={setGlobalFilter}
            columnVisibility={columnVisibility}
            onColumnVisibilityChange={setColumnVisibility}
            columnFilters={columnFilters}
            onColumnFiltersChange={(nextFilters) => {
              setColumnFilters(nextFilters);
              setPageIndex(0);
            }}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-40 bg-gray-50 border border-gray-200 rounded-lg">
            <svg className="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span className="text-gray-500 text-sm">لا توجد خطابات واردة</span>
          </div>
        )}
      </div>

      <AttachmentsModal
        isOpen={isAttachmentsModalOpen}
        onClose={() => setIsAttachmentsModalOpen(false)}
        title="مرفقات الخطاب"
        additionalFiles={currentAttachments}
        additionalFilesLabel="المرفقات"
      />
    </>
  );
}