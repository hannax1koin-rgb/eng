import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus } from "react-icons/fa";
import { useQuery } from "@tanstack/react-query";
import { getMaterialTransactions, deleteMaterialTransaction, updateMaterialTransaction } from "../../../api/materialsAPI";
import { useNavigate, useParams } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Can from "../../common/Can/Can";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import Swal from "sweetalert2";
import { TRANSACTION_TYPES } from "../../../constants/materialConstants";
import SearchBar from "../../ui/SearchBar/SearchBar";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const fields = [
  { value: "materialType", label: "نوع الخامة" },
  { value: "companyName", label: "اسم الشركة" },
  { value: "projectName", label: "اسم المشروع" },
  { value: "status", label: "الحالة" },
];

export default function Materials() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const navigate = useNavigate();
  const { transactionType: urlTransactionType } = useParams(); // Get transaction type from URL

  const queryClient = useQueryClient();

  // Map URL transaction type to the key in TRANSACTION_TYPES
  const currentTransactionTypeKey = useMemo(() => {
    switch (urlTransactionType) {
      case "assign-to-companies":
        return "ASSIGN_TO_COMPANIES";
      case "internal-transfer":
        return "INTERNAL_TRANSFER";
      case "external-transfer":
        return "EXTERNAL_TRANSFER";
      case "assign-to-contracts":
        return "ASSIGN_TO_CONTRACTS";
      default:
        return null;
    }
  }, [urlTransactionType]);

  const currentPageTitle = useMemo(() => {
    return urlTransactionType
      ? TRANSACTION_TYPES[currentTransactionTypeKey]
      : "الخامات";
  }, [urlTransactionType, currentTransactionTypeKey]);

  // Map URL transaction type to creation path
  const creationPath = useMemo(() => {
    switch (urlTransactionType) {
      case "assign-to-companies":
        return "/assign-to-companies";
      case "internal-transfer":
        return "/materials/internal-transfer";
      case "external-transfer":
        return "/materials/external-transfer";
      case "assign-to-contracts":
        return "/materials/assign-to-contracts";
      default:
        return "/materials/create";
    }
  }, [urlTransactionType]);

  const { data: res, isLoading, refetch } = useQuery({
    queryKey: [
      "materialTransactions",
      pageIndex,
      pageSize,
      globalFilter,
      searchField,
      columnFilters,
      sorting,
      currentTransactionTypeKey, // Add transaction type to query key
    ],
    queryFn: () =>
      getMaterialTransactions({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        transactionType: currentTransactionTypeKey, // Pass transaction type to API
      }),
    onSuccess: () => {
      toast.success("تم جلب معاملات الخامات بنجاح");
    },
    onError: () => {
      toast.error("حدث خطأ أثناء جلب معاملات الخامات");
    },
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
        id: "quantity",
        header: "الكمية",
        accessorKey: "quantity",
        meta: { filterType: "number" },
        cell: ({ row }) => (
          <span className="font-mono">
            {row.original.quantity} {row.original.unit}
          </span>
        ),
      },
      {
        id: "value",
        header: "القيمة",
        accessorKey: "value",
        meta: { filterType: "number" },
        cell: ({ row }) => (
          <span className="font-mono text-green-600">
            {row.original.value?.toLocaleString()} ج.م
          </span>
        ),
      },
      {
        id: "company",
        header: "الشركة",
        accessorKey: "company.companyName",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.company?.companyName || "-"}
          </span>
        ),
        meta: {
          filterType: "text",
        },
      },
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
        id: "status",
        header: "الحالة",
        accessorKey: "status",
        cell: ({ row }) => (
          <span className={`px-2 py-1 rounded text-xs font-semibold ${
            row.original.status === 'approved' ? 'bg-green-100 text-green-800' :
            row.original.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
            'bg-red-100 text-red-800'
          }`}>
            {row.original.status === 'approved' ? 'معتمد' :
             row.original.status === 'pending' ? 'معلق' : 'مرفوض'}
          </span>
        ),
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
        cell: ({ row }) => (
          <ActionButtons
            row={row.original}
            viewUrl={`/materials/read/${row.original._id}`}
            editUrl={`/materials/update/${row.original._id}`}
            onDelete={(id) => handleDelete(id)}
            permissionPrefix="materials"
            extraInlineButtons={[
              <Can action={"materials:update"}>
                <button
                  onClick={() => handleUpdateStatus(row.original._id, row.original.status)}
                  className="px-2 py-1 text-xs bg-purple-500 text-white rounded hover:bg-purple-600 transition-colors"
                >
                  التالي
                </button>
              </Can>,
            ]}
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
          title={currentPageTitle}
          subTitle="عرض وإدارة معاملات الخامات"
        />
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<FaDownload />}
            onClick={() => {
              toast.info("سيتم تنفيذ تصدير البيانات قريباً");
            }}
          >
            تصدير إكسل
          </Button>
          <Can action="materials:create">
            <Button
              onClick={() => navigate(creationPath)}
              icon={<FaPlus />}
            >
              إضافة معاملة جديدة
            </Button>
          </Can>
        </div>
      </div>
      {/* Table */}
      <div>
        <DataTable
          showTableToolbar
          routeSlug="materials"
          columnFilterMode="dropdown"
          tableName="main"
          data={res?.data || []}
          columns={columns}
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
