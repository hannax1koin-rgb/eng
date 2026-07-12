import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaPlus, FaLayerGroup } from "react-icons/fa";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
    deleteAuthenticationRequest,
    exportAuthenticationRequests,
    getAuthenticationRequests,
    getFilterOptions,
    updateAuthenticationRequestUnits,
} from "../../../api/authenticationRequestAPI";
import { submitBattalionProposal } from "../../../api/directorDashboardAPI";
import SearchBar from "../../ui/SearchBar/SearchBar";
import { useNavigate } from "react-router";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import AttachmentsModal from "../../common/AttachmentsModal/AttachmentsModal";
import ColumnSelector from "../../common/ColumnSelector/ColumnSelector";
import Can from "../../common/Can/Can";
import UnitModal from "./UnitModal";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { translateError } from "../../../utils/errorTranslator";

const fields = [
    {
        value: "itemName",
        label: "اسم العنصر",
    },
    {
        value: "approvedQuantity",
        label: "الكمية المصدق عليها",
    },
    {
        value: "disbursedQuantity",
        label: "الكمية المنصرفة",
    },
    {
        value: "ironQuantity",
        label: "كمية الحديد",
    },
];

export default function AuthenticationRequests() {
    const DISBURSED_SUB_UNIT = "تم الصرف";
    const [isAttachmentsModalOpen, setIsAttachmentsModalOpen] = useState(false);
    const [currentAttachments, setCurrentAttachments] = useState({
        mainFile: null,
        additionalFiles: [],
    });
    const [columnVisibility, setColumnVisibility] = useState({});
    const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
    const [pageIndex, setPageIndex] = useState(0);
    const [pageSize, setPageSize] = useState(10);
    const [searchField, setSearchField] = useState("all");
    const [globalFilter, setGlobalFilter] = useState("");
    const [columnFilters, setColumnFilters] = useState([]);
    const [sorting, setSorting] = useState([]);
    const navigate = useNavigate();

    // State for UnitModal
    const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
    const [selectedRequest, setSelectedRequest] = useState(null);

    const {
        data: res,
        isLoading,
        refetch,
    } = useQuery({
        queryKey: ["authentication-requests", pageIndex, pageSize, globalFilter, searchField, sorting, columnFilters],
        queryFn: () =>
            getAuthenticationRequests({
                page: pageIndex + 1,
                limit: pageSize,
                search: globalFilter,
                searchField: searchField !== "all" ? searchField : undefined,
                sortBy: sorting[0]?.id || "createdAt",
                sortOrder: sorting[0]?.desc ? "desc" : "asc",
                filters: JSON.stringify(serializeColumnFilters(columnFilters)),
            }),
        onError: () => {
            toast.error("حدث خطاء اثناء جلب طلبات التصديق");
        },
    });

    // Delete Mutation
    const deleteMutation = useMutation({
        mutationFn: deleteAuthenticationRequest,
        onSuccess: () => {
            toast.success("تم حذف طلب التصديق بنجاح");
            refetch();
        },
        onError: (error) => {
            toast.error("فشل حذف طلب التصديق");
        },
    });

    const excelMutation = useMutation({
        mutationKey: ["export-authentication-requests"],
        mutationFn: () =>
            exportAuthenticationRequests({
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

    // Unit update mutation
    const unitMutation = useMutation({
        mutationFn: ({ id, data }) => updateAuthenticationRequestUnits(id, data),
        onSuccess: () => {
            toast.success("تم تحديث التمام بنجاح");
            setIsUnitModalOpen(false);
            setSelectedRequest(null);
            refetch();
        },
        onError: (error) => {
            toast.error(translateError(error));
        },
    });

    const disbursementMutation = useMutation({
        mutationFn: ({ id, data }) => updateAuthenticationRequestUnits(id, data),
        onSuccess: () => {
            toast.success("تم تحديث التمام الفرعي إلى تم الصرف");
            refetch();
        },
        onError: (error) => {
            toast.error(translateError(error));
        },
    });

    const proposePriorityMutation = useMutation({
        mutationFn: (payload) => submitBattalionProposal(payload),
        onSuccess: () => {
            toast.success("تم اقتراح طلب التصديق كأولوية بنجاح");
        },
        onError: (error) => {
            toast.error(translateError(error));
        },
    });

    const handleDelete = (id) => {
        Swal.fire({
            title: "هل انت متاكد من حذف طلب التصديق؟",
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
    };

    const handleUnitUpdate = (data) => {
        if (selectedRequest) {
            unitMutation.mutate({ id: selectedRequest._id, data });
        }
    };

    const projectFilterOptions = useMemo(
        () =>
            Array.from(
                new Set(
                    (res?.data || [])
                        .map((row) => row?.projectName?.name || (typeof row?.projectName === "string" ? row.projectName : ""))
                        .filter(Boolean),
                ),
            ),
        [res?.data],
    );

    // table columns
    const columns = useMemo(() => [
        {
            id: "projectName",
            header: "اسم المشروع",
            accessorKey: "projectName.name",
            meta: { filterType: "text", filterOptions: projectFilterOptions },
            cell: ({ row }) => {
                const projectName = row.original.projectName;
                if (!projectName) return <span className="font-semibold text-destructive">غير محدد</span>;
                if (typeof projectName === 'string') return <span className="font-semibold text-primary">{projectName}</span>;
                if (projectName && typeof projectName === 'object' && projectName.name) {
                    return <span className="font-semibold text-primary">{projectName.name}</span>;
                }
                return <span className="font-semibold text-destructive">غير محدد</span>;
            },
        },
        {
            id: "itemName",
            header: "اسم العنصر",
            accessorKey: "itemName",
            meta: { filterType: "text" },
            cell: ({ row }) => (
                <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                    {row.original.itemName}
                </span>
            ),
        },
        {
            id: "approvedQuantity",
            header: "الكمية المصدق عليها",
            accessorKey: "approvedQuantity",
            meta: { filterType: "number" },
            cell: ({ row }) => (
                <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                    {row.original.approvedQuantity}
                </span>
            ),
        },
        {
            id: "disbursedQuantity",
            header: "الكمية المنصرفة",
            accessorKey: "disbursedQuantity",
            meta: { filterType: "number" },
            cell: ({ row }) => (
                <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                    {row.original.disbursedQuantity || 0}
                </span>
            ),
        },
        {
            id: "ironQuantity",
            header: "كمية الحديد",
            accessorKey: "ironQuantity",
            meta: { filterType: "number" },
            cell: ({ row }) => (
                <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                    {row.original.ironQuantity || 0}
                </span>
            ),
        },
        {
            id: "mainUnit",
            header: "التمام الرئيسي",
            accessorKey: "mainUnit",
            meta: { filterType: "text" },
            cell: ({ row }) => (
                <span className={`font-semibold px-2 py-0.5 rounded-full text-xs ${
                    row.original.mainUnit
                        ? "bg-emerald-100 text-emerald-700 border border-emerald-200"
                        : "bg-gray-100 text-gray-500 border border-gray-200"
                }`}>
                    {row.original.mainUnit || "—"}
                </span>
            ),
        },
        {
            id: "subUnit",
            header: "التمام الفرعي",
            accessorKey: "subUnit",
            meta: { filterType: "text" },
            cell: ({ row }) => (
                <span className={`font-semibold ${row.original.subUnit === DISBURSED_SUB_UNIT ? "text-emerald-600" : "text-slate-700"}`}>
                    {row.original.subUnit || "-"}
                </span>
            ),
        },
        {
            id: "createdAt",
            header: "تاريخ الإنشاء",
            accessorKey: "createdAt",
            meta: { filterType: "text" },
            cell: ({ row }) => {
                const raw = row.original.createdAt;
                if (!raw) return <span className="text-muted-foreground text-xs">-</span>;
                const date = new Date(raw);
                if (isNaN(date.getTime())) return <span className="text-muted-foreground text-xs">-</span>;
                const formatted = new Intl.DateTimeFormat("ar-EG", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "numeric",
                }).format(date);
                return (
                    <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
                        {formatted}
                    </span>
                );
            },
        },
        {
            id: "actions",
            header: "الإجراءات",
            enableSorting: false,
            cell: ({ row }) => {
                const isDisbursed = Boolean(
                    row.original?.isDisbursed ||
                    row.original?.subUnit === DISBURSED_SUB_UNIT ||
                    row.original?.subUnit === "تم الصرف" ||
                    row.original?.unitSub === DISBURSED_SUB_UNIT ||
                    row.original?.unitSub === "تم الصرف"
                );
                return (
                    <ActionButtons
                        row={row.original}
                        viewUrl={`/authentication-requests/${row.original._id}`}
                        editUrl={`/authentication-requests/update/${row.original._id}`}
                        onDelete={(id) => handleDelete(id)}
                        permissionPrefix="authenticationRequests"
                        extraActions={[
                            {
                                label: "تعديل التمام",
                                onClick: (row) => {
                                    setSelectedRequest(row);
                                    setIsUnitModalOpen(true);
                                },
                                disabled: isDisbursed,
                            },
                            {
                                label: "تم الصرف",
                                onClick: (row) =>
                                    disbursementMutation.mutate({
                                        id: row._id,
                                        data: {
                                            mainUnit: row.mainUnit || "",
                                            subUnit: DISBURSED_SUB_UNIT,
                                        },
                                    }),
                                disabled: isDisbursed || disbursementMutation.isPending,
                            },
                            {
                                label: "اقتراح أولوية",
                                onClick: (row) => proposePriorityMutation.mutate({ itemId: row._id, itemType: "authenticationRequest" }),
                                disabled: proposePriorityMutation.isPending,
                            },
                        ]}
                    />
                );
            },
         },
    ], [projectFilterOptions]);

    return (
        <>
            <div className="flex justify-between items-center mb-4">
                <PageTitle
                    title="ادارة طلبات التصديق"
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
                    <Can action="authenticationRequests:create">
                        <Button
                            onClick={() => navigate("/authentication-requests/create")}
                            icon={<FaPlus />}
                        >
                            اضافة طلب تصديق
                        </Button>
                    </Can>
                </div>
            </div>

            <DataTable
                showTableToolbar
                routeSlug="authentication-requests"
                tableName="main"
                data={res?.data || []}
                columns={columns}
                columnFilterMode="dropdown"
                filterOptionRows={res?.data || []}
                fetchColumnSuggestions={async ({ column, search }) => {
                    const response = await getFilterOptions(column, search);
                    return { values: response?.data || [] };
                }}
                loading={isLoading}
                pageCount={res?.totalPages || 0}
                totalRecords={res?.total || 0}
                pageIndex={pageIndex}
                pageSize={pageSize}
                sorting={sorting}
                globalFilter={globalFilter}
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
            />
            
            <AttachmentsModal
                isOpen={isAttachmentsModalOpen}
                onClose={() => setIsAttachmentsModalOpen(false)}
                title="ملفات طلب التصديق"
                mainFile={currentAttachments.mainFile}
                mainFileLabel="صورة طلب التصديق"
                additionalFiles={currentAttachments.additionalFiles}
                additionalFilesLabel="مستندات طلب التصديق"
            />
            
            {/* Unit Modal */}
            <UnitModal
                isOpen={isUnitModalOpen}
                onClose={() => {
                    setIsUnitModalOpen(false);
                    setSelectedRequest(null);
                }}
                request={selectedRequest}
                onUpdateUnits={handleUnitUpdate}
                isPending={unitMutation.isPending}
            />
        </>
    );
}
