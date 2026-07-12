import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Loading from "../../../common/Loading/Loading";
import EmptyState from "../../../common/EmptyState/EmptyState";
import DataTable from "../../../common/DataTabel/DataTable";
import StarButton from "../../../common/StarButton/StarButton";
import { getAllDocuments } from "../../../../api/directorDashboardAPI";
import { PRIORITY_COLORS, getVisiblePriorityLevels } from "../../../../constants/priorityConstants";
import { useSelector } from "react-redux";
import { getLastOrganizationalUnitName } from "../../../../utils/organizationalUnitDisplay";

export default function TaskFollowup() {
  const { user } = useSelector((state) => state.auth);
  const [searchTerm, setSearchTerm] = useState("");

  const visibleLevels = useMemo(() => getVisiblePriorityLevels(user), [user]);

  const { data, isLoading } = useQuery({
    queryKey: ["all-documents"],
    queryFn: () => getAllDocuments({ limit: 5000 }),
    refetchInterval: 60000,
  });

  const items = useMemo(() => {
    const docs = data?.docs || [];
    return Array.isArray(docs) ? docs : [];
  }, [data]);

  const columns = useMemo(() => [
    {
      id: "star",
      header: "",
      cell: ({ row }) => (
        <StarButton
          docId={row.original.docId}
          priorities={row.original.priorities}
          size="sm"
        />
      ),
      enableSorting: false,
    },
    {
      id: "actionType",
      header: "النوع",
      accessorKey: "actionType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-blue-50 text-blue-700 rounded-lg px-2 py-0.5 text-xs font-bold">{getValue()}</span>
      ),
    },
    {
      id: "committeeNum",
      header: "رقم اللجنة",
      accessorKey: "committeeNum",
      meta: { filterType: "text" },
    },
    {
      id: "contractName",
      header: "اسم العقد",
      accessorKey: "contractName",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-semibold text-sm truncate block max-w-[250px]">{getValue()}</span>,
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "organizationalUnit",
      header: "الوحدة الفرعية",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
      meta: { filterType: "text" },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorFn: (row) => row.mainUnit || row.mainCompletion || "-",
      meta: { filterType: "text" },
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorFn: (row) => row.subUnit || row.subCompletion || "-",
      meta: { filterType: "text" },
    },
    {
      id: "contractValue",
      header: "قيمة التعاقد",
      accessorFn: (row) => (row.contractValue || 0).toLocaleString(),
      meta: { filterType: "text" },
    },
    {
      id: "availableToPay",
      header: "المتاح للصرف",
      accessorFn: (row) => (row.availableToPay || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-600 font-bold">{getValue()}</span>,
    },
    {
      id: "mainCompletion",
      header: "اكتمال رئيسي",
      accessorFn: (row) => row.mainCompletion || row.mainUnit || "-",
      meta: { filterType: "text" },
    },
    {
      id: "subCompletion",
      header: "اكتمال فرعي",
      accessorFn: (row) => row.subCompletion || row.subUnit || "-",
      meta: { filterType: "text" },
    },
    {
      id: "notes",
      header: "ملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
    },
  ], [visibleLevels]);

  const searchedItems = useMemo(() => {
    if (!searchTerm) return items;
    const s = searchTerm.toLowerCase();
    return items.filter((item) =>
      (item.committeeNum && item.committeeNum.toLowerCase().includes(s)) ||
      (item.contractName && item.contractName.toLowerCase().includes(s)) ||
      (item.actionType && item.actionType.toLowerCase().includes(s)) ||
      getLastOrganizationalUnitName(item.organizationalUnit, "").toLowerCase().includes(s) ||
      (item.mainUnit && item.mainUnit.toLowerCase().includes(s)) ||
      (item.subUnit && item.subUnit.toLowerCase().includes(s))
    );
  }, [items, searchTerm]);

  return (
    <section className="p-4" dir="rtl">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        متابعة المهام والمواقف
      </h2>
      {visibleLevels.length > 0 && (
        <div className="flex items-center gap-1 mb-4 text-xs text-gray-500">
          <span>مستوى الرؤية:</span>
          {visibleLevels.map((lvl) => (
            <span key={lvl} className={`px-2 py-0.5 rounded-full ${PRIORITY_COLORS[lvl]?.bg || "bg-gray-100"} ${PRIORITY_COLORS[lvl]?.text || "text-gray-600"} text-xs font-bold`}>
              {PRIORITY_COLORS[lvl]?.label || lvl}
            </span>
          ))}
        </div>
      )}
      <input
        type="text"
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        placeholder="بحث..."
        className="w-full px-4 py-2 rounded-lg border border-gray-200 mb-4 text-sm"
      />
      {isLoading ? (
        <Loading />
      ) : !searchedItems.length ? (
        <EmptyState title="لا توجد مهام" description="لم يتم العثور على مهام" />
      ) : (
        <DataTable
          data={searchedItems}
          columns={columns}
          loading={isLoading}
          pageIndex={0}
          pageSize={searchedItems.length || 10}
          pageCount={1}
          totalRecords={searchedItems.length}
          columnFilterMode="dropdown"
        disableServerSuggestions={true}
          showTableToolbar={false}
        />
      )}
    </section>
  );
}

