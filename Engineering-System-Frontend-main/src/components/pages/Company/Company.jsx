import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus } from "react-icons/fa";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  deleteCompany,
  exportCompanies,
  getCompanies,
} from "../../../api/companyAPI";
import { useNavigate } from "react-router";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import AttachmentsModal from "../../common/AttachmentsModal/AttachmentsModal";
import Can from "../../common/Can/Can";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
const fields = [
  {
    value: "companyCode",
    label: "كود الشركة",
  },
  {
    value: "companyName",
    label: "اسم الشركة",
  },
  {
    value: "commercialRegister",
    label: " رقم السجل التجاري",
  },
  {
    value: "securityApprovalNumber",
    label: " رقم الموافقة الامنية",
  },
  {
    value: "companyBrand",
    label: "السمة التجارية للشركة",
  },
  {
    value: "companyActivity",
    label: "نشاط الشركة",
  },
  {
    value: "ownerName",
    label: "اسم مالك الشركة",
  },
  {
    value: "ownerNID",
    label: "رقم الهوية لمالك الشركة",
  },
  {
    value: "representativeName",
    label: "اسم المنوب",
  },
  {
    value: "legalForm",
    label: "الشكل القانوني",
  },
  {
    value: "fiscalYear",
    label: "العام المالي",
  },
  {
    value: "securitySuspension",
    label: "الوقف الأمني",
  },
];

const formatCompanyDate = (value) => {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("ar-EG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
};

const getSecuritySuspensionFilterValue = (company) => {
  const suspension = company?.securitySuspension;
  if (!suspension?.isSuspended) return "not-suspended";
  return suspension.suspensionDate || "suspended";
};

const getSecuritySuspensionFilterLabel = (company) => {
  const suspension = company?.securitySuspension;
  if (!suspension?.isSuspended) return "غير موقوف";
  return formatCompanyDate(suspension.suspensionDate);
};

export default function Company() {
  const [isAttachmentsModalOpen, setIsAttachmentsModalOpen] = useState(false);
  const [currentAttachments, setCurrentAttachments] = useState({
    mainFile: null,
    additionalFiles: [],
  });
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
    queryKey: ["companies", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () =>
      getCompanies({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
    onSuccess: () => {
      toast.success("تم جلب الشركات بنجاح");
    },
    onError: () => {
      toast.error("حدث خطاء اثناء جلب الشركات");
    },
  });

  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: deleteCompany,
    onSuccess: () => {
      toast.success("تم حذف الشركة بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف الشركة");
    },
  });
  const excelMutation = useMutation({
    mutationKey: ["export-companies"],
    mutationFn: () =>
      exportCompanies({
        search: globalFilter, // البحث الحالي
        filters: serializeColumnFilters(columnFilters),
        columns: columns
          .filter((column) => column.id && column.id !== "actions" && column.id !== "select")
          .filter((column) => columnVisibility[column.id] !== false)
          .map((column) => column.id),
      }),
    onSuccess: () => {
      toast.success("تم تصدير الملف بنجاح!");
    },
    onError: (error) => {
      if (error.response?.status === 404) {
        toast.error("لا توجد بيانات للتصدير بناءً على الفلاتر الحالية");
      } else {
        toast.error("فشل في تصدير الملف");
      }
    },
  });
  const handelDelete = (id) => {
    Swal.fire({
      title: "هل انت متاكد من حذف الشركة؟",
      text: "لا يمكنك التراجع عن هذا الحذف",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      cancelButtonText: "الغاء",
      confirmButtonText: "حذف",
    }).then((result) => {
      if (result.isConfirmed) {
        deleteMutation.mutate(id);
      }
    });
  };

  //   table coulmn
  const columns = useMemo(() => [
    {
      id: "companyCode",
      header: "كود الشركة",
      accessorKey: "companyCode",
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.companyCode}
        </span>
      ),
      meta: {
        filterType: "text",
      },
    },
    {
      id: "commercialRegister",
      header: "رقم السجل",
      accessorKey: "commercialRegister",
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.commercialRegister}
        </span>
      ),
      meta: {
        filterType: "text",
      },
    },
    {
      id: "securityApprovalNumber",
      header: "رقم الموافقة الامنية",
      accessorKey: "securityApprovalNumber",
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.securityApprovalNumber}
        </span>
      ),
      meta: {
        filterType: "text",
      },
    },
    {
      id: "securityApprovalDate",
      header: "تاريخ الموافقة الامنية",
      accessorKey: "securityApprovalDate",
      meta: {
        filterType: "text",
        filterLabel: (row) => formatCompanyDate(row.securityApprovalDate),
        filterOptionLabel: formatCompanyDate,
      },
      cell: ({ row }) => {
        const raw = row.original.securityApprovalDate;
        if (!raw) {
          return (
            <span className="text-muted-foreground text-xs">-</span>
          );
        }

        const date = new Date(raw);
        if (isNaN(date.getTime())) {
          return (
            <span className="text-muted-foreground text-xs">-</span>
          );
        }

        const formatted = new Intl.DateTimeFormat("ar-EG", {
          day: "2-digit",
          month: "2-digit",
          year: "numeric",
        }).format(date);

        return (
          <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
            {formatted}
          </span>
        );
      },
    },
    {
      id: "fiscalYear",
      header: "العام المالي",
      accessorKey: "fiscalYear",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.fiscalYear}
        </span>
      ),
    },
    {
      id: "companyName",
      header: "اسم الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => (
        <span className="font-semibold text-primary">
          {row.original.companyName}
        </span>
      ),
      meta: {
        filterType: "text",
      },
    },
    {
      id: "companyCategory",
      header: "فئة الشركة",
      accessorKey: "companyCategory",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-primary">
          {row.original.companyCategory}
        </span>
      ),
    },
    {
      id: "companyBrand",
      header: "السمة التجارية للشركة",
      accessorKey: "companyBrand",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-primary">
          {row.original.companyBrand}
        </span>
      ),
    },
    {
      id: "companyActivity",
      header: "نشاط الشركة",
      accessorKey: "companyActivity",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-primary">
          {row.original.companyActivity}
        </span>
      ),
    },

    {
      id: "ownerName",
      header: "مالك الشركة",
      accessorKey: "ownerName",
      meta: { filterType: "text" },
    },
    {
      id: "ownerNID",
      header: "رقم هوية مالك الشركة",
      accessorKey: "ownerNID",
      meta: { filterType: "text" },
    },
    {
      id: "representativeName",
      header: "مندوب الشركة",
      accessorKey: "representativeName",
      meta: { filterType: "text" },
    },
    {
      id: "address",
      header: "عنوان الشركة",
      accessorKey: "address",
      meta: { filterType: "text" },
    },
    {
      id: "phones",
      header: "التليفونات",
      accessorKey: "phones",
      enableSorting: false,
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="text-muted-foreground">
          {row.original.phones?.join(" | ") || "-"}
        </span>
      ),
    },
    {
      id: "fax",
      header: "فاكس الشركة",
      accessorKey: "fax",
      meta: { filterType: "text" },
    },
    {
      id: "email",
      header: "البريد الكتروني للشركة",
      accessorKey: "email",
      meta: { filterType: "text" },
    },
    {
      id: "legalForm",
      header: "الشكل القانوني",
      accessorKey: "legalForm",
      meta: { filterType: "text" },
    },
    {
      id: "securityFileNumber",
      header: "رقم الملف بمكتب الامن",
      accessorKey: "securityFileNumber",
      meta: { filterType: "text" },
    },
    {
      id: "securitySuspension",
      header: "الوقف الأمني",
      accessorKey: "securitySuspension",
      meta: {
        filterType: "text",
        filterValue: getSecuritySuspensionFilterValue,
        filterLabel: getSecuritySuspensionFilterLabel,
      },
      cell: ({ row }) => {
        const { securitySuspension } = row.original;
        if (securitySuspension?.isSuspended) {
          const date = securitySuspension.suspensionDate
            ? new Date(securitySuspension.suspensionDate)
            : null;
          const formattedDate = date
            ? new Intl.DateTimeFormat("ar-EG", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
              }).format(date)
            : "-";
          return (
            <span className="font-mono text-xs bg-destructive/10 text-destructive px-2 py-1 rounded">
              {formattedDate}
            </span>
          );
        }
        return (
          <span className="font-mono text-xs bg-green-100 text-green-800 px-2 py-1 rounded">
            غير موقوف
          </span>
        );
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
          viewUrl={`/companies/read/${row.original._id}`}
          editUrl={`/companies/update/${row.original._id}`}
          onDelete={(id) => handelDelete(id)}
          permissionPrefix="companies"
          showDropdown={false}
        />
      ),
    },
  ]);
  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="ادارة الشركات"
        />
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<FaDownload />}
            onClick={() => excelMutation.mutate()} // ← لازم .mutate()
            disabled={excelMutation.isPending} // ← loading state
          >
            {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
          </Button>
          <Can action="companies:create">
            <Button
              onClick={() => navigate("/companies/create")}
              icon={<FaPlus />}
            >
              اضافة شركة
            </Button>
          </Can>
        </div>
      </div>
      {/* Table */}
      <div>
        <DataTable
          showTableToolbar
          routeSlug="companies"
          tableName="main"
          data={res?.data || []}
          columns={columns}
          loading={isLoading}
          pageCount={res?.totalPages || 0}
          totalRecords={res?.total || 0}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          globalFilter={globalFilter}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onSearch={setGlobalFilter}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          columnFilters={columnFilters}
          columnFilterMode="dropdown"
          filterOptionRows={res?.data || []}
          onColumnFiltersChange={(updater) => {
          setColumnFilters(updater);
          setPageIndex(0);
        }}
        />
      </div>
      <AttachmentsModal
        isOpen={isAttachmentsModalOpen}
        onClose={() => setIsAttachmentsModalOpen(false)}
        title="ملفات الشركة"
        mainFile={currentAttachments.mainFile}
        mainFileLabel="ملف الموافقة الأمنية"
        additionalFiles={currentAttachments.additionalFiles}
        additionalFilesLabel="أوراق الشركة"
      />
    </>
  );
}
