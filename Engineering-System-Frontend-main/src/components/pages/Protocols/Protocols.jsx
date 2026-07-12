import React, { useMemo, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaPlus } from "react-icons/fa";
import { BsEye, BsTrash2 } from "react-icons/bs";
import { NavLink } from "react-router-dom";
import DataTable from "../../common/DataTabel/DataTable";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import Loading from "../../common/Loading/Loading";
import Can from "../../common/Can/Can";

export default function Protocols() {
  const [columnVisibility, setColumnVisibility] = useState({});
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [globalFilter, setGlobalFilter] = useState("");
  const [columnFilters, setColumnFilters] = useState([]);
  const [sorting, setSorting] = useState([]);
  const navigate = useNavigate();

  const columns = useMemo(() => [
    {
      id: "protocolNumber",
      header: "رقم المحضر",
      accessorKey: "protocolNumber",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-semibold text-primary">{row.original.protocolNumber || "----"}</span>
      ),
    },
    {
      id: "project",
      header: "المشروع",
      accessorKey: "project.name",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span>{row.original.project?.name || "----"}</span>
      ),
    },
    {
      id: "type",
      header: "النوع",
      accessorKey: "type",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span>{row.original.type || "----"}</span>
      ),
    },
    {
      id: "createdAt",
      header: "تاريخ الإنشاء",
      accessorKey: "createdAt",
      meta: { filterType: "text" },
      cell: ({ row }) => {
        const date = new Date(row.original.createdAt);
        const formatted = new Intl.DateTimeFormat("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
        return <span className="font-mono text-xs bg-muted px-2 py-1 rounded">{formatted}</span>;
      },
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-1">
          <Can action="protocols:read">
            <NavLink to={`/protocols/read/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <BsEye className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
          <Can action="protocols:delete">
            <button className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors">
              <BsTrash2 className="w-4 h-4" />
            </button>
          </Can>
        </div>
      ),
    },
  ], []);

  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle title="المحاضر" />
        <div className="flex gap-2">
          <Can action="protocols:create">
            <Button onClick={() => navigate("/protocols/create")} icon={<FaPlus />}>إضافة محضر</Button>
          </Can>
        </div>
      </div>
      <div>
        <DataTable
          showTableToolbar
          routeSlug="protocols"
          tableName="main"
          data={[]}
          columns={columns}
          columnFilterMode="dropdown"
          filterOptionRows={[]}
          loading={false}
          pageCount={0}
          totalRecords={0}
          pageIndex={pageIndex}
          pageSize={pageSize}
          sorting={sorting}
          columnFilters={columnFilters}
          columnVisibility={columnVisibility}
          onColumnVisibilityChange={setColumnVisibility}
          onPageChange={setPageIndex}
          onPageSizeChange={setPageSize}
          onSortingChange={setSorting}
          onSearch={setGlobalFilter}
          onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
        />
      </div>
    </>
  );
}
