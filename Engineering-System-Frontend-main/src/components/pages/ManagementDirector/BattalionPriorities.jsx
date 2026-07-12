import React, { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { HiCheck, HiOutlinePlusSmall, HiOutlineArrowPath } from "react-icons/hi2";
import { FaRegStar, FaStar } from "react-icons/fa";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";

import PageTitle from "../../ui/PageTitle/PageTitle";
import Loading from "../../common/Loading/Loading";
import EmptyState from "../../common/EmptyState/EmptyState";
import Button from "../../ui/Button/Button";
import DataTable from "../../common/DataTabel/DataTable";
import {
  getBattalionProposedPriorities,
  submitBattalionProposal,
  toggleBattalionStar,
} from "../../../api/battalionDashboardAPI";
import { canAddStar } from "../../../hooks/useAuth";
import { getLastOrganizationalUnitName } from "../../../utils/organizationalUnitDisplay";

const STATUS_BADGES = {
  SENT: "bg-amber-50 text-amber-700 border border-amber-200",
  APPROVED: "bg-green-50 text-green-700 border border-green-200",
  REVIEW: "bg-blue-50 text-blue-700 border border-blue-200",
};

export default function BattalionPriorities() {
  const [search, setSearch] = useState("");
  const [selectedDocs, setSelectedDocs] = useState([]);
  const queryClient = useQueryClient();
  const { user } = useSelector((state) => state.auth);
  const userCanStar = canAddStar(user);

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ["battalion-proposed-priorities", search],
    queryFn: () => getBattalionProposedPriorities({ search, includeStarred: true }),
  });

  const proposals = useMemo(() => (Array.isArray(data) ? data : []), [data]);

  const toggleSelect = (docId) => {
    setSelectedDocs((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const toggleStarMutation = useMutation({
    mutationFn: toggleBattalionStar,
    onSuccess: () => {
      queryClient.invalidateQueries(["battalion-proposed-priorities"]);
      queryClient.invalidateQueries(["director-home-tasks"]);
      toast.success("تم تحديث التمييز بالنجمة");
    },
    onError: (error) => toast.error(error.message || "حدث خطأ"),
  });

  const submitProposalMutation = useMutation({
    mutationFn: submitBattalionProposal,
    onSuccess: () => {
      toast.success("تم إرسال المقترحات للمدير");
      setSelectedDocs([]);
      queryClient.invalidateQueries(["battalion-proposed-priorities"]);
      queryClient.invalidateQueries(["director-proposed-priorities"]);
    },
    onError: (error) => toast.error(error.message || "تعذر إرسال المقترحات"),
  });

  const sendToDirector = () => {
    if (!selectedDocs.length) {
      toast.error("فضلاً اختر على الأقل عنصرًا واحدًا");
      return;
    }
    submitProposalMutation.mutate({ docIds: selectedDocs });
  };

  const proposalsCount = proposals.length;

  const columns = [
    {
      id: "select",
      header: "اختيار",
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="w-4 h-4 text-primary-600 rounded focus:ring-primary-500"
          checked={selectedDocs.includes(row.original.docId)}
          disabled={submitProposalMutation.isPending}
          onChange={() => toggleSelect(row.original.docId)}
        />
      ),
      enableSorting: false,
      meta: {},
    },
    {
      id: "star",
      header: "نجمة",
      cell: ({ row }) => (
        <button
          onClick={() => userCanStar && toggleStarMutation.mutate(row.original.docId)}
          disabled={submitProposalMutation.isPending || !userCanStar}
          className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition ${
            userCanStar
              ? "border-amber-200 bg-white hover:bg-amber-50 cursor-pointer"
              : "border-gray-100 bg-gray-50 cursor-default"
          }`}
          title={userCanStar ? "تمييز بالنجمة" : "ليست لديك صلاحية التمييز"}
        >
          {(row.original.isStarredNotification || row.original.priorities?.length > 0 || row.original.isUrgent) ? (
            <FaStar className="text-amber-500" />
          ) : (
            <FaRegStar className="text-amber-300" />
          )}
        </button>
      ),
      enableSorting: false,
      meta: {},
    },
    {
      id: "contract",
      header: "العقد / المستند",
      cell: ({ row }) => (
        <div className="flex flex-col gap-1">
          <span className="font-semibold text-sm">{row.original.contractName}</span>
          <span className="text-xs text-gray-500">{row.original.company?.companyName || row.original.company?.name || "-"}</span>
        </div>
      ),
      meta: { filterType: "text" },
    },
    {
      id: "status",
      header: "الحالة",
      accessorFn: (row) => row.statusLabel || row.status || "غير محدد",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs">
          {getValue()}
        </span>
      ),
    },
    { id: "actionType", header: "نوع الإجراء", accessorKey: "actionType", meta: { filterType: "text" } },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    {
      id: "organizationalUnit",
      header: "الوحدة الفرعية",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
      meta: { filterType: "text" },
    },
    { id: "mainUnit", header: "التمام الرئيسي", accessorFn: (row) => row.mainUnit || row.mainCompletion || "-", meta: { filterType: "text" } },
    { id: "subUnit", header: "التمام الفرعي", accessorFn: (row) => row.subUnit || row.subCompletion || "-", meta: { filterType: "text" } },
    {
      id: "availableToPay",
      header: "المتاح للصرف",
      accessorFn: (row) => (row.availableToPay?.toLocaleString() || "-"),
      meta: { filterType: "text" },
    },
    {
      id: "notes",
      header: "ملاحظات",
      accessorFn: (row) => row.notes || "-",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="max-w-xs truncate block" title={getValue()}>
          {getValue()}
        </span>
      ),
    },
  ];

  return (
    <section className="space-y-6" dir="rtl">
      <div className="flex flex-wrap justify-between items-center gap-4">
        <PageTitle
          title="مقترحات الكتيبة للأولويات"
          subTitle="استعرض وميّز العناصر التي تقترحها الكتيبة ثم أرسلها للمدير للمراجعة"
        />
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            disabled={isFetching}
            className="flex items-center gap-2"
          >
            <HiOutlineArrowPath className={isFetching ? "animate-spin" : ""} />
            تحديث
          </Button>
          <Button
            onClick={sendToDirector}
            disabled={!selectedDocs.length || submitProposalMutation.isPending}
            className="flex items-center gap-2"
          >
            <HiOutlinePlusSmall className="text-lg" />
            إرسال للمدير ({selectedDocs.length})
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow border border-gray-100 p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2 text-sm text-gray-600">
            <span className="inline-block px-3 py-1 rounded-full bg-primary-50 text-primary-600 border border-primary-100 font-semibold">
              إجمالي العناصر: {proposalsCount}
            </span>
            <span className="inline-block px-3 py-1 rounded-full bg-amber-50 text-amber-600 border border-amber-100 font-semibold">
              محدد حاليًا: {selectedDocs.length}
            </span>
          </div>
          <div className="relative w-full lg:w-80">
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم العقد، اللجنة، الشركة أو المشروع"
              className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pe-4 ps-3 text-sm shadow-sm focus:border-primary-400 focus:ring-2 focus:ring-primary-100"
            />
          </div>
        </div>

        {isLoading ? (
          <Loading />
        ) : !proposalsCount ? (
          <EmptyState
            title="لا توجد مقترحات"
            description="ابدأ بتحديد العناصر/المهام التي ترغب الكتيبة في إرسالها كأولوية للمدير."
          />
        ) : (
          <DataTable
            data={proposals}
            columns={columns}
            loading={isLoading}
            pageIndex={0}
            pageSize={proposals.length || 10}
            pageCount={1}
            totalRecords={proposals.length}
            columnFilterMode="dropdown"
            showTableToolbar={false}
          />
        )}
      </div>

      <aside className="grid gap-4 md:grid-cols-3">
        <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4">
          <h4 className="text-amber-800 text-sm font-bold mb-2">كيف تستخدم هذه الصفحة؟</h4>
          <p className="text-xs text-amber-700 leading-5">
            الكتيبة تستطيع اختيار العناصر التي تحتاج متابعة عاجلة، تمييزها بالنجمة إن كان هناك مخاطرة عالية، ثم إرسالها للمدير للمراجعة.
          </p>
        </div>
        <div className="rounded-2xl bg-primary-50 border border-primary-200 p-4">
          <h4 className="text-primary-800 text-sm font-bold mb-2">تمييز النجمة</h4>
          <p className="text-xs text-primary-700 leading-5">
            العناصر المميزة بالنجمة تظهر مباشرة في لوحة المدير ضمن قسم «المواقف والمهام العاجلة» حتى قبل الموافقة النهائية.
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4">
          <h4 className="text-emerald-800 text-sm font-bold mb-2">الإرسال للمدير</h4>
          <p className="text-xs text-emerald-700 leading-5">
            بمجرد الإرسال، تظهر العناصر ضمن تبويب «مقترح الأولويات» في لوحة المدير ليقرر اعتمادها أو استبعادها.
          </p>
        </div>
      </aside>
    </section>
  );
}
