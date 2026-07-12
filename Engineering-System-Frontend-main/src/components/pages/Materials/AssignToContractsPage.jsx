import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus, FaCheck } from "react-icons/fa";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getMaterialTransactions, deleteMaterialTransaction, updateMaterialTransaction } from "../../../api/materialsAPI";
import { BsEye } from "react-icons/bs";
import { RiDeleteBin6Line } from "react-icons/ri";
import { NavLink, useNavigate } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import toast from "react-hot-toast";
import Can from "../../common/Can/Can";
import Swal from "sweetalert2";
import formatDate from "../../../utils/formatDate";
import formatCurrency from "../../../utils/formatCurrency";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { exportToExcel } from "../../../utils/excelExport";

const statusLabels = {
  pending: "معلق",
  approved: "معتمد",
  rejected: "مرفوض",
};

export default function AssignToContractsPage() {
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
      "assign-to-contracts",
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
        transactionType: "تسكين علي العقود",
      }),
    onError: () => {
      toast.error("حدث خطأ أثناء جلب المعاملات");
    },
  });
  const { data: filterOptionsRes } = useQuery({
    queryKey: ["materialTransactions", "assign-to-contracts", "filter-options"],
    queryFn: () =>
      getMaterialTransactions({
        page: 1,
        limit: 10000,
        transactionType: "تسكين علي العقود",
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteMaterialTransaction,
    onSuccess: () => {
      toast.success("تم حذف المعاملة بنجاح");
      refetch();
    },
    onError: () => {
      toast.error("فشل حذف المعاملة");
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateMaterialTransaction(id, { status }),
    onSuccess: () => {
      toast.success("تم تحديث حالة المعاملة بنجاح");
      queryClient.invalidateQueries(["materialTransactions"]);
    },
    onError: () => {
      toast.error("فشل تحديث حالة المعاملة");
    },
  });

  const handleUpdateStatus = (id, currentStatus) => {
    if (currentStatus !== "pending") {
      toast.error("لا يمكن تغيير حالة المعاملة إلا إذا كانت 'معلق'");
      return;
    }

    Swal.fire({
      title: "هل أنت متأكد من اعتماد هذه المعاملة؟",
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      cancelButtonText: "إلغاء",
      confirmButtonText: "اعتماد",
    }).then((result) => {
      if (result.isConfirmed) updateStatusMutation.mutate({ id, status: "approved" });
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
      if (result.isConfirmed) deleteMutation.mutate(id);
    });
  };

  const tableData = useMemo(
    () =>
      (res?.data || []).map((row) => {
        const allocations = row.contractAllocations || [];
        const companies = [...new Set(allocations.map((item) => item?.contract?.company?.companyName).filter(Boolean))];
        const contracts = [...new Set(allocations
          .map((item) =>
            item?.contract?.contractName
            || item?.contract?.name
            || item?.contract?.billOfQuantities?.name
            || item?.contract?.contractNumber
            || item?.contract?.billOfQuantities?.contractNumber
            || item?.contract?.committeeNumber)
          .filter(Boolean))];

        return {
          ...row,
          materialLabel: row.materialType === "متنوع" ? row.miscellaneousType || "متنوع" : row.materialType,
          project: row.project?.name || "-",
          uniqueCompanies: companies,
          uniqueContracts: contracts,
        };
      }),
    [res?.data],
  );

  const filterOptionRows = useMemo(
    () =>
      (filterOptionsRes?.data || []).map((row) => {
        const allocations = row.contractAllocations || [];
        const companies = [...new Set(allocations.map((item) => item?.contract?.company?.companyName).filter(Boolean))];
        return {
          ...row,
          materialLabel: row.materialType === "متنوع" ? row.miscellaneousType || "متنوع" : row.materialType,
          project: row.project?.name || "-",
          uniqueCompanies: companies,
        };
      }),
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
      id: "quantity",
      header: "الكمية",
      accessorKey: "quantity",
      cell: ({ row }) => <span className="font-mono">{row.original.quantity ?? "-"} {row.original.unit || ""}</span>,
      meta: { filterType: "number" },
    },
    {
      id: "value",
      header: "القيمة",
      accessorKey: "value",
      cell: ({ row }) => <span className="font-mono text-green-600">{formatCurrency(row.original.value)}</span>,
      meta: { filterType: "number" },
    },
    {
      id: "project",
      header: "المشروع",
      accessorKey: "project",
      cell: ({ row }) => <span className="font-semibold">{row.original.project}</span>,
      meta: { filterType: "text" },
    },
    {
      id: "uniqueCompanies",
      header: "الشركات المشاركة",
      accessorKey: "uniqueCompanies",
      cell: ({ row }) => {
        const companies = row.original.uniqueCompanies || [];
        if (companies.length === 0) return <span className="text-gray-400">لا يوجد</span>;
        return (
          <div className="flex flex-wrap gap-1">
            {companies.map((company, idx) => (
              <span key={idx} className="bg-purple-100 text-purple-800 px-2 py-1 rounded text-xs">{company}</span>
            ))}
          </div>
        );
      },
      meta: { filterType: "text" },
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
      id: "createdAt",
      header: "تاريخ الإنشاء",
      accessorKey: "createdAt",
      cell: ({ row }) => formatDate(row.original.createdAt),
      meta: { filterType: "date" },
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
              <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors" title="عرض">
                <BsEye className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
          {row.original.status === "pending" && (
            <>
              <Can action="materials:approve">
                <button
                  onClick={() => handleUpdateStatus(row.original._id, row.original.status)}
                  className="p-2 rounded-md hover:bg-green-100 text-green-600 hover:text-green-700 transition-colors"
                  title="اعتماد"
                >
                  <FaCheck className="w-4 h-4" />
                </button>
              </Can>
            </>
          )}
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
        transactionType: "تسكين علي العقود",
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

      const mappedRows = allRows.map((row) => {
        const allocations = row.contractAllocations || [];
        const companies = [...new Set(allocations.map((item) => item?.contract?.company?.companyName).filter(Boolean))];
        return {
          materialType: row.materialType === "متنوع" ? row.miscellaneousType || "متنوع" : row.materialType,
          quantity: `${row.quantity ?? "-"}${row.unit ? ` ${row.unit}` : ""}`,
          value: formatCurrency(row.value),
          project: row.project?.name || "-",
          companies: companies.length ? companies.join("، ") : "لا يوجد",
          status: statusLabels[row.status] || row.status || "-",
          createdAt: formatDate(row.createdAt),
        };
      });

      if (!mappedRows.length) {
        toast.error("لا توجد بيانات للتصدير");
        return;
      }

      exportToExcel(
        mappedRows,
        [
          { accessorKey: "materialType", header: "نوع الخامة" },
          { accessorKey: "quantity", header: "الكمية" },
          { accessorKey: "value", header: "القيمة" },
          { accessorKey: "project", header: "المشروع" },
          { accessorKey: "companies", header: "الشركات المشاركة" },
          { accessorKey: "status", header: "الحالة" },
          { accessorKey: "createdAt", header: "تاريخ الإنشاء" },
        ],
        "assign_to_contracts",
      );
    } catch {
      toast.error("فشل تصدير البيانات");
    }
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle title="تسكين علي العقود" />
        <div className="flex gap-2">
          <Button variant="secondary" icon={<FaDownload />} onClick={handleExport}>تصدير إكسل</Button>
          <Can action="materials:create">
            <Button onClick={() => navigate("/materials/assign-to-contracts")} icon={<FaPlus />}>إضافة تسكين</Button>
          </Can>
        </div>
      </div>
      <div>
        {tableData.length > 0 ? (
          <DataTable
            showTableToolbar
            routeSlug="materials_assign-to-contracts-page"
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
            <span className="text-gray-500 text-sm">لا توجد معاملات تسكين علي العقود</span>
          </div>
        )}
      </div>
    </>
  );
}