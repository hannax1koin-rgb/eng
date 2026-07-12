import { useMutation, useQuery } from "@tanstack/react-query";
import React, { useCallback, useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { deleteProject, exportProjects, getProjects } from "../../../api/projectApi";
import toast from "react-hot-toast";
import SearchBar from "../../ui/SearchBar/SearchBar";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Can from "../../common/Can/Can";
import { FaDownload, FaPlus, FaPrint } from "react-icons/fa";
import { FiRefreshCcw } from "react-icons/fi";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import formatDate from "../../../utils/formatDate";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import ColumnSelector from "../../common/ColumnSelector/ColumnSelector";
import Swal from "sweetalert2";
import Loading from "../../common/Loading/Loading";

const EDIT_MODE_STORAGE_KEY = "superAdminEditMode.config.v1";
const EDIT_MODE_ACTIVE_KEY = "superAdminEditMode.active.v1";

const safeParseJson = (value, fallback = []) => {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
};

const parseMapOperation = (operations = "") => {
  const trimmed = operations.trim();
  if (!trimmed.startsWith("map(") || !trimmed.endsWith(")")) return null;

  const content = trimmed.slice(4, -1).trim();
  if (!content) return null;

  return content.split(",").reduce((acc, entry) => {
    const [key, mapped] = entry.split("=>").map((part) => part?.trim());
    if (!key || !mapped) return acc;
    acc[key] = mapped;
    return acc;
  }, {});
};

const fields = [
  { value: "name", label: "اسم المشروع" },
  { value: "code", label: "كود المشروع" },
  { value: "location", label: "موقع المشروع" },
  { value: "status", label: "حالة المشروع" },
  { value: "contractingParty", label: "جهة التعاقد" },
];

export default function Project() {
  const [searchParams] = useSearchParams();
  const contractingPartyParam = searchParams.get("contractingParty");

  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState(() =>
    contractingPartyParam ? [{ id: "contractingParty", value: contractingPartyParam }] : []
  );
  const [sorting, setSorting] = useState([]);
  const [columnVisibility, setColumnVisibility] = useState({
    contractingParty: !contractingPartyParam,
  });
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const navigate = useNavigate();
  const handlePrint = useCallback(() => window.print(), []);
  const activePageRuleMap = (() => {
    if (localStorage.getItem(EDIT_MODE_ACTIVE_KEY) !== "true") return new Map();

    const raw = localStorage.getItem(EDIT_MODE_STORAGE_KEY);
    if (!raw) return new Map();

    const rules = safeParseJson(raw, []);
    const pageRules = rules.filter(
      (rule) =>
        (rule?.page || "").trim() === "/projects" &&
        (rule?.elementType || "").trim() === "table-cell" &&
        rule?.elementKey,
    );

    return pageRules.reduce((map, rule) => {
      map.set(rule.elementKey, rule);
      return map;
    }, new Map());
  })();

  const getPageTitle = () => {
    switch (contractingPartyParam) {
      case "CIVILIAN":
        return "ادارة المشروعات المدنية";
      case "MILITARY":
        return "ادارة المشروعات العسكرية";
      case "BUDGET":
        return "ادارة مشروعات الموازنة";
      default:
        return "ادارة المشروعات";
    }
  };

  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: [
      "projects",
      pageIndex,
      pageSize,
      globalFilter,
      searchField,
      sorting,
      columnFilters,
    ],
    queryFn: () =>
      getProjects({
        page: pageIndex + 1,
        limit: pageSize,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
        sortBy: sorting[0]?.id || "createdAt",
        sortOrder: sorting[0]?.desc ? "desc" : "asc",
        filters: JSON.stringify(serializeColumnFilters(columnFilters)),
      }),
    onSuccess: () => {
      toast.success("تم جلب المشاريع بنجاح");
    },
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب المشاريع");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProject,
    onSuccess: () => {
      toast.success("تم حذف المشروع بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف المشروع");
    },
  });

  const handleDelete = useCallback((id) => {
    Swal.fire({
      title: "هل انت متاكد من حذف المشروع؟",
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
  }, [deleteMutation]);

  // table column
  const columns = useMemo(() => [
    {
      id: "name",
      header: "اسم المشروع",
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
      id: "status",
      header: "حالة المشروع",
      accessorKey: "status",
      cell: ({ row }) => {
        const rule = activePageRuleMap.get("status");
        const statusValue = row.original.status;
        const defaultLabel = statusValue === "STUDY" ? "دراسة" : statusValue === "ONGOING" ? "جاري" : "منهي";
        const mapOperation = parseMapOperation(rule?.operations || "");
        const computedLabel = mapOperation?.[statusValue] || defaultLabel;

        return (
          <span
            className={`text-xs font-bold px-4 py-1 rounded-full ${
              statusValue === "STUDY"
                ? "bg-green-400/20 border border-green-400"
                : statusValue === "ONGOING"
                ? "bg-yellow-400/20 border border-yellow-400"
                : "bg-red-400/20 border border-red-400"
            }`}
          >
            {computedLabel}
          </span>
        );
      },
      meta: {
        filterType: "select",
        options: [
          {
            value: "STUDY",
            label: "دراسة",
          },
          {
            value: "ONGOING",
            label: "جاري",
          },
          {
            value: "FINISHED",
            label: "منهي",
          },
        ],
      },
    },
    {
      id: "contractingParty",
      header: "جهة التعاقد",
      accessorKey: "contractingParty",
      cell: ({ row }) => (
        <span
          className={`text-xs font-bold rounded-full px-4 py-1 ${
            row.original.contractingParty === "MILITARY"
              ? "bg-red-400/20 border border-red-400"
              : row.original.contractingParty === "CIVILIAN"
              ? "bg-green-400/20 border border-green-400"
              : "bg-blue-400/20 border border-blue-400"
          }`}
        >
          {row.original.contractingParty === "CIVILIAN"
            ? "جهة مدنية"
            : row.original.contractingParty === "MILITARY"
            ? "جهة عسكرية"
            : "جهة موازنة"}
        </span>
      ),
      meta: {
        filterType: "select",
        options: [
          {
            value: "CIVILIAN",
            label: "جهة مدنية",
          },
          {
            value: "MILITARY",
            label: "جهة عسكرية",
          },
          {
            value: "BUDGET",
            label: "جهة موازنة",
          },
        ],
      },
    },
    {
      id: "code",
      header: "كود المشروع",
      accessorKey: "code",
      cell: ({ row }) => (
        <span className="text-xs px-2 py-1">{row.original.code}</span>
      ),
      meta: {
        filterType: "text",
        model: "projects",
      },
    },
    {
      id: "startDate",
      header: "تاريخ بدء المشروع",
      accessorKey: "startDate",
      meta: {
        filterType: "date",
        filterOptionLabel: formatDate,
      },
      cell: ({ row }) => (
        <span className="text-xs px-2 py-1">
          {formatDate(row.original.startDate)}
        </span>
      ),
    },
    {
      id: "location",
      header: "موقع المشروع",
      accessorKey: "location",
      cell: ({ row }) => (
        <span className="text-xs px-2 py-1">{row.original.location}</span>
      ),
      meta: {
        filterType: "text",
        model: "projects",
      },
    },
    {
      id: "landArea",
      header: "مساحة المشروع",
      accessorKey: "landArea",
      cell: ({ row }) => (
        <span className="text-xs px-2 py-1">{row.original.landArea}</span>
      ),
      meta: {
        filterType: "number",
        model: "projects",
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
          viewUrl={`/projects/read/${row.original._id}`}
          editUrl={`/projects/update/${row.original._id}`}
          onDelete={handleDelete}
          permissionPrefix="projects"
          unitId={row.original.organizationalUnit}
          showDropdown={false}
        />
      ),
    },
  ], [activePageRuleMap, handleDelete]);

  const excelMutation = useMutation({
    mutationKey: ["export-projects"],
    mutationFn: () =>
      exportProjects({
        search: globalFilter,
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

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title={getPageTitle()}
        />
        <div className="flex gap-2">
          <Can action="projects:read">
            <Button
              variant="secondary"
              icon={<FaDownload />}
              onClick={() => excelMutation.mutate()}
              disabled={excelMutation.isPending}
            >
              {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
            </Button>
          </Can>
          <Can action="projects:create:project">
            <Button
              onClick={() => navigate("/projects/create")}
              icon={<FaPlus />}
            >
              اضافة مشروع
            </Button>
          </Can>
        </div>
      </div>

      {/* Table */}
      <div>
        <DataTable
          showTableToolbar
          routeSlug="projects"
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
          columnFilterMode="dropdown"
          filterOptionRows={res?.data || []}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
        />
      </div>
    </>
  );
}
