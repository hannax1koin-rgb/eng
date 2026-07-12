// ==================== MaterialTransactionSpecific.jsx ====================
import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { getMaterialTransaction, getMaterialTransactionDashboard } from "../../../api/materialsAPI";
import Loading from "../../common/Loading/Loading";
import NotFound from "../NotFound/NotFound";
import Can from "../../common/Can/Can";
import Button from "../../ui/Button/Button";
import { IoIosArrowForward } from "react-icons/io";
import PageTitle from "../../ui/PageTitle/PageTitle";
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
  FaBoxes,
  FaTruck,
  FaUsers,
  FaFileAlt,
  FaInfoCircle,
  FaClipboardList,
  FaHistory,
} from "react-icons/fa";

import {
  GiSteelClaws,
  GiConcreteBag,
  GiReceiveMoney,
  GiPayMoney,
  GiBrickWall,
  GiConcreteBag as GiConcrete,
} from "react-icons/gi";
import {
  IoMdGrid,
  IoMdTime,
  IoMdCalendar,
  IoMdSwap,
  IoMdAttach,
  IoMdDocument,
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
  FiPackage,
  FiMapPin,
  FiHome,
  FiMail,
  FiPhone,
  FiPrinter,
} from "react-icons/fi";
import {
  TbBuildingWarehouse,
  TbChartLine,
  TbBuilding,
  TbRulerMeasure,
  TbBuildingFactory,
  TbTruckDelivery,
  TbTransfer,
  TbContract,
  TbFiles,
} from "react-icons/tb";
import {
  RiBuilding2Line,
  RiFilePaper2Line,
  RiFilePdfLine,
  RiFileExcel2Line,
  RiRulerLine,
  RiFileCopyLine,
  RiAttachmentLine,
} from "react-icons/ri";
import { VscReferences, VscFile, VscNote } from "react-icons/vsc";
import {
  BsCashStack,
  BsGraphUp,
  BsFileEarmarkText,
  BsFileEarmarkPdf,
  BsFileEarmarkExcel,
  BsPeople,
  BsArrowLeftRight,
} from "react-icons/bs";
import { HiOutlineDocumentReport } from "react-icons/hi";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import getFileUrl from "../../../utils/getDownladLink";
import formatDate from "../../../utils/formatDate";
import clsx from "clsx";
import { FaSquareArrowUpRight } from 'react-icons/fa6';

// ========== Reusable UI Components (same as in Specific.jsx) ==========
const TabButton = ({ active, onClick, icon: Icon, label }) => {
  const iconElement = React.createElement(Icon, { className: "text-lg" });

  return (
    <button
    onClick={onClick}
    className={clsx(
      "flex items-center gap-2 px-5 py-2.5 text-sm font-medium transition-all duration-200 rounded-lg",
      active
        ? "bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 shadow-sm"
        : "text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-gray-700"
    )}
    >
      {iconElement}
      {label}
    </button>
  );
};

const StatCard = ({ title, value, icon: Icon, color = "blue", subtitle, subvalue }) => {
  const iconElement = React.createElement(Icon, { className: "text-xl" });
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
          {iconElement}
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
  const iconElement = React.createElement(Icon, { className: "text-gray-400 text-xl flex-shrink-0" });

  return (
    <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        {iconElement}
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
          {title}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {file?.split("/").pop()?.split("-")[1] || ""}
        </p>
      </div>
    </div>
      <Button variant="outline" size="sm" onClick={onDownload} icon={<FaDownload />} />
    </div>
  );
};

const EmptyState = ({ title, action, onAction, icon: Icon }) => {
  const iconElement = React.createElement(Icon, { className: "text-4xl text-gray-400 mx-auto mb-3" });

  return (
    <div className="text-center py-8 px-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
      {iconElement}
    <h6 className="text-lg font-medium text-gray-600 dark:text-gray-400 mb-4">{title}</h6>
      {action && (
        <Button icon={<FaPlus />} onClick={onAction}>
          {action}
        </Button>
      )}
    </div>
  );
};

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
    pending: {
      label: "قيد الانتظار",
      className: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-400 border-amber-200",
    },
    approved: {
      label: "معتمد",
      className: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400 border-green-200",
    },
    rejected: {
      label: "مرفوض",
      className: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400 border-red-200",
    },
  };

  const meta = STATUS_META[status] || STATUS_META.pending;

  return (
    <span className={clsx("px-4 py-1.5 rounded-full text-sm font-medium border", meta.className)}>
      {meta.label}
    </span>
  );
};

// Material type icon mapping
const getMaterialIcon = (type) => {
  const icons = {
    حديد: GiSteelClaws,
    اسمنت: GiConcreteBag,
    طوب: GiBrickWall,
    سيراميك: GiBrickWall,
    خرسانة: GiConcrete,
    اخشاب: GiConcrete,
    صحي: GiConcrete,
    متنوع: FaBoxes,
  };
  return icons[type] || FaBoxes;
};

// Transaction type icon mapping
const getTransactionIcon = (type) => {
  const icons = {
    "تسكين علي الشركات": FaBuilding,
    "تحويل داخلي": FaExchangeAlt,
    "تحويل خارجي": BsArrowLeftRight,
    "تسكين علي العقود": FaFileContract,
  };
  return icons[type] || FaClipboardList;
};

const ATTACHMENTS_META = {
  policyFile: { label: "ملف البوليصة", icon: RiFilePdfLine },
  files: { label: "ملفات مرفقة", icon: RiAttachmentLine },
  companyReceiptFile: { label: "إيصال استلام الشركة", icon: RiFilePdfLine },
  // add more as needed
};

const formatCurrency = (value) => {
  if (!value && value !== 0) return "----";
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) ;
};

const getTransactionQuantity = (transaction) => {
  if (!transaction) return 0;
  return transaction.quantity ?? transaction.transferQuantity ?? transaction.totalPolicyQuantity ?? 0;
};

const getDisplayedTransactionValue = (transaction) => {
  if (!transaction) return undefined;

  if (transaction.transactionType === "تسكين علي العقود") {
    return transaction.value ?? 0;
  }
  if (transaction.transactionType === "تحويل خارجي" || transaction.transactionType === "تحويل داخلي") {
    const qty = transaction.transferQuantity ?? transaction.quantity ?? 0;
    const cat = transaction.indicativeCategory ?? transaction.indicativeValue ?? 0;
    return qty * cat;
  }

  const qty = getTransactionQuantity(transaction);
  const cat = transaction.indicativeCategory ?? transaction.indicativeValue ?? 0;
  return qty * cat;
};

const getContractAllocationLabel = (contract) => {
  if (!contract) return "----";
  if (typeof contract === "string") return contract;

  return (
    contract.name ||
    contract.contractName ||
    contract.billOfQuantities?.name ||
    contract.contractNumber ||
    contract.committeeNumber ||
    contract.company?.companyName ||
    contract._id ||
    "----"
  );
};

const getUniqueAllocationCompanies = (allocations = []) => {
  const companyMap = new Map();

  allocations.forEach((allocation) => {
    const company = allocation?.contract?.company;
    const companyId = company?._id || company;
    const companyName = company?.companyName || company?.name || (typeof company === "string" ? company : null);

    if (companyId && companyName && !companyMap.has(String(companyId))) {
      companyMap.set(String(companyId), companyName);
    }
  });

  return Array.from(companyMap.values());
};

// ========== Main Component ==========
export default function MaterialTransactionSpecific() {
  const { id } = useParams();
  const [activeTab, setActiveTab] = useState("general");

  // Fetch transaction data
  const {
    data: transaction,
    isLoading: transactionLoading,
    isError: transactionError,
  } = useQuery({
    queryKey: ["materialTransaction", id],
    queryFn: () => getMaterialTransaction(id), // should return populated data
    select: (res) => res.data,
  });

  // Fetch dashboard data (if needed) - can be optional
  const {
    data: dashboard,
    isLoading: dashboardLoading,
    isError: dashboardError,
  } = useQuery({
    queryKey: ["materialTransaction-dashboard", id],
    queryFn: () => getMaterialTransactionDashboard(id),
    select: (res) => res.data,
    enabled: !!id,
  });

  const isLoading = transactionLoading || dashboardLoading;
  const isError = transactionError || dashboardError;

  if (isLoading) return <Loading />;
  if (isError || !transaction) return <NotFound />;


  // Helper to get transaction display name
  const getTransactionName = () => {
    return `حركة ${transaction.materialType} - ${transaction.transactionType}`;
  };

  // Helper to get company name
  const getCompanyName = () => {
    return transaction.company?.companyName || transaction.company?.name || "غير محدد";
  };

  // Helper to get project name
  const getProjectName = () => {
    return transaction.project?.name || "غير محدد";
  };

  // Helper to get created by name
  const getCreatedByName = () => {
    return transaction.createdBy?.fullNameArabic || transaction.createdBy?.fullNameEnglish || "غير محدد";
  };

  const getReceivingOfficerName = () => {
    if (!transaction.receivingOfficer) return "غير محدد";
    if (typeof transaction.receivingOfficer === "string") return transaction.receivingOfficer;
    return transaction.receivingOfficer?.fullNameArabic || transaction.receivingOfficer?.fullNameEnglish || "غير محدد";
  };

  const authorizationDisplayValue =
    transaction.authorization?.authorizationNumber ||
    transaction.authorizationNumber ||
    "----";

  const effectiveMaterialType =
    transaction.materialType === "متنوع" && transaction.miscellaneousType
      ? transaction.miscellaneousType
      : transaction.materialType;

  const joinedDiameters = [
    transaction.diameter,
    ...(transaction.companyAllocations?.map((allocation) => allocation?.diameter) || []),
  ]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .join("، ");

  const materialTypeDetails = {
    حديد: [{ label: "الأقطار", value: joinedDiameters, icon: RiRulerLine }],
    اسمنت: [
      { label: "نوع الأسمنت", value: transaction.cementType, icon: GiConcreteBag },
      { label: "درجة الأسمنت", value: transaction.cementGrade, icon: GiConcreteBag },
      { label: "التعبئة", value: transaction.packaging || transaction.isPacked, icon: FaBoxes },
    ],
    طوب: [{ label: "نوع الطوب", value: transaction.brickType, icon: GiBrickWall }],
    سيراميك: [{ label: "نوع السيراميك", value: transaction.ceramicType, icon: GiBrickWall }],
    خرسانة: [{ label: "درجة الخرسانة", value: transaction.concreteGrade, icon: GiConcrete }],
    اخشاب: [{ label: "نوع الخشب", value: transaction.woodType, icon: GiConcrete }],
    صحي: [{ label: "نوع الصحي", value: transaction.sanitaryType, icon: GiConcrete }],
    متنوع: [{ label: "التفصيل", value: transaction.miscellaneousType, icon: FaBoxes }],
  };

  const filteredMaterialTypeDetails =
    (materialTypeDetails[effectiveMaterialType] || materialTypeDetails[transaction.materialType] || []).filter(
      (detail) => detail.value !== undefined && detail.value !== null && detail.value !== ""
    );

  const contractAllocationSummary = {
    allocationsCount: transaction.contractAllocations?.length || 0,
    totalAllocatedQuantity:
      dashboard?.totals?.contractAllocations?.totalQuantity ||
      transaction.contractAllocations?.reduce((sum, allocation) => sum + (allocation.allocatedQuantity || 0), 0) ||
      0,
    totalAllocatedValue:
      dashboard?.totals?.contractAllocations?.totalValue ||
      transaction.contractAllocations?.reduce((sum, allocation) => sum + (allocation.allocatedValue || 0), 0) ||
      0,
    uniqueCompanies: getUniqueAllocationCompanies(transaction.contractAllocations),
    uniqueContracts:
      transaction.contractAllocations?.map((allocation) => getContractAllocationLabel(allocation.contract)).filter(Boolean) || [],
  };

  const contractTypeDetails = [
    { label: "المشروع", value: getProjectName(), icon: FaProjectDiagram },
    { label: "عدد التخصيصات", value: contractAllocationSummary.allocationsCount, icon: FaClipboardList },
    { label: "إجمالي الكمية المخصصة", value: contractAllocationSummary.totalAllocatedQuantity, icon: FaBoxes },
    { label: "إجمالي القيمة المخصصة", value: formatCurrency(contractAllocationSummary.totalAllocatedValue), icon: FaDollarSign },
    {
      label: "العقود / المقايسات",
      value: contractAllocationSummary.uniqueContracts.length > 0 ? contractAllocationSummary.uniqueContracts.join("، ") : "----",
      icon: FaFileContract,
    },
    {
      label: "الشركات المشاركة",
      value: contractAllocationSummary.uniqueCompanies.length > 0 ? contractAllocationSummary.uniqueCompanies.join("، ") : "----",
      icon: FaBuilding,
    },
  ].filter((detail) => detail.value !== undefined && detail.value !== null && detail.value !== "");

  const contractMaterialTypeDetails = [
    ...filteredMaterialTypeDetails,
    ...[
      transaction.unit ? { label: "الوحدة", value: transaction.unit, icon: TbRulerMeasure } : null,
      (transaction.indicativeCategory ?? transaction.category) != null
        ? {
            label: "الفئة / القيمة الإرشادية",
            value: String(transaction.indicativeCategory ?? transaction.category),
            icon: FaClipboardList,
          }
        : null,
    ].filter(Boolean),
  ];

  // Helper to get material icon
  const MaterialIcon = getMaterialIcon(transaction.materialType);
  const TransactionIcon = getTransactionIcon(transaction.transactionType);

  // Tabs configuration
  const tabs = [
    { id: "general", label: "معلومات عامة", icon: FaInfoCircle },
    { id: "typeDetails", label: "تفاصيل حسب النوع", icon: FaClipboardList },
    { id: "allocations", label: "التخصيصات", icon: FaUsers },
    { id: "files", label: "الملفات", icon: FaFileAlt },
    { id: "system", label: "معلومات النظام", icon: FaHistory },
  ];

  // ========== Tab Renderers ==========

  const renderGeneralTab = () => {
    const displayedValue = getDisplayedTransactionValue(transaction);

    return (
      <div className="space-y-6">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="الكمية"
            value={`${getTransactionQuantity(transaction)}`}
            icon={FaBoxes}
            color="blue"
          />
          <StatCard
            title="القيمة"
            value={formatCurrency(displayedValue)}
            icon={FaDollarSign}
            color="green"
          />
        </div>

        {/* Basic Info Card */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FaInfoCircle className="text-blue-600" />
              المعلومات الأساسية
            </h3>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <InfoRow label="نوع الحركة" value={transaction.transactionType} icon={TransactionIcon} />
              <InfoRow label="نوع الخامة" value={transaction.materialType} icon={MaterialIcon} />
              <InfoRow label="الكمية" value={`${getTransactionQuantity(transaction)}`} icon={FaBoxes} />
              <InfoRow label="القيمة" value={formatCurrency(displayedValue)} icon={FaDollarSign} />
              {transaction.indicativeCategory !== undefined && <InfoRow label="الفئة الإرشادي" value={transaction.indicativeCategory} icon={FaClipboardList} />}
              {transaction.indicativeValue !== undefined && <InfoRow label="القيمة الإرشادية" value={formatCurrency(transaction.indicativeValue)} icon={FaDollarSign} />}
              {transaction.supplyNumber && <InfoRow label="رقم التوريد" value={transaction.supplyNumber} icon={FiPackage} />}
              {transaction.materialType === "اسمنت" && transaction.packaging && (
                <InfoRow label="التعبئة" value={transaction.packaging} icon={FaBoxes} />
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  };

  const renderTypeDetailsTab = () => {
    // Render fields based on transactionType and materialType
    return (
      <div className="space-y-6">
        {/* Transaction type specific fields */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <TransactionIcon className="text-blue-600" />
              تفاصيل حسب نوع الحركة: {transaction.transactionType}
            </h3>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {transaction.transactionType === "تسكين علي الشركات" && (
                <>
                  <InfoRow label="رقم التفويض" value={authorizationDisplayValue} icon={FiFileText} />
                  <InfoRow label="رقم التسكين" value={transaction.assignmentNumber} icon={FiFileText} />
                  <InfoRow label="رقم البوليصة" value={transaction.policyNumber} icon={FiFileText} />
                  <InfoRow label="تاريخ البوليصة" value={formatDate(transaction.policyDate)} icon={FiCalendar} />
                  <InfoRow label="ضابط الاستلام" value={getReceivingOfficerName()} icon={FiUser} />
                  <InfoRow label="إجمالي كمية البوليصة" value={transaction.totalPolicyQuantity} icon={FaBoxes} />
                </>
              )}
              {transaction.transactionType === "تحويل داخلي" && (
                <>
                  <InfoRow label="نقل من شركة" value={transaction.fromCompany?.companyName || transaction.fromCompany} icon={FaBuilding} />
                  <InfoRow label="نقل إلى شركة" value={transaction.toCompany?.companyName || transaction.toCompany} icon={FaBuilding} />
                  <InfoRow label="رقم إذن التحويل الداخلي" value={transaction.internalTransferPermitNumber} icon={FiFileText} />
                  <InfoRow label="تاريخ التحويل" value={formatDate(transaction.transferDate)} icon={FiCalendar} />
                  <InfoRow label="اسم المستلم" value={transaction.recipientName || transaction.receivingOfficer} icon={FiUser} />
                  <InfoRow label="سبب التحويل" value={transaction.transferReason} icon={VscNote} />
                  {transaction.transferAllocations?.length > 0 && (
                    <div className="md:col-span-2">
                      <h4 className="text-sm font-medium text-gray-500 mb-2">توزيعات التحويل</h4>
                      {transaction.transferAllocations.map((alloc, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-gray-900">
                          <span className="font-medium">{alloc.diameter ? `قطر ${alloc.diameter}` : ''}</span>
                          <span>: الكمية {alloc.quantity}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
              {transaction.transactionType === "تحويل خارجي" && (
                <>
                  <InfoRow label="من مشروع/وحدة" value={transaction.fromProjectOrUnit} icon={FaProjectDiagram} />
                  <InfoRow label="نوع التحويل" value={transaction.transferType} icon={FaExchangeAlt} />
                  <InfoRow label="استجابة التحويل" value={transaction.transferResponse} icon={FaExchangeAlt} />
                  <InfoRow label="المشروع المصدر" value={transaction.sourceProject?.name || transaction.sourceProject} icon={FaProjectDiagram} />
                  <InfoRow label="كمية التحويل" value={transaction.transferQuantity} icon={FaBoxes} />
                  <InfoRow label="المشروع الوجهة" value={transaction.destinationProject?.name || transaction.destinationProject} icon={FaProjectDiagram} />
                  <InfoRow label="الوحدة الفرعية الوجهة" value={transaction.destinationSubUnit?.name || transaction.destinationSubUnit} icon={TbBuildingWarehouse} />
                  <InfoRow label="الوحدة الرئيسية المصدر" value={transaction.sourceMainUnit?.name || transaction.sourceMainUnit} icon={TbBuilding} />
                  <InfoRow label="الوحدة الفرعية المصدر" value={transaction.sourceSubUnit?.name || transaction.sourceSubUnit} icon={TbBuildingWarehouse} />
                  <InfoRow label="الوحدة الرئيسية الوجهة" value={transaction.destinationMainUnit?.name || transaction.destinationMainUnit} icon={TbBuilding} />
                  <InfoRow label="التفويض" value={transaction.authorization?.authorizationNumber || transaction.authorization} icon={FiFileText} />
                  <InfoRow label="أمر التوريد" value={transaction.procurementOrder?.name || transaction.procurementOrder} icon={FiPackage} />
                  <InfoRow label="نقل من شركة" value={transaction.fromCompany?.companyName || transaction.fromCompany} icon={FaBuilding} />
                  <InfoRow label="نقل إلى شركة" value={transaction.toCompany?.companyName || transaction.toCompany} icon={FaBuilding} />
                  <InfoRow label="سبب التحويل" value={transaction.transferReason} icon={VscNote} />
                  <InfoRow label="اسم المشروع الوجهة" value={transaction.toProjectName} icon={FaProjectDiagram} />
                </>
              )}
              {transaction.transactionType === "تسكين علي العقود" &&
                (contractTypeDetails.length > 0 ? (
                  contractTypeDetails.map((detail) => (
                    <InfoRow
                      key={detail.label}
                      label={detail.label}
                      value={detail.value}
                      icon={detail.icon}
                    />
                  ))
                ) : (
                  <div className="md:col-span-2">
                    <EmptyState
                      title="لا توجد بيانات إضافية لحركة تسكين العقود"
                      icon={FaFileContract}
                    />
                  </div>
                ))}
            </div>
          </CardBody>
        </Card>

        {/* Material type specific fields */}
        <Card>
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <MaterialIcon className="text-blue-600" />
              تفاصيل حسب نوع الخامة: {transaction.materialType}
            </h3>
          </CardHeader>
          <CardBody>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(transaction.transactionType === "تسكين علي العقود" ? contractMaterialTypeDetails : filteredMaterialTypeDetails).length > 0 ? (
                (transaction.transactionType === "تسكين علي العقود" ? contractMaterialTypeDetails : filteredMaterialTypeDetails).map((detail) => (
                  <InfoRow
                    key={detail.label}
                    label={detail.label}
                    value={detail.value}
                    icon={detail.icon}
                  />
                ))
              ) : (
                <div className="md:col-span-2">
                  <EmptyState title="لا توجد بيانات تفصيلية لهذا النوع" icon={FaClipboardList} />
                </div>
              )}
            </div>
          </CardBody>
        </Card>
      </div>
    );
  };

  const renderAllocationsTab = () => {
    const validContractAllocations = (transaction.contractAllocations || []).filter(
      (a) => a.contract || a.allocatedQuantity || a.allocatedValue,
    );
    const validCompanyAllocations = (transaction.companyAllocations || []).filter(
      (a) => a.company || a.quantity || a.value,
    );

    if (!validContractAllocations.length && !validCompanyAllocations.length) {
      return <EmptyState title="لا توجد تخصيصات" icon={FaUsers} />;
    }

    return (
      <div className="space-y-6">
        {validContractAllocations.length > 0 && (
          <DataTable
            title="تخصيصات العقود"
            icon={FaFileContract}
            columns={[
              { header: "العقد", render: (row) => getContractAllocationLabel(row.contract) },
              { header: "النوع", render: (row) => (row.contractModel === "Contract" ? "عقد" : "مقايسة") },
              { header: "الكمية المخصصة", render: (row) => row.allocatedQuantity ?? "----" },
              { header: "القيمة المخصصة", render: (row) => formatCurrency(row.allocatedValue) },
            ]}
            data={validContractAllocations}
          />
        )}

        {validCompanyAllocations.length > 0 && (
          <DataTable
            title="تخصيصات الشركات"
            icon={FaBuilding}
            columns={[
              { header: "الشركة", render: (row) => row.company?.companyName || row.company || "----" },
              { header: "الكمية", render: (row) => row.quantity ?? "----" },
              { header: "المستلم", render: (row) => row.recipient || "----" },
              { header: "القطر", render: (row) => row.diameter || "----" },
            ]}
            data={validCompanyAllocations}
          />
        )}
      </div>
    );
  };

  const renderFilesTab = () => {
    // Collect all file fields
    const fileFields = [
      { key: 'policyFile', label: 'ملف البوليصة', icon: RiFilePdfLine },
      { key: 'files', label: 'ملفات مرفقة', icon: RiAttachmentLine, isArray: true },
      // add other file fields if any
    ];

    const availableFiles = fileFields.filter(f => 
      f.isArray ? transaction[f.key]?.length > 0 : transaction[f.key]
    );

    // Also include companyAllocations receipt files
    const companyReceiptFiles = transaction.companyAllocations?.filter(a => a.companyReceiptFile).map((a, idx) => ({
      key: `companyReceipt_${idx}`,
      label: `إيصال استلام - ${a.company?.companyName || 'شركة'}`,
      file: a.companyReceiptFile,
      icon: RiFilePdfLine,
    })) || [];

    const allFiles = [
      ...availableFiles.map(f => ({
        key: f.key,
        label: f.label,
        file: f.isArray ? null : transaction[f.key],
        filesArray: f.isArray ? transaction[f.key] : null,
        icon: f.icon,
      })),
      ...companyReceiptFiles,
    ];

    if (allFiles.length === 0) {
      if (transaction.transactionType === "تسكين علي العقود") {
        return (
          <Card>
            <CardHeader>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <FaFileAlt className="text-blue-600" />
                الملفات
              </h3>
            </CardHeader>
            <CardBody>
              <div className="rounded-lg border border-dashed border-gray-300 dark:border-gray-600 p-5 text-center space-y-2">
                <FaFileContract className="text-3xl text-gray-400 mx-auto" />
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  لا توجد ملفات مرفوعة مباشرة على حركة تسكين العقود.
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  هذا النوع يعتمد على بيانات التخصيصات والعقود المرتبطة، وليس على مرفقات خاصة بالحركة نفسها.
                </p>
              </div>
            </CardBody>
          </Card>
        );
      }

      return <EmptyState title="لا توجد ملفات مرفقة" icon={FaFileAlt} />;
    }

    return (
      <Card>
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FaFileAlt className="text-blue-600" />
            الملفات
          </h3>
        </CardHeader>
        <CardBody>
          <div className="space-y-4">
            {allFiles.map((item, idx) => {
              if (item.filesArray) {
                // Render multiple files
                return (
                  <div key={idx} className="space-y-2">
                    <h4 className="font-medium text-gray-700 dark:text-gray-300">{item.label}</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      {item.filesArray.map((file, fileIdx) => (
                        <DocumentCard
                          key={fileIdx}
                          title={`ملف ${fileIdx + 1}`}
                          file={file}
                          icon={item.icon}
                          onDownload={() => window.open(getFileUrl(file), "_blank")}
                        />
                      ))}
                    </div>
                  </div>
                );
              } else if (item.file) {
                return (
                  <DocumentCard
                    key={idx}
                    title={item.label}
                    file={item.file}
                    icon={item.icon}
                    onDownload={() => window.open(getFileUrl(item.file), "_blank")}
                  />
                );
              }
              return null;
            })}
          </div>
        </CardBody>
      </Card>
    );
  };

  const renderSystemTab = () => {
    return (
      <Card>
        <CardHeader>
          <h3 className="text-lg font-bold flex items-center gap-2">
            <FaHistory className="text-blue-600" />
            معلومات النظام
          </h3>
        </CardHeader>
        <CardBody>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <InfoRow label="تم الإنشاء بواسطة" value={getCreatedByName()} icon={FiUser} />
            <InfoRow label="تاريخ الإنشاء" value={formatDate(transaction.createdAt, true)} icon={FiCalendar} />
            <InfoRow label="آخر تحديث" value={formatDate(transaction.updatedAt, true)} icon={FiClock} />
            <InfoRow label="الحالة" value={<StatusBadge status={transaction.status} />} icon={FaInfoCircle} />
            <InfoRow label="محذوف" value={transaction.isDeleted ? "نعم" : "لا"} icon={FaInfoCircle} />
            {transaction.notes && <InfoRow label="ملاحظات" value={transaction.notes} icon={VscNote} className="col-span-2" />}
          </div>
        </CardBody>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button
            onClick={() => window.history.back()}
            className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
          >
            <IoIosArrowForward size={20} />
          </button>
          <PageTitle
            title={getTransactionName()}
            subTitle={`تفاصيل حركة خامات - ${transaction._id}`}
            icon={<FaBoxes className="text-3xl" />}
          />
        </div>
        <div className="flex gap-2 items-center">
          {/* You can add action buttons like edit, approve, etc. */}
        </div>
      </div>

      {/* Status Badge and basic relations */}
      <div className="flex items-center gap-4 flex-wrap">
        <StatusBadge status={transaction.status} />

        <span className="text-sm text-gray-500 dark:text-gray-400 flex items-center gap-1">
          <FaProjectDiagram className="text-gray-400" /> {getProjectName()}
        </span>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Sidebar: Quick Info */}
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <FaBoxes className="text-blue-600" />
                معلومات سريعة
              </h3>
            </CardHeader>
            <CardBody>
              <InfoRow label="نوع الحركة" value={transaction.transactionType} icon={TransactionIcon} />
              <InfoRow label="نوع الخامة" value={transaction.materialType} icon={MaterialIcon} />
              <InfoRow label="الكمية" value={`${getTransactionQuantity(transaction)}`} icon={FaBoxes} />
              <InfoRow label="القيمة" value={formatCurrency(getDisplayedTransactionValue(transaction))} icon={FaDollarSign} />
              <InfoRow label="المشروع" value={getProjectName()} icon={FaProjectDiagram} />
              {transaction.authorization && (
                <InfoRow label="التفويض" value={transaction.authorization?.authorizationNumber || transaction.authorization} icon={FiFileText} />
              )}
              {transaction.procurementOrder && (
                <InfoRow label="أمر التوريد" value={transaction.procurementOrder?.name || transaction.procurementOrder} icon={FiPackage} />
              )}
            </CardBody>
          </Card>
        </div>

        {/* Main Content Area with Tabs */}
        <div className="space-y-6">
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-1 flex gap-1 overflow-x-auto">
            {tabs.map((tab) => (
              <TabButton
                key={tab.id}
                active={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
                icon={tab.icon}
                label={tab.label}
              />
            ))}
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            {activeTab === "general" && renderGeneralTab()}
            {activeTab === "typeDetails" && renderTypeDetailsTab()}
            {activeTab === "allocations" && renderAllocationsTab()}
            {activeTab === "files" && renderFilesTab()}
            {activeTab === "system" && renderSystemTab()}
          </div>
        </div>
      </div>
    </div>
  );
}
