import React, { useCallback, useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus } from "react-icons/fa";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
    getAuthorizations,
    deleteAuthorization,
    exportAuthorizations,
    getAuthorizationFilterOptions,
} from "../../../api/authorizationAPI";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import { useNavigate } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import ColumnSelector from "../../common/ColumnSelector/ColumnSelector";
import Can from "../../common/Can/Can";
import SearchBar from "../../ui/SearchBar/SearchBar";
import { AUTHORIZATION_STATUS_OPTIONS } from "../../../constants/enumMappings";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { translateError } from "../../../utils/errorTranslator";

const fields = [
    { value: "authorizationNumber", label: "رقم التفويض" },
    { value: "factoryName", label: "اسم المصنع" },
    { value: "materialType", label: "نوع الخام" },
    { value: "status", label: "الموقف" },
];

const STATUS_COLORS = {
    جارية: "bg-green-100 text-green-800",
    منتهية: "bg-gray-100 text-gray-700",
    ملغاة: "bg-red-100 text-red-700",
};

export default function Authorizations() {
    const [columnVisibility, setColumnVisibility] = useState({});
    const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(10);
    const [searchField, setSearchField] = useState("all");
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState([]);
    const [sorting, setSorting] = useState([]);
    const navigate = useNavigate();

    const { data: res, isLoading, refetch } = useQuery({
        queryKey: ["authorizations", pageIndex, pageSize, globalFilter, searchField, columnFilters, sorting],
        queryFn: () =>
            getAuthorizations({
                page: pageIndex + 1,
                limit: pageSize,
                search: globalFilter,
                searchField: searchField !== "all" ? searchField : undefined,
                sortBy: sorting[0]?.id || "createdAt",
                sortOrder: sorting[0]?.desc ? "desc" : "asc",
                filters: JSON.stringify(serializeColumnFilters(columnFilters)),
            }),
    });

    const deleteMutation = useMutation({
        mutationFn: deleteAuthorization,
        onSuccess: () => {
            toast.success("تم حذف التفويض بنجاح");
            refetch();
        },
        onError: () => {
            toast.error("فشل حذف التفويض");
        },
    });
    
    const excelMutation = useMutation({
        mutationKey: ["export-authorizations"],
        mutationFn: () =>
            exportAuthorizations({
                search: globalFilter,
                filters: serializeColumnFilters(columnFilters),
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

    const proposePriorityMutation = useMutation({
        mutationFn: (payload) => submitBattalionProposal(payload),
        onSuccess: () => {
            toast.success("تم اقتراح التفويض كأولوية بنجاح");
        },
    onError: (error) => {
      toast.error(translateError(error));
    },
    });

    const handleDelete = useCallback((id) => {
        Swal.fire({
            title: "هل أنت متأكد من حذف التفويض؟",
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
    }, [deleteMutation]);

    const columns = useMemo(
        () => [
            {
                id: "authorizationNumber",
                header: "رقم التفويض",
                accessorKey: "authorizationNumber",
                meta: { filterType: "text", useServerSuggestions: true },
                cell: ({ row }) => (
                    <span className="font-mono text-xs bg-primary-50 text-primary-700 px-2 py-1 rounded font-semibold">
                        {row.original.authorizationNumber || "----"}
                    </span>
                ),
            },
            {
                id: "project",
                header: "المشروع",
                accessorKey: "project.name",
                meta: { filterType: "text", useServerSuggestions: true },
                cell: ({ row }) => (
                    <span className="font-semibold text-primary">
                        {row.original.project?.name || "----"}
                    </span>
                ),
            },
            {
                id: "materialType",
                header: "نوع الخام",
                accessorKey: "materialType",
                meta: { filterType: "select", options: ["حديد", "اسمنت", "طوب", "سيراميك", "خرسانة", "اخشاب", "صحي", "متنوع"], useServerSuggestions: true },
                cell: ({ row }) => (
                    <span className="font-medium">{row.original.materialType || "----"}</span>
                ),
            },
            {
                id: "mainUnit",
                header: "الوحدة الرئيسية",
                accessorKey: "mainUnit.name",
                meta: { filterType: "text", useServerSuggestions: true },
                cell: ({ row }) => (
                    <span>{row.original.mainUnit?.name || "----"}</span>
                ),
            },
            {
                id: "subUnit",
                header: "الوحدة الفرعية",
                accessorKey: "subUnit.name",
                meta: { filterType: "text", useServerSuggestions: true },
                cell: ({ row }) => (
                    <span>{row.original.subUnit?.name || "----"}</span>
                ),
            },
            {
                id: "authorizedQuantity",
                header: "كمية التفويض",
                accessorKey: "authorizedQuantity",
                meta: { filterType: "number" },
                cell: ({ row }) => (
                    <span className="font-mono">
                        {row.original.authorizedQuantity?.toLocaleString("ar-EG") || 0}
                    </span>
                ),
            },
            {
                id: "disbursedQuantity",
                header: "المنصرف",
                accessorKey: "disbursedQuantity",
                meta: { filterType: "number" },
                cell: ({ row }) => (
                    <span className="font-mono text-orange-700">
                        {row.original.disbursedQuantity?.toLocaleString("ar-EG") || 0}
                    </span>
                ),
            },
            {
                id: "remainingQuantity",
                header: "المتبقي",
                meta: { filterType: "number" },
                cell: ({ row }) => {
                    const remaining =
                        (row.original.authorizedQuantity || 0) -
                        (row.original.disbursedQuantity || 0);
                    return (
                        <span className={`font-mono font-semibold ${remaining > 0 ? "text-green-700" : "text-red-600"}`}>
                            {remaining.toLocaleString("ar-EG")}
                        </span>
                    );
                },
            },
            {
                id: "factoryName",
                header: "اسم المصنع",
                accessorKey: "factoryName",
                meta: { filterType: "text", useServerSuggestions: true },
                cell: ({ row }) => (
                    <span>{row.original.factoryName || "----"}</span>
                ),
            },
            {
                id: "status",
                header: "الموقف",
                accessorKey: "status",
                meta: { filterType: "select", options: AUTHORIZATION_STATUS_OPTIONS, useServerSuggestions: true },
                cell: ({ row }) => {
                    const status = row.original.status;
                    return (
                        <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_COLORS[status] || "bg-gray-100 text-gray-600"}`}>
                            {status || "----"}
                        </span>
                    );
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
                    <ActionButtons
                        row={row.original}
                        viewUrl={`/authorizations/read/${row.original._id}`}
                        onDelete={(id) => handleDelete(id)}
                        permissionPrefix="authorizations"
                        extraInlineButtons={[
                            <button
                                onClick={() => proposePriorityMutation.mutate({ itemId: row.original._id, itemType: "authorization" })}
                                disabled={proposePriorityMutation.isPending}
                                className="px-2 py-1 text-xs rounded-md border border-yellow-500 text-yellow-700 hover:bg-yellow-50 transition-colors"
                                title="اقتراح كأولوية"
                            >
                                {proposePriorityMutation.isPending ? "..." : "اقتراح أولوية"}
                            </button>,
                        ]}
                        showDropdown={false}
                    />
                ),
            },
         ],
        [handleDelete, proposePriorityMutation]
    );

    return (
        <>
            <div className="flex justify-between items-center mb-4">
                <PageTitle
                    title="التفاويض"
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
                    <Can action="authorizations:create">
                        <Button
                            onClick={() => navigate("/authorizations/create")}
                            icon={<FaPlus />}
                        >
                            إضافة تفويض
                        </Button>
                    </Can>
                </div>
            </div>
            <div>
                <DataTable
                    showTableToolbar
                    routeSlug="authorizations"
                    tableName="main"
                    data={res?.data || []}
                    columns={columns}
                    columnFilterMode="dropdown"
                    filterOptionRows={res?.data || []}
                    fetchColumnSuggestions={async ({ column, search }) => {
                        const response = await getAuthorizationFilterOptions(column, search);
                        return { values: response?.data || [] };
                    }}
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
                    columnVisibility={columnVisibility}
                    onColumnVisibilityChange={setColumnVisibility}
                />
            </div>
        </>
    );
}