import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import React, { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { getExtractAdvances, deleteExtractAdvance, exportExtractAdvances, markExtractAdvanceAsDisbursed } from "../../../api/extractAdvancesApi";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Can from "../../common/Can/Can";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import { FaPlus } from "react-icons/fa";
import { translateError } from "../../../utils/errorTranslator";
import UnitModal from "../Subprocurements/UnitModal";
import { getSuggestions } from "../../../api/suggestionsAPI";

const fields = [
  { value: "contractNumber", label: "رقم العقد" },
  { value: "companyName", label: "اسم الشركة" },
  { value: "projectName", label: "اسم المشروع" },
  { value: "extractType", label: "نوع المستخلص" },
  { value: "status", label: "الحالة" },
];

export default function ExtractAdvancesPage() {
  const DISBURSED_SUB_UNIT = "تم الصرف";
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [selectedExtractAdvance, setSelectedExtractAdvance] = useState(null);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [
      "extractAdvances",
      pageIndex,
      pageSize,
      globalFilter,
      searchField,
      sorting,
      columnFilters,
    ],
    queryFn: () =>
      getExtractAdvances({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(columnFilters),
      }),
    onSuccess: () => {
      toast.success("تم جلب المستخلصات والسلف بنجاح");
    },
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب المستخلصات والسلف");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteExtractAdvance,
    onSuccess: () => {
      toast.success("تم حذف المستخلص/السلفة بنجاح");
      queryClient.invalidateQueries({ queryKey: ["extractAdvances"] });
      refetch();
    },
    onError: (error) => {
      toast.error("حدث خطأ أثناء حذف المستخلص/السلفة");
    },
  });

  const excelMutation = useMutation({
    mutationKey: ["export-extract-advances"],
    mutationFn: () =>
      exportExtractAdvances({
        search: globalFilter,
        filters: JSON.stringify(columnFilters),
        columns: columns
          .filter((column) => column.id && column.id !== "actions" && column.id !== "select")
          .filter((column) => columnVisibility[column.id] !== false)
          .map((column) => ({
            contractInfo: "contractNumber",
            companyName: "companyName",
            projectName: "projectName",
            extractType: "extractType",
            extractAdvanceValue: "extractValue",
            totalDeductedMaterials: "totalDeductedMaterials",
            netExtract: "netExtract",
            mainUnit: "mainUnit",
            subUnit: "subUnit",
            status: "status",
            createdAt: "createdAt",
          }[column.id]))
          .filter(Boolean),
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

  const disbursementMutation = useMutation({
    mutationFn: ({ id, data }) => markExtractAdvanceAsDisbursed({ id, data }),
    onSuccess: () => {
      toast.success("تم تحديث التمام الفرعي إلى تم الصرف");
      queryClient.invalidateQueries({ queryKey: ["extractAdvances"] });
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const unitMutation = useMutation({
    mutationFn: ({ id, data }) => markExtractAdvanceAsDisbursed({ id, data }),
    onSuccess: () => {
      toast.success("تم تحديث التمام بنجاح");
      setIsUnitModalOpen(false);
      setSelectedExtractAdvance(null);
      queryClient.invalidateQueries({ queryKey: ["extractAdvances"] });
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleDelete = (id) => {
    if (window.confirm('هل أنت متأكد من حذف هذا المستخلص/السلفة؟')) {
      deleteMutation.mutate(id);
    }
  };

  const columns = [
    {
      id: "contractInfo",
      header: "اسم العقد",
      accessorKey: "contractNumber",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.contractName || row.original.billOfQuantities?.name || row.original.contract?.contractName || "----"}
        </span>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "companyName",
      header: "اسم الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.companyName || row.original.company?.companyName || "----"}
        </span>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "projectName",
      header: "اسم المشروع",
      accessorKey: "projectName",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.projectName || row.original.project?.name || "----"}
        </span>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "extractType",
      header: "نوع المستخلص",
      accessorKey: "extractType",
      cell: ({ row }) => (
        <span className={`text-xs font-bold px-2 py-1 rounded-md ${
          row.original.extractType === 'سلفة' ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
        }`}>
          {row.original.extractType}{row.original.paymentNumber}
        </span>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "extractAdvanceValue",
      header: "قيمة المستخلص",
      accessorKey: "extractValue",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {(row.original.extractType === "سلفة"
            ? row.original.advanceValue
            : row.original.extractValue
          )?.toFixed(2) || 0}
        </span>
      ),
      meta: { filterType: "number" },
    },
    {
      id: "totalDeductedMaterials",
      header: "اجمالي الخامات المخصمة",
      accessorKey: "totalDeductedMaterials",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.totalDeductedMaterials?.toFixed(2) || 0}
        </span>
      ),
      meta: { filterType: "number" },
    },
    {
      id: "netExtract",
      header: "صافي المستخلص",
      accessorKey: "netExtract",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.netExtract?.toFixed(2) || 0}
        </span>
      ),
      meta: { filterType: "number" },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorKey: "mainUnit",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.mainUnit || "----"}
        </span>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorKey: "subUnit",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.subUnit || row.original.unitSub || "----"}
        </span>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      enableFilter: false,
      cell: ({ row }) => {
        const rowSubUnit = row.original.subUnit || row.original.unitSub;
        const isDisbursed = Boolean(
          row.original?.isDisbursed ||
          rowSubUnit === DISBURSED_SUB_UNIT ||
          rowSubUnit === "تم الصرف"
        );
        return (
          <ActionButtons
            row={row.original}
            viewUrl={`/extract-advances/${row.original._id}`}
            editUrl={`/extract-advances/edit/${row.original._id}`}
            onDelete={(id) => handleDelete(id)}
            permissionPrefix="extractAdvances"
            unitId={row.original.organizationalUnit}
            extraActions={[
              {
                label: "تعديل التمام",
                onClick: (rowData) => {
                  setSelectedExtractAdvance(rowData);
                  setIsUnitModalOpen(true);
                },
                disabled: isDisbursed,
                color: "blue",
              },
              {
                label: "تم الصرف",
                onClick: (rowData) => {
                  disbursementMutation.mutate({
                    id: rowData._id,
                    data: { mainUnit: rowData.mainUnit || "", subUnit: DISBURSED_SUB_UNIT },
                  });
                },
                disabled: isDisbursed || disbursementMutation.isPending,
                color: "emerald",
              },
              {
                label: "اقتراح أولوية",
                onClick: (rowData) => {
                  proposePriorityMutation.mutate({ itemId: rowData._id, itemType: "extractAdvance" });
                },
                disabled: proposePriorityMutation.isPending,
                color: "yellow",
              },
            ]}
            showDropdown={true}
          />
        );
      },
    },
  ];

  const filterOptionRows = useMemo(
    () =>
      (res?.data || []).map((row) => ({
        contractInfo: row.contractName || row.billOfQuantities?.name || row.contract?.contractName || "----",
        companyName: row.companyName || row.company?.companyName || "----",
        projectName: row.projectName || row.project?.name || "----",
        extractType: row.extractType || "----",
        extractAdvanceValue:
          row.extractType === "سلفة" ? Number(row.advanceValue || 0) : Number(row.extractValue || 0),
        totalDeductedMaterials: Number(row.totalDeductedMaterials || 0),
        netExtract: Number(row.netExtract || 0),
        mainUnit: row.mainUnit || "----",
        subUnit: row.subUnit || row.unitSub || "----",
      })),
    [res?.data]
  );

  const proposePriorityMutation = useMutation({
    mutationFn: (payload) => submitBattalionProposal(payload),
    onSuccess: () => {
      toast.success("تم اقتراح المستخلص كأولوية بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const fetchColumnSuggestions = async ({ column, search, limit, page }) => {
    return getSuggestions({ model: "extract-advances", type: "column", column, search, limit, page });
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="إدارة المستخلصات والسلف"
        />
        <div className="flex gap-2">
          <Button
            variant="secondary"
            onClick={() => excelMutation.mutate()}
            disabled={excelMutation.isPending}
          >
            {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
          </Button>
          <Can action="extractAdvances:create">
            <Button
              onClick={() => navigate("/extract-advances/create")}
              icon={<FaPlus />}
            >
              إضافة مستخلص/سلفة
            </Button>
          </Can>
        </div>
      </div>

      <div>
        <DataTable
          showTableToolbar
          routeSlug="extract-advances"
          tableName="main"
          data={res?.data || []}
          columns={columns}
          columnFilterMode="dropdown"
          filterOptionRows={filterOptionRows}
          fetchColumnSuggestions={fetchColumnSuggestions}
          loading={isLoading}
          pageCount={res?.pagination?.pages || 0}
          totalRecords={res?.pagination?.total || 0}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          globalFilter={globalFilter}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onSearch={setGlobalFilter}
          columnFilters={columnFilters}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
        />
      </div>
      <UnitModal
        isOpen={isUnitModalOpen}
        onClose={() => {
          setIsUnitModalOpen(false);
          setSelectedExtractAdvance(null);
        }}
        procurement={selectedExtractAdvance}
        onUpdateUnits={(data) =>
          unitMutation.mutate({ id: selectedExtractAdvance._id, data })
        }
        isPending={unitMutation.isPending}
      />
    </>
  );
}