import React, { useMemo, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { NavLink, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { FaDownload, FaPlus } from "react-icons/fa";
import { BsEye } from "react-icons/bs";
import { RiDeleteBin6Line } from "react-icons/ri";

import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import Can from "../../common/Can/Can";
import { translateError } from "../../../utils/errorTranslator";

import { getMaterialTransactions, deleteMaterialTransaction, updateMaterialTransaction } from "../../../api/materialsAPI";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { exportToExcel } from "../../../utils/excelExport";

const statusLabels = {
  pending: "معلق",
  approved: "معتمد",
  rejected: "مرفوض",
};

export default function AssignToCompaniesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);

  const { data: res, isLoading, refetch } = useQuery({
    queryKey: [
      "materialTransactions",
      "assign-to-companies",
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
        transactionType: "تسكين علي الشركات",
      }),
    onError: () => toast.error("حدث خطأ أثناء جلب البيانات"),
  });
  const { data: filterOptionsRes } = useQuery({
    queryKey: ["materialTransactions", "assign-to-companies", "filter-options"],
    queryFn: () =>
      getMaterialTransactions({
        page: 1,
        limit: 10000,
        transactionType: "تسكين علي الشركات",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMaterialTransaction,
    onSuccess: () => {
      toast.success("تم حذف المعاملة بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateMaterialTransaction(id, { status }),
    onSuccess: () => {
      toast.success("تم تحديث الحالة بنجاح");
      queryClient.invalidateQueries(["materialTransactions"]);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد؟",
      text: "لن تتمكن من التراجع عن هذا الإجراء",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#d33",
      cancelButtonColor: "#3085d6",
      confirmButtonText: "حذف",
      cancelButtonText: "إلغاء",
    }).then((result) => {
      if (result.isConfirmed) deleteMutation.mutate(id);
    });
  };

  const handleStatusChange = (id, currentStatus) => {
    if (currentStatus !== "pending") {
      toast.error("يمكن تغيير حالة المعاملات المعلقة فقط");
      return;
    }

    Swal.fire({
      title: "اعتماد المعاملة",
      text: "هل أنت متأكد من اعتماد هذه المعاملة؟",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "اعتماد",
      cancelButtonText: "إلغاء",
    }).then((result) => {
      if (result.isConfirmed) updateStatusMutation.mutate({ id, status: "approved" });
    });
  };

  const tableData = useMemo(
    () =>
      (res?.data || []).map((row) => {
        const companyNames = [...new Set((row.companyAllocations || []).map((alloc) => alloc?.company?.companyName).filter(Boolean))];
        return {
          ...row,
          materialLabel: row.materialType === "متنوع" ? row.miscellaneousType || "متنوع" : row.materialType,
          project: row.project?.name || "-",
          receivingOfficer: row.receivingOfficer?.fullNameArabic || row.receivingOfficer || "-",
          company: companyNames,
        };
      }),
    [res?.data],
  );

  const filterOptionRows = useMemo(
    () =>
      (filterOptionsRes?.data || []).map((row) => ({
        ...row,
        materialLabel: row.materialType === "متنوع" ? row.miscellaneousType || "متنوع" : row.materialType,
        project: row.project?.name || "-",
        receivingOfficer: row.receivingOfficer?.fullNameArabic || row.receivingOfficer || "-",
        company: [...new Set((row.companyAllocations || []).map((alloc) => alloc?.company?.companyName).filter(Boolean))],
      })),
    [filterOptionsRes?.data],
  );

  const columns = useMemo(() => [
    {
      id: "materialType",
      header: "نوع الخامة",
      accessorKey: "materialLabel",
      cell: ({ row }) => <span className="font-semibold text-primary">{row.original.materialLabel}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "policyNumber",
      header: "رقم البوليصة",
      accessorKey: "policyNumber",
      cell: ({ row }) => row.original.policyNumber || "-",
      meta: { filterType: "text" },
    },
    {
      id: "policyDate",
      header: "تاريخ البوليصة",
      accessorKey: "policyDate",
      cell: ({ row }) => (row.original.policyDate ? new Date(row.original.policyDate).toLocaleDateString("ar-EG") : "-"),
      meta: { filterType: "date" },
    },
    {
      id: "totalPolicyQuantity",
      header: "إجمالي الكمية",
      accessorKey: "totalPolicyQuantity",
      cell: ({ row }) => <span className="font-mono">{(row.original.totalPolicyQuantity || row.original.quantity)?.toLocaleString()}</span>,
      meta: { filterType: "number" },
    },
    {
      id: "company",
      header: "الشركات",
      accessorKey: "company",
      cell: ({ row }) => {
        const allocations = row.original.companyAllocations;
        if (!allocations || allocations.length === 0) return <span className="text-gray-400">-</span>;
        return (
          <div className="space-y-1 max-w-xs">
            {allocations.map((alloc, idx) => (
              <div key={idx} className="text-sm border-b border-gray-100 pb-1 last:border-0">
                <span className="font-semibold">{alloc.company?.companyName}</span>
                <span className="text-gray-600 mr-1">({alloc.quantity?.toLocaleString()})</span>
                {alloc.diameter && <span className="block text-xs text-gray-500">قطر {alloc.diameter}</span>}
                {alloc.value > 0 && <span className="block text-xs text-green-600">قيمة: {alloc.value?.toLocaleString()} ج.م</span>}
              </div>
            ))}
          </div>
        );
      },
      meta: { filterType: "text" },
    },
    {
      id: "project",
      header: "المشروع",
      accessorKey: "project",
      cell: ({ row }) => <span className="font-semibold">{row.original.project}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "receivingOfficer",
      header: "الضابط المستلم",
      accessorKey: "receivingOfficer",
      cell: ({ row }) => row.original.receivingOfficer || "-",
      meta: { filterType: "text" },
    },
    {
      id: "indicativeCategory",
      header: "الفئة الاسترشادية",
      accessorKey: "indicativeCategory",
      cell: ({ row }) => row.original.indicativeCategory?.toLocaleString() || row.original.indicativeValue?.toLocaleString() || "-",
      meta: { filterType: "number" },
    },
    {
      id: "status",
      header: "الحالة",
      accessorKey: "status",
      cell: ({ row }) => {
        const status = row.original.status;
        const meta = status === "approved" ? { label: "معتمد", className: "bg-green-100 text-green-800" }
          : status === "rejected" ? { label: "مرفوض", className: "bg-red-100 text-red-800" }
          : { label: "معلق", className: "bg-yellow-100 text-yellow-800" };
        return <span className={`px-2 py-1 rounded-full text-xs font-medium ${meta.className}`}>{meta.label}</span>;
      },
      meta: {
        filterType: "select",
        filterOptions: [
          { value: "pending", label: "معلق" },
          { value: "approved", label: "معتمد" },
          { value: "rejected", label: "مرفوض" },
        ],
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
        <div className="flex items-center justify-center gap-1">
          <Can action="materials:read">
            <NavLink to={`/materials/read/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <BsEye className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
          <Can action="materials:delete">
            <button
              onClick={() => handleDelete(row.original._id)}
              className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-red-600 transition-colors"
              title="حذف"
            >
              <RiDeleteBin6Line className="w-4 h-4" />
            </button>
          </Can>
        </div>
      ),
    },
  ], []);

  const handleExport = async () => {
    try {
      const baseParams = {
        search: globalFilter,
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        transactionType: "تسكين علي الشركات",
      };

      const firstPageRes = await getMaterialTransactions({ ...baseParams, page: 1, limit: 1000 });
      const totalPages = firstPageRes?.pagination?.pages || 1;
      let allRows = [...(firstPageRes?.data || [])];

      if (totalPages > 1) {
        const pageRequests = [];
        for (let currentPage = 2; currentPage <= totalPages; currentPage += 1) {
          pageRequests.push(getMaterialTransactions({ ...baseParams, page: currentPage, limit: 1000 }));
        }
        const pageResponses = await Promise.all(pageRequests);
        pageResponses.forEach((response) => {
          allRows = allRows.concat(response?.data || []);
        });
      }

      const rows = allRows.map((row) => {
        const totalQuantity = row.totalPolicyQuantity || row.quantity;
        const allocationRows = Array.isArray(row.companyAllocations)
          ? row.companyAllocations
            .map((alloc) => {
              if (!alloc?.company?.companyName) return null;
              const details = [`${alloc.company.companyName} (${alloc.quantity?.toLocaleString() || 0})`];
              if (alloc.diameter) details.push(`قطر ${alloc.diameter}`);
              if (alloc.value > 0) details.push(`قيمة: ${alloc.value?.toLocaleString()} ج.م`);
              return details.join(" - ");
            })
            .filter(Boolean)
          : [];
        return {
          materialLabel: row.materialLabel || "-",
          policyNumber: row.policyNumber || "-",
          policyDate: row.policyDate ? new Date(row.policyDate).toLocaleDateString("ar-EG") : "-",
          totalPolicyQuantity: totalQuantity?.toLocaleString?.() || "-",
          companies: allocationRows.length ? allocationRows.join(" | ") : "-",
          project: row.project?.name || "-",
          receivingOfficer: row.receivingOfficer?.fullNameArabic || row.receivingOfficer || "-",
          indicativeCategory: row.indicativeCategory?.toLocaleString?.() || row.indicativeValue?.toLocaleString?.() || "-",
        };
      });

      if (!rows.length) {
        toast.error("لا توجد بيانات للتصدير");
        return;
      }

      exportToExcel(
        rows,
        [
          { accessorKey: "materialLabel", header: "نوع الخامة" },
          { accessorKey: "policyNumber", header: "رقم البوليصة" },
          { accessorKey: "policyDate", header: "تاريخ البوليصة" },
          { accessorKey: "totalPolicyQuantity", header: "إجمالي الكمية" },
          { accessorKey: "companies", header: "الشركات" },
          { accessorKey: "project", header: "المشروع" },
          { accessorKey: "receivingOfficer", header: "الضابط المستلم" },
          { accessorKey: "indicativeCategory", header: "الفئة الاسترشادية" },
        ],
        "assign_to_companies",
      );
    } catch {
      toast.error("فشل تصدير البيانات");
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle title="تسكين علي الشركات" />
        <div className="flex gap-2">
          <Button variant="secondary" icon={<FaDownload />} onClick={handleExport}>تصدير إكسل</Button>
          <Can action="materials:create">
            <Button onClick={() => navigate("/materials/assign-to-companies")} icon={<FaPlus />}>إضافة تسكين</Button>
          </Can>
        </div>
      </div>
      <div>
        {tableData.length > 0 ? (
          <DataTable
            showTableToolbar
            routeSlug="materials_assign-to-companies-page"
            tableName="main"
            data={tableData}
            columns={columns}
            columnFilterMode="dropdown"
            filterOptionRows={filterOptionRows.length > 0 ? filterOptionRows : tableData}
            loading={isLoading}
            pageCount={res?.pagination?.pages || 0}
            totalRecords={res?.pagination?.total || 0}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            columnFilters={columnFilters}
            globalFilter={globalFilter}
            onColumnFiltersChange={(updater) => {
              setColumnFilters(updater);
              setPageIndex(0);
            }}
            onPageChange={setPageIndex}
            onPageSizeChange={setPageSize}
            onSortingChange={setSorting}
            onSearch={setGlobalFilter}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-40 bg-gray-50 border border-gray-200 rounded-lg">
            <svg className="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
            </svg>
            <span className="text-gray-500 text-sm">لا توجد معاملات تسكين على الشركات</span>
          </div>
        )}
      </div>
    </>
  );
}