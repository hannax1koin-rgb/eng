import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { FaDownload } from "react-icons/fa";
import { FiRefreshCcw as RefreshIcon } from "react-icons/fi";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { useNavigate } from "react-router";
// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import SearchBar from "../../ui/SearchBar/SearchBar";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import Can from "../../common/Can/Can";
import ColumnSelector from "../../common/ColumnSelector/ColumnSelector";
import ConsultantValueModal from "./ConsultantValueModal";
import VariationOrderModal from "./VariationOrderModal";
import UnitModal from "./UnitModal"; // <-- Import UnitModal

// API
import {
  deleteContract,
  getAllContracts,
  exportContracts,
  createVariationOrder,
  updateContractUnits, // <-- Import the new API function
} from "../../../api/contractAPI";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import { translateError } from "../../../utils/errorTranslator";

// Constants
import { CONTRACT_STATUS_MAP, CONTRACT_STATUS_OPTIONS } from "../../../constants/enumMappings";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const fields = [
  { value: "contractNumber", label: "رقم العقد" },
  { value: "contractName", label: "اسم العقد" },
  { value: "companyName", label: "اسم الشركة" },
  { value: "projectName", label: "اسم المشروع" },
];

export default function Contracts() {
  // Pagination & filtering state
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);

  // Modal state
  const [selectedContract, setSelectedContract] = useState(null);
  const [isConsultantModalOpen, setIsConsultantModalOpen] = useState(false);
  const [isVariationModalOpen, setIsVariationModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false); // <-- State for UnitModal
  const navigate = useNavigate();


  // Fetch contracts
  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["contracts", pageIndex, pageSize, globalFilter, sorting, columnFilters],
    queryFn: () =>
      getAllContracts({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: deleteContract,
    onSuccess: () => {
      toast.success("تم حذف العقد بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف العقد");
    },
  });

  // Export mutation
  const excelMutation = useMutation({
    mutationKey: ["export-contracts"],
    mutationFn: () =>
      exportContracts({
        search: globalFilter,
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
        columns: columns
          .filter((column) => column.id && column.id !== "actions" && column.id !== "select")
          .filter((column) => columnVisibility[column.id] !== false)
          .map((column) => column.id),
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

  // Variation Order mutation
  const variationMutation = useMutation({
    mutationFn: ({ id, data }) => createVariationOrder(id, data),
    onSuccess: () => {
      toast.success("تم إضافة مذكرة الخفض/الرفع بنجاح");
      setIsVariationModalOpen(false);
      setSelectedContract(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Unit (mainUnit / subUnit) update mutation
  const unitMutation = useMutation({
    mutationFn: ({ id, data }) => updateContractUnits(id, data),
    onSuccess: () => {
      toast.success("تم تحديث التمام بنجاح");
      setIsUnitModalOpen(false);
      setSelectedContract(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const proposePriorityMutation = useMutation({
    mutationFn: (payload) => submitBattalionProposal(payload),
    onSuccess: () => {
      toast.success("تم اقتراح العقد كأولوية بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Handlers
  const handleAddVariationOrder = (formData) => {
    variationMutation.mutate({ id: selectedContract._id, data: formData });
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف العقد؟",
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

  // Table columns definition
  const columns = useMemo(
    () => [
      {
        id: "companyName",
        header: "اسم الشركة",
        accessorKey: "company.companyName",
        cell: ({ row }) => (
          <span className="font-semibold text-primary">
            {row.original.company?.companyName || row.original.companyName}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "projectName",
        header: "اسم المشروع",
        accessorKey: "project.name",
        cell: ({ row }) => (
          <span className="font-semibold">
            {row.original.project?.name || row.original.projectName}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "contractName",
        header: "اسم العقد",
        accessorKey: "contractName",
        cell: ({ row }) => <span className="font-semibold">{row.original.contractName}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "contractNumber",
        header: "رقم العقد",
        accessorKey: "contractNumber",
        cell: ({ row }) => (
          <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
            {row.original.contractNumber}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "committeeNumber",
        header: "رقم اللجنة",
        accessorKey: "committeeNumber",
        cell: ({ row }) => (
          <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
            {row.original.committeeNumber}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "contractValue",
        header: "قيمة العقد",
        accessorKey: "contractValue",
        cell: ({ row }) => (
          <span className="font-mono text-sm font-semibold text-green-600">
            {row.original.contractValue?.toLocaleString()} ج.م
          </span>
        ),
        meta: { filterType: "number" },
      },
      {
        id: "mainUnit",
        header: "التمام الرئيسي",
        accessorKey: "mainUnit",
        cell: ({ row }) => (
          <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
            row.original.mainUnit
              ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
              : "bg-gray-100 text-gray-500 border border-gray-200"
          }`}>
            {row.original.mainUnit || "—"}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "subUnit",
        header: "التمام الفرعي",
        accessorKey: "subUnit",
        cell: ({ row }) => (
          <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
            row.original.subUnit
              ? "bg-blue-100 text-blue-700 border border-blue-200"
              : "bg-gray-100 text-gray-500 border border-gray-200"
          }`}>
            {row.original.subUnit || "—"}
          </span>
        ),
        meta: { filterType: "text" },
      },      
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        cell: ({ row }) => (
          <ActionButtons
            row={row.original}
            viewUrl={`/contracts/read/${row.original._id}`}
            editUrl={null}
            onDelete={handleDelete}
            permissionPrefix="contracts"
            extraActions={[
              {
                label: "مذكرة خفض/رفع",
                onClick: (row) => {
                  setSelectedContract(row);
                  setIsVariationModalOpen(true);
                },
              },
              {
                label: "تعديل التمام",
                onClick: (row) => {
                  setSelectedContract(row);
                  setIsUnitModalOpen(true);
                },
              },
              {
                label: "اقتراح أولوية",
                onClick: (row) => proposePriorityMutation.mutate({ itemId: row._id, itemType: "contract" }),
                disabled: proposePriorityMutation.isPending,
              },
            ]}
          />
        ),
      },
    ],
    []
  );
  const filterOptionRows = useMemo(
    () =>
      (res?.data || []).map((row) => ({
        mainUnit: row.mainUnit || "—",
        subUnit: row.subUnit || "—",
        companyName: row.company?.companyName || row.companyName || "",
        projectName: row.project?.name || row.projectName || "",
        contractName: row.contractName || "",
        contractNumber: row.contractNumber || "",
        committeeNumber: row.committeeNumber || "",
        contractValue: row.contractValue ?? "",
      })),
    [res?.data],
  );

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="ادارة العقود"
        />
        <div className="flex gap-2">
          <Button
            variant="secondary"
            icon={<FaDownload />}
            onClick={() => excelMutation.mutate()}
            disabled={excelMutation.isPending}
          >
            {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
          </Button>
        </div>
      </div>
      {/* Table */}
      <div>
        <DataTable
          showTableToolbar
          routeSlug="contracts"
          tableName="main"
          data={res?.data || []}
          columns={columns}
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
          globalFilter={globalFilter}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          columnFilters={columnFilters}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
          columnFilterMode="dropdown"
          filterOptionRows={filterOptionRows}
        />
      </div>

      {/* Modals */}
      <ConsultantValueModal
        isOpen={isConsultantModalOpen}
        onClose={() => {
          setIsConsultantModalOpen(false);
          setSelectedContract(null);
        }}
        contract={selectedContract}
        onSuccess={refetch}
      />

      <VariationOrderModal
        isOpen={isVariationModalOpen}
        onClose={() => {
          setIsVariationModalOpen(false);
          setSelectedContract(null);
        }}
        contract={selectedContract}
        onAddVariationOrder={handleAddVariationOrder}
        isPending={variationMutation.isPending}
      />

      <UnitModal
        isOpen={isUnitModalOpen}
        onClose={() => {
          setIsUnitModalOpen(false);
          setSelectedContract(null);
        }}
        contract={selectedContract}
        onUpdateUnits={(data) =>
          unitMutation.mutate({ id: selectedContract._id, data })
        }
        isPending={unitMutation.isPending}
      />
    </>
  );
}
