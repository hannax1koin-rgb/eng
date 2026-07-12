import React, { useState, useMemo, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { FaStar, FaCheck, FaTrash, FaEye, FaEyeSlash, FaChartBar, FaUndo } from "react-icons/fa";
import Loading from "../../../common/Loading/Loading";
import EmptyState from "../../../common/EmptyState/EmptyState";
import DataTable from "../../../common/DataTabel/DataTable";
import Button from "../../../ui/Button/Button";
import {
  getProposedPriorities,
  getPriorities,
  getPrioritiesStats,
  resetPrioritiesStats,
  clearPaidPriorities,
  clearPaidItem,
  toggleExclude,
  savePriorities,
} from "../../../../api/directorDashboardAPI";
import { PRIORITY_COLORS, getVisiblePriorityLevels } from "../../../../constants/priorityConstants";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { getLastOrganizationalUnitName } from "../../../../utils/organizationalUnitDisplay";

export default function Priorities() {
  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const [activeView, setActiveView] = useState("approved"); // "proposed" | "approved"
  const [showPaidFilter, setShowPaidFilter] = useState("hide"); // "hide" | "show" | "all"
  const [showStats, setShowStats] = useState(false);

  const visibleLevels = useMemo(() => getVisiblePriorityLevels(user), [user]);

  // ─── Proposed Priorities ────────────────────────────────────────────
  const { data: proposedData, isLoading: proposedLoading } = useQuery({
    queryKey: ["proposed-priorities"],
    queryFn: () => getProposedPriorities(),
    refetchInterval: 60000,
  });

  // ─── Approved Priorities ────────────────────────────────────────────
  const queryParams = useMemo(() => {
    if (showPaidFilter === "hide") return { hidePaid: "true" };
    if (showPaidFilter === "show") return { showPaid: "true" };
    return {};
  }, [showPaidFilter]);

  const { data: approvedData, isLoading: approvedLoading } = useQuery({
    queryKey: ["priorities", queryParams],
    queryFn: () => getPriorities(queryParams),
    refetchInterval: 60000,
  });

  // ─── Stats ──────────────────────────────────────────────────────────
  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["priorities-stats"],
    queryFn: getPrioritiesStats,
    enabled: showStats,
    refetchInterval: 30000,
  });

  const proposedItems = useMemo(() => Array.isArray(proposedData) ? proposedData : [], [proposedData]);
  const approvedItems = useMemo(() => Array.isArray(approvedData) ? approvedData : [], [approvedData]);

  // ─── Mutations ─────────────────────────────────────────────────────
  const excludeMutation = useMutation({
    mutationFn: (docId) => toggleExclude(docId),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["proposed-priorities"] }); toast.success("تم تحديث الاستبعاد"); },
    onError: () => toast.error("حدث خطأ"),
  });

  const saveMutation = useMutation({
    mutationFn: (docIds) => savePriorities(docIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["proposed-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      queryClient.invalidateQueries({ queryKey: ["priorities-stats"] });
      toast.success("تم حفظ الأولويات");
    },
    onError: () => toast.error("حدث خطأ"),
  });

  const clearPaidMutation = useMutation({
    mutationFn: clearPaidPriorities,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      queryClient.invalidateQueries({ queryKey: ["priorities-stats"] });
      toast.success("تم مسح العناصر المنصرفة");
    },
    onError: () => toast.error("حدث خطأ"),
  });

  const resetStatsMutation = useMutation({
    mutationFn: resetPrioritiesStats,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["priorities-stats"] });
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      toast.success("تم إعادة تعيين الإحصائيات");
    },
    onError: () => toast.error("حدث خطأ"),
  });

  const clearItemMutation = useMutation({
    mutationFn: (taskId) => clearPaidItem(taskId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["priorities"] });
      queryClient.invalidateQueries({ queryKey: ["priorities-stats"] });
      toast.success("تم مسح العنصر");
    },
  });

  // ─── Get priority level for star display ──────────────────────────
  const getPriorityLevel = useCallback((row) => {
    const priorities = row.priorities || [];
    const levels = priorities.map((p) => p.level);
    // Return the highest level (first matching in visible levels)
    for (const lvl of visibleLevels) {
      if (levels.includes(lvl)) return lvl;
    }
    return null;
  }, [visibleLevels]);

  // ─── Proposed Table Columns ────────────────────────────────────────
  const proposedColumns = useMemo(() => [
    {
      id: "exclude",
      header: "استبعاد",
      cell: ({ row }) => {
        const docId = row.original.docId;
        const isExcluded = row.original.excluded;
        return (
          <button
            onClick={() => docId && excludeMutation.mutate(docId)}
            className={`p-1.5 rounded-lg transition ${isExcluded ? "bg-red-100 text-red-600" : "bg-gray-50 text-gray-400 hover:bg-gray-100"}`}
            title={isExcluded ? "إلغاء الاستبعاد" : "استبعاد"}
          >
            <FaCheck className="size-3.5" />
          </button>
        );
      },
      enableSorting: false,
      meta: {},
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
      cell: ({ getValue }) => <span className="font-semibold text-sm truncate block max-w-[200px]">{getValue()}</span>,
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
      id: "totalCompanyPayments6Months",
      header: "اجمالي صرف الشركة اخر 6 شهور",
      accessorFn: (row) => (row.totalCompanyPayments6Months || 0).toLocaleString(),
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
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي المستخلص بدون خامات",
      accessorFn: (row) => (row.netExtractWithoutMaterials || 0).toLocaleString(),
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
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-[150px] truncate block" title={getValue()}>{getValue()}</span>
      ),
    },
  ], [excludeMutation]);

  // ─── Approved Table Columns ────────────────────────────────────────
  const approvedColumns = useMemo(() => [
    {
      id: "star",
      header: "",
      cell: ({ row }) => {
        const level = getPriorityLevel(row.original);
        if (!level) return <FaStar className="text-gray-300 size-4" />;
        const colors = PRIORITY_COLORS[level];
        
        // Render multiple stars based on level
        let numStars = 1;
        if (level === 'BRANCH_HEAD') numStars = 4;
        else if (level === 'DEPARTMENT_MANAGER' || level === 'ADMINISTRATION') numStars = 3;
        else if (level === 'BRIGADE' || level === 'SUB_UNIT' || level === 'OFFICE_MANAGER') numStars = 2;
        
        return (
          <div className="flex items-center gap-0.5" title={colors?.label || ""}>
            {[...Array(numStars)].map((_, i) => (
              <FaStar key={i} className={`size-4 ${colors?.star || "text-gray-300"}`} />
            ))}
          </div>
        );
      },
      enableSorting: false,
      meta: {},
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
      cell: ({ getValue }) => <span className="font-semibold text-sm truncate block max-w-[200px]">{getValue()}</span>,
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
      id: "totalCompanyPayments6Months",
      header: "اجمالي صرف الشركة اخر 6 شهور",
      accessorFn: (row) => (row.totalCompanyPayments6Months || 0).toLocaleString(),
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
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي المستخلص بدون خامات",
      accessorFn: (row) => (row.netExtractWithoutMaterials || 0).toLocaleString(),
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
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-[150px] truncate block" title={getValue()}>{getValue()}</span>
      ),
    },
    {
      id: "actions",
      header: "إجراءات",
      cell: ({ row }) => (
        <button
          onClick={() => row.original._id && clearItemMutation.mutate(row.original._id)}
          className="text-red-400 hover:text-red-600 p-1 rounded-lg hover:bg-red-50 transition"
          title="مسح من المنصرف"
        >
          <FaTrash className="size-3.5" />
        </button>
      ),
      enableSorting: false,
    },
  ], [clearItemMutation, getPriorityLevel]);

  // ─── Render ────────────────────────────────────────────────────────
  return (
    <section className="p-4 space-y-4" dir="rtl">
      {/* ─── View Switcher ─── */}
      <div className="flex items-center gap-4 flex-wrap">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <FaStar className="text-amber-500" />
          الأولويات
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveView("proposed")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
              activeView === "proposed" ? "bg-primary-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            مقترح الأولويات
          </button>
          <button
            onClick={() => setActiveView("approved")}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition ${
              activeView === "approved" ? "bg-primary-500 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            الأولويات المعتمدة
          </button>
        </div>
      </div>

      {/* ─── Action Buttons (Approved View) ─── */}
      {activeView === "approved" && (
        <div className="flex items-center gap-2 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => clearPaidMutation.mutate()}
            className="flex items-center gap-2 text-red-600 border-red-200 hover:bg-red-50"
            disabled={clearPaidMutation.isPending}
          >
            <FaTrash className="size-3.5" /> مسح المنصرف
          </Button>
          <Button
            variant={showPaidFilter === "all" ? "primary" : "outline"}
            size="sm"
            onClick={() => setShowPaidFilter(showPaidFilter === "all" ? "hide" : "all")}
            className="flex items-center gap-2"
          >
            <FaEye className="size-3.5" /> عرض الكل
          </Button>
          <Button
            variant={showPaidFilter === "hide" ? "primary" : "outline"}
            size="sm"
            onClick={() => setShowPaidFilter("hide")}
            className="flex items-center gap-2"
          >
            <FaEyeSlash className="size-3.5" /> إخفاء المنصرف
          </Button>
          <div className="flex-1" />
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowStats(!showStats)}
            className="flex items-center gap-2"
          >
            <FaChartBar className="size-3.5" /> {showStats ? "إخفاء الإحصاءات" : "الإحصاءات"}
          </Button>
          {showStats && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => resetStatsMutation.mutate()}
              className="flex items-center gap-2 text-amber-600 border-amber-200 hover:bg-amber-50"
              disabled={resetStatsMutation.isPending}
            >
              <FaUndo className="size-3.5" /> إعادة تعيين
            </Button>
          )}
        </div>
      )}

      {/* ─── Save Button (Proposed View) ─── */}
      {activeView === "proposed" && proposedItems.length > 0 && (
        <Button
          variant="primary"
          size="sm"
          onClick={() => saveMutation.mutate(proposedItems.map(i => i.docId))}
          disabled={saveMutation.isPending}
          className="flex items-center gap-2"
        >
          <FaStar className="size-3.5" /> حفظ كأولويات
        </Button>
      )}

      {/* ─── Stats Section ─── */}
      {showStats && activeView === "approved" && (
        <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-4">
          {statsLoading ? (
            <Loading />
          ) : stats ? (
            <div className="grid grid-cols-3 gap-4">
              <div className="bg-white rounded-lg border border-amber-100 p-3 text-center">
                <p className="text-xs text-gray-500 mb-1">عدد استمارات المنصرف</p>
                <p className="text-2xl font-extrabold text-amber-600">
                  {stats.paidCount}<span className="text-sm text-gray-400 mx-1">/</span>{stats.totalCount}
                </p>
              </div>
              <div className="bg-white rounded-lg border border-amber-100 p-3 text-center">
                <p className="text-xs text-gray-500 mb-1">قيمة الأولويات</p>
                <p className="text-2xl font-extrabold text-green-600">
                  {(stats.totalValue || 0).toLocaleString()}
                </p>
              </div>
              <div className="bg-white rounded-lg border border-amber-100 p-3 text-center">
                <p className="text-xs text-gray-500 mb-1">قيمة المنصرف من الأولويات</p>
                <p className="text-2xl font-extrabold text-blue-600">
                  {(stats.paidValue || 0).toLocaleString()}
                </p>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* ─── Proposed Table ─── */}
      {activeView === "proposed" && (
        <div>
          <h3 className="text-lg font-bold mb-3 text-gray-700">مقترح الأولويات</h3>
          {proposedLoading ? (
            <Loading />
          ) : !proposedItems.length ? (
            <EmptyState title="لا توجد مقترحات" description="لم يتم العثور على عناصر للمقترح" />
          ) : (
            <DataTable
              data={proposedItems}
              columns={proposedColumns}
              loading={proposedLoading}
              pageIndex={0}
              pageSize={proposedItems.length || 10}
              pageCount={1}
              totalRecords={proposedItems.length}
              columnFilterMode="dropdown"
        disableServerSuggestions={true}
              showTableToolbar={false}
            />
          )}
        </div>
      )}

      {/* ─── Approved Table ─── */}
      {activeView === "approved" && (
        <div>
          <h3 className="text-lg font-bold mb-3 text-gray-700">الأولويات المعتمدة</h3>
          {approvedLoading ? (
            <Loading />
          ) : !approvedItems.length ? (
            <EmptyState title="لا توجد أولويات معتمدة" description="لم يتم اعتماد أي أولويات بعد" />
          ) : (
            <DataTable
              data={approvedItems}
              columns={approvedColumns}
              loading={approvedLoading}
              pageIndex={0}
              pageSize={approvedItems.length || 10}
              pageCount={1}
              totalRecords={approvedItems.length}
              columnFilterMode="dropdown"
        disableServerSuggestions={true}
              showTableToolbar={false}
            />
          )}
        </div>
      )}
    </section>
  );
}

