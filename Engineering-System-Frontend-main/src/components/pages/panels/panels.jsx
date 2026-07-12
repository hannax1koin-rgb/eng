import React, { useMemo, useState } from "react";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaPlus } from "react-icons/fa";
import { useMutation, useQuery } from "@tanstack/react-query";
import { deletePanel, getAllPanels } from "../../../api/panelsAPI";
import { useNavigate } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import ActionButtons from "../../common/ActionButtons/ActionButtons";
import toast from "react-hot-toast";
import Swal from "sweetalert2";

import Can from "../../common/Can/Can";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";

const fields = [
  { value: "project", label: "اسم المشروع" },
];

export default function Panels() {
  const [columnVisibility, setColumnVisibility] = useState({});
  const [isColumnSelectorOpen, setIsColumnSelectorOpen] = useState(false);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const navigate = useNavigate();

  const {
    data: res,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ["panels", pageIndex, pageSize, globalFilter, searchField, sorting, columnFilters],
    queryFn: () =>
      getAllPanels({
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
    mutationFn: deletePanel,
    onSuccess: () => {
      toast.success("تم حذف اللوحة بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف اللوحة");
    },
  });

  const handelDelete = (id) => {
    Swal.fire({
      title: "هل انت متاكد من حذف اللوحة؟",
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

  const columns = useMemo(() => [
    {
      id: "project",
      header: "المشروع",
      accessorKey: "project.name",
      cell: ({ row }) => (
        <span className="font-semibold text-primary">
          {row.original.project?.name || "----"}
        </span>
      ),
    },
    {
      id: "itemsCount",
      header: "عدد العناصر",
      accessorKey: "itemsCount",
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.itemsCount}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "تاريخ الإنشاء",
      accessorKey: "createdAt",
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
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
        cell: ({ row }) => (
          <ActionButtons
            row={row.original}
            viewUrl={`/panels/read/${row.original._id}`}
            editUrl={`/panels/update/${row.original._id}`}
            onDelete={(id) => handelDelete(id)}
            showDropdown={false}
          />
        ),
      },
  ]);

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="إدارة اللوحات"
          subTitle="عرض وإدارة جميع اللوحات في النظام"
        />
        <div className="flex gap-2">
          <Button
            onClick={() => navigate("/panels/create")}
            icon={<FaPlus />}
          >
            اضافة لوحة
          </Button>
        </div>
      </div>

      <div>
        <DataTable
          showTableToolbar
          routeSlug="panels"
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
      </div>
    </>
  );
}
