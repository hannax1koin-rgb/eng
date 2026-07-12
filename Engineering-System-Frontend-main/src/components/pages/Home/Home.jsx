import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { ThreeDot } from "react-loading-indicators";
import { FaFileExcel, FaRegStar, FaSearch, FaStar, FaTimes } from "react-icons/fa";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { exportToExcel } from "../../../utils/excelExport";
import { ExportProvider, useExport } from "./ExportContext";
import { canAddStar, useAuth } from "../../../hooks/useAuth";
import { shouldUseUiPermissionProfile } from "../../../utils/uiPermission.utils";
import toast from "react-hot-toast";
import {
  getAllDocuments,
  getPaymentStatement,
  submitBattalionProposal,
  toggleUrgentStar,
} from "../../../api/directorDashboardAPI";
import Loading from "../../common/Loading/Loading";
import EmptyState from "../../common/EmptyState/EmptyState";
import DataTable from "../../common/DataTabel/DataTable";
import StarButton from "../../common/StarButton/StarButton";
import { PRIORITY_COLORS, getVisiblePriorityLevels } from "../../../constants/priorityConstants";
import { normalizePaymentStatementRow } from "../../../utils/paymentStatementFields";
import { getLastOrganizationalUnitName } from "../../../utils/organizationalUnitDisplay";

const tabs = [
  { label: "موقف المشاريع", permissionTabId: "موقف-المشاريع", value: "projects_status", component: lazy(() => import("./tabs/ProjectsStatus")) },
  { label: "موقف الشركات", permissionTabId: "موقف-الشركات", value: "companies_status", component: lazy(() => import("./tabs/CompaniesStatus")) },
  { label: "الموقف المالي", permissionTabId: "الموقف-المالي", value: "financial_status", component: lazy(() => import("./tabs/FinancialStatus")) },
  { label: "التعاقدات والصرف", permissionTabId: "التعاقدات-والصرف", value: "ContractsAndDisbursement", component: lazy(() => import("./tabs/ContractsAndDisbursement")) },
  { label: "المنصرف", permissionTabId: "المنصرف", value: "disbursement", component: lazy(() => import("./tabs/Disbursement")) },
  { label: "استمارات الصرف", permissionTabId: "استمارات-الصرف", value: "disbursement_forms", component: lazy(() => import("./tabs/DisbursementForms")) },
  { label: "موقف الخامات شركات", permissionTabId: "موقف-الخامات-شركات", value: "materials_companies", component: lazy(() => import("./tabs/MaterialsCompanies")) },
  { label: "موقف الخامات مشاريع", permissionTabId: "موقف-الخامات-مشاريع", value: "materials_projects", component: lazy(() => import("./tabs/MaterialsProjects")) },
  { label: "متابعة الافرع والاقسام", permissionTabId: "متابعة-الافرع-والاقسام", value: "branches_departments", component: lazy(() => import("./tabs/BranchesDepartments")) },
  { label: "معدلات الأداء", permissionTabId: "معدلات-الأداء", value: "performance_rates", component: lazy(() => import("../PerformanceRates/PerformanceRatesPage")) },
  { label: "الأولويات", permissionTabId: "الأولويات", value: "priorities", component: lazy(() => import("./tabs/Priorities")) },
];

const SEARCH_FIELD_LABELS = {
  actionType: "النوع",
  committeeNum: "رقم اللجنة",
  committeeNumber: "رقم اللجنة",
  contractName: "اسم العقد",
  name: "الاسم",
  company: "الشركة",
  "company.companyName": "الشركة",
  "company.name": "الشركة",
  project: "المشروع",
  "project.name": "المشروع",
  organizationalUnit: "الوحدة",
  "organizationalUnit.name": "الوحدة",
  mainUnit: "التمام الرئيسي",
  subUnit: "التمام الفرعي",
  contractValue: "قيمة التعاقد",
  consultantValue: "قيمة المراجعة",
  actualPaid: "المنصرف",
  paidExcludingMaterials: "المنصرف بدون خامات",
  netExtractWithoutMaterials: "صافي المستخلص",
  availableToPay: "المتاح للصرف",
  paymentNumber: "رقم الدفعة",
  mainCompletion: "اكتمال رئيسي",
  subCompletion: "اكتمال فرعي",
  notes: "الملاحظات",
  docType: "نوع المستند",
};

const toEnglishDigits = (value) =>
  String(value ?? "")
    .replace(/[٠-٩]/g, (digit) => "٠١٢٣٤٥٦٧٨٩".indexOf(digit))
    .replace(/[۰-۹]/g, (digit) => "۰۱۲۳۴۵۶۷۸۹".indexOf(digit));

const normalizeDashboardSearchText = (value) =>
  toEnglishDigits(value)
    .normalize("NFKD")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .toLowerCase()
    .trim();

const resolveSearchFieldLabel = (path) => {
  const cleanedPath = path.map(String).filter((part) => !/^\d+$/.test(part));
  const fullPath = cleanedPath.join(".");
  const lastPart = cleanedPath[cleanedPath.length - 1];
  return SEARCH_FIELD_LABELS[fullPath] || SEARCH_FIELD_LABELS[lastPart] || lastPart || "قيمة";
};

const collectMatchedFields = (value, normalizedNeedle, path = [], matches = new Set(), seen = new WeakSet()) => {
  if (value === null || value === undefined || typeof value === "boolean") return matches;

  if (typeof value === "string" || typeof value === "number" || value instanceof Date) {
    if (normalizeDashboardSearchText(value).includes(normalizedNeedle)) {
      matches.add(resolveSearchFieldLabel(path));
    }
    return matches;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => collectMatchedFields(item, normalizedNeedle, [...path, index], matches, seen));
    return matches;
  }

  if (typeof value === "object") {
    if (seen.has(value)) return matches;
    seen.add(value);
    Object.entries(value).forEach(([key, item]) => {
      collectMatchedFields(item, normalizedNeedle, [...path, key], matches, seen);
    });
  }

  return matches;
};

const getDocumentValue = (row) => {
  const value =
    row?.netExtractWithoutMaterials ??
    row?.availableToPay ??
    row?.consultantValue ??
    row?.contractValue ??
    row?.paidExcludingMaterials ??
    row?.actualPaid ??
    0;

  return typeof value === "number" ? value.toLocaleString() : value || "-";
};

function HomeContent({ embeddedView }) {
  const [activeTab, setActiveTab] = useState(tabs[0].value);
  const [dashboardSearch, setDashboardSearch] = useState("");
  const [submittedDashboardSearch, setSubmittedDashboardSearch] = useState("");
  const [isSearchModalOpen, setIsSearchModalOpen] = useState(false);
  const { getTabData, getTabColumns } = useExport();
  const { user, canViewTab } = useAuth();

  const visibleTabs = useMemo(
    () => {
      const isBattalionUser = user?.office === "battalion";
      const tabsToHide = isBattalionUser ? [] : ["الأولويات"];
      const permissionFiltered = shouldUseUiPermissionProfile(user)
        ? tabs.filter((tab) => canViewTab("/", tab.permissionTabId))
        : tabs;
      return permissionFiltered.filter((tab) => !tabsToHide.includes(tab.permissionTabId));
    },
    [canViewTab, user]
  );
  const safeActiveTab = visibleTabs.some((tab) => tab.value === activeTab)
    ? activeTab
    : visibleTabs[0]?.value;
  const activeTabData = visibleTabs.find((tab) => tab.value === safeActiveTab);
  const ActiveTabComponent = activeTabData?.component;

  const handlePrint = useCallback(() => {
    window.print();
  }, []);

  const handleExport = () => {
    const data = getTabData(safeActiveTab);
    const cols = getTabColumns(safeActiveTab);
    if (!data.length) {
      toast.error("لا توجد بيانات للتصدير في هذا التبويب");
      return;
    }
    exportToExcel(data, cols, activeTabData?.label || "data");
  };

  const handleDashboardSearchSubmit = useCallback((event) => {
    event?.preventDefault();
    const nextSearch = dashboardSearch.trim();
    if (!nextSearch) {
      toast.error("اكتب قيمة للبحث أولا");
      return;
    }
    setSubmittedDashboardSearch(nextSearch);
    setIsSearchModalOpen(true);
  }, [dashboardSearch]);

  return (
    <section>
      <div className="mb-4"><PageTitle title="متابعة المهام والمواقف" /></div>
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between" data-print-hide>
        <Button variant="outline" size="sm" onClick={handleExport} className="flex items-center gap-2" disabled={!getTabData(safeActiveTab).length || !activeTabData}>
          <FaFileExcel />
          <span>تصدير إكسل</span>
        </Button>
        <form onSubmit={handleDashboardSearchSubmit} className="flex w-full gap-2 lg:max-w-xl">
          <input
            type="search"
            value={dashboardSearch}
            onChange={(event) => setDashboardSearch(event.target.value)}
            placeholder="بحث في وحدتك التنظيمية (عقود، مقايسات، شركات، مشاريع...)"
            className="h-10 min-w-0 flex-1 rounded-md border border-gray-300 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            type="submit"
            className="inline-flex h-10 items-center gap-2 rounded-md bg-primary-600 px-4 text-sm font-bold text-white transition-colors hover:bg-primary-700"
          >
            <FaSearch className="size-3.5" />
            <span>بحث</span>
          </button>
        </form>
      </div>

      <nav className="py-2">
        <ul className="flex flex-wrap xl:flex-nowrap gap-2">
          {visibleTabs.map((tab) => {
            const isActive = safeActiveTab === tab.value;
            const activeClass = "border-b-2 border-primary-600 text-primary-500 opacity-100";
            return (
              <li key={tab.value}>
                <button
                  type="button"
                  onClick={() => setActiveTab(tab.value)}
                  className={`px-2 py-2 text-sm font-bold text-center transition cursor-pointer h-full ${isActive ? activeClass : "opacity-30"}`}
                >
                  {tab.label}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="my-4">
        <Suspense
          fallback={
            <div className="h-64 flex justify-center items-center">
              <ThreeDot variant="brick-stack" color="var(--color-primary-600)" size="small" text="جاري التحميل ..." textColor="var(--color-primary-600)" />
            </div>
          }
        >
          <div id="print-area" className="rounded-xl bg-base shadow print-area">
            <h2 className="print-page-title">{activeTabData?.label || "متابعة المهام والمواقف"}</h2>
            {ActiveTabComponent ? <ActiveTabComponent /> : <div className="text-center text-red-500">هذا التبويب غير متاح حالياً</div>}
          </div>
        </Suspense>
      </div>

      {/* Bottom Disbursements Notifications Table */}
      <DisbursementNotifications user={user} />
      <DashboardSearchModal
        isOpen={isSearchModalOpen}
        searchTerm={submittedDashboardSearch}
        user={user}
        onClose={() => setIsSearchModalOpen(false)}
      />
    </section>
  );
}

export function DashboardSearchModal({ isOpen, searchTerm, user, onClose, inline = false }) {
  const queryClient = useQueryClient();
  const userCanStar = canAddStar(user);

  const { data, isLoading, isFetching } = useQuery({
    queryKey: ["home-dashboard-search-documents", user?._id],
    queryFn: () => getAllDocuments({ limit: 5000 }),
    enabled: isOpen && Boolean(searchTerm),
    staleTime: 15_000,
  });

  const invalidateSearchData = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["home-dashboard-search-documents"] });
    queryClient.invalidateQueries({ queryKey: ["all-documents"] });
    queryClient.invalidateQueries({ queryKey: ["tasks-list"] });
    queryClient.invalidateQueries({ queryKey: ["director-proposed-priorities"] });
    queryClient.invalidateQueries({ queryKey: ["proposed-priorities"] });
    queryClient.invalidateQueries({ queryKey: ["director-urgent-star-tasks"] });
    queryClient.invalidateQueries({ queryKey: ["director-star-table-documents"] });
  }, [queryClient]);

  const starMutation = useMutation({
    mutationFn: toggleUrgentStar,
    onSuccess: () => {
      invalidateSearchData();
      toast.success("تم تحديث النجمة العاجلة");
    },
    onError: (error) => toast.error(error?.response?.data?.message || error?.message || "تعذر تحديث النجمة العاجلة"),
  });

  const proposalMutation = useMutation({
    mutationFn: (docId) => submitBattalionProposal({ docIds: [docId] }),
    onSuccess: () => {
      invalidateSearchData();
      toast.success("تم اقتراح العنصر كأولوية");
    },
    onError: (error) => toast.error(error?.response?.data?.message || error?.message || "تعذر اقتراح الأولوية"),
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const docs = useMemo(() => {
    if (Array.isArray(data)) return data;
    return Array.isArray(data?.docs) ? data.docs : [];
  }, [data]);

  const searchedRows = useMemo(() => {
    const normalizedNeedle = normalizeDashboardSearchText(searchTerm);
    if (!normalizedNeedle) return [];

    return docs.reduce((acc, row) => {
      const matchedFields = collectMatchedFields(row, normalizedNeedle);
      if (!matchedFields.size) return acc;
      acc.push({
        ...row,
        _matchedFields: Array.from(matchedFields).slice(0, 6).join("، "),
      });
      return acc;
    }, []);
  }, [docs, searchTerm]);

  const columns = useMemo(() => [
    {
      id: "actionType",
      header: "النوع",
      accessorKey: "actionType",
      meta: { filterType: "text" },
      cell: ({ getValue }) => (
        <span className="inline-block rounded bg-blue-50 px-2 py-0.5 text-[11px] font-bold text-blue-700">
          {getValue() || "-"}
        </span>
      ),
    },
    { id: "committeeNum", header: "رقم اللجنة", accessorKey: "committeeNum", meta: { filterType: "text" } },
    {
      id: "contractName",
      header: "اسم العقد / المستند",
      accessorKey: "contractName",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="block max-w-[260px] truncate text-sm font-semibold" title={getValue()}>{getValue() || "-"}</span>,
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
      header: "الوحدة",
      accessorFn: (row) => getLastOrganizationalUnitName(row.organizationalUnit),
      meta: { filterType: "text" },
    },
    { id: "mainUnit", header: "التمام الرئيسي", accessorKey: "mainUnit", meta: { filterType: "text" } },
    { id: "subUnit", header: "التمام الفرعي", accessorKey: "subUnit", meta: { filterType: "text" } },
    {
      id: "value",
      header: "القيمة",
      accessorFn: getDocumentValue,
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="font-bold text-green-600">{getValue()}</span>,
    },
    {
      id: "matchedFields",
      header: "حقول مطابقة",
      accessorKey: "_matchedFields",
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="block max-w-[220px] truncate text-xs text-gray-600" title={getValue()}>{getValue() || "-"}</span>,
    },
    {
      id: "actions",
      header: "الإجراءات",
      enableSorting: false,
      meta: {},
      cell: ({ row }) => {
        const docId = row.original.docId;
        const docType = row.original.docType;
        const isStarred = Boolean(row.original.userHasUrgentStar || (Array.isArray(row.original.urgentStars) && row.original.urgentStars.length > 0));
        const canToggleUrgentStar = Boolean(userCanStar && row.original.canToggleUrgentStar && docId && docType);
        const isStarPending = starMutation.isPending && starMutation.variables?.docId === docId && starMutation.variables?.docType === docType;
        const isProposed = Boolean(row.original.isPriorityProposal);
        const isProposalPending = proposalMutation.isPending && proposalMutation.variables === docId;

        return (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => docId && docType && starMutation.mutate({ docType, docId })}
              disabled={!canToggleUrgentStar || isStarPending}
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition ${
                canToggleUrgentStar
                  ? "border-amber-200 bg-white text-amber-500 hover:bg-amber-50"
                  : "border-gray-100 bg-gray-50 text-gray-300"
              }`}
              title={
                !userCanStar
                  ? "ليست لديك صلاحية إضافة النجمة"
                  : !row.original.canToggleUrgentStar
                  ? "لا يمكنك تعديل النجمة لهذا المستند"
                  : isStarred
                  ? "إزالة النجمة العاجلة"
                  : "إضافة نجمة عاجلة"
              }
            >
              {isStarred ? <FaStar className="size-4" /> : <FaRegStar className="size-4" />}
            </button>
            <button
              type="button"
              onClick={() => docId && proposalMutation.mutate(docId)}
              disabled={!docId || isProposed || isProposalPending}
              className={`inline-flex h-8 items-center justify-center rounded-md border px-3 text-xs font-bold transition ${
                isProposed
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-primary-200 bg-white text-primary-700 hover:bg-primary-50"
              }`}
              title={isProposed ? "العنصر موجود بالفعل في مقترح الأولويات" : "اقتراح أولوية"}
            >
              {isProposed ? "مقترح" : isProposalPending ? "جاري..." : "اقتراح أولوية"}
            </button>
          </div>
        );
      },
    },
  ], [proposalMutation, starMutation, userCanStar]);

  if (!isOpen) return null;

  const outerClassName = inline
    ? "flex w-full flex-col overflow-hidden rounded-xl bg-white shadow-sm border border-gray-200"
    : "fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-3";

  const innerClassName = inline
    ? "flex w-full flex-col overflow-hidden rounded-xl bg-white"
    : "flex max-h-[90vh] w-full max-w-7xl flex-col overflow-hidden rounded-xl bg-white shadow-2xl";

  return (
    <div className={outerClassName} dir="rtl" role={inline ? "region" : "dialog"} aria-modal={inline ? undefined : "true"}>
      <div className={innerClassName}>
        <div className="flex items-center justify-between gap-3 border-b border-gray-200 bg-primary-700 px-4 py-3 text-white">
          <div className="min-w-0">
            <h3 className="truncate text-base font-bold">نتائج البحث في لوحة التحكم</h3>
            <p className="mt-1 truncate text-xs text-primary-50">
              "{searchTerm}" - {isLoading ? "جاري البحث..." : `${searchedRows.length} نتيجة`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            title="إغلاق"
          >
            <FaTimes className="size-4" />
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto p-4">
          {isLoading ? (
            <Loading />
          ) : !searchedRows.length ? (
            <EmptyState title="لا توجد نتائج" description="لم يتم العثور على عناصر مطابقة لقيمة البحث" />
          ) : (
            <>
              {isFetching && <div className="mb-3 text-xs font-semibold text-primary-600">جاري تحديث النتائج...</div>}
              <DataTable
                data={searchedRows}
                columns={columns}
                loading={isLoading}
                pageIndex={0}
                pageSize={10}
                pageCount={Math.max(1, Math.ceil(searchedRows.length / 10))}
                totalRecords={searchedRows.length}
                columnFilterMode="dropdown"
        disableServerSuggestions={true}
                filterOptionRows={searchedRows}
                showTableToolbar={false}
                tableName="dashboard_search_modal"
                onSearch={() => {}}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function DisbursementNotifications({ user }) {
  const [collapsed, setCollapsed] = useState(true);
  const visibleLevels = useMemo(() => getVisiblePriorityLevels(user), [user]);

  const { data: paymentData, isLoading } = useQuery({
    queryKey: ["payment-statement-home"],
    queryFn: () => getPaymentStatement({}),
    enabled: !collapsed,
  });

  const items = useMemo(
    () => Array.isArray(paymentData) ? paymentData.map(normalizePaymentStatementRow) : [],
    [paymentData]
  );

  const getPriorityLevel = (row) => {
    const levels = (row.priorities || []).map((p) => p.level);
    for (const lvl of visibleLevels) {
      if (levels.includes(lvl)) return lvl;
    }
    return null;
  };

  const columns = useMemo(() => [
    {
      id: "star",
      header: "",
      cell: ({ row }) => (
        <StarButton
          docId={row.original.docId}
          priorities={row.original.priorities || []}
          size="sm"
        />
      ),
      enableSorting: false,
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
      id: "priorityType",
      header: "النوع",
      accessorKey: "priorityType",
      meta: { filterType: "text" },
    },
    {
      id: "company",
      header: "الشركة",
      accessorFn: (row) => row.company?.companyName || row.company?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "organizationalUnit",
      header: "الوحدة التابعة",
      accessorKey: "organizationalUnit",
      meta: { filterType: "text" },
    },
    {
      id: "project",
      header: "المشروع",
      accessorFn: (row) => row.project?.name || "-",
      meta: { filterType: "text" },
    },
    {
      id: "netExtractWithoutMaterials",
      header: "القيمة",
      accessorFn: (row) => (row.netExtractWithoutMaterials || 0).toLocaleString(),
      meta: { filterType: "text" },
      cell: ({ getValue }) => <span className="text-green-600 font-bold">{getValue()}</span>,
    },
    {
      id: "subUnit",
      header: "التمام الفرعي",
      accessorKey: "subUnit",
      meta: { filterType: "text" },
    },
    {
      id: "mainUnit",
      header: "التمام الرئيسي",
      accessorKey: "mainUnit",
      meta: { filterType: "text" },
    },
  ], [visibleLevels]);

  return (
    <div className="mt-6 bg-white rounded-xl shadow border border-gray-200 overflow-hidden">
      <button
        onClick={() => setCollapsed(!collapsed)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition"
      >
        <h3 className="text-sm font-bold text-gray-700 flex items-center gap-2">
          <FaStar className="text-amber-500 size-4" />
          إشعارات المنصرف
        </h3>
        <span className="text-xs text-gray-400">{collapsed ? "عرض" : "إخفاء"}</span>
      </button>
      {!collapsed && (
        <div className="p-4">
          {isLoading ? (
            <Loading />
          ) : !items.length ? (
            <p className="text-center text-gray-400 text-sm py-4">لا توجد بيانات منصرفة</p>
          ) : (
            <DataTable
              data={items}
              columns={columns}
              loading={isLoading}
              pageIndex={0}
              pageSize={items.length || 10}
              pageCount={1}
              totalRecords={items.length}
              columnFilterMode="dropdown"
        disableServerSuggestions={true}
              showTableToolbar={false}
            />
          )}
        </div>
      )}
    </div>
  );
}

export default function Home({ embeddedView }) {
  return (
    <ExportProvider>
      <HomeContent embeddedView={embeddedView} />
    </ExportProvider>
  );
}

