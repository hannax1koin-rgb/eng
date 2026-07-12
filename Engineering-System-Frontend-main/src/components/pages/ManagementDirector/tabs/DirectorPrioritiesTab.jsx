import React, { useState } from "react";
import { FaStar, FaRegStar, FaFileExcel } from "react-icons/fa";
import { BsEye } from "react-icons/bs";
import { HiOutlineTrash, HiCheck, HiEye, HiEyeSlash } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { translateError } from "../../../../utils/errorTranslator";
import Loading from "../../../common/Loading/Loading";
import DataTable from "../../../common/DataTabel/DataTable";
import { canAddStar } from "../../../../hooks/useAuth";
import { exportToExcel } from "../../../../utils/excelExport";
import { getLastOrganizationalUnitName } from "../../../../utils/organizationalUnitDisplay";
import {
  getProposedPriorities,
  getPriorities,
  getPrioritiesStats,
  savePriorities,
  removePriority,
  clearPaidPriorities,
  clearPaidItem,
  togglePriority,
  toggleExclude,
  resetPrioritiesStats,
  getEstifaTasks
} from "../../../../api/directorDashboardAPI";
export default function DirectorPrioritiesTab({ searchTerm }) {
  const navigate = useNavigate();
  const { data: estifaData = [], isLoading: isLoadingEstifa } = useQuery({
    queryKey: ["director-estifa"],
    queryFn: () => getEstifaTasks(),
  });

  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const [hideExcluded, setHideExcluded] = useState(true);
  const [hidePaid, setHidePaid] = useState(true);

  const { data: proposedData, isLoading: isLoadingProposed } = useQuery({
    queryKey: ["director-proposed-priorities", hideExcluded],
    queryFn: () => getProposedPriorities({ showExcluded: hideExcluded ? "false" : "true" }),
  });

  const { data: prioritiesData, isLoading: isLoadingPriorities } = useQuery({
    queryKey: ["director-priorities", hidePaid],
    queryFn: () => getPriorities({ hidePaid: hidePaid ? "true" : "false" }),
  });

  const { data: statsData, isLoading: isLoadingStats } = useQuery({
    queryKey: ["director-priorities-stats"],
    queryFn: getPrioritiesStats,
  });

  const proposedPriorities = Array.isArray(proposedData) ? proposedData : [];
  const priorities = Array.isArray(prioritiesData) ? prioritiesData : [];

  const filterData = (data) => {
    if (!searchTerm) return data;
    const s = searchTerm.toLowerCase();
    return data.filter(
      (row) =>
        (row.contractName || "").toLowerCase().includes(s) ||
        (row.company?.companyName || row.company?.name || "").toLowerCase().includes(s) ||
        (row.project?.name || "").toLowerCase().includes(s) ||
        (row.committeeNum || "").toLowerCase().includes(s)
    );
  };

  const filteredProposed = filterData(proposedPriorities).filter(
    (row) => !hideExcluded || !row.excluded
  );
  const sortedPriorities = filterData(priorities);

  const togglePriorityMutation = useMutation({
    mutationFn: togglePriority,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["director-proposed-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["director-priorities"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ في تحديث الأولوية"),
  });

  const toggleExcludeMutation = useMutation({
    mutationFn: toggleExclude,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["director-proposed-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["proposed-priorities"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء تحديث الاستبعاد"),
  });

  const savePrioritiesMutation = useMutation({
    mutationFn: savePriorities,
    onSuccess: () => {
      toast.success("تم نقل العناصر بنجاح لجدول الأولويات المعتمدة.");
      queryClient.invalidateQueries({ queryKey: ["director-proposed-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["director-priorities"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء حفظ الأولويات"),
  });

  const removePriorityMutation = useMutation({
    mutationFn: removePriority,
    onSuccess: () => {
      toast.success("تم الحذف من الأولويات");
      queryClient.invalidateQueries({ queryKey: ["director-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["director-proposed-priorities"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء حذف الأولوية"),
  });

  const clearPaidMutation = useMutation({
    mutationFn: clearPaidPriorities,
    onSuccess: () => {
      toast.success("تم مسح العناصر المنصرفة");
      queryClient.invalidateQueries({ queryKey: ["director-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["director-priorities-stats"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ أثناء مسح العناصر المنصرفة"),
  });

  const clearPaidItemMutation = useMutation({
    mutationFn: clearPaidItem,
    onSuccess: () => {
      toast.success("تم مسح العنصر نهائياً");
      queryClient.invalidateQueries({ queryKey: ["director-priorities"] });
      queryClient.invalidateQueries({ queryKey: ["director-priorities-stats"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ"),
  });

  const resetStatsMutation = useMutation({
    mutationFn: resetPrioritiesStats,
    onSuccess: () => {
      toast.success("تم إعادة تعيين الإحصائيات");
      queryClient.invalidateQueries({ queryKey: ["director-priorities-stats"] });
    },
    onError: (error) => toast.error(translateError(error) || "حدث خطأ"),
  });

  if (isLoadingProposed || isLoadingPriorities || isLoadingStats) return <Loading />;

  const getDocViewUrl = (row) => {
    const docType = row.docType;
    const docId = row.docId;
    if (docType === "BillOfQuantitie" || docType === "BillOfQuantities") return `/bill-of-quantitie/${docId}`;
    if (docType === "Contract") return `/contracts/read/${docId}`;
    if (docType === "ExtractAdvance") return `/extract-advances/${docId}`;
    if (docType === "Procurement") return `/procurements/read/${docId}`;
    if (docType === "Subprocurement") return `/subprocurements/read/${docId}`;
    return null;
  };

  const handleSaveProposedToPriorities = () => {
    const toKeepIds = proposedPriorities
      .filter((row) => !row.excluded)
      .map((row) => row.docId);

    if (toKeepIds.length === 0) {
      toast.error("لا يوجد عناصر لنقلها.");
      return;
    }
    savePrioritiesMutation.mutate(toKeepIds);
  };

  const handleDeleteFromPriorities = (taskId) => {
    if (window.confirm("هل أنت متأكد من حذف هذا العنصر من الأولويات؟")) {
      removePriorityMutation.mutate(taskId);
    }
  };

  const handleClearPaidItem = (taskId) => {
    if (window.confirm("هل أنت متأكد من مسح هذا العنصر المنصرف نهائياً؟")) {
      clearPaidItemMutation.mutate(taskId);
    }
  };

  const handleDeletePaidItems = () => {
    if (window.confirm("هل أنت متأكد من مسح جميع العناصر التي تم صرفها نهائياً؟")) {
      clearPaidMutation.mutate();
    }
  };

  const proposedColumns = [
    {
      id: "exclude",
      header: "استبعاد",
      cell: ({ row }) => (
        <input
          type="checkbox"
          checked={!!row.original.excluded}
          onChange={() => toggleExcludeMutation.mutate(row.original.docId)}
          disabled={toggleExcludeMutation.isPending}
          className="w-4 h-4 text-red-600 rounded focus:ring-red-500 cursor-pointer"
          title="حدد لاستبعاده من الأولويات"
        />
      ),
      enableSorting: false,
      meta: {},
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد", accessorKey: "contractName", meta: { filterType: "text" } },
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
      header: "اجمالى صرف الشركة اخر 6 شهور",
      accessorFn: (row) => (row.totalCompanyPayments6Months || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-blue-800 font-bold">{getValue()}</span>,
    },
    {
      id: "organizationalUnit",
      header: "الوحدة الفرعية",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
      meta: { filterType: "text" },
    },
    { id: "mainUnit", header: "التمام الرئيسي", accessorFn: (row) => row.mainUnit || row.mainCompletion || "-", meta: { filterType: "text" } },
    { id: "subUnit", header: "التمام الفرعي", accessorFn: (row) => row.subUnit || row.subCompletion || "-", meta: { filterType: "text" } },
    {
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-blue-50 text-blue-700 rounded-lg px-2 py-0.5 text-xs font-bold inline-block">
          {getValue()}
        </span>
      ),
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي المستخلصات بدون خامات او قيمه امر التوريد اللي هيتصرف",
      accessorFn: (row) => (row.netExtractWithoutMaterials || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "mainCompletion",
      header: "اكتمال رئيسي",
      accessorFn: (row) => row.mainCompletion || row.mainUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => {
        const v = getValue();
        if (v === "تم") return <span className="text-green-600 font-bold">تم</span>;
        if (v === "لم يتم") return <span className="text-red-500">لم يتم</span>;
        return <span className="font-semibold text-sm">{v || "-"}</span>;
      },
    },
    {
      id: "subCompletion",
      header: "اكتمال فرعي",
      accessorFn: (row) => row.subCompletion || row.subUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => {
        const v = getValue();
        if (v === "تم") return <span className="text-green-600 font-bold">تم</span>;
        if (v === "لم يتم") return <span className="text-red-500">لم يتم</span>;
        return <span className="font-semibold text-sm">{v || "-"}</span>;
      },
    },
    {
      id: "notes",
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-xs truncate block" title={getValue()}>
          {getValue()}
        </span>
      ),
    },
  ];

  const userCanStar = canAddStar(user);

  const approvedColumns = [
    {
      id: "priority",
      header: "الأولوية",
      cell: ({ row }) => {
        const priorities = row.original.priorities || [];
        const levels = priorities.map(p => p.level);
        
        const levelStyle = {
          BATTALION: { className: "text-green-600", title: "أولوية كتيبة" },
          BRIGADE: { className: "text-blue-600", title: "أولوية لواء" },
          DEPARTMENT_MANAGER: { className: "text-amber-500", title: "أولوية إدارة" },
        };
        const activeLevels = ["BATTALION", "BRIGADE", "DEPARTMENT_MANAGER"].filter((level) => levels.includes(level));

        let content = <FaRegStar className="text-gray-300 size-4" />;
        if (activeLevels.length) {
            content = (
              <div className="flex gap-0.5" title={activeLevels.map((level) => levelStyle[level]?.title).join(" / ")}>
                {activeLevels.map((level) => (
                  <FaStar key={level} className={`size-4 ${levelStyle[level]?.className || "text-gray-300"}`} />
                ))}
              </div>
            );
        } else if (row.original.isUrgent) {
            content = <FaStar className="text-amber-500 size-4" title="عاجل" />;
        }

        return (
          <button
            onClick={() => userCanStar && togglePriorityMutation.mutate(row.original.docId)}
            disabled={!userCanStar}
            className={`inline-flex items-center justify-center min-w-[2rem] px-1 h-8 rounded-full border shadow-sm transition ${
              userCanStar
                ? "border-gray-200 bg-white hover:bg-gray-50 cursor-pointer"
                : "border-gray-100 bg-gray-50 cursor-default"
            }`}
            title={userCanStar ? "تغيير الأولوية" : "ليست لديك صلاحية تغيير الأولوية"}
          >
            {content}
          </button>
        );
      },
      enableSorting: false,
      meta: {},
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "اسم العقد", accessorKey: "contractName", meta: { filterType: "text" } },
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
      header: "اجمالى صرف الشركة اخر 6 شهور",
      accessorFn: (row) => (row.totalCompanyPayments6Months || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-blue-800 font-bold">{getValue()}</span>,
    },
    {
      id: "organizationalUnit",
      header: "الوحدة الفرعية",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
      meta: { filterType: "text" },
    },
    { id: "mainUnit", header: "التمام الرئيسي", accessorFn: (row) => row.mainUnit || row.mainCompletion || "-", meta: { filterType: "text" } },
    { id: "subUnit", header: "التمام الفرعي", accessorFn: (row) => row.subUnit || row.subCompletion || "-", meta: { filterType: "text" } },
    {
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="bg-blue-50 text-blue-700 rounded-lg px-2 py-0.5 text-xs font-bold inline-block">
          {getValue()}
        </span>
      ),
    },
    {
      id: "netExtractWithoutMaterials",
      header: "صافي المستخلصات بدون خامات او قيمه امر التوريد اللي هيتصرف",
      accessorFn: (row) => (row.netExtractWithoutMaterials || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "mainCompletion",
      header: "اكتمال رئيسي",
      accessorFn: (row) => row.mainCompletion || row.mainUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => {
        const v = getValue();
        if (v === "تم") return <span className="text-green-600 font-bold">تم</span>;
        if (v === "لم يتم") return <span className="text-red-500">لم يتم</span>;
        return <span className="font-semibold text-sm">{v || "-"}</span>;
      },
    },
    {
      id: "subCompletion",
      header: "اكتمال فرعي",
      accessorFn: (row) => row.subCompletion || row.subUnit || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => {
        const v = getValue();
        if (v === "تم") return <span className="text-green-600 font-bold">تم</span>;
        if (v === "لم يتم") return <span className="text-red-500">لم يتم</span>;
        return <span className="font-semibold text-sm">{v || "-"}</span>;
      },
    },
    {
      id: "notes",
      header: "الملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-xs truncate block" title={getValue()}>
          {getValue()}
        </span>
      ),
    },
    {
      id: "actions",
      header: "الإجراءات",
      cell: ({ row }) => {
        const url = getDocViewUrl(row.original);
        return (
          <div className="flex items-center gap-1">
            {url && (
              <button
                onClick={() => navigate(url)}
                className="p-1.5 rounded-md hover:bg-blue-50 text-blue-600 transition-colors"
                title="عرض"
              >
                <BsEye className="size-4" />
              </button>
            )}
            {row.original.isPaid ? (
              <button
                onClick={() => handleClearPaidItem(row.original._id)}
                className="p-1.5 rounded-md hover:bg-red-50 text-gray-400 hover:text-red-600 transition-colors"
                title="مسح نهائي"
              >
                <HiOutlineTrash className="size-4" />
              </button>
            ) : (
              <button
                onClick={() => handleDeleteFromPriorities(row.original._id)}
                className="p-1.5 rounded-md hover:bg-red-50 text-red-500 hover:text-red-700 transition-colors"
                title="حذف من الأولويات"
              >
                <HiOutlineTrash className="size-4" />
              </button>
            )}
          </div>
        );
      },
      enableSorting: false,
      meta: {},
    },
  ];

  const estifaColumns = [
    {
      id: "priorityType",
      header: "النوع",
      accessorFn: (row) => row.priorityType || row.actionType || row.docType || "-",
      meta: { filterType: "text" },
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    { id: "contractName", header: "الاسم", accessorKey: "contractName", meta: { filterType: "text" } },
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "value",
      header: "القيمة",
      accessorFn: (row) => (row.netExtractWithoutMaterials || row.contractValue || row.consultantValue || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-red-600 font-bold">{getValue()}</span>,
    },
    {
      id: "paymentNumber",
      header: "رقم الدفعة",
      accessorFn: (row) => row.paymentNumber || "-",
      meta: { filterType: "text" },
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
        <span className="max-w-xs truncate block" title={getValue()}>
          {getValue()}
        </span>
      ),
    },
  ];

  const stats = statsData || { totalCount: 0, paidCount: 0, totalValue: 0, paidValue: 0 };

  return (
    <div className="flex flex-col gap-6">
      {/* Proposed Priorities */}
      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        <div className="p-4 bg-primary-50 border-b border-primary-100 flex justify-between items-center">
          <h3 className="font-bold text-primary-700">مقترح الأولويات</h3>
          <div className="flex items-center gap-3">
            <button
              onClick={() => exportToExcel(filteredProposed, proposedColumns, "مقترح_الاولويات")}
              className="bg-primary-100 hover:bg-primary-200 text-primary-700 px-3 py-1.5 rounded text-sm font-bold flex items-center gap-1 transition"
              title="تصدير إكسل"
            >
              <FaFileExcel className="size-4" /> تصدير إكسل
            </button>
            <label className="flex items-center gap-2 text-sm text-primary-600 cursor-pointer">
              <input
                type="checkbox"
                checked={hideExcluded}
                onChange={() => setHideExcluded(!hideExcluded)}
                className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
              />
              إخفاء المستبعد
            </label>
            <button
            onClick={handleSaveProposedToPriorities}
            disabled={savePrioritiesMutation.isPending}
            className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded shadow transition-colors text-sm font-bold flex items-center gap-2"
          >
            <HiCheck className="size-5" /> حفظ في الأولويات
          </button>
        </div>
      </div>
        <DataTable
          data={filteredProposed}
          columns={proposedColumns}
          loading={isLoadingProposed}
          pageIndex={0}
          pageSize={filteredProposed.length || 10}
          pageCount={1}
          totalRecords={filteredProposed.length}
          columnFilterMode="dropdown"
        />
      </div>

      {/* Approved Priorities */}
      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        <div className="p-4 bg-green-50 border-b border-green-100 flex flex-wrap justify-between items-center gap-2">
          <h3 className="font-bold text-green-700">الأولويات المعتمدة</h3>
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => exportToExcel(sortedPriorities, approvedColumns, "الاولويات_المعتمدة")}
              className="bg-green-100 hover:bg-green-200 text-green-700 px-3 py-1.5 rounded text-sm font-bold flex items-center gap-1 transition"
              title="تصدير إكسل"
            >
              <FaFileExcel className="size-4" /> تصدير إكسل
            </button>
            <button
              onClick={() => setHidePaid(!hidePaid)}
              className="bg-white border border-green-300 hover:bg-green-100 text-green-700 px-3 py-1.5 rounded shadow-sm transition-colors text-sm font-bold flex items-center gap-1"
            >
              {hidePaid ? <HiEye className="size-4" /> : <HiEyeSlash className="size-4" />}
              {hidePaid ? "عرض الكل" : "اخفاء المنصرف"}
            </button>
            <button
              onClick={handleDeletePaidItems}
              disabled={clearPaidMutation.isPending}
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-1.5 rounded shadow transition-colors text-sm font-bold flex items-center gap-2"
            >
              <HiOutlineTrash className="size-4" /> مسح المنصرف
            </button>
          </div>
        </div>
        <DataTable
          data={sortedPriorities}
          columns={approvedColumns}
          loading={isLoadingPriorities}
          pageIndex={0}
          pageSize={sortedPriorities.length || 10}
          pageCount={1}
          totalRecords={sortedPriorities.length}
          columnFilterMode="dropdown"
        />
      </div>

      {/* Estifa Table */}
      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        <div className="p-4 bg-orange-50 border-b border-orange-100 flex justify-between items-center">
          <h3 className="font-bold text-orange-700">الاستيفاء</h3>
          <button
            onClick={() => exportToExcel(estifaData, estifaColumns, "الاستيفاء")}
            className="bg-orange-100 hover:bg-orange-200 text-orange-700 px-3 py-1.5 rounded text-sm font-bold flex items-center gap-1 transition"
            title="تصدير إكسل"
          >
            <FaFileExcel className="size-4" /> تصدير إكسل
          </button>
        </div>
        <DataTable
          data={estifaData}
          columns={estifaColumns}
          loading={isLoadingEstifa}
          pageIndex={0}
          pageSize={estifaData.length || 10}
          pageCount={1}
          totalRecords={estifaData.length}
          columnFilterMode="dropdown"
        />
      </div>

      {/* Statistics Row */}
      <div className="bg-white rounded-xl shadow border border-base-200 overflow-hidden">
        <div className="p-4 bg-amber-50 border-b border-amber-100 flex flex-wrap justify-between items-center gap-3">
          <h3 className="font-bold text-amber-700">إحصائيات</h3>
          <button
            onClick={() => resetStatsMutation.mutate()}
            disabled={resetStatsMutation.isPending}
            className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-1.5 rounded shadow transition-colors text-sm font-bold"
          >
            إعادة تعيين
          </button>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
            <p className="text-sm text-blue-600 font-bold mb-1">عدد الاستمارات المنصرفة</p>
            <p className="text-2xl font-bold text-blue-800">
              {stats.paidCount}/{stats.totalCount}
            </p>
          </div>
          <div className="bg-green-50 rounded-lg p-4 border border-green-200">
            <p className="text-sm text-green-600 font-bold mb-1">قيمة الأولويات</p>
            <p className="text-2xl font-bold text-green-800">
              {stats.totalValue.toLocaleString()}
            </p>
          </div>
          <div className="bg-red-50 rounded-lg p-4 border border-red-200">
            <p className="text-sm text-red-600 font-bold mb-1">قيمة المنصرف من الأولويات</p>
            <p className="text-2xl font-bold text-red-800">
              {stats.paidValue.toLocaleString()}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

