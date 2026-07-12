// ==================== Specific.jsx ====================
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { NavLink, useParams, useLocation } from "react-router-dom";
import { getBillOfQuantitie, getBOQDashboard } from "../../../api/billOfQuantitieAPI";
import { approveVariationMemo, getContract, getContractDashboard, updateContractStep } from "../../../api/contractAPI";
import Loading from "../../common/Loading/Loading";
import NotFound from "../NotFound/NotFound";
import Can from "../../common/Can/Can";
import Button from "../../ui/Button/Button";
import { IoIosArrowForward } from "react-icons/io";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { translateError } from "../../../utils/errorTranslator";
import {
  FaDownload,
  FaPlus,
  FaExchangeAlt,
  FaDollarSign,
  FaBuilding,
  FaProjectDiagram,
  FaFileContract,
  FaEye,
  FaBolt,
  FaFireAlt,
  FaSnowflake,
  FaWrench,
  FaTree,
  FaRoad,
  FaSwimmer,
  FaTools,
  FaPercentage,
  FaRegEdit,
  FaBackward,
} from "react-icons/fa";
import {
  GiSteelClaws,
  GiConcreteBag,
  GiReceiveMoney,
  GiPayMoney,
} from "react-icons/gi";
import {
  IoMdGrid,
  IoMdTime,
  IoMdSwap,
  IoMdAttach,
} from "react-icons/io";
import {
  FiFileText,
  FiBriefcase,
  FiClipboard,
  FiCalendar,
  FiTrendingUp,
  FiClock,
  FiDollarSign,
  FiPercent,
  FiUser,
} from "react-icons/fi";
import {
  TbBuildingWarehouse,
  TbChartLine,
  TbBuilding,
  TbRulerMeasure,
  TbBuildingFactory,
} from "react-icons/tb";
import {
  RiBuilding2Line,
  RiFilePaper2Line,
  RiFilePdfLine,
  RiFileExcel2Line,
  RiRulerLine,
} from "react-icons/ri";
import { VscReferences, VscFile } from "react-icons/vsc";
import {
  BsCashStack,
  BsGraphUp,
  BsFileEarmarkText,
  BsFileEarmarkPdf,
  BsFileEarmarkExcel,
} from "react-icons/bs";
import { HiOutlineDocumentReport } from "react-icons/hi";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import Modal from "../../ui/Modal/Modal";
import getFileUrl from "../../../utils/getDownladLink";
import formatDate from "../../../utils/formatDate";
import clsx from "clsx";
import { FaSquareArrowUpRight } from 'react-icons/fa6';
import StepBillOfQuantitieModal from "./BillOfQuantitie/StepBillOfQuantitieModal";
import StepActionModal from "../../common/StepActionModal";
import toast from "react-hot-toast";
import { useAuth } from "../../../hooks/useAuth";
import { shouldUseUiPermissionProfile } from "../../../utils/uiPermission.utils";
// ========== Reusable UI Components (adapted from existing pages) ==========

const TabButton = ({ active, onClick, icon: Icon, label }) => (
  <button
    onClick={onClick}
    className={clsx(
      "flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-all duration-200 rounded-lg",
      active
        ? "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 shadow-sm"
        : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
    )}
  >
    <Icon className="text-lg" />
    {label}
  </button>
);

const StatCard = ({ title, value, icon: Icon, color = "blue", subtitle, subvalue }) => {
  const colorClasses = {
    blue: "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400",
    green: "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400",
    purple: "bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400",
    orange: "bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400",
    red: "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400",
    cyan: "bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400",
    emerald: "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400",
    amber: "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400",
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-5 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          {subtitle && (
            <p className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              {subtitle}: <span className="font-medium text-gray-700 dark:text-gray-300">{subvalue}</span>
            </p>
          )}
        </div>
        <div className={clsx("p-3 rounded-lg", colorClasses[color])}>
          <Icon className="text-xl" />
        </div>
      </div>
    </div>
  );
};

const InfoRow = ({ label, value, icon: Icon, className = "" }) => (
  <div className={clsx("flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0", className)}>
    {Icon && <Icon className="text-gray-400 mt-1 text-lg flex-shrink-0" />}
    <div className="flex-1 min-w-0">
      <span className="text-sm text-gray-500 dark:text-gray-400 block mb-1">{label}</span>
      <span className="text-gray-900 dark:text-white font-medium break-words">{value || "----"}</span>
    </div>
  </div>
);

const DocumentCard = ({ title, file, icon: Icon, onDownload }) => {
  const fileLabel = typeof file === "string" ? file.split("/").pop()?.split("-")[1] || "" : "";

  return (
    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <Icon className="text-gray-400 text-xl flex-shrink-0" />
        <div className="min-w-0">
          <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
            {title}
          </p>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{fileLabel}</p>
        </div>
      </div>
      <Button variant="outline" size="sm" onClick={onDownload} icon={<FaDownload />} />
    </div>
  );
};

const EmptyState = ({ title, action, onAction, icon: Icon }) => (
  <div className="text-center py-8 px-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
    <Icon className="text-4xl text-gray-400 mx-auto mb-3" />
    <h6 className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-4">{title}</h6>
    {action && (
      <Button icon={<FaPlus />} onClick={onAction}>
        {action}
      </Button>
    )}
  </div>
);

const DataTable = ({ columns, data, title, icon: Icon }) => {
  if (!data || data.length === 0) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
          {Icon && <Icon className="text-blue-600" />}
          {title}
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              {columns.map((col, idx) => (
                <th
                  key={idx}
                  className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider"
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {data.map((row, rowIdx) => (
              <tr key={rowIdx} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                {columns.map((col, colIdx) => (
                  <td key={colIdx} className="px-6 py-4 whitespace-nowrap text-sm text-gray-700 dark:text-gray-300">
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const StatusBadge = ({ status }) => {
  const STATUS_META = {
    REVIEW: {
      label: "قيد المراجعة",
      className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200",
    },
    TECHNICAL: {
      label: "قائد المكتب الفني / قائد الكتيبة",
      className: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400 border-blue-200",
    },
    GENERAL: {
      label: "مكتب فني اللواء",
      className: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400 border-purple-200",
    },
    SENT: {
      label: "تم الارسال لادارة الاشغال",
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    CONTRACTED: {
      label: "تم التعاقد",
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    APPROVED: {
      label: "معتمد",
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    REJECTED: {
      label: "مرفوض",
      className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200",
    },
  };

  const meta = STATUS_META[status] || STATUS_META.REVIEW;

  return (
    <span className={clsx("px-4 py-1.5 rounded-full text-sm font-medium border", meta.className)}>
      {meta.label}
    </span>
  );
};

const DisciplineBadge = ({ type }) => {
  const DISCIPLINES_META = {
    GENERAL: { label: "اعتيادي", icon: <FaBuilding />, color: "gray" },
    PLUMBING: { label: "صحي", icon: <FaTools />, color: "cyan" },
    FIRE_FIGHTING: { label: "حريق", icon: <FaFireAlt />, color: "red" },
    ELECTRICAL: { label: "كهرباء", icon: <FaBolt />, color: "yellow" },
    HVAC: { label: "تكييف", icon: <FaSnowflake />, color: "blue" },
    MAINTENANCE: { label: "صيانة", icon: <FaWrench />, color: "gray" },
    LANDSCAPING: { label: "زراعات", icon: <FaTree />, color: "green" },
    INFRASTRUCTURE: { label: "شبكات مرافق", icon: <FaRoad />, color: "orange" },
    SWIMMING_POOLS: { label: "حمامات سباحة", icon: <FaSwimmer />, color: "blue" },
  };

  const meta = DISCIPLINES_META[type] || { label: type, icon: <FaBuilding />, color: "gray" };

  const colorClasses = {
    gray: "bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-300",
    cyan: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400",
    red: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400",
    yellow: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400",
    blue: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400",
    green: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400",
    orange: "bg-orange-100 text-orange-800 dark:bg-orange-900/30 dark:text-orange-400",
    purple: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400",
  };

  return (
    <span className={clsx("inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium", colorClasses[meta.color])}>
      {meta.icon}
      {meta.label}
    </span>
  );
};

const ATTACHMENTS_META = {
  boqExcel: { label: "ملف المقايسة (Excel)", icon: RiFileExcel2Line },
  boqPdf: { label: "ملف المقايسة (PDF)", icon: RiFilePdfLine },
  priceAnalysisPdf: { label: "عروض وتحليل اسعار", icon: RiFilePdfLine },
  approvedDrawingsPdf: { label: "اللوحات المعتمدة (PDF)", icon: RiFilePdfLine },
  approvedDrawingsDwg: { label: "اللوحات المعتمدة (DWG)", icon: TbBuilding },
  consultantApprovalPdf: { label: "اعتماد الاستشاري", icon: RiFilePdfLine },
  companyProfilePdf: { label: "ملف الشركة", icon: RiFilePaper2Line },
  consultantValueFile: { label: "ملف قيمة الاستشاري", icon: RiFilePdfLine },
  managementValueFile: { label: "ملف قيمة الادارة", icon: RiFilePdfLine },
  priceApprovalLetter: { label: "خطاب اعتماد الأسعار", icon: RiFilePaper2Line },
  contractCopy: { label: "نسخة العقد", icon: RiFilePaper2Line },
  variationMemo: { label: "مذكرة التغير", icon: RiFilePaper2Line },
  contractDocument: { label: "مستند العقد", icon: RiFilePaper2Line },
  securityApproval: { label: "الموافقة الأمنية", icon: RiFilePdfLine },
  boqReference: { label: "مرجع المقايسة", icon: RiFileExcel2Line },
  consultantPdf: { label: "ملف الاستشاري", icon: RiFilePdfLine },
  extractDocument: { label: "مستخلص", icon: RiFilePdfLine },
  materialsCertificate: { label: "شهادة خامات", icon: RiFilePdfLine },
  initialReceiptCommitteeRequest: { label: "طلب لجنة الاستلام المبدئي", icon: RiFilePdfLine },
  advanceDocument: { label: "مستند السلفة", icon: RiFilePdfLine },
  executionCertificate: { label: "شهادة التنفيذ", icon: RiFilePdfLine },
};

const formatCurrency = (value) => {
  if (!value && value !== 0) return "----";
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + " ج.م";
};

// ========== Main Component ==========
export default function Specific() {
  const { id } = useParams();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("reviewStatus");
  const [isApprovalModalOpen, setIsApprovalModalOpen] = useState(false);
  const [selectedMemoId, setSelectedMemoId] = useState(null);
  const [approvalDateInput, setApprovalDateInput] = useState("");
  const [approvalFileInput, setApprovalFileInput] = useState(null);
  const [showBoqStepModal, setShowBoqStepModal] = useState(false);
  const [boqStepDirection, setBoqStepDirection] = useState("next");
  const [showContractStepModal, setShowContractStepModal] = useState(false);
  const [contractStepDirection, setContractStepDirection] = useState("next");

  // Determine type from path
  const type = location.pathname.includes("bill-of-quantitie") ? "boq" : "contract";
  const detailPermissionPath = type === "boq" ? "/bill-of-quantitie/:id" : "/contracts/read/:id";
  const { user, canViewTab } = useAuth();

  // Fetch base entity data
  const {
    data: entity,
    isLoading: entityLoading,
    isError: entityError,
  } = useQuery({
    queryKey: [type === "boq" ? "bill-of-quantitie" : "contract", id],
    queryFn: () => (type === "boq" ? getBillOfQuantitie(id) : getContract(id)),
    select: (res) => res.data,
  });

  // Fetch dashboard data
  const {
    data: dashboard,
    isLoading: dashboardLoading,
    isError: dashboardError,
  } = useQuery({
    queryKey: [type === "boq" ? "boq-dashboard" : "contract-dashboard", id],
    queryFn: () => (type === "boq" ? getBOQDashboard(id) : getContractDashboard(id)),
    select: (res) => res.data,
    enabled: !!id,
  });

  const isLoading = entityLoading || dashboardLoading;
  const isError = entityError || dashboardError;

  const contractStepMutation = useMutation({
    mutationFn: ({ stepName, payload }) => updateContractStep(id, stepName, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["contract", id] });
      await queryClient.invalidateQueries({ queryKey: ["contract-dashboard", id] });
      toast.success("تم تحديث حالة العقد بنجاح");
      setShowContractStepModal(false);
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  const approveMemoMutation = useMutation({
    mutationFn: ({ contractId, memoId, payload }) => approveVariationMemo(contractId, memoId, payload),
    onSuccess: async () => {
      setIsApprovalModalOpen(false);
      setSelectedMemoId(null);
      setApprovalDateInput("");
      setApprovalFileInput(null);
      await queryClient.invalidateQueries({ queryKey: [type === "boq" ? "boq-dashboard" : "contract-dashboard", id] });
    },
    onError: (error) => {
      toast.error(translateError(error));
    },
  });

  if (isLoading) return <Loading />;
  if (isError || !entity) return <NotFound />;

  // Helper to get organizational unit IDs for permissions
  const handleOrganizationalUnitIDsArray = (units) => units?.map((u) => u._id) || [];

  // Determine if this is a BOQ with contract or standalone
  const isContracted = type === "boq" ? dashboard?.basicInfo?.isContracted : true;

  // Tabs configuration
  const tabs = [
    { id: "reviewStatus", label: "موقف المراجعة", icon: TbChartLine },
    { id: "documents", label: "المستندات", icon: FiFileText },
    { id: "disbursement", label: "موقف الصرف", icon: BsCashStack },
    { id: "materials", label: "موقف الخامات", icon: TbBuildingWarehouse },
    { id: "variations", label: "مذكرات الخفض والرفع", icon: FaExchangeAlt },
    { id: "changeLogs", label: "سجل التغيرات", icon: IoMdTime },
  ];
  const visibleTabs = shouldUseUiPermissionProfile(user)
    ? tabs.filter((tab) => canViewTab(detailPermissionPath, tab.id))
    : tabs;
  const safeActiveTab = visibleTabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : visibleTabs[0]?.id;

  // Helper to get the correct name
  const getEntityName = () => {
    if (type === "boq") return entity.name;
    return dashboard?.basicInfo?.contractName || `عقد ${entity.committeeNumber}`;
  };

  // Helper to get committee number
  const getCommitteeNumber = () => {
    if (type === "boq") return entity.committeeNumber;
    return entity.committeeNumber;
  };

  // Helper to get contract number
  const getContractNumber = () => {
    if (type === "boq") return entity.contractNumber;
    return entity.contractNumber; // or contract number field?
  };

  // Helper to get contract value
  const getContractValue = () => {
    if (type === "boq") {
      // If contracted, use contract value, else sum of disciplines
      if (isContracted && dashboard?.basicInfo?.contract?.contractValue) {
        return dashboard.basicInfo.contract.contractValue;
      }
      return (entity.disciplines || []).reduce((sum, d) => sum + (d.amount || 0), 0);
    }
    return entity.contractValue;
  };

  // Helper to get company name
  const getCompanyName = () => {
    return entity.company?.companyName || entity.companyName;
  };

  // Helper to get project name
  const getProjectName = () => {
    return entity.project?.name || entity.projectName;
  };

  // ========== Tab Renderers ==========

  const renderReviewStatusTab = () => {
    const reviewStatus = dashboard?.reviewStatus;
    if (!reviewStatus) return <EmptyState title="لا توجد بيانات مراجعة" icon={TbChartLine} />;

    return (
      <div className="space-y-6">
        {/* Battalion */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <TbBuilding className="text-blue-600" />
              الكتيبة
            </h3>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <StatCard
                title="قيمة الكتيبة"
                value={formatCurrency(reviewStatus.battallion?.total)}
                icon={FiDollarSign}
                color="blue"
              />
              <StatCard
                title="سعر الحديد"
                value={formatCurrency(reviewStatus.battallion?.steelPrice)}
                icon={GiSteelClaws}
                color="gray"
              />
              <StatCard
                title="سعر الاسمنت"
                value={formatCurrency(reviewStatus.battallion?.cementPrice)}
                icon={GiConcreteBag}
                color="gray"
              />
            </div>
            {reviewStatus.battallion?.disciplines?.length > 0 && (
              <div>
                <h4 className="font-semibold mb-3">التخصصات</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reviewStatus.battallion.disciplines.map((disc, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                    >
                      <DisciplineBadge type={disc.type} />
                      <span className="font-bold">{formatCurrency(disc.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>

        {/* Management */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <RiBuilding2Line className="text-blue-600" />
              الإدارة
            </h3>
          </CardHeader>
          <CardBody>
            <StatCard
              title="قيمة الإدارة"
              value={formatCurrency(reviewStatus.management?.total)}
              icon={FiDollarSign}
              color="green"
            />
            {reviewStatus.management?.disciplines?.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold mb-3">التخصصات</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reviewStatus.management.disciplines.map((disc, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                    >
                      <DisciplineBadge type={disc.type} />
                      <span className="font-bold">{formatCurrency(disc.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {reviewStatus.management?.file && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => window.open(getFileUrl(reviewStatus.management.file), "_blank")}
                icon={<FaDownload />}
              >
                تحميل ملف الإدارة
              </Button>
            )}
          </CardBody>
        </Card>

        {/* Entity */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <TbBuildingFactory className="text-blue-600" />
              الهيئة (الاستشاري)
            </h3>
          </CardHeader>
          <CardBody>
            <StatCard
              title="قيمة الهيئة"
              value={formatCurrency(reviewStatus.entity?.total)}
              icon={FiDollarSign}
              color="purple"
            />
            {reviewStatus.entity?.disciplines?.length > 0 && (
              <div className="mt-4">
                <h4 className="font-semibold mb-3">التخصصات</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reviewStatus.entity.disciplines.map((disc, idx) => (
                    <div
                      key={idx}
                      className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg"
                    >
                      <DisciplineBadge type={disc.type} />
                      <span className="font-bold">{formatCurrency(disc.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {reviewStatus.entity?.file && (
              <Button
                variant="outline"
                size="sm"
                className="mt-4"
                onClick={() => window.open(getFileUrl(reviewStatus.entity.file), "_blank")}
                icon={<FaDownload />}
              >
                تحميل ملف الهيئة
              </Button>
            )}
          </CardBody>
        </Card>

        {/* Price Approval Letter */}
        {reviewStatus.priceApprovalLetter && (
          <div className="mt-4 p-4 bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-800">
            <div className="flex justify-between items-center">
              <span className="font-medium text-amber-700 dark:text-amber-400 flex items-center gap-2">
                <RiFilePaper2Line />
                خطاب اعتماد الأسعار
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.open(getFileUrl(reviewStatus.priceApprovalLetter), "_blank")}
                icon={<FaDownload />}
              >
                تحميل
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  };

  const renderDocumentsTab = () => {
    const docs = dashboard?.documents || {};

    // Collect all document entries that have a value
    const documentEntries = Object.entries(docs).filter(([_, file]) => file && typeof file === "string");

    return (
      <Card>
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FiFileText className="text-blue-600" />
            المستندات
          </h3>
        </CardHeader>
        <CardBody>
          {documentEntries.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {documentEntries.map(([key, filePath]) => {
                const meta = ATTACHMENTS_META[key] || { label: "ملف مرفق", icon: VscFile };
                const IconComponent = meta.icon;
                return (
                  <DocumentCard
                    key={key}
                    title={meta.label}
                    file={filePath}
                    icon={IconComponent}
                    onDownload={() => window.open(getFileUrl(filePath), "_blank")}
                  />
                );
              })}
            </div>
          ) : (
            <EmptyState title="لا توجد ملفات مرفقة" icon={FiFileText} />
          )}

          {/* Extract documents (separate section) */}
          {docs.extractDocuments?.length > 0 && (
            <div className="mt-6">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <HiOutlineDocumentReport className="text-blue-600" />
                مستندات المستخلصات
              </h4>
              <div className="space-y-3">
                {docs.extractDocuments.map((doc, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                  >
                    <span className="font-medium">مستخلص رقم {doc.paymentNumber}</span>
                    <div className="flex gap-2">
                      {doc.extractDocument && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(getFileUrl(doc.extractDocument), "_blank")}
                          icon={<FaDownload />}
                        >
                          المستخلص
                        </Button>
                      )}
                      {doc.materialsCertificate && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => window.open(getFileUrl(doc.materialsCertificate), "_blank")}
                          icon={<FaDownload />}
                        >
                          شهادة الخامات
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {docs.memoApprovalDocuments?.length > 0 && (
            <div className="mt-6">
              <h4 className="font-semibold mb-3 flex items-center gap-2">
                <HiOutlineDocumentReport className="text-blue-600" />
                إشعارات تصديق المذكرات
              </h4>
              <div className="space-y-3">
                {docs.memoApprovalDocuments.map((doc) => (
                  <div
                    key={doc._id}
                    className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3"
                  >
                    <div className="space-y-1">
                      <span className="font-medium">إخطار التصديق – مذكرة {doc.memoNumber || "---"}</span>
                      <p className="text-xs text-gray-500">{formatDate(doc.approvalDate)}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getFileUrl(doc.approvalFile), "_blank")}
                      icon={<FaDownload />}
                    >
                      تحميل الإخطار
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardBody>
      </Card>
    );
  };

  const renderDisbursementTab = () => {
    const ds = dashboard?.disbursementStatus;
    if (!ds) return <EmptyState title="لا توجد بيانات صرف" icon={BsCashStack} />;

    const contractValue = type === "boq" ? getContractValue() : dashboard?.basicInfo?.contractValue;
    const disbursementRate = contractValue ? ((ds.totalActualDisbursed / contractValue) * 100).toFixed(2) : "0.00";

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="اجمالي المنصرف"
            value={formatCurrency(ds.totalActualDisbursed)}
            icon={FiTrendingUp}
            color="blue"
          />
          <StatCard
            title="نسبة الصرف"
            value={`${disbursementRate}%`}
            icon={FiPercent}
            color="green"
          />
          <StatCard
            title="اجمالي المنصرف الفعلي"
            value={formatCurrency(ds.totalActualDisbursed)}
            icon={FiDollarSign}
            color="purple"
          />
        </div>

        {/* Extracts Table (بيان مستخلصات) - only status == done/fulfilled */}
        {ds.paidExtracts?.length > 0 && (
          <DataTable
            title="بيان مستخلصات (تم الصرف)"
            icon={HiOutlineDocumentReport}
            columns={[
              { header: "نوع المستخلص", render: (row) => row.extractType || "---" },
              { header: "القيمة", render: (row) => formatCurrency(row.extractValue) },
              { header: "تاريخ الإنشاء", render: (row) => formatDate(row.createdAt) },
              { header: "تاريخ تم الصرف", render: (row) => (row.paymentDate ? formatDate(row.paymentDate) : "---") },
            ]}
            data={ds.paidExtracts}
          />
        )}

        {/* All Extracts Table (استمارات الصرف) */}
        {ds.allExtracts?.length > 0 && (
          <DataTable
            title="استمارات الصرف"
            icon={FiFileText}
            columns={[
              { header: "نوع المستخلص", render: (row) => row.extractType || "---" },
              { header: "القيمة", render: (row) => formatCurrency(row.extractValue) },
              { header: "اكتمال رئيسي", render: (row) => (row.mainCompletion ? "نعم" : "لا") },
              { header: "اكتمال فرعي", render: (row) => (row.subCompletion ? "نعم" : "لا") },
              {
                header: "اجمالي الخامات المخصمة",
                render: (row) => (
                  <button
                    className="text-blue-600 hover:underline"
                    onClick={() => toast.info(`تفاصيل الخامات: ${row.totalDeductedMaterials}`)}
                  >
                    {formatCurrency(row.totalDeductedMaterials)}
                  </button>
                ),
              },
              {
                header: "صافي المستخلص بعد الخامات",
                render: (row) => formatCurrency((row.extractValue || 0) - (row.totalDeductedMaterials || 0)),
              },
              {
                header: "صافي المستخلص بدون استقطاعات",
                render: (row) => formatCurrency(((row.extractValue || 0) - (row.totalDeductedMaterials || 0)) * 0.85),
              },
            ]}
            data={ds.allExtracts}
          />
        )}

        {!ds.allExtracts?.length && !ds.paidExtracts?.length && (
          <EmptyState title="لا توجد مستخلصات" icon={BsCashStack} />
        )}
      </div>
    );
  };

  const renderMaterialsTab = () => {
    const materials = dashboard?.materials;
    if (!materials || materials.items?.length === 0) {
      return <EmptyState title="لا توجد خامات مسكنة" icon={TbBuildingWarehouse} />;
    }

    return (
      <div className="space-y-6">
        {/* Materials Table */}
        <DataTable
          title="الخامات المسكنة"
          icon={TbBuildingWarehouse}
          columns={[
            { header: "نوع الخام", render: (row) => row.materialType || "---" },
            { header: "الكمية", render: (row) => row.quantity || "---" },
            { header: "الإجمالي", render: (row) => formatCurrency(row.value) },
          ]}
          data={materials.items}
        />

        {/* Total Deduction */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="اجمالي الخصم"
            value={formatCurrency(materials.totalDeductedFromExtracts)}
            icon={GiPayMoney}
            color="red"
          />
          <StatCard
            title="اجمالي قيمة الخامات المسكنة"
            value={formatCurrency(materials.totalAllocatedValue)}
            icon={GiReceiveMoney}
            color="green"
          />
          <StatCard
            title="المتبقي من الخامات"
            value={formatCurrency(materials.remainingMaterialValue)}
            icon={FiDollarSign}
            color="blue"
          />
        </div>
      </div>
    );
  };

  const renderVariationsTab = () => {
    const variations = dashboard?.variationOrders || [];
    if (variations.length === 0) {
      return <EmptyState title="لا توجد مذكرات خفض أو رفع" icon={FaExchangeAlt} />;
    }

    return (
      <DataTable
        title="مذكرات الخفض والرفع"
        icon={FaExchangeAlt}
        columns={[
          { header: "النوع", render: (row) => (row.type === "increase" ? "رفع" : "خفض") },
          { header: "القيمة السابقة", render: (row) => formatCurrency(row.previousValue) },
          { header: "القيمة الجديدة", render: (row) => formatCurrency(row.newValue) },
          { header: "الفرق", render: (row) => formatCurrency(row.difference) },
          { header: "رقم المذكرة", render: (row) => row.memoNumber || "---" },
          { header: "التاريخ", render: (row) => formatDate(row.memoDate || row.createdAt) },
          {
            header: "موقف التصديق",
            render: (row) => {
              if (row.approval_status) {
                return formatDate(row.approval_date);
              }
              return (
                <Button
                  size="sm"
                  onClick={() => {
                    setSelectedMemoId(row._id);
                    setIsApprovalModalOpen(true);
                  }}
                >
                  رفع الإخطار
                </Button>
              );
            },
          },
        ]}
        data={variations}
      />
    );
  };

  const renderChangeLogsTab = () => {
    const logs = dashboard?.actionsLog || [];
    if (logs.length === 0) {
      return <EmptyState title="لا توجد سجلات تغيرات" icon={IoMdTime} />;
    }

    return (
      <ol className="relative border-r border-blue-200 dark:border-blue-800 pr-6">
        {logs.map((log, index) => (
          <li key={index} className="mb-8 last:mb-0 relative">
            <span className="absolute -right-3 flex items-center justify-center w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full ring-2 ring-white dark:ring-gray-800">
              <FiCalendar className="text-blue-600 dark:text-blue-400 text-xs" />
            </span>
            <div className="mb-1 text-sm text-gray-500 dark:text-gray-400">
              {new Date(log.createdAt).toLocaleDateString("ar-EG", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}
            </div>
            <div className="mb-2 text-sm text-gray-600 dark:text-gray-400">
              بواسطة: {log.changedBy?.fullNameArabic || log.changedBy?.name || "غير محدد"}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={log.fromStage} />
              <span className="text-gray-400">←</span>
              <StatusBadge status={log.toStage} />
            </div>
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              رقم السجل: {log._id}
            </div>
            {(Array.isArray(log.notes) ? log.notes : [log.notes]).filter(Boolean).length > 0 && (
              <div className="mt-3 space-y-2">
                {(Array.isArray(log.notes) ? log.notes : [log.notes]).filter(Boolean).map((note, noteIdx) => (
                  <p
                    key={noteIdx}
                    className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 p-2 rounded"
                  >
                    {note}
                  </p>
                ))}
              </div>
            )}
            {(log.attachments?.attachment || log.attachments?.boqPdf) && (
              <Button
                variant="outline"
                size="sm"
                icon={<FaDownload />}
                className="mt-3"
                onClick={() => window.open(getFileUrl(log.attachments?.attachment || log.attachments?.boqPdf), "_blank")}
              >
                تحميل المرفق
              </Button>
            )}
          </li>
        ))}
      </ol>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Can action={type === "boq" ? "billOfQuantities:read" : "contracts:read"}>
            <NavLink to={type === "boq" ? "/bill-of-quantitie" : "/contracts"}>
              <Button variant="ghost" size="sm">
                <IoIosArrowForward size={20} />
              </Button>
            </NavLink>
          </Can>
          <PageTitle
            title={getEntityName()}
            subTitle={`تفاصيل ${type === "boq" ? "مقايسة" : "عقد"} ${getCommitteeNumber() || ""}`}
            icon={type === "boq" ? <HiOutlineDocumentReport className="text-3xl" /> : <FaFileContract className="text-3xl" />}
          />
        </div>
        <div className="flex gap-2 items-center">
          {type === "boq" && (
            <>
              <Can
                action={`billOfQuantitie:step:${entity.status}`}
                unitId={handleOrganizationalUnitIDsArray(entity.organizationalUnit)}
              >
                <Button
                  variant="secondary"
                  icon={<FaSquareArrowUpRight />}
                  onClick={() => {
                    setBoqStepDirection("next");
                    setShowBoqStepModal(true);
                  }}
                >
                  رفع المقايسة
                </Button>
              </Can>
              {(entity.status === "TECHNICAL" || entity.status === "GENERAL") && (
                <Can
                  action={`billOfQuantitie:step:${entity.status}`}
                  unitId={handleOrganizationalUnitIDsArray(entity.organizationalUnit)}
                >
                  <Button
                    variant="secondary"
                    icon={<FaBackward />}
                    onClick={() => {
                      setBoqStepDirection("prev");
                      setShowBoqStepModal(true);
                    }}
                  >
                    استيفاء المقايسة
                  </Button>
                </Can>
              )}
            </>
          )}

          {type === "contract" && (
            <>
              {["REVIEW", "TECHNICAL", "GENERAL"].includes(entity.status) && (
                <Can
                  any={[`contracts:step:${entity.status}`, "contracts:update"]}
                  unitId={handleOrganizationalUnitIDsArray(entity.organizationalUnit)}
                >
                  <Button
                    variant="secondary"
                    icon={<FaSquareArrowUpRight />}
                    disabled={contractStepMutation.isPending}
                    onClick={() => {
                      setContractStepDirection("next");
                      setShowContractStepModal(true);
                    }}
                  >
                    رفع العقد
                  </Button>
                </Can>
              )}
              {["TECHNICAL", "GENERAL", "SENT"].includes(entity.status) && (
                <Can
                  any={[`contracts:step:${entity.status}`, "contracts:update"]}
                  unitId={handleOrganizationalUnitIDsArray(entity.organizationalUnit)}
                >
                  <Button
                    variant="secondary"
                    icon={<FaBackward />}
                    disabled={contractStepMutation.isPending}
                    onClick={() => {
                      setContractStepDirection("prev");
                      setShowContractStepModal(true);
                    }}
                  >
                    استيفاء العقد
                  </Button>
                </Can>
              )}
            </>
          )}
        </div>
      </div>

      {/* Status Badge */}
      <div className="flex items-center gap-4">
        <StatusBadge status={entity.status} />
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Sidebar: Basic Info */}
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                {type === "boq" ? <HiOutlineDocumentReport className="text-blue-600" /> : <FaFileContract className="text-blue-600" />}
                {type === "boq" ? "بيانات المقايسة" : "بيانات العقد"}
              </h3>
            </CardHeader>
            <CardBody>
              <InfoRow label="اسم المشروع" value={getProjectName()} icon={FaProjectDiagram} />
              <InfoRow label="اسم الشركة" value={getCompanyName()} icon={FaBuilding} />
              {type === "boq" && (
                <>
                  <InfoRow label="مدة المشروع" value={`${entity.projectDuration} شهر`} icon={FiCalendar} />
                  <InfoRow label="المسطح" value={entity.area} icon={RiRulerLine} />
                  <InfoRow label="سعر الحديد" value={formatCurrency(entity.steelPrice)} icon={GiSteelClaws} />
                  <InfoRow label="سعر الاسمنت" value={formatCurrency(entity.cementPrice)} icon={GiConcreteBag} />
                  <InfoRow label="نسبة التنفيذ" value={`${entity.completionPercentage}%`} icon={FaPercentage} />
                </>
              )}
              <InfoRow label="اسم العقد" value={getEntityName()} icon={FiFileText} />
              <InfoRow label="رقم اللجنة" value={getCommitteeNumber()} icon={FiClipboard} />
              <InfoRow label="رقم العقد" value={getContractNumber()} icon={FiBriefcase} />
              <InfoRow label="قيمة العقد" value={formatCurrency(getContractValue())} icon={FaDollarSign} />
              {type === "contract" && (
                <>
                  <InfoRow label="تاريخ العقد" value={formatDate(entity.contractDate)} icon={FiCalendar} />
                  <InfoRow label="اجمالي المنصرف" value={formatCurrency(entity.totalDisbursed)} icon={FiTrendingUp} />
                  <InfoRow label="المتبقي" value={formatCurrency(entity.remainingValue)} icon={GiReceiveMoney} />
                </>
              )}
              {entity.organizationalUnit?.length > 0 && (
                <InfoRow
                  label="الوحدة التابع لها"
                  value={entity.organizationalUnit.map((u) => u.name).join("، ")}
                  icon={VscReferences}
                />
              )}
              {type === "boq" && entity.committeeNumber && (
                <InfoRow label="رقم اللجنة" value={entity.committeeNumber} icon={FiClipboard} />
              )}
              {type === "boq" && entity.contractNumber && (
                <InfoRow label="رقم العقد" value={entity.contractNumber} icon={FiBriefcase} />
              )}
            </CardBody>
          </Card>
        </div>

        {/* Main Content Area with Tabs */}
        <div className="space-y-6">
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-1 flex gap-1 overflow-x-auto">
            {visibleTabs.map((tab) => (
              <TabButton
                key={tab.id}
                active={safeActiveTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                icon={tab.icon}
                label={tab.label}
              />
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            {!safeActiveTab && <EmptyState title="لا توجد تبويبات متاحة لهذا المستخدم" icon={FiFileText} />}
            {safeActiveTab === "reviewStatus" && renderReviewStatusTab()}
            {safeActiveTab === "documents" && renderDocumentsTab()}
            {safeActiveTab === "disbursement" && renderDisbursementTab()}
            {safeActiveTab === "materials" && renderMaterialsTab()}
            {safeActiveTab === "variations" && renderVariationsTab()}
            {safeActiveTab === "changeLogs" && renderChangeLogsTab()}
          </div>
        </div>
      </div>

      <Modal
        isOpen={isApprovalModalOpen}
        onClose={() => {
          setIsApprovalModalOpen(false);
          setSelectedMemoId(null);
          setApprovalDateInput("");
          setApprovalFileInput(null);
        }}
        title="رفع إخطار تصديق المذكرة"
        size="md"
      >
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (!selectedMemoId || !approvalDateInput || !approvalFileInput) {
              toast.error("يرجى إدخال تاريخ التصديق ورفع ملف الإخطار.");
              return;
            }
            const formData = new FormData();
            formData.append("approvalDate", approvalDateInput);
            formData.append("approvalFile", approvalFileInput);
            const effectiveContractId = type === "boq" ? dashboard?.basicInfo?.contract?._id : id;
            if (!effectiveContractId) {
              toast.error("لم يتم العثور على العقد المرتبط");
              return;
            }
            approveMemoMutation.mutate({
              contractId: effectiveContractId,
              memoId: selectedMemoId,
              payload: formData,
            });
          }}
        >
          <div>
            <label className="block mb-2 text-sm font-medium">تاريخ التصديق</label>
            <input
              type="date"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:bg-gray-800"
              value={approvalDateInput}
              onChange={(e) => setApprovalDateInput(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block mb-2 text-sm font-medium">الاخطار</label>
            <input
              type="file"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 dark:bg-gray-800"
              accept=".pdf,.doc,.docx"
              onChange={(e) => setApprovalFileInput(e.target.files?.[0] || null)}
              required
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={approveMemoMutation.isPending}>
              {approveMemoMutation.isPending ? "جاري الرفع..." : "حفظ"}
            </Button>
          </div>
        </form>
      </Modal>

      {type === "boq" && (
        <StepBillOfQuantitieModal
          billID={id}
          isOpen={showBoqStepModal}
          onClose={() => setShowBoqStepModal(false)}
          step={boqStepDirection}
        />
      )}

      {type === "contract" && (
        <StepActionModal
          isOpen={showContractStepModal}
          onClose={() => setShowContractStepModal(false)}
          title={contractStepDirection === "next" ? "رفع العقد" : "استيفاء العقد"}
          submitLabel={contractStepDirection === "next" ? "رفع للمرحلة التالية" : "إرجاع للاستيفاء"}
          fileLabel="مرفق العقد (اختياري)"
          isSubmitting={contractStepMutation.isPending}
          onSubmit={(payload) =>
            contractStepMutation.mutate({ stepName: contractStepDirection, payload })
          }
        />
      )}
    </div>
  );
}
