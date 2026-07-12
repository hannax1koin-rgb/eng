import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useEffect, useMemo, useRef, useState } from "react";
import ReactDOM from "react-dom";
import { NavLink, useNavigate } from "react-router";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import Swal from "sweetalert2";
import { BsEye } from "react-icons/bs";
import { BiEdit } from "react-icons/bi";
import { FaDownload, FaPlus } from "react-icons/fa";
import { HiOutlineBars3BottomRight } from "react-icons/hi2";

import {
  addConsultantValue,
  addManagementValue,
  addNumbers,
  addUnits,
  deleteBOQBranch,
  exportBOQBranches,
  getBOQBranches,
} from "../../../api/boqBranchAPI";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import Can from "../../common/Can/Can";
import DataTable from "../../common/DataTabel/DataTable";
import Button from "../../ui/Button/Button";
import PageTitle from "../../ui/PageTitle/PageTitle";
import ConsultantValueModal from "../BillOfQuantitie/ConsultantValueModal";
import ManagementValueModal from "../BillOfQuantitie/ManagementValueModal";
import NumbersModal from "../BillOfQuantitie/NumbersModal";
import UnitModal from "../BillOfQuantitie/UnitModal";

const statusMap = {
  REVIEW: { label: "مراجعة", className: "bg-yellow-100 text-yellow-800" },
  TECHNICAL: { label: "فني", className: "bg-blue-100 text-blue-800" },
  GENERAL: { label: "عام", className: "bg-purple-100 text-purple-800" },
  SENT: { label: "مرسل", className: "bg-indigo-100 text-indigo-800" },
  APPROVED: { label: "معتمد", className: "bg-green-100 text-green-800" },
  REJECTED: { label: "مرفوض", className: "bg-red-100 text-red-800" },
};

const StatusBadge = ({ status }) => {
  const item = statusMap[status] || { label: status || "غير محدد", className: "bg-gray-100 text-gray-800" };
  return <span className={`text-xs font-bold px-2 py-1 rounded-md ${item.className}`}>{item.label}</span>;
};

export default function BOQBranch() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [searchField, setSearchField] = useState("all");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({});
  const [actionsDropdown, setActionsDropdown] = useState(null);
  const [selectedBranch, setSelectedBranch] = useState(null);
  const [isConsultantValueModalOpen, setIsConsultantValueModalOpen] = useState(false);
  const [isManagementValueModalOpen, setIsManagementValueModalOpen] = useState(false);
  const [isNumbersModalOpen, setIsNumbersModalOpen] = useState(false);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const actionsRef = useRef(null);

  const { data: res, isLoading } = useQuery({
    queryKey: ["boq-branch", pageIndex, pageSize, globalFilter, searchField, sorting, columnFilters],
    queryFn: () =>
      getBOQBranches({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
  });

  const invalidateBranches = () => queryClient.invalidateQueries({ queryKey: ["boq-branch"] });

  const addConsultantValueMutation = useMutation({
    mutationFn: ({ id, formData }) => addConsultantValue(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة قيمة الاستشاري بنجاح");
      setIsConsultantValueModalOpen(false);
      setSelectedBranch(null);
      invalidateBranches();
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء إضافة قيمة الاستشاري"),
  });

  const addManagementValueMutation = useMutation({
    mutationFn: ({ id, formData }) => addManagementValue(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة قيمة الإدارة بنجاح");
      setIsManagementValueModalOpen(false);
      setSelectedBranch(null);
      invalidateBranches();
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء إضافة قيمة الإدارة"),
  });

  const addNumbersMutation = useMutation({
    mutationFn: ({ id, formData }) => addNumbers(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة الأرقام بنجاح");
      setIsNumbersModalOpen(false);
      setSelectedBranch(null);
      invalidateBranches();
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء إضافة الأرقام"),
  });

  const addUnitsMutation = useMutation({
    mutationFn: ({ id, formData }) => addUnits(id, formData),
    onSuccess: () => {
      toast.success("تم إضافة التمام الرئيسي والفرعي بنجاح");
      setIsUnitModalOpen(false);
      setSelectedBranch(null);
      invalidateBranches();
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء إضافة التمام"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteBOQBranch,
    onSuccess: () => {
      toast.success("تم حذف فرع المقايسة بنجاح");
      invalidateBranches();
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء حذف فرع المقايسة"),
  });

  const excelMutation = useMutation({
    mutationKey: ["export-boq-branch"],
    mutationFn: () =>
      exportBOQBranches({
        search: globalFilter,
        filters: serializeColumnFilters(columnFilters),
        columns: columns
          .filter((column) => column.id && column.id !== "actions")
          .filter((column) => columnVisibility[column.id] !== false)
          .map((column) => column.id),
      }),
    onSuccess: () => toast.success("تم تصدير الملف بنجاح!"),
    onError: () => toast.error("فشل في تصدير الملف"),
  });

  useEffect(() => {
    const closeDropdown = (event) => {
      if (actionsDropdown && !event.target.closest(".actions-dropdown-portal")) setActionsDropdown(null);
    };
    document.addEventListener("mousedown", closeDropdown);
    return () => document.removeEventListener("mousedown", closeDropdown);
  }, [actionsDropdown]);

  const handleDelete = (id) => {
    Swal.fire({
      title: "هل أنت متأكد من حذف فرع المقايسة؟",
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

  const openAction = (branch, setter, onClose) => {
    setSelectedBranch(branch);
    setter(true);
    onClose();
  };

  const renderActionsMenu = (branch, onClose) => (
    <div className="w-48 rounded-md border bg-white shadow-md p-1 flex flex-col gap-1">
      <button onClick={() => openAction(branch, setIsUnitModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-blue-50">
        التمام الرئيسي والفرعي
      </button>
      <button onClick={() => openAction(branch, setIsNumbersModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-green-50">
        رقم العقد و رقم اللجنة
      </button>
      <button onClick={() => openAction(branch, setIsConsultantValueModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-amber-50">
        قيمة الاستشاري
      </button>
      <button onClick={() => openAction(branch, setIsManagementValueModalOpen, onClose)} className="w-full text-right px-3 py-2 rounded-md border border-gray-200 text-sm hover:bg-purple-50">
        قيمة الإدارة
      </button>
    </div>
  );

  const columns = useMemo(
    () => [
      {
        id: "id",
        header: "كود الفرع",
        accessorKey: "branchCode",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md">{row.original.branchCode || row.original._id}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "name",
        header: "اسم الفرع",
        accessorKey: "name",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md">{row.original.name}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "boqName",
        header: "المقايسة الأصلية",
        accessorKey: "billOfQuantities.name",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md">{row.original.billOfQuantities?.name || "—"}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "projectDuration",
        header: "مدة المشروع",
        accessorKey: "projectDuration",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md">{row.original.projectDuration} شهر</span>,
        meta: { filterType: "number" },
      },
      { id: "area", header: "المسطح", accessorKey: "area", meta: { filterType: "number" } },
      {
        id: "completionPercentage",
        header: "نسبة التنفيذ",
        accessorKey: "completionPercentage",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md">{row.original.completionPercentage} %</span>,
        meta: { filterType: "number" },
      },
      {
        id: "mainUnit",
        header: "التمام الرئيسي",
        accessorKey: "mainUnit",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md bg-blue-100 text-blue-800">{row.original.mainUnit || "—"}</span>,
        meta: { filterType: "text" },
      },
      {
        id: "subUnit",
        header: "التمام الفرعي",
        accessorKey: "subUnit",
        cell: ({ row }) => <span className="text-xs font-bold px-2 py-1 rounded-md bg-green-100 text-green-800">{row.original.subUnit || "—"}</span>,
        meta: { filterType: "text" },
      },
      { id: "status", header: "الحالة", accessorKey: "status", cell: ({ row }) => <StatusBadge status={row.original.status} />, meta: { filterType: "text" } },
      {
        id: "actions",
        header: "الإجراءات",
        enableSorting: false,
        enableFilter: false,
        cell: ({ row }) => (
          <div className="flex items-center justify-center gap-1 relative">
            <Can action="boqBranch:read" unitId={row.original.organizationalUnit}>
              <NavLink to={`/boq-branch/${row.original._id}`}>
                <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"><BsEye className="w-4 h-4" /></button>
              </NavLink>
            </Can>
            <Can action="boqBranch:update:boqBranch" unitId={row.original.organizationalUnit}>
              <NavLink to={`/boq-branch/update/${row.original._id}`}>
                <button className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors"><BiEdit className="w-4 h-4" /></button>
              </NavLink>
            </Can>
            <Can action="boqBranch:update:boqBranch" unitId={row.original.organizationalUnit}>
              <button
                ref={actionsRef}
                className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors border"
                title="إجراءات إضافية"
                onClick={(event) => {
                  const rect = event.currentTarget.getBoundingClientRect();
                  setActionsDropdown({
                    rowId: row.original._id,
                    rowData: row.original,
                    position: { top: rect.bottom + window.scrollY, left: rect.left + window.scrollX },
                  });
                }}
              >
                <HiOutlineBars3BottomRight className="w-4 h-4" />
              </button>
            </Can>
            <Can action="boqBranch:update:boqBranch" unitId={row.original.organizationalUnit}>
              <button onClick={() => handleDelete(row.original._id)} className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors" title="حذف فرع المقايسة">
                حذف
              </button>
            </Can>
          </div>
        ),
      },
    ],
    [columnVisibility]
  );

  const filterOptionRows = useMemo(
    () =>
      (res?.data || []).map((row) => ({
        id: row.branchCode || row._id || "",
        name: row.name || "",
        boqName: row.billOfQuantities?.name || "",
        projectDuration: row.projectDuration ?? "",
        area: row.area ?? "",
        completionPercentage: row.completionPercentage ?? "",
        mainUnit: row.mainUnit || "",
        subUnit: row.subUnit || "",
        status: row.status || "",
      })),
    [res?.data]
  );

  return (
    <>
      <div className="flex justify-between items-center">
        <PageTitle title="فروع المقايسات" subTitle="يمكنك التحكم في فروع المقايسات من هنا" />
        <div className="flex gap-2">
          <Button variant="secondary" icon={<FaDownload />} onClick={() => excelMutation.mutate()} disabled={excelMutation.isPending}>
            {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
          </Button>
          <Can action="boqBranch:create">
            <Button onClick={() => navigate("/boq-branch/create")} icon={<FaPlus />}>اضافة فرع مقايسة</Button>
          </Can>
        </div>
      </div>

      <DataTable
        showTableToolbar
        routeSlug="boq-branch"
        tableName="main"
        data={res?.data || []}
        columns={columns}
        loading={isLoading}
        pageCount={res?.totalPages || 0}
        totalRecords={res?.total || 0}
        pageIndex={pageIndex}
        pageSize={pageSize}
        sorting={sorting}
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
        globalFilter={globalFilter}
        onGlobalFilterChange={setGlobalFilter}
      />

      <ConsultantValueModal
        isOpen={isConsultantValueModalOpen}
        onClose={() => { setIsConsultantValueModalOpen(false); setSelectedBranch(null); }}
        boq={selectedBranch}
        onAddConsultantValue={(formData) => addConsultantValueMutation.mutate({ id: selectedBranch._id, formData })}
        isPending={addConsultantValueMutation.isPending}
      />
      <ManagementValueModal
        isOpen={isManagementValueModalOpen}
        onClose={() => { setIsManagementValueModalOpen(false); setSelectedBranch(null); }}
        boq={selectedBranch}
        onAddManagementValue={(formData) => addManagementValueMutation.mutate({ id: selectedBranch._id, formData })}
        isPending={addManagementValueMutation.isPending}
      />
      <NumbersModal
        isOpen={isNumbersModalOpen}
        onClose={() => { setIsNumbersModalOpen(false); setSelectedBranch(null); }}
        boq={selectedBranch}
        onAddNumbers={(formData) => addNumbersMutation.mutate({ id: selectedBranch._id, formData })}
        isPending={addNumbersMutation.isPending}
      />
      <UnitModal
        isOpen={isUnitModalOpen}
        onClose={() => { setIsUnitModalOpen(false); setSelectedBranch(null); }}
        boq={selectedBranch}
        onAddUnits={(formData) => addUnitsMutation.mutate({ id: selectedBranch._id, formData })}
        isPending={addUnitsMutation.isPending}
      />

      {actionsDropdown &&
        ReactDOM.createPortal(
          <div
            className="actions-dropdown-portal fixed z-[9999]"
            style={{ top: actionsDropdown.position.top - 108, left: actionsDropdown.position.left }}
            onClick={(event) => event.stopPropagation()}
          >
            {renderActionsMenu(actionsDropdown.rowData, () => setActionsDropdown(null))}
          </div>,
          document.body
        )}
    </>
  );
}
