import { useQuery, useMutation } from "@tanstack/react-query";
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import { getBillOfQuantities, confirmBillOfQuantitie, addConsultantValue, addManagementValue, addNumbers, addUnits } from "../../../api/billOfQuantitieAPI";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Can from "../../common/Can/Can";
import SearchBar from "../../ui/SearchBar/SearchBar";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import { FaCheck, FaPlus, FaFileInvoice, FaBuilding, FaHashtag, FaLayerGroup } from "react-icons/fa";
import { FiRefreshCcw } from "react-icons/fi";
import { BsEye } from "react-icons/bs";
import { BiEdit } from "react-icons/bi";
import ConsultantValueModal from "./ConsultantValueModal";
import { translateError } from "../../../../utils/errorTranslator";
import ManagementValueModal from "./ManagementValueModal";
import NumbersModal from "./NumbersModal";
import UnitModal from "./UnitModal"; // Import the new UnitModal
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const fields = [
  { value: "name", label: "اسم المقايسة" },
  { value: "companyName", label: "اسم الشركة" },
  { value: "projectName", label: "اسم المشروع" },
  { value: "mainUnit", label: "التمام الرئيسي" },
  { value: "subUnit", label: "التمام الفرعي" },
];

export default function BillOfQuantitie() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [isConsultantValueModalOpen, setIsConsultantValueModalOpen] = useState(false);
  const [isManagementValueModalOpen, setIsManagementValueModalOpen] = useState(false);
  const [isNumbersModalOpen, setIsNumbersModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false); // Add state for unit modal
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

  // FIX: Accept boq directly instead of relying on selectedBOQ state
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

  // Add new mutation for units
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

  const columns = [
    {
      id: "name",
      header: "اسم المقايسة",
      accessorKey: "name",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.name}
        </span>
      ),
      filterFn: (row, id, value) => row.getValue(id).includes(value),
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
          {row.original.company.companyName}
        </span>
      ),
      filterFn: (row, id, value) => row.getValue(id).includes(value),
      meta: {
        filterType: "text",
        model: "companies",
      },
    },
    {
      id: "projectName",
      header: "اسم المشروع",
      accessorKey: "project.name",
      cell: ({ row }) => (
        <span className="text-xs font-bold px-2 py-1 rounded-md">
          {row.original.project.name}
        </span>
      ),
      filterFn: (row, id, value) => row.getValue(id).includes(value),
      meta: {
        filterType: "text",
        model: "projects",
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
      filterFn: (row, id, value) => row.getValue(id).includes(value),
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
      filterFn: (row, id, value) => row.getValue(id).includes(value),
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
      filterFn: (row, id, value) => row.getValue(id).includes(value),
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
      filterFn: (row, id, value) => row.getValue(id)?.includes(value),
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
      filterFn: (row, id, value) => row.getValue(id)?.includes(value),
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
        <div className="flex items-center justify-center gap-1">
          <Can
            action="billOfQuantitie:read"
            unitId={row.original.organizationalUnit}
          >
            <NavLink to={`/bill-of-quantitie/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <BsEye className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>

          {/* Confirm (تم التعاقد) icon button moved here */}
          <Can
            action="billOfQuantitie:update:billOfQuantitie"
            unitId={row.original.organizationalUnit}
          >
            <button
              onClick={() => handleConfirm(row.original)}
              className="p-2 rounded-md hover:bg-green-500/10 text-green-500 transition-colors"
              title="تم التعاقد"
              disabled={confirmMutation.isPending}
            >
              <FaCheck className="w-4 h-4" />
            </button>
          </Can>

          <Can
            action="billOfQuantitie:update:billOfQuantitie"
            unitId={row.original.organizationalUnit}
          >
            <button
              onClick={() => {
                setSelectedBOQ(row.original);
                setIsManagementValueModalOpen(true);
              }}
              className="p-2 rounded-md hover:bg-blue-500/10 text-blue-500 transition-colors"
              title="إضافة قيمة الإدارة"
              disabled={addManagementValueMutation.isPending}
            >
              <FaBuilding className="w-4 h-4" />
            </button>
          </Can>
          <Can
            action="billOfQuantitie:update:billOfQuantitie"
            unitId={row.original.organizationalUnit}
          >
            <button
              onClick={() => {
                setSelectedBOQ(row.original);
                setIsConsultantValueModalOpen(true);
              }}
              className="p-2 rounded-md hover:bg-green-500/10 text-green-500 transition-colors"
              title="إضافة قيمة الاستشاري"
              disabled={addConsultantValueMutation.isPending}
            >
              <FaFileInvoice className="w-4 h-4" />
            </button>
          </Can>
          <Can
            action="billOfQuantitie:update:billOfQuantitie"
            unitId={row.original.organizationalUnit}
          >
            <button
              onClick={() => {
                setSelectedBOQ(row.original);
                setIsNumbersModalOpen(true);
              }}
              className="p-2 rounded-md hover:bg-purple-500/10 text-purple-500 transition-colors"
              title="إضافة رقم"
              disabled={addNumbersMutation.isPending}
            >
              <FaHashtag className="w-4 h-4" />
            </button>
          </Can>
          {/* Add new Unit button */}
          <Can
            action="billOfQuantitie:update:billOfQuantitie"
            unitId={row.original.organizationalUnit}
          >
            <button
              onClick={() => {
                setSelectedBOQ(row.original);
                setIsUnitModalOpen(true);
              }}
              className="p-2 rounded-md hover:bg-orange-500/10 text-orange-500 transition-colors"
              title="إضافة التمام الرئيسي والفرعي"
              disabled={addUnitsMutation.isPending}
            >
              <FaLayerGroup className="w-4 h-4" />
            </button>
          </Can>
          <Can
            action="billOfQuantitie:update:billOfQuantitie"
            unitId={row.original.organizationalUnit}
          >
            <NavLink to={`/bill-of-quantitie/update/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors">
                <BiEdit className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="flex justify-between items-center">
        <PageTitle
          title="ادارة المقايسات"
          subTitle="يمكنك التحكم في المقايسات من هنا"
        />
        <div className="flex gap-2">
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
      <div className="flex items-center justify-between py-2 px-4 bg-base my-4 rounded-xl gap-3">
        <SearchBar
          className="max-w-xl"
          fields={fields}
          onSearch={(value, field) => {
            setGlobalFilter(value);
            setSearchField(field);
            setPageIndex(0);
          }}
          placeholder="ابحث عن اسم المقايسة، المشروع، الشركة..."
        />
        <Button
          disabled={isLoading}
          onClick={() => refetch()}
          className="h-fit"
        >
          <FiRefreshCcw className={`${isLoading ? "animate-spin" : ""}`} />
        </Button>
      </div>
      <div>
        <DataTable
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
          columnFilters={columnFilters}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
        />
      </div>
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
      {/* Add the new UnitModal */}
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
    </>
  );
}
