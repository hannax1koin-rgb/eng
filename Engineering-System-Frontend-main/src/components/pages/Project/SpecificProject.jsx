import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { NavLink, useParams, useSearchParams } from "react-router";
import { getProject, getProjectDashboard } from "../../../api/projectApi";
import Loading from "../../common/Loading/Loading";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Can from "../../common/Can/Can";
import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import formatDate from "../../../utils/formatDate";
import getFileUrl from "../../../utils/getDownladLink";
import NotFound from "../NotFound/NotFound";
import AddProtocolModal from "./AddProtocolModal";
import ProtocolCard from "./ProtocolCard";
import ContractPermissionModal from "./ContractPermissionModal";
import ContractPermissionCard from "./ContractPermissionCard";
import WithdrawalPermissionCard from "./WithdrawalPermissionCard";
import WithdrawalPermissionModal from "./WithdrawalPermissionModal";
import FinancialAllocationModal from "./FinancialAllocationModal";
import FinancialAllocationCard from "./FinancialAllocationCard";
import EstimatedCostModal from "./EstimatedCostModal";
import EstimatedCostCard from "./EstimatedCostCard";
import AdditionalFilesModal from "./AdditionalFilesModal";
import ProjectFinancialTransferModal from "./ProjectFinancialTransferModal";
import ProjectFinancialTransferList from "./ProjectFinancialTransferList";
import ProjectPanelModal from "./ProjectPanelModal";
import ProjectPanelList from "./ProjectPanelList";
import ProjectDeliveryForm from "./ProjectDeliveryForm";
import ProjectSourceLinksForm from "./ProjectSourceLinksForm";
import ProjectSoilReportForm from "./ProjectSoilReportForm";
import { updateImplementationRate, updateProtocol } from '../../../api/protocolsAPI.js';
import { createPaymentOrder } from '../../../api/paymentOrder.js';
import Modal from '../../ui/Modal/Modal';
import Input from '../../ui/Input/Input';
import FileInput from '../../ui/FileInput/FileInput';
import toast from 'react-hot-toast';

// Icons
import {
  IoIosArrowForward,
  IoIosArrowDown,
  IoIosArrowUp,
  IoMdSwap,
  IoMdDocument,
  IoMdGrid,
  IoMdPeople,
} from "react-icons/io";
import { MdOutlineAssignmentTurnedIn } from "react-icons/md";
import {
  FaDollarSign,
  FaDownload,
  FaFile,
  FaFileVideo,
  FaPlus,
  FaFilePdf,
  FaFileImage,
} from "react-icons/fa";
import {
  FiCalendar,
  FiMapPin,
  FiUser,
  FiFileText,
  FiBriefcase,
  FiClipboard,
  FiCreditCard,
  FiPercent,
  FiPieChart,
} from "react-icons/fi";
import { RiBuilding2Line, RiRulerLine } from "react-icons/ri";
import { TbCrosshair } from "react-icons/tb";
import { VscReferences } from "react-icons/vsc";
import { BsFileText, BsCashStack } from "react-icons/bs";
import { HiOutlineDocumentReport } from "react-icons/hi";
import { GiGroundSprout } from "react-icons/gi";

// Tab Button Component
const TabButton = ({ active, onClick, icon: Icon, label }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-6 py-3 font-medium text-sm transition-all duration-200 rounded-t-lg border-b-2 ${
      active
        ? "border-blue-600 text-blue-600 bg-blue-50 dark:bg-blue-900/20 dark:text-blue-400 dark:border-blue-400"
        : "border-transparent text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200 hover:border-gray-300"
    }`}
  >
    <Icon className="text-lg" />
    {label}
  </button>
);

// Stat Card Component
const StatCard = ({ title, value, icon: Icon, color = "blue", subtitle, subvalue }) => {
  const colorClasses = {
    blue: "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400",
    green: "bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400",
    purple: "bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400",
    orange: "bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400",
    emerald: "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400",
    cyan: "bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400",
    indigo: "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400",
    amber: "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400",
    red: "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400",
    yellow: "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400"
  };

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{title}</p>
          <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
          {subtitle && (
            <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
              <span>{subtitle}: </span>
              <span className="font-medium text-gray-700 dark:text-gray-300">{subvalue}</span>
            </div>
          )}
        </div>
        <div className={`p-3 rounded-lg ${colorClasses[color]}`}>
          <Icon className="text-xl" />
        </div>
      </div>
    </div>
  );
};

// Info Row Component
const InfoRow = ({ label, value, icon: Icon, className = "" }) => (
  <div className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${className}`}>
    {Icon && <Icon className="text-gray-400 mt-1 text-lg flex-shrink-0" />}
    <div className="flex-1">
      <span className="text-sm text-gray-500 dark:text-gray-400 block mb-1">{label}</span>
      <span className="text-gray-900 dark:text-white font-medium">{value || "----"}</span>
    </div>
  </div>
);

const handleUpdatePercentage = async (id, data) => {
  try {
    await updateImplementationRate({ id, data });
  } catch (error) {
    throw error;
  }
};

// Document Card Component
const DocumentCard = ({ title, file, icon: Icon, onReplace, canReplace }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <Icon className="text-gray-400 text-xl flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
          {title}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {file?.split("/").pop()?.split("-")[1] || ""}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2 flex-shrink-0">
      <Button
        variant="outline"
        size="sm"
        onClick={() => file && window.open(getFileUrl(file), "_blank")}
        icon={<FaDownload />}
      />
      {canReplace && onReplace && (
        <Button
          variant="outline"
          size="sm"
          onClick={onReplace}
          icon={<IoMdSwap />}
        />
      )}
    </div>
  </div>
);

// Empty State Component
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

// Data Table Component
const DataTable = ({ columns, data, title, icon: Icon }) => {
  if (!data || data.length === 0) return null;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      {title && (
        <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            {Icon && <Icon className="text-blue-600" />}
            {title}
          </h3>
        </div>
      )}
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

// Helper functions
const handleOrganizationalUnitIDsArray = (organizationalUnits) => {
  return organizationalUnits?.map((ou) => ou._id);
};

const formatCurrency = (value) => {
  if (!value && value !== 0) return "----";
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + "";
};

const getStatusColor = (status) => {
  switch(status) {
    case "STUDY": return "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200";
    case "ONGOING": return "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400 border-yellow-200";
    case "COMPLETED": return "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200";
    default: return "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400 border-gray-200";
  }
};

const getStatusText = (status) => {
  switch(status) {
    case "STUDY": return "دراسة";
    case "ONGOING": return "جاري";
    case "COMPLETED": return "منتهي";
    default: return status;
  }
};

const getContractingPartyText = (party) => {
  switch(party) {
    case "CIVILIAN": return "جهة مدنية";
    case "MILITARY": return "جهة قوات مسلحة";
    case "BUDGET": return "جهة موازنة";
    default: return party;
  }
};

export default function SpecificProject() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab") || "dashboard";
  const [modalFor, setModalFor] = useState("presentationFile");
  const [showAdditionalFilesModal, setShowAdditionalFilesModal] = useState(false);
  const [showEstimatedCostModal, setShowEstimatedCostModal] = useState(false);
  const [modeEstimatedCostModal, setModeEstimatedCostModal] = useState("create");
  const [estimatedCostData, setEstimatedCostData] = useState(null);
  const [showFinancialAllocationsModal, setShowFinancialAllocationsModal] = useState(false);
  const [modeFinancialAllocationsModal, setModeFinancialAllocationsModal] = useState("create");
  const [financialAllocationsData, setFinancialAllocationsData] = useState(null);
  const [showWithdrawalPermissionModal, setShowWithdrawalPermissionModal] = useState(false);
  const [modeWithdrawalPermissionModal, setModeWithdrawalPermissionModal] = useState("create");
  const [withdrawalPermissionData, setWithdrawalPermissionData] = useState(null);
  const [showContractPermissionModal, setShowContractPermissionModal] = useState(false);
  const [modeContractPermissionModal, setModeContractPermissionModal] = useState("create");
  const [contractPermissionData, setContractPermissionData] = useState(null);
  const [showProtocolModal, setShowProtocolModal] = useState(false);
  const [modeProtocolModal, setModeProtocolModal] = useState("create");
  const [protocolData, setProtocolData] = useState(null);
  const [protocolModalInitialStep, setProtocolModalInitialStep] = useState(1);
  const [protocolModalLockedStep, setProtocolModalLockedStep] = useState(null);
  const [showFinancialTransferModal, setShowFinancialTransferModal] = useState(false);
  const [modeFinancialTransferModal, setModeFinancialTransferModal] = useState("create");
  const [financialTransferData, setFinancialTransferData] = useState(null);
  const [showPanelModal, setShowPanelModal] = useState(false);
  const [modePanelModal, setModePanelModal] = useState("create");
  const [panelData, setPanelData] = useState(null);
  const [showPaymentOrderCreateModal, setShowPaymentOrderCreateModal] = useState(false);
  const [paymentOrderFormData, setPaymentOrderFormData] = useState({
    protocol: "",
    number: "",
    value: "",
    date: new Date().toISOString().split("T")[0],
    file: null,
  });
  const [showFinalExtractModal, setShowFinalExtractModal] = useState(false);
  const [finalExtractFormData, setFinalExtractFormData] = useState({
    protocol: "",
    finalExtractValue: "",
    finalExtractDate: new Date().toISOString().split("T")[0],
    finalExtractFile1: null,
    finalExtractFile2: null,
  });

  const handleAddPanel = () => {
    setModePanelModal("create");
    setPanelData(null);
    setShowPanelModal(true);
  };

  const handleAddV2 = (panel) => {
    setModePanelModal("update");
    setPanelData(panel);
    setShowPanelModal(true);
  };

  const handleAddFinancialTransfer = () => {
    setModeFinancialTransferModal("create");
    setFinancialTransferData(null);
    setShowFinancialTransferModal(true);
  };

  // State for collapsible sections
  const [openSections, setOpenSections] = useState({
    protocols: false,
    extracts: false,
    companies: false,
    contractPermissions: false,
    withdrawalPermissions: false,
    transfers: false,
  });

  const toggleSection = (section) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const { id } = useParams();

  // Main project query (used for sidebar info and other tabs)
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["project", id],
    queryFn: () => getProject(id),
    select: (res) => res.data,
  });

  // Dashboard data query (only enabled when dashboard tab is active)
  const { data: dashboardData, isLoading: dashboardLoading } = useQuery({
    queryKey: ["projectDashboard", id],
    queryFn: () => getProjectDashboard(id),
    select: (res) => res.data,
    enabled: requestedTab === "dashboard" || !requestedTab,
  });

  const { mutate: createPaymentOrderMutate, isPending: creatingPaymentOrder } = useMutation({
    mutationFn: createPaymentOrder,
    onSuccess: () => {
      toast.success("تم إضافة أمر الدفع بنجاح");
      setShowPaymentOrderCreateModal(false);
      setPaymentOrderFormData({
        protocol: data?.protocols?.[0]?._id || "",
        number: "",
        value: "",
        date: new Date().toISOString().split("T")[0],
        file: null,
      });
      queryClient.invalidateQueries({ queryKey: ["project", id] });
      refetch();
    },
    onError: () => toast.error("حدث خطأ أثناء إضافة أمر الدفع"),
  });
  const { mutate: updateFinalExtractMutate, isPending: updatingFinalExtract } = useMutation({
    mutationFn: updateProtocol,
    onSuccess: () => {
      toast.success("تم حفظ بيانات المستخلص الختامي بنجاح");
      setShowFinalExtractModal(false);
      setFinalExtractFormData({
        protocol: "",
        finalExtractValue: "",
        finalExtractDate: new Date().toISOString().split("T")[0],
        finalExtractFile1: null,
        finalExtractFile2: null,
      });
      queryClient.invalidateQueries({ queryKey: ["project", id] });
      refetch();
    },
    onError: () => toast.error("حدث خطأ أثناء حفظ بيانات المستخلص الختامي"),
  });

  if (isLoading) return <Loading />;
  if (isError || data == null) return <NotFound />;

  // Tabs configuration (depends on project type from main query)
  const tabs = [
    { id: "dashboard", label: "البيانات الاساسية", icon: IoMdGrid },
    { id: "files", label: "المستندات", icon: BsFileText },
    ...(data.contractingParty !== "MILITARY" ? [
      { id: "contractPermissions", label: "صلاحيات التعاقد", icon: FiBriefcase },
      { id: "withdrawalPermissions", label: "صلاحيات الصرف", icon: FiCreditCard }
    ] : []),
    {
      id: "financialAllocations",
      label: data.contractingParty === "CIVILIAN" ? "الوارد" : "تخصصات مالية",
      icon: BsCashStack
    },
    ...(data.contractingParty !== "CIVILIAN" ? [
      { id: "estimatedCost", label: "التكلفة التقديرية", icon: FiPercent },
    ] : []),
    ...(data.contractingParty === "CIVILIAN" ? [
      { id: "protocols", label: "البروتوكلات", icon: IoMdDocument },
      { id: "paymentOrders", label: "اوامر الدفع", icon: FiCreditCard },
      { id: "finalExtract", label: "المستخلص الختامي", icon: FiFileText }
    ] : []),
    { id: "financialtransfers", label: "التحويلات المالية", icon: IoMdSwap },
    { id: "sourceLinks", label: "الربط علي المصادر", icon: VscReferences },
    { id: "soilReport", label: "تقرير التربة", icon: GiGroundSprout },
    { id: "panels", label: "اللوحات", icon: IoMdDocument },
    { id: "delivery", label: "بيانات التسليم", icon: MdOutlineAssignmentTurnedIn },
  ];

  const activeTab = tabs.some((tabItem) => tabItem.id === requestedTab)
    ? requestedTab
    : "dashboard";

  const protocols = data?.protocols || [];
  const requestedProtocolId = searchParams.get("protocolId") || "all";
  const selectedProtocol =
    protocols.find((protocol) => protocol._id === requestedProtocolId) || null;

  // ==================== DASHBOARD TAB RENDER ====================
  const renderDashboardTab = () => {
    if (dashboardLoading) return <Loading />;
    if (!dashboardData) return <p className="text-center text-gray-500 py-8">لا توجد بيانات للعرض</p>;

    // Destructure dashboard data
    const {
      contracts = [],
      boqs = [],
      extracts = [],
      contractDisburseStatus = {},
      permissions = {},
      transfers = {},
      civilian,
      militaryBudget,
    } = dashboardData;

    const getCompanyId = (company) => {
      if (!company) return null;
      if (typeof company === "string") return company;
      return company._id || null;
    };

    const getBoqValue = (boq) => boq?.disciplines?.reduce((sum, dis) => sum + (dis.amount || 0), 0) || 0;

    // Build companies list from contracts and boqs
    const companiesMap = new Map();
    contracts.forEach(contract => {
      const company = contract.company;
      if (!company) return;
      const companyId = getCompanyId(company);
      if (!companyId) return;
      if (!companiesMap.has(companyId)) {
        companiesMap.set(companyId, {
          _id: companyId,
          name: company.name || company.companyName || 'غير معروف',
          contracts: [],
          boqs: []
        });
      }
      companiesMap.get(companyId).contracts.push(contract);
    });

    boqs.forEach(boq => {
      const company = boq.company;
      if (!company) return;
      const companyId = getCompanyId(company);
      if (!companyId) return;
      if (!companiesMap.has(companyId)) {
        companiesMap.set(companyId, {
          _id: companyId,
          name: company.name || 'غير معروف',
          contracts: [],
          boqs: []
        });
      }
      companiesMap.get(companyId).boqs.push(boq);
    });
    const companiesList = Array.from(companiesMap.values()).map((companyRow) => {
      const companyId = companyRow._id?.toString();
      const contractDisbursed = contracts
        .filter((contract) => getCompanyId(contract.company)?.toString() === companyId)
        .reduce((sum, contract) => sum + (contract.contractValue || 0), 0);
      const boqDisbursed = boqs
        .filter((boq) => getCompanyId(boq.company)?.toString() === companyId)
        .reduce((sum, boq) => sum + getBoqValue(boq), 0);
      const extractsDisbursed = extracts
        .filter((extract) => {
          const extractCompanyId = getCompanyId(extract.company);
          const contractCompanyId = getCompanyId(extract.contract?.company);
          return extractCompanyId?.toString() === companyId || contractCompanyId?.toString() === companyId;
        })
        .reduce((sum, extract) => sum + (extract.extractValue || 0), 0);

      const contractActualDisbursed = contracts
        .filter((contract) => getCompanyId(contract.company)?.toString() === companyId && contract.subUnit === "تم الصرف")
        .reduce((sum, contract) => sum + (contract.contractValue || 0), 0);
      const boqActualDisbursed = boqs
        .filter((boq) => getCompanyId(boq.company)?.toString() === companyId && boq.subUnit === "تم الصرف")
        .reduce((sum, boq) => sum + getBoqValue(boq), 0);
      const extractsActualDisbursed = extracts
        .filter((extract) => {
          const extractCompanyId = getCompanyId(extract.company);
          const contractCompanyId = getCompanyId(extract.contract?.company);
          const isCompanyMatched = extractCompanyId?.toString() === companyId || contractCompanyId?.toString() === companyId;
          return isCompanyMatched && extract.subUnit === "تم الصرف";
        })
        .reduce((sum, extract) => sum + (extract.extractValue || 0), 0);

      return {
        ...companyRow,
        totalDisbursed: contractDisbursed + boqDisbursed + extractsDisbursed,
        totalActualDisbursed: contractActualDisbursed + boqActualDisbursed + extractsActualDisbursed,
      };
    });

    // Common calculations
    const totalActualDisbursed = extracts
      .filter(ext => ext.status === "SENT")
      .reduce((sum, ext) => sum + (ext.extractValue || 0), 0);

    const pendingDisbursements = extracts
      .filter(ext => ext.status !== "SENT")
      .reduce((sum, ext) => sum + (ext.extractValue || 0), 0);

    const totalDeductedMaterials = extracts.reduce((sum, ext) => {
      const materialsSum = ext.materials?.reduce((matSum, mat) => matSum + (mat.currentDeductionQuantity || 0), 0) || 0;
      return sum + materialsSum;
    }, 0);

    const totalContractValue = contracts.reduce((sum, c) => sum + (c.contractValue || 0), 0);
    const totalBoqValue = boqs.reduce((sum, b) => {
      const disciplinesSum = b.disciplines?.reduce((disSum, dis) => disSum + (dis.amount || 0), 0) || 0;
      return sum + disciplinesSum;
    }, 0);
    const totalContractsAndBoqs = totalContractValue + totalBoqValue;

    // Civilian specific calculations
    let totalProtocolDue = 0;
    let totalExecutionDue = 0;
    if (civilian?.protocols) {
      totalProtocolDue = civilian.protocols.reduce((sum, p) => {
        const wp = p.cashFlows?.[0]?.withdrawalPercentage || 0;
        return sum + (p.value * wp / 100);
      }, 0);
      totalExecutionDue = civilian.protocols.reduce((sum, p) => {
        const ep = p.currentPercentage || p.cashFlows?.[0]?.completionPercentage || 0;
        return sum + (p.value * ep / 100);
      }, 0);
    }

    // Non-civilian totals from militaryBudget
    const totalEstimatedCost = militaryBudget?.totalEstimatedCost || 0;
    const totalFinancialAllocation = militaryBudget?.totalFinancialAllocation || 0;

    // Permissions totals
    const totalContractPermissions = permissions.totalContractPermission || 0;
    const totalWithdrawalPermissions = permissions.totalWithdrawalPermission || 0;

    // For civilian
    const projectValue = civilian?.totalProtocolValue || 0;
    const remainingToContract = projectValue - totalContractPermissions;
    const remainingToWithdraw = projectValue - totalWithdrawalPermissions;

    // For non-civilian
    const remainingToContractNonCivilian = totalEstimatedCost - totalContractPermissions;
    const remainingToWithdrawNonCivilian = totalFinancialAllocation - totalWithdrawalPermissions;

    return (
      <div className="space-y-8">
        {/* 1. الموقف المالي للمشروع */}
        {data.contractingParty === "CIVILIAN" ? (
          <section>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <FiPieChart className="text-blue-600" />
              الموقف المالي للمشروع
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <StatCard title="قيمة المشروع" value={formatCurrency(projectValue)} icon={FaDollarSign} color="blue" />
              <StatCard title="المتاح للتعاقد" value={formatCurrency(totalContractPermissions)} icon={FiBriefcase} color="green" />
              <StatCard title="المتبقي للتعاقد" value={formatCurrency(remainingToContract)} icon={FiPercent} color="orange" />
              <StatCard title="الوارد" value={formatCurrency(civilian?.totalCashFlowReceived || 0)} icon={BsCashStack} color="purple" />
              <StatCard title="المتاح للصرف" value={formatCurrency(totalWithdrawalPermissions)} icon={FiCreditCard} color="emerald" />
              <StatCard title="المتبقي للصرف" value={formatCurrency(remainingToWithdraw)} icon={FiPercent} color="amber" />
              <StatCard title="المستحق طبقا للبروتوكولات" value={formatCurrency(totalProtocolDue)} icon={FiPercent} color="amber" />
              <StatCard title="المستحق طبقا للتنفيذ" value={formatCurrency(totalExecutionDue)} icon={FiPercent} color="amber" />
            </div>

            {civilian?.protocols?.length > 0 && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-md font-semibold flex items-center gap-2">
                    <IoMdDocument className="text-blue-600" />
                    تفاصيل البروتوكولات
                  </h4>
                  <button
                    onClick={() => toggleSection('protocols')}
                    className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
                  >
                    {openSections.protocols ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
                  </button>
                </div>
                {openSections.protocols && (
                  <DataTable
                    title=""
                    icon={IoMdDocument}
                    columns={[
                      { header: "اسم البروتوكول", render: (row) => row.name },
                      { header: "القيمة", render: (row) => formatCurrency(row.value) },
                      {
                        header: "نسبة الصرف %",
                        render: (row) => `${row.cashFlows?.[0]?.withdrawalPercentage || 0}%`,
                      },
                      {
                        header: "نسبة التنفيذ %",
                        render: (row) => `${row.currentPercentage || row.cashFlows?.[0]?.completionPercentage || 0}%`,
                      },
                      {
                        header: "المستحق (بروتوكول)",
                        render: (row) => {
                          const wp = row.cashFlows?.[0]?.withdrawalPercentage || 0;
                          return formatCurrency(row.value * wp / 100);
                        }
                      },
                      {
                        header: "المستحق (تنفيذي)",
                        render: (row) => {
                          const ep = row.currentPercentage || row.cashFlows?.[0]?.completionPercentage || 0;
                          return formatCurrency(row.value * ep / 100);
                        }
                      },
                    ]}
                    data={civilian.protocols}
                  />
                )}
              </div>
            )}
          </section>
        ) : (
          <section>
            <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
              <FiPieChart className="text-blue-600" />
              الموقف المالي للمشروع
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <StatCard title="التكلفة التقديرية" value={formatCurrency(totalEstimatedCost)} icon={FaDollarSign} color="blue" />
              <StatCard title="المتاح للتعاقد" value={formatCurrency(totalContractPermissions)} icon={FiBriefcase} color="green" />
              <StatCard title="المتبقي للتعاقد" value={formatCurrency(remainingToContractNonCivilian)} icon={FiPercent} color="orange" />
              <StatCard title="المخصص المالي" value={formatCurrency(totalFinancialAllocation)} icon={BsCashStack} color="purple" />
              <StatCard title="المتاح للصرف" value={formatCurrency(totalWithdrawalPermissions)} icon={FiCreditCard} color="emerald" />
              <StatCard title="المتبقي للصرف" value={formatCurrency(remainingToWithdrawNonCivilian)} icon={FiPercent} color="amber" />
            </div>
          </section>
        )}

        {/* 2. موقف التعاقد والصرف (مشترك) */}
        <section>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <FiBriefcase className="text-blue-600" />
            موقف التعاقد والصرف
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* عدد العقود والمقايسات */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">عدد العقود والمقايسات</p>
                  <div className="flex gap-6 mt-2">
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">العقود</span>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{contracts.length}</p>
                    </div>
                    <div>
                      <span className="text-xs text-gray-500 dark:text-gray-400">المقايسات</span>
                      <p className="text-xl font-bold text-gray-900 dark:text-white">{boqs.length}</p>
                    </div>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                  <FiFileText className="text-xl" />
                </div>
              </div>
            </div>

            {/* قيمة العقود والمقايسات */}
            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">قيمة العقود والمقايسات</p>
                  <p className="text-2xl font-bold text-gray-900 dark:text-white">{formatCurrency(totalContractsAndBoqs)}</p>
                  <div className="mt-2 text-xs text-gray-500 dark:text-gray-400">
                    <div>عقود: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(totalContractValue)}</span></div>
                    <div>مقايسات: <span className="font-medium text-gray-700 dark:text-gray-300">{formatCurrency(totalBoqValue)}</span></div>
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400">
                  <BsCashStack className="text-xl" />
                </div>
              </div>
            </div>

            <StatCard
              title="قيمة التعاقد الفعلي"
              value={formatCurrency(contractDisburseStatus?.contractedBOQValue)}
              icon={HiOutlineDocumentReport}
              color="purple"
            />
            <StatCard
              title="المنصرف الفعلي"
              value={formatCurrency(totalActualDisbursed)}
              icon={BsCashStack}
              color="emerald"
              subtitle="آخر مستخلصات تم صرفها"
            />
            <StatCard
              title="استمارات الصرف"
              value={formatCurrency(pendingDisbursements)}
              icon={FiFileText}
              color="yellow"
              subtitle="مستخلصات لم تصرف بعد"
            />
            <StatCard
              title="الخامات المخصمة"
              value={formatCurrency(totalDeductedMaterials)}
              icon={FiClipboard}
              color="red"
            />
          </div>
        </section>

        {/* 3. تفاصيل المستخلصات */}
        {extracts.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <FiFileText className="text-blue-600" />
                تفاصيل المستخلصات
              </h3>
              <button
                onClick={() => toggleSection('extracts')}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
              >
                {openSections.extracts ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
              </button>
            </div>
            {openSections.extracts && (
              <DataTable
                title=""
                icon={FiFileText}
                columns={[
                  { header: "العقد", render: (row) => row.contract?.billOfQuantities?.name || '---' },
                  { header: "رقم المستخلص", render: (row) => row.paymentNumber || '---' },
                  { header: "اسم الشركة", render: (row) => row.contract?.company?.companyName || row.company?.companyName || row.company?.name || '---' },
                  { header: "القيمة", render: (row) => formatCurrency(row.extractValue) },
                  { header: "النوع", render: (row) => row.extractType },
                  { header: "تاريخ الدفع", render: (row) => row.createdAt ? formatDate(row.createdAt) : '---' },
                  {
                    header: "الحالة", render: (row) => {
                      let statusText = 'آخر';
                      if (row.status === "SENT") statusText = 'معتمد';
                      else if (row.status === "REVIEW") statusText = 'قيد المراجعة';
                      else if (row.status === "TECHNICAL") statusText = 'مراجعة فنية';
                      else if (row.status === "GENERAL") statusText = 'مراجعة عامة';
                      return (
                        <span className={`px-2 py-1 rounded text-xs ${row.status === "SENT"
                            ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400'
                            : row.status === "REVIEW" || row.status === "TECHNICAL" || row.status === "GENERAL"
                              ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400'
                              : 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400'
                          }`}>
                          {statusText}
                        </span>
                      );
                    }
                  },
                ]}
                data={extracts}
              />
            )}
          </section>
        )}

        {/* 4. تفاصيل الخامات المخصمة */}
        {extracts.some(ext => ext.materials?.length > 0) && (
          <section>
            <DataTable
              title="تفاصيل الخامات المخصمة"
              icon={FiClipboard}
              columns={[
                { header: "العقد", render: (row) => row.contract?.bill?.contractNumber || '---' },
                { header: "الخامة", render: (row) => row.materialName },
                { header: "القيمة", render: (row) => formatCurrency(row.currentDeductionQuantity) },
              ]}
              data={extracts.flatMap(ext =>
                ext.materials?.map(mat => ({
                  contract: ext.contract,
                  materialName: mat.materialName,
                  currentDeductionQuantity: mat.currentDeductionQuantity
                })) || []
              )}
            />
          </section>
        )}

        {/* 5. الشركات المتعاقدة */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <IoMdPeople className="text-blue-600" />
              الشركات المتعاقدة
            </h3>
            <button
              onClick={() => toggleSection('companies')}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              {openSections.companies ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
            </button>
          </div>
          {openSections.companies && (
            companiesList.length > 0 ? (
              <DataTable
                title=""
                icon={IoMdPeople}
                columns={[
                  { header: "اسم الشركة", render: (row) => row.name },
                  { header: "عدد العقود", render: (row) => row.contracts.length },
                  {
                    header: "قيمة العقود",
                    render: (row) => formatCurrency(row.contracts.reduce((sum, c) => sum + (c.contractValue || 0), 0))
                  },
                  { header: "عدد المقايسات", render: (row) => row.boqs.length },
                  {
                    header: "قيمة المقايسات",
                    render: (row) => {
                      const boqTotal = row.boqs.reduce((sum, b) => {
                        const disciplinesSum = b.disciplines?.reduce((disSum, dis) => disSum + (dis.amount || 0), 0) || 0;
                        return sum + disciplinesSum;
                      }, 0);
                      return formatCurrency(boqTotal);
                    }
                  },
                  {
                    header: "الإجمالي الكلي",
                    render: (row) => {
                      const contractTotal = row.contracts.reduce((sum, c) => sum + (c.contractValue || 0), 0);
                      const boqTotal = row.boqs.reduce((sum, b) => sum + getBoqValue(b), 0);
                      return formatCurrency(contractTotal + boqTotal);
                    }
                  },
                  {
                    header: "المنصرف",
                    render: (row) => formatCurrency(row.totalDisbursed || 0)
                  },
                  {
                    header: "المنصرف الفعلي",
                    render: (row) => formatCurrency(row.totalActualDisbursed || 0)
                  },
                ]}
                data={companiesList}
              />
            ) : (
              <EmptyState title="لا توجد شركات" icon={IoMdPeople} />
            )
          )}
        </section>

        {/* 6. التحويلات المالية */}
        {transfers?.transfers?.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2">
                <IoMdSwap className="text-blue-600" />
                التحويلات المالية
              </h3>
              <button
                onClick={() => toggleSection('transfers')}
                className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
              >
                {openSections.transfers ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
              </button>
            </div>
            {openSections.transfers && (
              <DataTable
                title=""
                icon={IoMdSwap}
                columns={[
                  { header: "النوع", key: "type" },
                  { header: "المشروع المرتبط", render: (row) => row.relatedProject?.name || '---' },
                  { header: "القيمة", render: (row) => formatCurrency(row.value) },
                  { header: "التاريخ", render: (row) => row.date ? formatDate(row.date) : '---' },
                ]}
                data={transfers.transfers}
              />
            )}
          </section>
        )}

        {/* 7. صلاحيات بالتعاقد */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FiBriefcase className="text-blue-600" />
              صلاحيات التعاقد
            </h3>
            <button
              onClick={() => toggleSection('contractPermissions')}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              {openSections.contractPermissions ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
            </button>
          </div>
          {openSections.contractPermissions && (
            permissions.contractPermissions?.length > 0 ? (
              <DataTable
                title=""
                icon={FiBriefcase}
                columns={[
                  { header: "القيمة", render: (row) => formatCurrency(row.value) },
                  { header: "التاريخ", render: (row) => row.date ? formatDate(row.date) : '---' },
                ]}
                data={permissions.contractPermissions}
              />
            ) : (
              <EmptyState title="لا توجد صلاحيات تعاقد" icon={FiBriefcase} />
            )
          )}
        </section>

        {/* 8. صلاحيات بالصرف */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FiCreditCard className="text-blue-600" />
              صلاحيات الصرف
            </h3>
            <button
              onClick={() => toggleSection('withdrawalPermissions')}
              className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            >
              {openSections.withdrawalPermissions ? <IoIosArrowUp size={20} /> : <IoIosArrowDown size={20} />}
            </button>
          </div>
          {openSections.withdrawalPermissions && (
            permissions.withdrawalPermissions?.length > 0 ? (
              <DataTable
                title=""
                icon={FiCreditCard}
                columns={[
                  { header: "القيمة", render: (row) => formatCurrency(row.value) },
                  { header: "التاريخ", render: (row) => row.date ? formatDate(row.date) : '---' },
                ]}
                data={permissions.withdrawalPermissions}
              />
            ) : (
              <EmptyState title="لا توجد صلاحيات صرف" icon={FiCreditCard} />
            )
          )}
        </section>
      </div>
    );
  };

  // Files tab component (unchanged, uses main project data)
  const renderFilesTab = () => (
    <div className="space-y-6">
      {/* Main Files Section */}
      <Card className="bg-white dark:bg-gray-800">
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FaFile className="text-blue-600" />
            الملفات الرئيسية
          </h3>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Site Handover File */}
            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FaFilePdf className="text-red-500 text-xl" />
                  <span className="font-medium">ملف استلام الموقع</span>
                </div>
                {data.siteHandoverFile ? (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">موجود</span>
                ) : (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">غير موجود</span>
                )}
              </div>

              {data.siteHandoverFile ? (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate flex-1 ml-2">
                    {data.siteHandoverFile.split("/").pop()?.split("-")[1] || ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getFileUrl(data.siteHandoverFile), "_blank")}
                      icon={<FaDownload />}
                    />
                    <Can
                      action={"projects:update:siteHandoverFile"}
                      unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalFor("siteHandoverFile");
                          setShowAdditionalFilesModal(true);
                        }}
                        icon={<IoMdSwap />}
                      />
                    </Can>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center">
                  <Can
                    action={"projects:update:siteHandoverFile"}
                    unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<FaPlus />}
                      onClick={() => {
                        setModalFor("siteHandoverFile");
                        setShowAdditionalFilesModal(true);
                      }}
                    >
                      إضافة ملف
                    </Button>
                  </Can>
                </div>
              )}
            </div>

            {/* Network Budget File */}
            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FaFilePdf className="text-red-500 text-xl" />
                  <span className="font-medium">ملف الميزانية الشبكة</span>
                </div>
                {data.networkBudgetFile ? (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">موجود</span>
                ) : (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">غير موجود</span>
                )}
              </div>

              {data.networkBudgetFile ? (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate flex-1 ml-2">
                    {data.networkBudgetFile.split("/").pop()?.split("-")[1] || ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getFileUrl(data.networkBudgetFile), "_blank")}
                      icon={<FaDownload />}
                    />
                    <Can
                      action={"projects:update:networkBudgetFile"}
                      unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalFor("networkBudgetFile");
                          setShowAdditionalFilesModal(true);
                        }}
                        icon={<IoMdSwap />}
                      />
                    </Can>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center">
                  <Can
                    action={"projects:update:networkBudgetFile"}
                    unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<FaPlus />}
                      onClick={() => {
                        setModalFor("networkBudgetFile");
                        setShowAdditionalFilesModal(true);
                      }}
                    >
                      إضافة ملف
                    </Button>
                  </Can>
                </div>
              )}
            </div>

            {/* Estimated Cost File */}
            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FaFilePdf className="text-red-500 text-xl" />
                  <span className="font-medium">ملف التكلفة التقديرية</span>
                </div>
                {data.estimatedCost?.file ? (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">موجود</span>
                ) : (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">غير موجود</span>
                )}
              </div>

              {data.estimatedCost?.file ? (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate flex-1 ml-2">
                    {data.estimatedCost.file.split("/").pop()?.split("-")[1] || ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getFileUrl(data.estimatedCost.file), "_blank")}
                      icon={<FaDownload />}
                    />
                    <Can
                      action={"projects:update:estimatedCostFile"}
                      unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalFor("estimatedCostFile");
                          setShowAdditionalFilesModal(true);
                        }}
                        icon={<IoMdSwap />}
                      />
                    </Can>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center">
                  <Can
                    action={"projects:update:estimatedCostFile"}
                    unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<FaPlus />}
                      onClick={() => {
                        setModalFor("estimatedCostFile");
                        setShowAdditionalFilesModal(true);
                      }}
                    >
                      إضافة ملف
                    </Button>
                  </Can>
                </div>
              )}
            </div>

            {/* Security Approval File - Only for non-civilian */}
            {data.contractingParty !== "CIVILIAN" && (
              <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <FaFilePdf className="text-red-500 text-xl" />
                    <span className="font-medium">ملف تصديق الأمانة</span>
                  </div>
                  {data.securityApprovalFile ? (
                    <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">موجود</span>
                  ) : (
                    <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">غير موجود</span>
                  )}
                </div>

                {data.securityApprovalFile ? (
                  <div className="flex items-center justify-between">
                    <p className="text-sm text-gray-600 dark:text-gray-400 truncate flex-1 ml-2">
                      {data.securityApprovalFile.split("/").pop()?.split("-")[1] || ""}
                    </p>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => window.open(getFileUrl(data.securityApprovalFile), "_blank")}
                        icon={<FaDownload />}
                      />
                      <Can
                        action={"projects:update:securityApprovalFile"}
                        unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                      >
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setModalFor("securityApprovalFile");
                            setShowAdditionalFilesModal(true);
                          }}
                          icon={<IoMdSwap />}
                        />
                      </Can>
                    </div>
                  </div>
                ) : (
                  <div className="flex justify-center">
                    <Can
                      action={"projects:update:securityApprovalFile"}
                      unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        icon={<FaPlus />}
                        onClick={() => {
                          setModalFor("securityApprovalFile");
                          setShowAdditionalFilesModal(true);
                        }}
                      >
                        إضافة ملف
                      </Button>
                    </Can>
                  </div>
                )}
              </div>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Presentation & Aerial Files Section */}
      <Card className="bg-white dark:bg-gray-800">
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FaFileVideo className="text-blue-600" />
            ملفات العرض والتصوير الجوي
          </h3>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Presentation File */}
            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FaFilePdf className="text-blue-500 text-xl" />
                  <span className="font-medium">ملف العرض</span>
                </div>
                {data.presentationFile ? (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">موجود</span>
                ) : (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">غير موجود</span>
                )}
              </div>

              {data.presentationFile ? (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate flex-1 ml-2">
                    {data.presentationFile.split("/").pop()?.split("-")[1] || ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getFileUrl(data.presentationFile), "_blank")}
                      icon={<FaDownload />}
                    />
                    <Can
                      action={"projects:update:presentationFile"}
                      unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalFor("presentationFile");
                          setShowAdditionalFilesModal(true);
                        }}
                        icon={<IoMdSwap />}
                      />
                    </Can>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center">
                  <Can
                    action={"projects:update:presentationFile"}
                    unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<FaPlus />}
                      onClick={() => {
                        setModalFor("presentationFile");
                        setShowAdditionalFilesModal(true);
                      }}
                    >
                      إضافة ملف
                    </Button>
                  </Can>
                </div>
              )}
            </div>

            {/* Aerial Photography File */}
            <div className="border rounded-lg p-4 bg-gray-50 dark:bg-gray-700/50">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <FaFileImage className="text-green-500 text-xl" />
                  <span className="font-medium">ملف تصوير جوي</span>
                </div>
                {data.aerialPhotographyFile ? (
                  <span className="text-xs px-2 py-1 bg-green-100 text-green-800 rounded-full">موجود</span>
                ) : (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-600 rounded-full">غير موجود</span>
                )}
              </div>

              {data.aerialPhotographyFile ? (
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600 dark:text-gray-400 truncate flex-1 ml-2">
                    {data.aerialPhotographyFile.split("/").pop()?.split("-")[1] || ""}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(getFileUrl(data.aerialPhotographyFile), "_blank")}
                      icon={<FaDownload />}
                    />
                    <Can
                      action={"projects:update:aerialPhotographyFile"}
                      unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                    >
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setModalFor("aerialPhotographyFile");
                          setShowAdditionalFilesModal(true);
                        }}
                        icon={<IoMdSwap />}
                      />
                    </Can>
                  </div>
                </div>
              ) : (
                <div className="flex justify-center">
                  <Can
                    action={"projects:update:aerialPhotographyFile"}
                    unitId={handleOrganizationalUnitIDsArray(data.organizationalUnits)}
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<FaPlus />}
                      onClick={() => {
                        setModalFor("aerialPhotographyFile");
                        setShowAdditionalFilesModal(true);
                      }}
                    >
                      إضافة ملف
                    </Button>
                  </Can>
                </div>
              )}
            </div>
          </div>
        </CardBody>
      </Card>
    </div>
  );

  // Protocols tab (uses main project data)
  const renderProtocolsTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can
          action="projects:create:protocol"
          unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        >
          <Button
            icon={<FaPlus />}
            onClick={() => {
              setModeProtocolModal("create");
              setProtocolData(null);
              setProtocolModalInitialStep(1);
              setProtocolModalLockedStep(null);
              setShowProtocolModal(true);
            }}
          >
            إضافة بروتوكول
          </Button>
        </Can>
      </div>

      {protocols.length > 0 ? (
        <div className="space-y-4">
          {protocols.map((protocol) => (
            <ProtocolCard
              organizationalUnit={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
              key={protocol._id}
              protocol={protocol}
              onUpdate={(protocol) => {
                setProtocolData(protocol);
                setProtocolModalInitialStep(1);
                setProtocolModalLockedStep(null);
                setShowProtocolModal(true);
                setModeProtocolModal("update");
              }}
              onUpdatePercentage={handleUpdatePercentage} 
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="لا يوجد بروتوكولات"
          icon={IoMdDocument}
        />
      )}
    </div>
  );



  const renderPaymentOrdersTab = () => {
    if (!protocols.length) {
      return <EmptyState title="لا يوجد بروتوكولات" icon={IoMdDocument} />;
    }

    const allPaymentOrders = protocols.flatMap((protocol) =>
      (protocol.paymentOrders || []).map((paymentOrder) => ({
        ...paymentOrder,
        protocolName: protocol.name || "----",
        protocolId: protocol._id,
      }))
    );

    const paymentOrders = selectedProtocol
      ? allPaymentOrders.filter((paymentOrder) => paymentOrder.protocolId === selectedProtocol._id)
      : allPaymentOrders;

    return (
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="w-full md:max-w-md">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              اختر البروتوكول
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white dark:bg-gray-800 dark:border-gray-600"
              value={requestedProtocolId}
              onChange={(e) => setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("protocolId", e.target.value);
                return next;
              })}
            >
              <option value="all">كل البروتوكولات</option>
              {protocols.map((protocol) => (
                <option key={protocol._id} value={protocol._id}>
                  {protocol.name || `بروتوكول ${protocol._id.slice(-4)}`}
                </option>
              ))}
            </select>
          </div>

          <Can
            action="projects:create:protocol"
            unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
          >
            <Button
              icon={<FaPlus />}
              onClick={() => {
                setPaymentOrderFormData((prev) => ({
                  ...prev,
                  protocol: selectedProtocol?._id || protocols[0]?._id || "",
                }));
                setShowPaymentOrderCreateModal(true);
              }}
            >
              إضافة أمر دفع
            </Button>
          </Can>
        </div>

        {paymentOrders.length > 0 ? (
          <DataTable
            title={selectedProtocol ? `اوامر الدفع - ${selectedProtocol?.name || ""}` : "اوامر الدفع - كل البروتوكولات"}
            icon={FiCreditCard}
            data={paymentOrders}
            columns={[
              { header: "البروتوكول", key: "protocolName" },
              { header: "رقم أمر الدفع", key: "number" },
              { header: "القيمة", render: (row) => formatCurrency(row.value) },
              { header: "التاريخ", render: (row) => (row.date ? formatDate(row.date) : "---") },
              {
                header: "الملف",
                render: (row) => (
                  row.file ? (
                    <Button
                      variant="outline"
                      size="sm"
                      icon={<FaDownload />}
                      onClick={() => window.open(getFileUrl(row.file), "_blank")}
                    >
                      تحميل
                    </Button>
                  ) : "---"
                )
              }
            ]}
          />
        ) : (
          <EmptyState
            title={selectedProtocol ? "لا توجد اوامر دفع لهذا البروتوكول" : "لا توجد اوامر دفع"}
            icon={FiCreditCard}
          />
        )}
      </div>
    );
  };

  const renderFinalExtractTab = () => {
    if (!protocols.length) {
      return <EmptyState title="لا يوجد بروتوكولات" icon={IoMdDocument} />;
    }

    const finalExtractRows = protocols
      .filter((protocol) => (selectedProtocol ? protocol._id === selectedProtocol._id : true))
      .map((protocol) => ({
        protocolId: protocol._id,
        protocolName: protocol.name || "----",
        finalExtractValue: protocol.finalExtractValue,
        finalExtractDate: protocol.finalExtractDate,
        finalExtractFile1: protocol.finalExtractFile1,
        finalExtractFile2: protocol.finalExtractFile2,
      }));

    return (
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end gap-3">
          <div className="w-full md:max-w-md">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              اختر البروتوكول
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white dark:bg-gray-800 dark:border-gray-600"
              value={requestedProtocolId}
              onChange={(e) => setSearchParams((prev) => {
                const next = new URLSearchParams(prev);
                next.set("protocolId", e.target.value);
                return next;
              })}
            >
              <option value="all">كل البروتوكولات</option>
              {protocols.map((protocol) => (
                <option key={protocol._id} value={protocol._id}>
                  {protocol.name || `بروتوكول ${protocol._id.slice(-4)}`}
                </option>
              ))}
            </select>
          </div>

          <Can
            action="projects:update:protocol"
            unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
          >
            <Button
              icon={<FaPlus />}
              onClick={() => {
                const defaultProtocolId = selectedProtocol?._id || protocols[0]?._id || "";
                if (!defaultProtocolId) return;
                hydrateFinalExtractForm(defaultProtocolId);
                setShowFinalExtractModal(true);
              }}
            >
              إضافة / تعديل المستخلص الختامي
            </Button>
          </Can>
        </div>

        {finalExtractRows.length > 0 ? (
          <DataTable
            title={selectedProtocol ? `المستخلص الختامي - ${selectedProtocol?.name || ""}` : "المستخلص الختامي - كل البروتوكولات"}
            icon={FiFileText}
            data={finalExtractRows}
            columns={[
              { header: "البروتوكول", key: "protocolName" },
              { header: "قيمة المستخلص الختامي", render: (row) => row.finalExtractValue ? formatCurrency(row.finalExtractValue) : "---" },
              { header: "التاريخ", render: (row) => row.finalExtractDate ? formatDate(row.finalExtractDate) : "---" },
              {
                header: "الملف 1",
                render: (row) => row.finalExtractFile1 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<FaDownload />}
                    onClick={() => window.open(getFileUrl(row.finalExtractFile1), "_blank")}
                  >
                    تحميل
                  </Button>
                ) : "---"
              },
              {
                header: "الملف 2",
                render: (row) => row.finalExtractFile2 ? (
                  <Button
                    variant="outline"
                    size="sm"
                    icon={<FaDownload />}
                    onClick={() => window.open(getFileUrl(row.finalExtractFile2), "_blank")}
                  >
                    تحميل
                  </Button>
                ) : "---"
              },
            ]}
          />
        ) : (
          <EmptyState title="لا توجد بيانات المستخلص الختامي" icon={FiFileText} />
        )}
      </div>
    );
  };

  const handleCreatePaymentOrder = (e) => {
    e.preventDefault();

    if (!paymentOrderFormData.protocol || !paymentOrderFormData.number || !paymentOrderFormData.value || !paymentOrderFormData.date || !paymentOrderFormData.file) {
      toast.error("يرجى استكمال جميع بيانات أمر الدفع");
      return;
    }

    createPaymentOrderMutate({
      protocol: paymentOrderFormData.protocol,
      number: Number(paymentOrderFormData.number),
      value: Number(paymentOrderFormData.value),
      date: paymentOrderFormData.date,
      file: paymentOrderFormData.file,
    });
  };

  const hydrateFinalExtractForm = (protocolId) => {
    const currentProtocol = protocols.find((protocol) => protocol._id === protocolId);
    if (!currentProtocol) return;

    setFinalExtractFormData((prev) => ({
      ...prev,
      protocol: protocolId,
      finalExtractValue: currentProtocol.finalExtractValue || "",
      finalExtractDate: currentProtocol.finalExtractDate
        ? currentProtocol.finalExtractDate.split("T")[0]
        : new Date().toISOString().split("T")[0],
    }));
  };

  const handleSaveFinalExtract = (e) => {
    e.preventDefault();

    if (!finalExtractFormData.protocol || !finalExtractFormData.finalExtractValue || !finalExtractFormData.finalExtractDate) {
      toast.error("يرجى استكمال قيمة وتاريخ المستخلص الختامي");
      return;
    }

    const formData = new FormData();
    formData.append("finalExtractValue", Number(finalExtractFormData.finalExtractValue));
    formData.append("finalExtractDate", finalExtractFormData.finalExtractDate);
    if (finalExtractFormData.finalExtractFile1) {
      formData.append("finalExtractFile1", finalExtractFormData.finalExtractFile1);
    }
    if (finalExtractFormData.finalExtractFile2) {
      formData.append("finalExtractFile2", finalExtractFormData.finalExtractFile2);
    }

    updateFinalExtractMutate({ id: finalExtractFormData.protocol, formData });
  };

  // Financial transfers tab
  const renderFinancialTransfersTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can
          action="projects:create:financialTransfer"
          unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        >
          <Button icon={<FaPlus />} onClick={handleAddFinancialTransfer}>
            إضافة تحويل مالي
          </Button>
        </Can>
      </div>
      <ProjectFinancialTransferList projectId={id} />
    </div>
  );

  // Contract permissions tab
  const renderContractPermissionsTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can
          action="projects:create:contractPermission"
          unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        >
          <Button
            icon={<FaPlus />}
            onClick={() => {
              setModeContractPermissionModal("create");
              setShowContractPermissionModal(true);
            }}
          >
            إضافة صلاحية تعاقد
          </Button>
        </Can>
      </div>

      {data.contractPermissions?.length > 0 ? (
        <div className="space-y-4">
          {data.contractPermissions.map((contract) => (
            <ContractPermissionCard
              organizationalUnits={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
              key={contract._id}
              contract={contract}
              onUpdate={(contract) => {
                setContractPermissionData(contract);
                setModeContractPermissionModal("update");
                setShowContractPermissionModal(true);
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="لا يوجد صلاحيات تعاقد"
          icon={FiBriefcase}
        />
      )}
    </div>
  );

  const renderPanelsTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can action="projects:create:panel" unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}>
          <Button icon={<FaPlus />} onClick={handleAddPanel}>
            إضافة لوحة
          </Button>
        </Can>
      </div>
      <ProjectPanelList projectId={id} onAddV2={handleAddV2} />
    </div>
  );


  const renderDeliveryTab = () => (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-lg font-bold text-gray-900">بيانات التسليم</h3>
          <p className="text-sm text-gray-500">
            إدارة التسليم الابتدائي والنهائي للمشروع من مكان واحد.
          </p>
        </div>
      </div>

      <ProjectDeliveryForm project={data} submitLabel="حفظ بيانات التسليم" />
    </div>
  );

  const renderSourceLinksTab = () => (
    <ProjectSourceLinksForm
      projectId={id}
      sourceLinks={data.sourceLinks || []}
    />
  );

  const renderSoilReportTab = () => (
    <ProjectSoilReportForm
      projectId={id}
      organizationalUnits={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
    />
  );

  // Withdrawal permissions tab
  const renderWithdrawalPermissionsTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can
          action="projects:create:withdrawalPermission"
          unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        >
          <Button
            icon={<FaPlus />}
            onClick={() => {
              setModeWithdrawalPermissionModal("create");
              setShowWithdrawalPermissionModal(true);
            }}
          >
            إضافة صلاحية صرف
          </Button>
        </Can>
      </div>

      {data.withdrawalPermissions?.length > 0 ? (
        <div className="space-y-4">
          {data.withdrawalPermissions.map((withdrawal) => (
            <WithdrawalPermissionCard
              organizationalUnit={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
              key={withdrawal._id}
              withdrawal={withdrawal}
              onUpdate={(withdrawal) => {
                setWithdrawalPermissionData(withdrawal);
                setModeWithdrawalPermissionModal("update");
                setShowWithdrawalPermissionModal(true);
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="لا يوجد صلاحيات صرف"
          icon={FiCreditCard}
        />
      )}
    </div>
  );

  // Financial allocations tab
  const renderFinancialAllocationsTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can
          action="projects:create:financialAllocation"
          unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        >
          <Button
            icon={<FaPlus />}
            onClick={() => {
              setModeFinancialAllocationsModal("create");
              setShowFinancialAllocationsModal(true);
            }}
          >
            إضافة تخصص مالي
          </Button>
        </Can>
      </div>

      {data.financialAllocations?.length > 0 ? (
        <div className="space-y-4">
          {data.financialAllocations.map((financialAllocation) => (
            <FinancialAllocationCard
              organizationalUnit={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
              key={financialAllocation._id}
              financialAllocation={financialAllocation}
              onUpdate={(financialAllocation) => {
                setFinancialAllocationsData(financialAllocation);
                setModeFinancialAllocationsModal("update");
                setShowFinancialAllocationsModal(true);
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="لا يوجد تخصصات مالية"
          icon={BsCashStack}
        />
      )}
    </div>
  );

  // Estimated cost tab
  const renderEstimatedCostTab = () => (
    <div className="space-y-4">
      <div className="flex justify-end mb-4">
        <Can
          action="projects:create:estimatedCost"
          unitId={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        >
          <Button
            icon={<FaPlus />}
            onClick={() => {
              setModeEstimatedCostModal("create");
              setShowEstimatedCostModal(true);
            }}
          >
            إضافة تكلفة تقديرية
          </Button>
        </Can>
      </div>

      {data.estimatedCosts?.length > 0 ? (
        <div className="space-y-4">
          {data.estimatedCosts.map((estimatedCost) => (
            <EstimatedCostCard
              organizationalUnit={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
              key={estimatedCost._id}
              estimatedCost={estimatedCost}
              onUpdate={(estimatedCost) => {
                setEstimatedCostData(estimatedCost);
                setModeEstimatedCostModal("update");
                setShowEstimatedCostModal(true);
              }}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          title="لا يوجد تكاليف تقديرية"
          icon={FiPercent}
        />
      )}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Can action="projects:read">
            <NavLink to="/projects">
              <Button variant="ghost" size="sm">
                <IoIosArrowForward size={20} />
              </Button>
            </NavLink>
          </Can>
          <PageTitle
            title={data.name}
            subTitle={`تفاصيل مشروع ${data.name}`}
            icon={<IoMdDocument className="text-3xl" />}
          />
        </div>
      </div>

      {/* Project Status Badge and Code */}
      <div className="flex items-center gap-4 mb-4">
        <span className="text-primary-500 font-medium">{data.code}</span>
        <span className={`px-4 py-1 rounded-full text-sm font-medium border ${getStatusColor(data.status)}`}>
          {getStatusText(data.status)}
        </span>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Project Info Sidebar */}
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FiMapPin className="text-blue-600" />
                بيانات المشروع
              </h3>
            </CardHeader>
            <CardBody>
              <InfoRow label="موقع التعاقد" value={data.location} icon={FiMapPin} />
              <InfoRow
                label="جهة التعاقد"
                value={getContractingPartyText(data.contractingParty)}
                icon={RiBuilding2Line}
              />
              <InfoRow
                label="مساحة الأرض"
                value={data.landArea ? `${data.landArea} م²` : "----"}
                icon={RiRulerLine}
              />

              {/* Coordinates */}
              <div className="py-3 border-b border-gray-100 dark:border-gray-700">
                <div className="flex items-center gap-2 mb-2">
                  <TbCrosshair className="text-gray-400 text-lg" />
                  <span className="text-sm text-gray-500 dark:text-gray-400">إحداثيات الأرض (e,n)</span>
                </div>
                <div className="space-y-2">
                  {data.coordinates.map((coord, index) => (
                    <div key={index} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-700/50 rounded text-sm">
                      <span className="font-medium">نقطة {index + 1}</span>
                      <span className="text-gray-600 dark:text-gray-300">
                        {coord.e || "----"}, {coord.n || "----"}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {data.fiscalYear && (
                <InfoRow label="العام المالي" value={data.fiscalYear} icon={FiCalendar} />
              )}
              {data.estimatedCost && (
                <InfoRow label="التكلفة التقديرية" value={data.estimatedCost.value} icon={FaDollarSign} />
              )}
              {data.ownerEntity && (
                <InfoRow label="الجهة المالكة" value={data.ownerEntity.name} icon={FiUser} />
              )}
              {data.organizationalUnit?.length > 0 && (
                <InfoRow
                  label="الوحدة التابع لها"
                  value={data.organizationalUnit.map((o) => o.name).join(", ")}
                  icon={VscReferences}
                />
              )}
              <InfoRow label="تاريخ البدء" value={formatDate(data.startDate)} icon={FiCalendar} />
            </CardBody>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="space-y-6">
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <div className="flex space-x-2 rtl:space-x-reverse min-w-max px-4">
              {tabs.map((tabItem) => (
                <TabButton
                  key={tabItem.id}
                  active={activeTab === tabItem.id}
                  onClick={() => setSearchParams((prev) => {
                    const next = new URLSearchParams(prev);
                    next.set("tab", tabItem.id);
                    return next;
                  })}
                  icon={tabItem.icon}
                  label={tabItem.label}
                />
              ))}
            </div>
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            {activeTab === "dashboard" && renderDashboardTab()}
            {activeTab === "files" && renderFilesTab()}
            {activeTab === "protocols" && renderProtocolsTab()}
            {activeTab === "paymentOrders" && renderPaymentOrdersTab()}
            {activeTab === "finalExtract" && renderFinalExtractTab()}
            {activeTab === "contractPermissions" && renderContractPermissionsTab()}
            {activeTab === "withdrawalPermissions" && renderWithdrawalPermissionsTab()}
            {activeTab === "financialAllocations" && renderFinancialAllocationsTab()}
            {activeTab === "estimatedCost" && renderEstimatedCostTab()}
            {activeTab === "financialtransfers" && renderFinancialTransfersTab()}
            {activeTab === "sourceLinks" && renderSourceLinksTab()}
            {activeTab === "soilReport" && renderSoilReportTab()}
            {activeTab === "panels" && renderPanelsTab()}
            {activeTab === "delivery" && renderDeliveryTab()}
          </div>
        </div>
      </div>

      {/* Modals */}

      <ProjectPanelModal
        projectID={id}
        isOpen={showPanelModal}
        onClose={() => {
          setShowPanelModal(false);
          refetch();
        }}
        mode={modePanelModal}
        initialData={modePanelModal === "update" ? panelData : null}
      />

      <AddProtocolModal
        organizationalUnit={handleOrganizationalUnitIDsArray(data?.organizationalUnit)}
        projectID={id}
        isOpen={showProtocolModal}
        onClose={() => {
          setShowProtocolModal(false);
          refetch();
        }}
        mode={modeProtocolModal}
        initialData={modeProtocolModal === "update" ? protocolData : null}
        initialStep={protocolModalInitialStep}
        lockedStep={protocolModalLockedStep}
      />

      <ContractPermissionModal
        projectID={id}
        isOpen={showContractPermissionModal}
        onClose={() => {
          setShowContractPermissionModal(false);
          refetch();
        }}
        mode={modeContractPermissionModal}
        initialData={modeContractPermissionModal === "update" ? contractPermissionData : null}
      />

      <WithdrawalPermissionModal
        projectID={id}
        isOpen={showWithdrawalPermissionModal}
        onClose={() => {
          setShowWithdrawalPermissionModal(false);
          refetch();
        }}
        mode={modeWithdrawalPermissionModal}
        initialData={modeWithdrawalPermissionModal === "update" ? withdrawalPermissionData : null}
      />

      <FinancialAllocationModal
        projectID={id}
        isOpen={showFinancialAllocationsModal}
        onClose={() => {
          setShowFinancialAllocationsModal(false);
          refetch();
        }}
        mode={modeFinancialAllocationsModal}
        initialData={modeFinancialAllocationsModal === "update" ? financialAllocationsData : null}
      />

      <EstimatedCostModal
        projectID={id}
        isOpen={showEstimatedCostModal}
        onClose={() => {
          setShowEstimatedCostModal(false);
          refetch();
        }}
        mode={modeEstimatedCostModal}
        initialData={modeEstimatedCostModal === "update" ? estimatedCostData : null}
      />

      <AdditionalFilesModal
        projectID={id}
        isOpen={showAdditionalFilesModal}
        onClose={() => {
          setShowAdditionalFilesModal(false);
          refetch();
        }}
        modalFor={modalFor}
      />

      <ProjectFinancialTransferModal
        projectID={id}
        isOpen={showFinancialTransferModal}
        onClose={() => {
          setShowFinancialTransferModal(false);
          refetch();
        }}
        mode={modeFinancialTransferModal}
        initialData={modeFinancialTransferModal === "update" ? financialTransferData : null}
      />

      <Modal
        isOpen={showPaymentOrderCreateModal}
        onClose={() => setShowPaymentOrderCreateModal(false)}
        title="إضافة أمر دفع"
        size="lg"
      >
        <form onSubmit={handleCreatePaymentOrder} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              البروتوكول
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white dark:bg-gray-800 dark:border-gray-600"
              value={paymentOrderFormData.protocol}
              onChange={(e) => setPaymentOrderFormData((prev) => ({ ...prev, protocol: e.target.value }))}
            >
              <option value="">اختر البروتوكول</option>
              {protocols.map((protocol) => (
                <option key={protocol._id} value={protocol._id}>
                  {protocol.name || `بروتوكول ${protocol._id.slice(-4)}`}
                </option>
              ))}
            </select>
          </div>

          <Input
            label="رقم أمر الدفع"
            value={paymentOrderFormData.number}
            onChange={(e) => setPaymentOrderFormData((prev) => ({ ...prev, number: e.target.value }))}
          />
          <Input
            type="number"
            label="قيمة أمر الدفع"
            value={paymentOrderFormData.value}
            onChange={(e) => setPaymentOrderFormData((prev) => ({ ...prev, value: e.target.value }))}
          />
          <Input
            type="date"
            label="تاريخ أمر الدفع"
            value={paymentOrderFormData.date}
            onChange={(e) => setPaymentOrderFormData((prev) => ({ ...prev, date: e.target.value }))}
          />
          <FileInput
            label="ملف أمر الدفع"
            id="new-payment-order-file"
            onChange={(e) =>
              setPaymentOrderFormData((prev) => ({
                ...prev,
                file: e.target.files?.[0] || null,
              }))
            }
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowPaymentOrderCreateModal(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={creatingPaymentOrder}>
              {creatingPaymentOrder ? "جاري الحفظ..." : "حفظ"}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={showFinalExtractModal}
        onClose={() => setShowFinalExtractModal(false)}
        title="إضافة / تعديل المستخلص الختامي"
        size="lg"
      >
        <form onSubmit={handleSaveFinalExtract} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              البروتوكول
            </label>
            <select
              className="w-full rounded-lg border border-gray-300 px-3 py-2 bg-white dark:bg-gray-800 dark:border-gray-600"
              value={finalExtractFormData.protocol}
              onChange={(e) => hydrateFinalExtractForm(e.target.value)}
            >
              <option value="">اختر البروتوكول</option>
              {protocols.map((protocol) => (
                <option key={protocol._id} value={protocol._id}>
                  {protocol.name || `بروتوكول ${protocol._id.slice(-4)}`}
                </option>
              ))}
            </select>
          </div>

          <Input
            type="number"
            label="قيمة المستخلص الختامي"
            value={finalExtractFormData.finalExtractValue}
            onChange={(e) => setFinalExtractFormData((prev) => ({ ...prev, finalExtractValue: e.target.value }))}
          />
          <Input
            type="date"
            label="تاريخ المستخلص الختامي"
            value={finalExtractFormData.finalExtractDate}
            onChange={(e) => setFinalExtractFormData((prev) => ({ ...prev, finalExtractDate: e.target.value }))}
          />
          <FileInput
            label="الملف 1"
            id="final-extract-file-1"
            onChange={(e) =>
              setFinalExtractFormData((prev) => ({
                ...prev,
                finalExtractFile1: e.target.files?.[0] || null,
              }))
            }
          />
          <FileInput
            label="الملف 2"
            id="final-extract-file-2"
            onChange={(e) =>
              setFinalExtractFormData((prev) => ({
                ...prev,
                finalExtractFile2: e.target.files?.[0] || null,
              }))
            }
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowFinalExtractModal(false)}
            >
              إلغاء
            </Button>
            <Button type="submit" disabled={updatingFinalExtract}>
              {updatingFinalExtract ? "جاري الحفظ..." : "حفظ"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
