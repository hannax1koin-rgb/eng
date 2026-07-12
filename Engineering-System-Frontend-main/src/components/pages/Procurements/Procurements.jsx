import React, { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router";
import { FaDownload } from "react-icons/fa";
import ReactDOM from "react-dom";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import { translateError } from "../../../utils/errorTranslator";

// Components
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import VariationOrderModal from "./VariationOrderModal";
import UnitModal from "./UnitModal";

// API
import {
  getProcurements,
  deleteProcurement,
  exportProcurements,
  createVariationOrder,
  updateProcurementUnits,
  addProcurementDisbursement,
} from "../../../api/procurementsAPI";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import { getSuggestions } from "../../../api/suggestionsAPI";

// Constants
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const fields = [
  { value: "name", label: "الاسم" },
  { value: "procurementType", label: "نوع التوريد" },
  { value: "company.companyName", label: "الشركة" },
  { value: "project.name", label: "المشروع" },
];

export default function Procurements() {
  const DISBURSED_SUB_UNIT = "تم الصرف";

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
  const [selectedProcurement, setSelectedProcurement] = useState(null);
  const [isVariationModalOpen, setIsVariationModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isDisbursementModalOpen, setIsDisbursementModalOpen] = useState(false);

  const navigate = useNavigate();

  // Fetch procurements
  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["procurements", pageIndex, pageSize, globalFilter, sorting, columnFilters],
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

  const columns = useMemo(
    () => [
      {
        id: "name",
        header: "اسم امر التوريد",
        accessorKey: "name",
        cell: ({ row }) => <span className="font-semibold">{row.original.name || "-"}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "purchaseOrderNumber",
        header: "رقم أمر التوريد",
        accessorKey: "purchaseOrderNumber",
        cell: ({ row }) => <span className="font-mono text-sm">{row.original.purchaseOrderNumber || "-"}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "procurementType",
        header: "نوع التوريد",
        accessorKey: "procurementType",
        cell: ({ row }) => (
          <span className="font-semibold text-primary">
            {row.original.procurementType === "متنوع"
              ? row.original.name
              : row.original.procurementType}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "category",
        header: "الفئة",
        accessorKey: "category",
        cell: ({ row }) => <span>{row.original.category}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "quantity",
        header: "الكمية",
        accessorKey: "quantity",
        cell: ({ row }) => <span>{row.original.quantity}</span>,
        meta: { filterType: "number" },
      },
      {
        id: "value",
        header: "القيمة",
        accessorKey: "value",
        cell: ({ row }) => (
          <span className="font-mono text-sm font-semibold text-green-600">
            {row.original.value?.toLocaleString()}
          </span>
        ),
        meta: { filterType: "number" },
      },
      {
        id: "company",
        header: "الشركة",
        accessorKey: "company.companyName",
        cell: ({ row }) => (
          <span className="font-semibold">{row.original.company?.companyName || "-"}</span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "project",
        header: "المشروع",
        accessorKey: "project.name",
        cell: ({ row }) => <span className="font-semibold">{row.original.project?.name || "-"}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "organizationalUnit",
        header: "الوحدة التابعة",
        accessorKey: "organizationalUnit",
        cell: ({ row }) => <span>{row.original.organizationalUnit?.map((u) => u.name).join("، ") || "-"}</span>,
        meta: { filterType: "text" },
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
          <span className={`font-semibold ${row.original.subUnit === DISBURSED_SUB_UNIT ? "text-green-600" : ""}`}>
            {row.original.subUnit || "-"}
          </span>
        ),
        meta: { filterType: "text" },
      },
      {
        id: "totalSettledValue",
        header: "إجمالي الصرف",
        accessorKey: "totalSettledValue",
        cell: ({ row }) => (
          <span className="font-mono text-sm font-semibold text-blue-600">
            {(row.original.totalSettledValue || 0).toLocaleString()}
          </span>
        ),
        meta: { filterType: "number" },
      },
      {
        id: "remainingValue",
        header: "المتبقي",
        accessorKey: "remainingValue",
        cell: ({ row }) => {
          const total = (row.original.value || 0) * (row.original.quantity || 0);
          const settled = row.original.totalSettledValue || 0;
          const remaining = total - settled;
          return (
            <span className={`font-mono text-sm font-semibold ${remaining === 0 ? "text-green-600" : "text-orange-600"}`}>
              {remaining.toLocaleString()}
            </span>
          );
        },
        meta: { filterType: "number" },
      },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        enableFilter: false,
        cell: ({ row }) => {
          const totalValue = (row.original.value || 0) * (row.original.quantity || 0);
          const settledValue = row.original.totalSettledValue || 0;
          const remainingValue = totalValue - settledValue;
          const isDisbursed = Boolean(
            remainingValue <= 0 ||
            row.original?.isDisbursed ||
            row.original?.subUnit === DISBURSED_SUB_UNIT ||
            row.original?.subUnit === "تم الصرف" ||
            row.original?.unitSub === DISBURSED_SUB_UNIT ||
            row.original?.unitSub === "تم الصرف"
          );

          return (
            <ActionButtons
              row={row.original}
              viewUrl={`/procurements/read/${row.original._id}`}
              onDelete={handleDelete}
              permissionPrefix="procurements"
              extraActions={[
                {
                  label: "تعديل التمام",
                  onClick: (r) => { setSelectedProcurement(r); setIsUnitModalOpen(true); },
                },
                {
                  label: isDisbursed ? "تم الصرف ✓" : "تسوية الصرف",
                  onClick: (r) => {
                    if (isDisbursed) {
                      toast.info("تم صرف هذه المقايسة بالكامل بالفعل");
                      return;
                    }
                    setSelectedProcurement(r);
                    setIsDisbursementModalOpen(true);
                  },
                  disabled: isDisbursed,
                },
                {
                  label: "مذكرة خفض/رفع",
                  onClick: (r) => { setSelectedProcurement(r); setIsVariationModalOpen(true); },
                },
                {
                  label: proposePriorityMutation.isPending ? "جاري..." : "اقتراح أولوية",
                  onClick: (r) => { proposePriorityMutation.mutate({ itemId: r._id, itemType: "procurement" }); },
                  disabled: proposePriorityMutation.isPending,
                },
              ]}
            />
          );
        },
      },
    ],
    []
  );

  const filterOptionRows = useMemo(
    () =>
      (res?.data || []).map((row) => ({
        name: row.name || "",
        procurementType: row.procurementType === "متنوع" ? row.name || "" : row.procurementType || "",
        category: row.category || "",
        quantity: Number(row.quantity || 0),
        value: Number(row.value || 0),
        company: row.company?.companyName || "-",
        project: row.project?.name || "-",
        organizationalUnit: row.organizationalUnit?.map((u) => u.name).join("، ") || "-",
        mainUnit: row.mainUnit || "—",
        subUnit: row.subUnit || "-",
        totalSettledValue: Number(row.totalSettledValue || 0),
        remainingValue: (Number(row.value || 0) * Number(row.quantity || 0)) - Number(row.totalSettledValue || 0),
      })),
    [res?.data]
  );

  const fetchColumnSuggestions = async ({ column, search, limit }) => {
    return getSuggestions({ model: "procurements", type: "column", column, search, limit });
  };

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: deleteProcurement,
    onSuccess: () => {
      toast.success("تم حذف طلب التوريد بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف طلب التوريد");
    },
  });

  // Export mutation
  const excelMutation = useMutation({
    mutationKey: ["export-procurements"],
    mutationFn: () =>
      exportProcurements({
        search: globalFilter || "",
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
      setSelectedProcurement(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Unit (mainUnit / subUnit) update mutation
  const unitMutation = useMutation({
    mutationFn: ({ id, data }) => updateProcurementUnits(id, data),
    onSuccess: () => {
      toast.success("تم تحديث التمام بنجاح");
      setIsUnitModalOpen(false);
      setSelectedProcurement(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Disbursement mutation
  const disbursementMutation = useMutation({
    mutationFn: ({ id, data }) => addProcurementDisbursement(id, data),
    onSuccess: (response) => {
      toast.success("تم تسجيل الصرف بنجاح");
      setIsDisbursementModalOpen(false);
      setSelectedProcurement(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const proposePriorityMutation = useMutation({
    mutationFn: (payload) => submitBattalionProposal(payload),
    onSuccess: () => {
      toast.success("تم اقتراح أمر التوريد كأولوية بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleAddVariationOrder = (formData) => {
    variationMutation.mutate({ id: selectedProcurement._id, data: formData });
  };

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف طلب التوريد؟",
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

  const handleSubmitDisbursement = ({ disbursementType, settlementValue }) => {
    if (!selectedProcurement) return;

    const amount = Number(settlementValue);

    if (isNaN(amount) || amount <= 0) {
      toast.error("قيمة التسوية غير صحيحة");
      return;
    }

    disbursementMutation.mutate({
      id: selectedProcurement._id,
      data: {
        disbursementType: disbursementType,
        settlementValue: amount,
        notes: `تسوية ${disbursementType === 'كلي' ? 'كاملة' : 'جزئية'}`
      }
    });
  };

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle title="أوامر التوريد"/>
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
          routeSlug="procurements"
          tableName="main"
          data={res?.data || []}
          columns={columns}
          columnFilterMode="dropdown"
          filterOptionRows={filterOptionRows}
          fetchColumnSuggestions={fetchColumnSuggestions}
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
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
          globalFilter={globalFilter}
        />
      </div>

      {/* Variation Order Modal */}
      <VariationOrderModal
        isOpen={isVariationModalOpen}
        onClose={() => {
          setIsVariationModalOpen(false);
          setSelectedProcurement(null);
        }}
        procurement={selectedProcurement}
        onAddVariationOrder={handleAddVariationOrder}
        isPending={variationMutation.isPending}
      />

      {/* Unit Modal for mainUnit/subUnit */}
      <UnitModal
        isOpen={isUnitModalOpen}
        onClose={() => {
          setIsUnitModalOpen(false);
          setSelectedProcurement(null);
        }}
        procurement={selectedProcurement}
        onUpdateUnits={(data) => unitMutation.mutate({ id: selectedProcurement._id, data })}
        isPending={unitMutation.isPending}
      />

      {/* Disbursement Modal */}
      <DisbursementModal
        isOpen={isDisbursementModalOpen}
        onClose={() => {
          setIsDisbursementModalOpen(false);
          setSelectedProcurement(null);
        }}
        procurement={selectedProcurement}
        onSubmit={handleSubmitDisbursement}
        isPending={disbursementMutation.isPending}
      />
    </>
  );
}

// =====================
// Disbursement Modal Component
// =====================
function DisbursementModal({ isOpen, onClose, procurement, onSubmit, isPending }) {
  const totalValue = Number(procurement?.value || 0) * Number(procurement?.quantity || 0);
  const previousSettledValue = Number(procurement?.totalSettledValue || 0);
  const remainingValue = Math.max(totalValue - previousSettledValue, 0);
  const isFullyDisbursed = remainingValue <= 0 || procurement?.subUnit === "تم الصرف";

  const [disbursementType, setDisbursementType] = useState("كلي");
  const [settlementValue, setSettlementValue] = useState(remainingValue);

  useEffect(() => {
    if (!isOpen) return;
    setDisbursementType("كلي");
    setSettlementValue(remainingValue);
  }, [isOpen, remainingValue, procurement?._id]);

  useEffect(() => {
    if (disbursementType === "كلي") {
      setSettlementValue(remainingValue);
    }
  }, [disbursementType, remainingValue]);

  if (!isOpen || !procurement) return null;

  const handleSubmit = (e) => {
    e.preventDefault();

    if (isFullyDisbursed) {
      toast.error("تم صرف هذه المقايسة بالكامل بالفعل");
      return;
    }

    if (disbursementType === "جزئي" && (!Number.isFinite(settlementValue) || settlementValue <= 0)) {
      toast.error("يرجى إدخال قيمة تسوية جزئية صحيحة");
      return;
    }

    if (disbursementType === "جزئي" && settlementValue > remainingValue) {
      toast.error(`قيمة التسوية الجزئية (${settlementValue.toLocaleString()}) لا يمكن أن تتجاوز القيمة المتبقية (${remainingValue.toLocaleString()})`);
      return;
    }

    onSubmit({
      disbursementType,
      settlementValue: disbursementType === "كلي" ? remainingValue : Number(settlementValue),
    });
  };

  return ReactDOM.createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl overflow-hidden">
        <div className="border-b bg-gray-50 px-5 py-4">
          <h3 className="text-lg font-bold">تسوية الصرف</h3>
          <p className="text-xs text-gray-600 mt-1">يمكنك تسجيل صرف كلي أو جزئي ومتابعة التسوية على دفعات.</p>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div className="rounded-md border border-gray-200 bg-gray-50 p-3 text-sm grid grid-cols-1 sm:grid-cols-3 gap-2">
            <p>إجمالي القيمة: <strong className="text-blue-600">{totalValue.toLocaleString()}</strong></p>
            <p>التسويات السابقة: <strong className="text-purple-600">{previousSettledValue.toLocaleString()}</strong></p>
            <p>المتبقي الآن: <strong className="text-orange-600">{remainingValue.toLocaleString()}</strong></p>
          </div>

          <div>
            <label className="mb-1 block text-sm font-semibold">نوع الصرف</label>
            <select
              value={disbursementType}
              disabled={isFullyDisbursed}
              onChange={(e) => setDisbursementType(e.target.value)}
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
            >
              <option value="كلي">كلي</option>
              <option value="جزئي">جزئي</option>
            </select>
          </div>

          {disbursementType === "جزئي" && (
            <div>
              <label className="mb-1 block text-sm font-semibold">قيمة التسوية</label>
              <input
                type="number"
                min={0}
                max={remainingValue}
                step={1}
                value={settlementValue}
                disabled={isFullyDisbursed}
                onChange={(e) => setSettlementValue(Number(e.target.value))}
                className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm disabled:bg-gray-100"
              />
              <p className="mt-1 text-xs text-gray-500">الحد الأقصى: {remainingValue.toLocaleString()}</p>
            </div>
          )}

          {disbursementType === "كلي" && (
            <div className="rounded-md bg-blue-50 p-3 text-sm text-blue-700">
              سيتم صرف كامل المبلغ المتبقي: <strong>{remainingValue.toLocaleString()}</strong>
            </div>
          )}

          {isFullyDisbursed && (
            <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
              ✓ تم صرف هذه المقايسة بالكامل
            </div>
          )}

          <div className="flex justify-end gap-2 border-t pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 transition-colors"
              disabled={isPending}
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={isPending || isFullyDisbursed}
              className="rounded-md bg-emerald-600 hover:bg-emerald-700 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50 transition-colors"
            >
              {isPending ? "جاري الحفظ..." : "حفظ التسوية"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}
