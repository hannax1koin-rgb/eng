import React, { useState } from "react";
import { HiMagnifyingGlass, HiOutlineArrowPath } from "react-icons/hi2";
import { FaStar, FaRegStar } from "react-icons/fa";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import EmptyState from "../../common/EmptyState/EmptyState";
import DataTable from "../../common/DataTabel/DataTable";
import { getAllDocuments, toggleStar } from "../../../api/directorDashboardAPI";
import { canAddStar } from "../../../hooks/useAuth";

export default function TasksPage() {
  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const userCanStar = canAddStar(user);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["tasks-list", search, statusFilter],
    queryFn: () => getAllDocuments(),
  });

  const toggleStarMutation = useMutation({
    mutationFn: toggleStar,
    onSuccess: () => {
      queryClient.invalidateQueries(["tasks-list"]);
      toast.success("تم تحديث حالة التمييز");
    },
    onError: (error) => toast.error(error.message),
  });

  let allTasks = Array.isArray(data) ? data : data?.docs || [];

  if (search) {
    const q = search.toLowerCase();
    allTasks = allTasks.filter((t) =>
      (t.committeeNum || "").toLowerCase().includes(q) ||
      (t.contractName || "").toLowerCase().includes(q) ||
      (t.company?.companyName || t.company?.name || "").toLowerCase().includes(q) ||
      (t.project?.name || "").toLowerCase().includes(q)
    );
  }

  if (statusFilter) {
    allTasks = allTasks.filter((t) => (t.status || "").toLowerCase() === statusFilter.toLowerCase());
  }

  const columns = [
    {
      id: "star",
      header: "",
      cell: ({ row }) => {
        const isStarred = row.original.isStarredNotification;
        const docId = row.original.docId;
        return (
          <button
            onClick={() => userCanStar && docId && toggleStarMutation.mutate(docId)}
            disabled={!userCanStar || !docId}
            className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition ${
              userCanStar && docId
                ? "hover:bg-amber-50 cursor-pointer"
                : "cursor-default"
            }`}
            title={userCanStar ? "تمييز بالنجمة" : "ليست لديك صلاحية التمييز بالنجمة"}
          >
            {isStarred ? (
              <FaStar className="text-amber-500 size-3.5" />
            ) : (
              <FaRegStar className="text-gray-300 size-3.5" />
            )}
          </button>
        );
      },
      enableSorting: false,
      meta: {},
    },
    { id: "actionType", header: "النوع", accessorKey: "actionType", meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-blue-50 text-blue-700 rounded-lg px-2 py-0.5 text-xs font-bold inline-block">
          {getValue() || "-"}
        </span>
      ),
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "الاسم", accessorKey: "contractName", meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold text-sm">{getValue() || "-"}</span>,
    },
    { id: "project", header: "المشروع", accessorFn: (row) => row.project?.name || "-", meta: { filterType: "text" } },
    { id: "company", header: "الشركة", accessorFn: (row) => row.company?.companyName || row.company?.name || "-", meta: { filterType: "text" } },
    { id: "value", header: "القيمة", accessorFn: (row) => (row.consultantValue || row.contractValue || 0).toLocaleString(), meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    { id: "paymentNumber", header: "رقم الدفعة", accessorKey: "paymentNumber", meta: { filterType: "text" } },
    {
      id: "organizationalUnit",
      header: "الوحدة التنظيمية",
      accessorFn: (row) => row.organizationalUnit || "-",
      meta: { filterType: "text" },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || row.mainCompletion || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold">{getValue() || "-"}</span>,
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || row.subCompletion || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-700 font-semibold">{getValue() || "-"}</span>,
    },
  ];

  return (
    <section className="flex flex-col gap-4" dir="rtl">
      <div className="flex justify-between items-center">
        <PageTitle title="المهام" subTitle="جميع المهام والمواقف" />
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          className="bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-gray-50 transition"
        >
          <HiOutlineArrowPath className={isFetching ? "animate-spin" : ""} />
          تحديث
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 bg-white rounded-xl shadow border border-base-200 p-4">
        <div className="relative flex-1 min-w-[200px]">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث باسم العقد، اللجنة، الشركة أو المشروع"
            className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pe-4 ps-3 text-sm shadow-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-200 rounded-xl px-3 py-2.5 text-sm bg-white focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
        >
          <option value="">كل الحالات</option>
          <option value="pending">قيد الانتظار</option>
          <option value="in_progress">جارٍ التنفيذ</option>
          <option value="completed">مكتمل</option>
          <option value="returned">استيفاء</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        {isLoading ? (
          <Loading />
        ) : allTasks.length === 0 ? (
          <EmptyState title="لا توجد مهام" description="لم يتم العثور على مهام في هذه الوحدة" />
        ) : (
          <DataTable
            data={allTasks}
            columns={columns}
            loading={isLoading}
            pageIndex={0}
            pageSize={allTasks.length || 10}
            pageCount={1}
            totalRecords={allTasks.length}
            columnFilterMode="dropdown"
            showTableToolbar={false}
          />
        )}
      </div>
    </section>
  );
}
