import { useMutation, useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { NavLink, useNavigate } from "react-router";
import {
  deleteUser,
  exportUsers,
  getUsers,
  resetUserPassword,
} from "../../../api/userAPI";
import toast from "react-hot-toast";
import Swal from "sweetalert2";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { FaDownload, FaKey, FaKeycdn, FaPlus } from "react-icons/fa";
import SearchBar from "../../ui/SearchBar/SearchBar";
import { FiRefreshCcw } from "react-icons/fi";
import DataTable from "../../common/DataTabel/DataTable";
import { BsEye, BsTrash2 } from "react-icons/bs";
import { BiEdit } from "react-icons/bi";
import Can from "../../common/Can/Can";
import { USER_ROLE_MAP, USER_ROLE_OPTIONS } from "../../../constants/enumMappings";
import { serializeColumnFilters } from "../../../utils/serializeColumnFilters";
import { useAuth } from "../../../hooks/useAuth";

const fields = [
  {
    value: "fullNameArabic",
    label: "اسم المستخدم عربي",
  },
  {
    value: "fullNameEnglish",
    label: "اسم المستخدم انجليزي",
  },
  {
    value: "specialization",
    label: "التخصص",
  },
  {
    value: "username",
    label: "اسم المستخدم",
  },
  {
    value: "role",
    label: "الدور",
  },
  {
    value: "permissions",
    label: "الصلاحيات",
  },
];
export default function User() {
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [searchField, setSearchField] = useState("all");
  const [globalFilter, setGlobalFilter] = useState("");
  const [sorting, setSorting] = useState([]);
  const [columnFilters, setColumnFilters] = useState([]);
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const {
    data: res,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ["users", pageIndex, pageSize, globalFilter, searchField, sorting, columnFilters],
    queryFn: () =>
      getUsers({
        page: 1,
        limit: 1000,
        search: globalFilter,
        searchField: searchField !== "all" ? searchField : undefined,
      }),
    onSuccess: () => {
      toast.success("تم جلب المستخدمين بنجاح");
    },
    onError: (error) => {
      toast.error("حدث خطاء اثناء جلب المستخدمين");
    },
  });
  // Delete Mutation
  const deleteMutation = useMutation({
    mutationFn: deleteUser,
    onSuccess: () => {
      toast.success("تم حذف المستخدم بنجاح");
      refetch();
    },
    onError: (error) => {
      toast.error("فشل حذف المستخدم");
    },
  });
  const excelMutation = useMutation({
    mutationKey: ["export-companies"],
    mutationFn: () =>
      exportUsers({
        search: globalFilter, // البحث الحالي
        filters: serializeColumnFilters(columnFilters),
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

  const resetPasswordMutation = useMutation({
    mutationFn: resetUserPassword,
    onSuccess: () => {
      toast.success("تم إعادة تعيين كلمة المرور بنجاح");
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "فشل إعادة تعيين كلمة المرور");
    },
  });

  const handleResetPassword = (targetUser) => {
    Swal.fire({
      title: "إعادة تعيين كلمة المرور",
      text: targetUser?.fullNameArabic || targetUser?.username || "",
      input: "password",
      inputAttributes: {
        autocomplete: "new-password",
      },
      showCancelButton: true,
      confirmButtonText: "حفظ كلمة المرور",
      cancelButtonText: "إلغاء",
      inputValidator: (value) => {
        if (!value) return "اكتب كلمة المرور الجديدة";
        if (value.length < 6) return "كلمة المرور يجب ألا تقل عن 6 أحرف";
        return null;
      },
    }).then((result) => {
      if (result.isConfirmed) {
        resetPasswordMutation.mutate({
          id: targetUser._id,
          newPassword: result.value,
        });
      }
    });
  };
  const handelDelete = (id) => {
    Swal.fire({
      title: "هل انت متاكد من حذف المستخدم؟",
      text: "لا يمكنك التراجع عن هذا الحذف",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#3085d6",
      cancelButtonColor: "#d33",
      confirmButtonText: "حذف",
      cancelButtonText: "الغاء",
    }).then((result) => {
      if (result.isConfirmed) {
        deleteMutation.mutate(id);
      }
    });
  };

  //   table coulmn
  const matchValue = (rawValue, filterValue) => {
    const normalizedFilter = String(filterValue ?? "").trim().toLowerCase();
    if (!normalizedFilter) return true;

    if (Array.isArray(rawValue)) {
      return rawValue.some((item) => matchValue(item, filterValue));
    }

    if (rawValue && typeof rawValue === "object") {
      const normalizedObject = String(
        rawValue?.label
        || rawValue?.name
        || rawValue?.action
        || rawValue?.fullNameArabic
        || rawValue?.value
        || "",
      )
        .trim()
        .toLowerCase();
      return normalizedObject.includes(normalizedFilter);
    }

    const normalizedValue = String(rawValue ?? "").trim().toLowerCase();
    return normalizedValue.includes(normalizedFilter);
  };

  const sourceData = res?.data || [];
  const filteredData = (() => {
    if (!columnFilters.length) return sourceData;
    return sourceData.filter((row) =>
      columnFilters.every((filter) => {
        const value = row?.[filter.id];
        if (Array.isArray(filter.value)) {
          if (!filter.value.length) return true;
          return filter.value.some((selected) => matchValue(value, selected));
        }
        return matchValue(value, filter.value);
      }),
    );
  })();

  const sortedData = (() => {
    if (!sorting.length) return filteredData;
    const [{ id, desc }] = sorting;
    const sorted = [...filteredData].sort((a, b) => {
      const aValue = a?.[id];
      const bValue = b?.[id];
      const toComparable = (value) => {
        if (Array.isArray(value)) return value.map((item) => (item?.action || item?.name || item)).join(" ");
        if (value && typeof value === "object") return value?.name || value?.action || "";
        return value ?? "";
      };
      return String(toComparable(aValue)).localeCompare(String(toComparable(bValue)), "ar", { numeric: true });
    });
    return desc ? sorted.reverse() : sorted;
  })();

  const pageCount = Math.max(1, Math.ceil(sortedData.length / pageSize));
  const pagedData = sortedData.slice(pageIndex * pageSize, (pageIndex + 1) * pageSize);

  const columns = [
    {
      id: "fullNameArabic",
      header: "اسم المستخدم بالعربية",
      accessorKey: "fullNameArabic",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.fullNameArabic}
        </span>
      ),
    },
    {
      id: "fullNameEnglish",
      header: "اسم المستخدم بالانجليزية",
      accessorKey: "fullNameEnglish",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.fullNameEnglish}
        </span>
      ),
    },
    {
      id: "specialization",
      header: "التخصص",
      accessorKey: "specialization",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.specialization}
        </span>
      ),
    },
    {
      id: "phones",
      header: "رقم الهاتف",
      accessorKey: "phones",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.phones.map((p) => p).join(" , ")}
        </span>
      ),
    },
    {
      id: "organizationalUnit",
      header: "الوحدة التابع لها",
      accessorKey: "organizationalUnit",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.organizationalUnit?.name}
        </span>
      ),
    },
    {
      id: "username",
      header: " اسم المستخدم",
      accessorKey: "username",
      meta: { filterType: "text" },
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {row.original.username}
        </span>
      ),
    },
    {
      id: "role",
      header: "الوظيفة",
      accessorKey: "role",
      cell: ({ row }) => (
        <span className="font-mono text-xs bg-muted px-2 py-1 rounded">
          {USER_ROLE_MAP[row.original.role] || row.original.role}
        </span>
      ),
      meta: {
        filterType: "select",
        options: USER_ROLE_OPTIONS,
      },
    },
    {
      id: "permissions",
      header: "الصلاحيات",
      accessorKey: "permissionGroups",
      meta: { filterType: "text" },
      cell: ({ row }) => {
        const groups = row.original.permissionGroups || [];
        if (groups.length === 0) {
          return <span className="text-xs text-gray-400 italic">لا توجد مجموعات</span>;
        }
        return (
          <div className="flex flex-wrap gap-1 justify-center">
            {groups.map((g, i) => (
              <span
                key={g._id || i}
                className="inline-block text-xs bg-primary-100 text-primary-700 border border-primary-200 px-2 py-0.5 rounded-full font-medium"
              >
                {g.name || g}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center justify-center gap-1">
          <Can action="users:read">
            <NavLink to={`/users/read/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors">
                <BsEye className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
          <Can action="users:update">
            <NavLink to={`/users/update/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors">
                <BiEdit className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
          <Can action="users:create">
            <NavLink to={`/users/permissions/${row.original._id}`}>
              <button className="p-2 rounded-md hover:bg-primary/10 text-primary transition-colors">
                <FaKeycdn className="w-4 h-4" />
              </button>
            </NavLink>
          </Can>
          {currentUser?.role === "SUPER_ADMIN" && (
            <button
              title="إعادة تعيين كلمة المرور"
              onClick={() => handleResetPassword(row.original)}
              disabled={resetPasswordMutation.isPending}
              className="p-2 rounded-md hover:bg-amber-50 text-amber-600 transition-colors disabled:opacity-60"
            >
              <FaKey className="w-4 h-4" />
            </button>
          )}
          <Can action="users:delete">
            <button
              onClick={() => handelDelete(row.original._id)}
              className="p-2 rounded-md hover:bg-destructive/10 text-destructive transition-colors"
            >
              <BsTrash2 className="w-4 h-4" />
            </button>
          </Can>
        </div>
      ),
    },
  ];
  return (
    <>
      <div className="flex justify-between items-center mb-4">
        <PageTitle
          title="ادارة المستخدمين"
          subTitle="يمكنك التحكم في المستخدمين من هنا"
        />

        <div className="flex gap-2">
          <Can action="users:read">
            <Button
              variant="secondary"
              icon={<FaDownload />}
              onClick={() => excelMutation.mutate()} // ← لازم .mutate()
              disabled={excelMutation.isPending} // ← loading state
            >
              {excelMutation.isPending ? "جاري التصدير..." : "تصدير إكسل"}
            </Button>
          </Can>
          <Can action="users:read">
          </Can>
          <Can action="users:create">
            <Button onClick={() => navigate("/users/create")} icon={<FaPlus />}>
              اضافة مستخدم
            </Button>
          </Can>
        </div>
      </div>

      {/* Table */}
      <div>
        {pagedData?.length > 0 || filteredData?.length > 0 ? (
          <DataTable
            showTableToolbar
            routeSlug="users"
            tableName="main"
            data={pagedData || []}
            columns={columns}
            loading={isLoading}
            pageCount={pageCount}
            totalRecords={sortedData.length}
            pageIndex={pageIndex}
            pageSize={pageSize}
            sorting={sorting}
            onPageChange={setPageIndex}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPageIndex(0);
            }}
            onSortingChange={setSorting}
            columnFilters={columnFilters}
            columnFilterMode="dropdown"
            filterOptionRows={sourceData}
            globalFilter={globalFilter}
            onSearch={setGlobalFilter}
            onColumnFiltersChange={(updater) => {
            setColumnFilters(updater);
            setPageIndex(0);
          }}
          />
        ) : (
          <div className="flex items-center justify-center h-40 border border-dashed border-primary-500 rounded-lg">
            <span className="text-primary-500">لا يوجد مستخدمين</span>
          </div>
        )}
      </div>
    </>
  );
}
