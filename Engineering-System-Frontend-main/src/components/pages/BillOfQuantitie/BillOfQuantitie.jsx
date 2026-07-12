import { useQuery, useMutation } from "@tanstack/react-query";
import React, { useState, useRef, useEffect, useMemo } from "react";
import { useNavigate } from "react-router";
import ReactDOM from "react-dom";
import { getBillOfQuantities, confirmBillOfQuantitie, addConsultantValue, addManagementValue, addNumbers, addUnits, exportBillOfQuantities, deleteBillOfQuantitie } from "../../../api/billOfQuantitieAPI";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import { FaPlus, FaDownload } from "react-icons/fa";
import { FiRefreshCcw } from "react-icons/fi";
import { translateError } from "../../../utils/errorTranslator";
import ConsultantValueModal from "./ConsultantValueModal";
import ManagementValueModal from "./ManagementValueModal";
import NumbersModal from "./NumbersModal";
import UnitModal from "./UnitModal";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import Swal from "sweetalert2";
import Loading from "../../common/Loading/Loading";
import Can from "../../common/Can/Can";

const fields = [
  { value: "name", label: "اسم المقايسة" },
  { value: "companyName", label: "اسم الشركة" },
  { value: "projectName", label: "اسم المشروع" },
  { value: "mainUnit", label: "التمام الرئيسي" },
  { value: "subUnit", label: "التمام الفرعي" },
];

const getBoqCompanyName = (boq) => boq?.company?.companyName || boq?.companyName || "";
const getBoqProjectName = (boq) => boq?.project?.name || boq?.projectName || "";

export default function BillOfQuantitie() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [topActionsOpen, setTopActionsOpen] = useState(false);
  const topActionsButtonRef = useRef(null);
  const [topActionsPosition, setTopActionsPosition] = useState({ top: 0, left: 0 });

  const [isConsultantValueModalOpen, setIsConsultantValueModalOpen] = useState(false);
  const [isManagementValueModalOpen, setIsManagementValueModalOpen] = useState(false);
  const [isNumbersModalOpen, setIsNumbersModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [selectedBOQ, setSelectedBOQ] = useState(null);
  const navigate = useNavigate();

  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [
      "BillOfQuantitie",
      pageIndex,
      pageSize,
      globalFilter,
      searchField,
      sorting,
      columnFilters,
    ],
    queryFn: () =>
      getBillOfQuantities({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب المقايسات");
    },
  });

  const confirmMutation = useMutation({
    mutationFn: ({ id, formData }) => confirmBillOfQuantitie(id, formData),
    onSuccess: () => {
      toast.success("تم تأكيد المقايسة وتحويلها إلى عقد بنجاح");
      setSelectedBOQ(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleConfirm = (boq) => {
    const missingForms = [];

    if (!boq.managementValue || !boq.attachments?.managementValueFile) {
      missingForms.push("قيمة الإدارة");
    }

    if (!boq.consultantValue || !boq.attachments?.consultantValueFile) {
      missingForms.push("قيمة الاستشاري");
    }

    if (!boq.committeeNumber || !boq.contractNumber) {
      missingForms.push("الأرقام (رقم اللجنة ورقم العقد)");
    }

    if (!boq.mainUnit || !boq.subUnit) {
      missingForms.push("التمام (الرئيسي والفرعي)");
    }

    if (missingForms.length > 0) {
      toast.error(`يرجى ملء النماذج التالية أولاً: ${missingForms.join("، ")}`);
      return;
    }

    confirmMutation.mutate({ id: boq._id, formData: {} });
  };

  const addConsultantValueMutation = useMutation({
    mutationFn: ({ id, formData }) => addConsultantValue(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة قيمة الاستشاري بنجاح");
      setIsConsultantValueModalOpen(false);
      setSelectedBOQ(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleAddConsultantValue = (formData) => {
    addConsultantValueMutation.mutate({ id: selectedBOQ._id, formData });
  };

  const addManagementValueMutation = useMutation({
    mutationFn: ({ id, formData }) => addManagementValue(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة قيمة الإدارة بنجاح");
      setIsManagementValueModalOpen(false);
      setSelectedBOQ(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleAddManagementValue = (formData) => {
    addManagementValueMutation.mutate({ id: selectedBOQ._id, formData });
  };

  const addNumbersMutation = useMutation({
    mutationFn: ({ id, formData }) => addNumbers(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة الأرقام بنجاح");
      setIsNumbersModalOpen(false);
      setSelectedBOQ(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleAddNumbers = (formData) => {
    addNumbersMutation.mutate({ id: selectedBOQ._id, formData });
  };

  const addUnitsMutation = useMutation({
    mutationFn: ({ id, formData }) => addUnits(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة التمام الرئيسي والفرعي بنجاح");
      setIsUnitModalOpen(false);
      setSelectedBOQ(null);
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const handleAddUnits = (formData) => {
    addUnitsMutation.mutate({ id: selectedBOQ._id, formData });
  };

  const deleteMutation = useMutation({
    mutationFn: deleteBillOfQuantitie,
    onSuccess: () => {
      toast.success("تم حذف المقايسة بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const excelMutation = useMutation({
    mutationKey: ["export-bill-of-quantitie"],
    mutationFn: () =>
      exportBillOfQuantities({
        search: globalFilter,
        filters: serializeColumnFilters(columnFilters),
        columns: columns
          .filter((column) => column.id && column.id !== "actions")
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

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف المقايسة؟",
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

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (topActionsOpen) {
        const isOutsideButton = topActionsButtonRef.current && !topActionsButtonRef.current.contains(e.target);
        const isOutsidePortal = !e.target.closest(".top-actions-dropdown-portal");
        if (isOutsideButton && isOutsidePortal) {
          setTopActionsOpen(false);
        }
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [topActionsOpen]);

  const columns = useMemo(() => [
    {
      id: "name",
      header: "اسم المقايسة",
      accessorKey: "name",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.name}
        </span>
      ),
      filterFn: (row, id, value) => String(row.getValue(id) ?? "").includes(value),
      meta: {
        filterType: "text",
        model: "projects",
      },
    },
    {
      id: "companyName",
      header: "اسم الشركة",
      accessorKey: "companyName",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {getBoqCompanyName(row.original) || "-"}
        </span>
      ),
      filterFn: (row, id, value) => row.getValue(id)?.includes(value),
      meta: {
        filterType: "text",
        model: "companies",
        filterValue: getBoqCompanyName,
        filterLabel: getBoqCompanyName,
      },
    },
    {
      id: "projectName",
      header: "اسم المشروع",
      accessorKey: "project.name",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {getBoqProjectName(row.original) || "-"}
        </span>
      ),
      filterFn: (row, id, value) => row.getValue(id)?.includes(value),
      meta: {
        filterType: "text",
        model: "projects",
        filterValue: getBoqProjectName,
        filterLabel: getBoqProjectName,
      },
    },
    {
      id: "projectDuration",
      header: "مدة المشروع",
      accessorKey: "projectDuration",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.projectDuration} شهر
        </span>
      ),
      filterFn: (row, id, value) => String(row.getValue(id) ?? "").includes(value),
      meta: {
        filterType: "number",
      },
    },
    {
      id: "area",
      header: "مساحة المسطح",
      accessorKey: "area",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.area}
        </span>
      ),
      filterFn: (row, id, value) => String(row.getValue(id) ?? "").includes(value),
      meta: {
        filterType: "number",
      },
    },
    {
      id: "completionPercentage",
      header: "نسبة التنفيذ",
      accessorKey: "completionPercentage",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.completionPercentage} %
        </span>
      ),
      filterFn: (row, id, value) => String(row.getValue(id) ?? "").includes(value),
      meta: {
        filterType: "number",
      },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorKey: "mainUnit",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md bg-blue-100 text-blue-800">
          {row.original.mainUnit || "—"}
        </span>
      ),
      filterFn: (row, id, value) => String(row.getValue(id) ?? "").includes(value),
      meta: {
        filterType: "text",
      },
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorKey: "subUnit",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md bg-green-100 text-green-800">
          {row.original.subUnit || "—"}
        </span>
      ),
      filterFn: (row, id, value) => String(row.getValue(id) ?? "").includes(value),
      meta: {
        filterType: "text",
      },
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      enableFilter: false,
      cell: ({ row }) => (
        <ActionButtons
          row={row.original}
          viewUrl={`/bill-of-quantitie/${row.original._id}`}
          editUrl={`/bill-of-quantitie/update/${row.original._id}`}
          onDelete={(id) => handleDelete(id)}
          permissionPrefix="billOfQuantitie"
          unitId={row.original.organizationalUnit}
          extraActions={[
            {
              label: "التمام الرئيسي والفرعي",
              onClick: (boq) => { setSelectedBOQ(boq); setIsUnitModalOpen(true); },
              color: "blue",
            },
            {
              label: "رقم العقد و رقم اللجنة",
              onClick: (boq) => { setSelectedBOQ(boq); setIsNumbersModalOpen(true); },
              color: "green",
            },
            {
              label: "قيمة الاستشاري",
              onClick: (boq) => { setSelectedBOQ(boq); setIsConsultantValueModalOpen(true); },
              color: "amber",
            },
            {
              label: "قيمة الإدارة",
              onClick: (boq) => { setSelectedBOQ(boq); setIsManagementValueModalOpen(true); },
              color: "purple",
            },
            {
              label: "تم التعاقد",
              onClick: (boq) => handleConfirm(boq),
              disabled: confirmMutation.isPending,
              color: "red",
            },
            {
              label: "اقتراح أولوية",
              onClick: (boq) => proposePriorityMutation.mutate({ itemId: boq._id, itemType: "billOfQuantitie" }),
              disabled: proposePriorityMutation.isPending,
              color: "yellow",
            },
          ]}
        />
      ),
    },
  ], []);

  const filterOptionRows = useMemo(
    () =>
      (res?.data || []).map((row) => ({
        name: row.name || "",
        companyName: getBoqCompanyName(row),
        projectName: getBoqProjectName(row),
        projectDuration: row.projectDuration ?? "",
        area: row.area ?? "",
        completionPercentage: row.completionPercentage ?? "",
        mainUnit: row.mainUnit || "",
        subUnit: row.subUnit || "",
      })),
    [res?.data],
  );

  const proposePriorityMutation = useMutation({
    mutationFn: (payload) => submitBattalionProposal(payload),
    onSuccess: () => {
      toast.success("تم اقتراح المقايسة كأولوية بنجاح");
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  // Helper to render the actions dropdown menu (used both in portal for rows and top)
  const renderActionsMenu = (boq, onClose) => (
    <div className="w-48 rounded-md border bg-white shadow-md p-1 flex flex-col gap-1">
      {/* التمام الرئيسي والفرعي */}
      <button
        onClick={() => {
          setSelectedBOQ(boq);
          setIsUnitModalOpen(true);
          onClose();
        }}
        className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-blue-50 focus:outline-none"
      >
        التمام الرئيسي والفرعي
      </button>
      {/* رقم العقد و رقم اللجنة */}
      <button
        onClick={() => {
          setSelectedBOQ(boq);
          setIsNumbersModalOpen(true);
          onClose();
        }}
        className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-green-50 focus:outline-none"
      >
        رقم العقد و رقم اللجنة
      </button>
      {/* قيمة الاستشاري */}
      <button
        onClick={() => {
          setSelectedBOQ(boq);
          setIsConsultantValueModalOpen(true);
          onClose();
        }}
        className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-amber-50 focus:outline-none"
      >
        قيمة الاستشاري
      </button>
      {/* قيمة الإدارة */}
      <button
        onClick={() => {
          setSelectedBOQ(boq);
          setIsManagementValueModalOpen(true);
          onClose();
        }}
        className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-purple-50 focus:outline-none"
      >
        قيمة الإدارة
      </button>
      {/* تم التعاقد */}
      <button
        onClick={() => {
          handleConfirm(boq);
          onClose();
        }}
        disabled={confirmMutation.isPending}
        className={`w-full text-right px-3 py-2 rounded-md border ${
          confirmMutation.isPending
            ? "border-gray-200 bg-gray-100 text-gray-400 cursor-not-allowed"
            : "border-gray-200 hover:bg-red-50"
        } text-sm transition-all duration-200 hover:scale-[1.02] focus:outline-none`}
      >
        تم التعاقد
      </button>

      {/* اقتراح أولوية */}
      <button
        onClick={() => {
          proposePriorityMutation.mutate({ itemId: boq._id, itemType: "billOfQuantitie" });
          onClose();
        }}
        disabled={proposePriorityMutation.isPending}
        className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm transition-all duration-200 hover:scale-[1.02] hover:bg-yellow-50 focus:outline-none"
      >
        {proposePriorityMutation.isPending ? "جاري..." : "اقتراح أولوية"}
      </button>
    </div>
  );

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="ادارة المقايسات"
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
          <Can action="billOfQuantitie:create">
            <Button
              onClick={() => navigate("/bill-of-quantitie/create")}
              icon={<FaPlus />}
            >
              اضافة مقايسة
            </Button>
          </Can>
        </div>
      </div>

      {/* Table Section */}
      <div>
        <DataTable
          showTableToolbar
          routeSlug="bill-of-quantitie"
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
          columnVisibility={columnVisibility}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onSearch={setGlobalFilter}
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
        isOpen={isConsultantValueModalOpen}
        onClose={() => {
          setIsConsultantValueModalOpen(false);
          setSelectedBOQ(null);
        }}
        boq={selectedBOQ}
        onAddConsultantValue={handleAddConsultantValue}
        isPending={addConsultantValueMutation.isPending}
      />
      <ManagementValueModal
        isOpen={isManagementValueModalOpen}
        onClose={() => {
          setIsManagementValueModalOpen(false);
          setSelectedBOQ(null);
        }}
        boq={selectedBOQ}
        onAddManagementValue={handleAddManagementValue}
        isPending={addManagementValueMutation.isPending}
      />
      <NumbersModal
        isOpen={isNumbersModalOpen}
        onClose={() => {
          setIsNumbersModalOpen(false);
          setSelectedBOQ(null);
        }}
        boq={selectedBOQ}
        onAddNumbers={handleAddNumbers}
        isPending={addNumbersMutation.isPending}
      />
      <UnitModal
        isOpen={isUnitModalOpen}
        onClose={() => {
          setIsUnitModalOpen(false);
          setSelectedBOQ(null);
        }}
        boq={selectedBOQ}
        onAddUnits={handleAddUnits}
        isPending={addUnitsMutation.isPending}
      />

      {/* Portal for top actions dropdown */}
      {topActionsOpen && selectedBOQ && ReactDOM.createPortal(
        <div
          className="top-actions-dropdown-portal fixed z-[9999]"
          style={{
            top: topActionsPosition.top,
            left: topActionsPosition.left,
          }}
          onClick={(e) => e.stopPropagation()}
        >
          {renderActionsMenu(selectedBOQ, () => setTopActionsOpen(false))}
        </div>,
        document.body
      )}
    </>
  );
}
