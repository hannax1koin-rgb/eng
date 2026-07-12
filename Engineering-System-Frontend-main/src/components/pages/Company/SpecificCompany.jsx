import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { getCompanyDashboard, updateCompanyAPI } from "../../../api/companyAPI";
import Loading from "../../common/Loading/Loading";
import toast from "react-hot-toast";
import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import getFileUrl from "../../../utils/getDownladLink";
import formatDate from "../../../utils/formatDate";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";

// Icons
import { IoIosArrowForward } from "react-icons/io";
import {
  FaDownload,
  FaPlus,
  FaDollarSign,
  FaFilter,
  FaTimes,
  FaShieldAlt,
  FaExclamationTriangle,
  FaCheckCircle,
} from "react-icons/fa";
import {
  BsBuilding,
  BsFileText,
  BsGrid,
  BsBriefcase,
  BsCashStack,
  BsClipboardData,
  BsTelephone,
  BsEnvelope,
  BsCalendar,
  BsFileEarmarkPdf,
} from "react-icons/bs";
import { FiUsers, FiFileText, FiBriefcase } from "react-icons/fi";
import { HiOutlineDocumentReport } from "react-icons/hi";

// ========== UI Components ==========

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
    yellow: "bg-yellow-50 dark:bg-yellow-900/20 text-yellow-600 dark:text-yellow-400",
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

const InfoRow = ({ label, value, icon: Icon, className = "" }) => (
  <div className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${className}`}>
    {Icon && <Icon className="text-gray-400 mt-1 text-lg flex-shrink-0" />}
    <div className="flex-1">
      <span className="text-sm text-gray-500 dark:text-gray-400 block mb-1">{label}</span>
      <span className="text-gray-900 dark:text-white font-medium">{value || "----"}</span>
    </div>
  </div>
);

const DocumentCard = ({ title, file, icon: Icon }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <Icon className="text-gray-400 text-xl flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
          {title}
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
    </div>
  </div>
);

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

const DataTable = ({ columns, data, title, icon: Icon, onRowClick }) => {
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
              <tr
                key={rowIdx}
                onClick={() => onRowClick && onRowClick(row)}
                className={`${onRowClick ? 'cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50' : ''} transition-colors`}
              >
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

// ========== Helper ==========
const formatCurrency = (value) => {
  if (!value && value !== 0) return "----";
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + "";
};

// ========== Main Component ==========
export default function SpecificCompany() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedProject, setSelectedProject] = useState(null); // { id, name }
  const [isSuspensionModalOpen, setIsSuspensionModalOpen] = useState(false);
  const [suspensionForm, setSuspensionForm] = useState({
    isSuspended: "false",
    suspensionDate: "",
    notes: "",
    file: null,
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ["company-dashboard", id],
    queryFn: () => getCompanyDashboard(id),
    onError: (error) => {
      toast.error("حدث خطأ أثناء جلب بيانات الشركة");
      navigate("/companies");
    },
  });

  const updateSuspensionMutation = useMutation({
    mutationFn: (formData) => updateCompanyAPI({ id, formData }),
    onSuccess: () => {
      toast.success("تم تحديث الوقف الأمني");
      queryClient.invalidateQueries({ queryKey: ["company-dashboard", id] });
      setIsSuspensionModalOpen(false);
    },
    onError: (error) => {
      toast.error(error?.response?.data?.message || "حدث خطأ أثناء تحديث الوقف الأمني");
    },
  });

  if (isLoading) return <Loading />;
  if (isError || !data?.data) {
    toast.error("حدث خطأ أثناء جلب بيانات الشركة");
    navigate("/companies");
    return null;
  }

  const {
    basicInfo: company,
    overview,
    contractsStatus,
    projects,
    contractsBreakdown
  } = data.data;

  // Filter contractsBreakdown by selected project if any
  const filteredContracts = selectedProject
    ? contractsBreakdown?.filter(item => item.projectName === selectedProject.name)
    : contractsBreakdown;

  // Handle row click on projects table
  const handleProjectRowClick = (project) => {
    setSelectedProject({ id: project.projectId, name: project.projectName });
    // No tab change - stay in overview tab
  };

  // Clear project filter
  const clearProjectFilter = () => {
    setSelectedProject(null);
  };

  // Handle row click on contracts breakdown table
  const handleContractRowClick = (row) => {
    if (!row.id) {
      return;
    }
    
    switch (row.type) {
      case 'contract':
        navigate(`/contracts/read/${row.id}`);
        break;
      case 'boq':
        navigate(`/bill-of-quantitie/${row.id}`);
        break;
      case 'procurement':
        navigate(`/procurements/read/${row.id}`);
        break;
      default:
        break;
    }
  };

  // ========== Tabs Configuration (only 3 tabs now) ==========
  const tabs = [
    { id: "overview", label: "نظرة عامة", icon: BsGrid },
    { id: "documents", label: "المستندات", icon: BsFileText },
    { id: "securitySuspension", label: "الوقف الأمني", icon: FaShieldAlt },
  ];

  // ========== Table Columns ==========

  // مشروعات الشركة (projects) - clickable
  const projectColumns = [
    { header: "الوحدة المنفذة للمشروع", key: "executingUnit" },
    { header: "كود المشروع", key: "projectCode" },
    { header: "اسم المشروع", key: "projectName" },
    { header: "عدد المقايسات تحت المراجعة", render: (row) => row.boqsUnderReviewCount ?? 0 },
    {
      header: "قيمة المقايسات",
      render: (row) => formatCurrency(row.boqsUnderReviewValue),
    },
    { header: "عدد العقود", render: (row) => row.contractsCount ?? 0 },
    {
      header: "تعاقد",
      render: (row) => formatCurrency(row.contractValue),
    },
    {
      header: "تحت التعاقد",
      render: (row) => formatCurrency(row.underContractValue),
    },
    {
      header: "اجمالي التعاقد",
      render: (row) => formatCurrency(row.totalContractValue),
    },
    {
      header: "جملة الأعمال",
      render: (row) => formatCurrency(row.totalWorkValue),
    },
    {
      header: "المنصرف الفعلي",
      render: (row) => formatCurrency(row.actualDisbursed),
    },
    {
      header: "اجمالي الخامات الغير مخصمة",
      render: (row) => formatCurrency(row.totalUndeductedMaterials ?? 0),
    },
    {
      header: "اجمالي استمارات الصرف",
      render: (row) => formatCurrency(row.totalExtractValue),
    },
  ];

  // كل التعاقدات (contracts breakdown) مع النوع والمشروع
  const contractsBreakdownColumns = [
    { header: "النوع", render: (row) => {
        switch (row.type) {
          case "contract": return "عقد";
          case "boq": return "مقايسة";
          case "procurement": return "أمر توريد";
          default: return "---";
        }
      }
    },
    { header: "المشروع", key: "projectName" },
    { header: "رقم اللجنة", key: "committeeNumber" },
    { header: "رقم العقد", key: "contractNumber" },
    { header: "الاسم", key: "name" },
    {
      header: "قيمة المقايسة",
      render: (row) => formatCurrency(row.boqValue),
    },
    {
      header: "قيمة التعاقد",
      render: (row) => formatCurrency(row.contractValue),
    },
    {
      header: "اجمالي المنصرف",
      render: (row) => formatCurrency(row.totalDisbursed),
    },
    {
      header: "المنصرف الفعلي",
      render: (row) => formatCurrency(row.actualDisbursed),
    },
    {
      header: "قيمة استمارة الصرف",
      render: (row) => formatCurrency(row.extractValue),
    },
    {
      header: "تمام استمارة الصرف",
      render: (row) => (row.subUnit),
    },
    {
      header: "اجمالي الخامات المسكنة",
      render: (row) => formatCurrency(row.materialsAllocated),
    },
    {
      header: "اجمالي الخامات المخصمة",
      render: (row) => formatCurrency(row.materialsDeducted),
    },
    {
      header: "تمام المقايسة",
      render: (row) => (row.subUnit),
    },
  ];

  // Get suspension data from company object
  const suspension = company?.securitySuspension || {};
  const isSuspended = suspension.isSuspended === true;
  const suspensionDate = suspension.suspensionDate;
  const suspensionNotes = suspension.notes || "";
  const suspensionFile = suspension.file;
  const suspensionHistory = suspension.history || [];

  const openSuspensionModal = () => {
    setSuspensionForm({
      isSuspended: isSuspended ? "true" : "false",
      suspensionDate: suspensionDate ? new Date(suspensionDate).toISOString().slice(0, 10) : "",
      notes: suspensionNotes,
      file: null,
    });
    setIsSuspensionModalOpen(true);
  };

  const handleSuspensionSubmit = (event) => {
    event.preventDefault();
    const formData = new FormData();
    formData.append("securitySuspension[isSuspended]", suspensionForm.isSuspended === "true");
    formData.append("securitySuspension[notes]", suspensionForm.notes || "");

    if (suspensionForm.isSuspended === "true" && suspensionForm.suspensionDate) {
      formData.append("securitySuspension[suspensionDate]", suspensionForm.suspensionDate);
    }
    if (suspensionForm.isSuspended === "true" && suspensionForm.file) {
      formData.append("securitySuspensionFile", suspensionForm.file);
    }

    updateSuspensionMutation.mutate(formData);
  };

  return (
    <div className="space-y-6">
      {/* Header with back button */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/companies")}>
            <IoIosArrowForward size={20} />
          </Button>
          <PageTitle
            title={company?.companyName || "الشركة"}
            subTitle={`تفاصيل شركة ${company?.companyName || ""}`}
            icon={<BsBuilding className="text-3xl" />}
          />
        </div>
      </div>

      {/* Company code */}
      <div className="flex items-center gap-4 mb-4">
        <span className="text-primary-500 font-medium">{company?.companyCode}</span>
      </div>

      {/* Main Content Grid (sidebar + main) */}
      <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
        {/* Sidebar: Basic Info & Contact */}
        <div className="space-y-6">
          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <BsBuilding className="text-blue-600" />
                البيانات الأساسية
              </h3>
            </CardHeader>
            <CardBody>
              <InfoRow label="اسم الشركة" value={company?.companyName} icon={BsBuilding} />
              <InfoRow label="كود الشركة" value={company?.companyCode} icon={BsGrid} />
              <InfoRow label="رئيس مجلس الإدارة" value={company?.ownerName} icon={FiUsers} />
              <InfoRow label="عنوان الشركة" value={company?.address} icon={BsBuilding} />
              <InfoRow label="رقم السجل التجاري" value={company?.commercialRegister} icon={FiFileText} />
              <InfoRow label="الشكل القانوني" value={company?.legalForm} />
              <InfoRow label="فئة الشركة" value={company?.companyCategory} />
              <InfoRow label="نشاط الشركة" value={company?.companyActivity} />
              <InfoRow label="السنة المالية" value={company?.fiscalYear} icon={BsCalendar} />
            </CardBody>
          </Card>

          <Card className="bg-white dark:bg-gray-800 h-fit">
            <CardHeader>
              <h3 className="text-xl font-bold flex items-center gap-2">
                <BsTelephone className="text-blue-600" />
                معلومات الاتصال
              </h3>
            </CardHeader>
            <CardBody>
              <InfoRow label="البريد الإلكتروني" value={company?.email} icon={BsEnvelope} />
              <InfoRow label="فاكس" value={company?.fax} icon={BsFileText} />
              {company?.phones?.length > 0 && (
                <div className="py-3 border-b border-gray-100 dark:border-gray-700">
                  <span className="text-sm text-gray-500 dark:text-gray-400 block mb-2">أرقام الهاتف</span>
                  <div className="space-y-2">
                    {company.phones.map((phone, idx) => (
                      <div key={idx} className="flex items-center gap-2 text-gray-700 dark:text-gray-300">
                        <BsTelephone className="text-gray-400 text-sm" />
                        <span>{phone}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>

          {/* Security Info (moved from removed info tab) */}
          <Card className="bg-white dark:bg-gray-800">
            <CardHeader>
              <h3 className="text-lg font-bold flex items-center gap-2">
                <BsFileEarmarkPdf className="text-blue-600" />
                المعلومات الأمنية
              </h3>
            </CardHeader>
            <CardBody>
              <div className="grid grid-cols-1 gap-4">
                <InfoRow label="رقم الموافقة الأمنية" value={company?.securityApprovalNumber} />
                <InfoRow label="تاريخ الموافقة الأمنية" value={formatDate(company?.securityApprovalDate)} />
              </div>
              {company?.securityApprovalFile && (
                <div className="mt-4">
                  <span className="text-sm text-gray-500 dark:text-gray-400 block mb-2">ملف الموافقة الأمنية</span>
                  <DocumentCard
                    title={company.securityApprovalFile.split("/").pop()}
                    file={company.securityApprovalFile}
                    icon={BsFileEarmarkPdf}
                  />
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        {/* Main Content Area with Tabs */}
        <div className="space-y-6">
          {/* Tabs Navigation */}
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
            <div className="flex space-x-2 rtl:space-x-reverse min-w-max px-4">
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
          </div>

          {/* Tab Content */}
          <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
            {/* ========== OVERVIEW TAB ========== */}
            {activeTab === "overview" && (
              <div className="space-y-8">
                {/* General Stats */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <StatCard title="عدد المشروعات" value={overview?.projectsCount ?? 0} icon={BsBriefcase} color="blue" />
                  <StatCard title="عدد العقود" value={overview?.contractsCount ?? 0} icon={FiFileText} color="green" />
                  <StatCard title="جملة الأعمال" value={formatCurrency(overview?.totalWorkValue)} icon={BsCashStack} color="purple" />
                  <StatCard title="قيمة التعاقدات" value={formatCurrency(overview?.totalContractValue)} icon={FaDollarSign} color="emerald" />
                  <StatCard title="تحت التعاقد" value={formatCurrency(overview?.underContractValue)} icon={FiBriefcase} color="orange" />
                  <StatCard
                    title="المقايسات"
                    value={overview?.boqsCount ?? 0}
                    subtitle="القيمة"
                    subvalue={formatCurrency(overview?.boqsValue)}
                    icon={HiOutlineDocumentReport}
                    color="cyan"
                  />
                  <StatCard title="قيمة المنصرف" value={formatCurrency(overview?.totalActualDisbursed)} icon={BsCashStack} color="indigo" />
                  <StatCard
                    title="استمارات الصرف"
                    value={overview?.extractsCount ?? 0}
                    subtitle="الاجمالي"
                    subvalue={formatCurrency(overview?.totalExtractValue)}
                    icon={HiOutlineDocumentReport}
                    color="cyan"
                  />                
                </div>

                {/* Company Projects Table (clickable) */}
                {projects?.length > 0 && (
                  <DataTable
                    title="مشروعات الشركة"
                    icon={BsBriefcase}
                    columns={projectColumns}
                    data={projects}
                    onRowClick={handleProjectRowClick}
                  />
                )}

                {/* Filter indicator for contracts table */}
                {selectedProject && (
                  <div className="flex items-center justify-between bg-blue-50 dark:bg-blue-900/20 p-3 rounded-lg">
                    <div className="flex items-center gap-2">
                      <FaFilter className="text-blue-600 text-sm" />
                      <span className="text-sm text-gray-700 dark:text-gray-300">
                        عرض تعاقدات مشروع: <strong>{selectedProject.name}</strong>
                      </span>
                    </div>
                    <button
                      onClick={clearProjectFilter}
                      className="p-1 rounded-full hover:bg-blue-100 dark:hover:bg-blue-800 transition-colors"
                      title="إزالة الفلتر"
                    >
                      <FaTimes className="text-blue-600 text-sm" />
                    </button>
                  </div>
                )}

                {/* Contracts Table (filtered by project) */}
                {filteredContracts?.length > 0 ? (
                  <DataTable
                    title={
                      selectedProject
                        ? `تعاقدات مشروع ${selectedProject.name}`
                        : "كل التعاقدات"
                    }
                    icon={FiFileText}
                    columns={contractsBreakdownColumns}
                    data={filteredContracts}
                    onRowClick={handleContractRowClick}
                  />
                ) : (
                  <EmptyState title="لا توجد تعاقدات" icon={FiFileText} />
                )}
              </div>
            )}

            {/* ========== DOCUMENTS TAB ========== */}
            {activeTab === "documents" && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card className="bg-white dark:bg-gray-800">
                  <CardHeader>
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <BsFileText className="text-blue-600" />
                      مرفقات الشركة
                    </h3>
                  </CardHeader>
                  <CardBody>
                    {company?.companyDocuments?.length > 0 ? (
                      <div className="space-y-3">
                        {company.companyDocuments.map((doc, idx) => (
                          <DocumentCard
                            key={idx}
                            title={doc.split("/").pop()}
                            file={doc}
                            icon={BsFileEarmarkPdf}
                          />
                        ))}
                      </div>
                    ) : (
                      <EmptyState title="لا توجد مستندات" icon={BsFileText} />
                    )}
                  </CardBody>
                </Card>

                <Card className="bg-white dark:bg-gray-800">
                  <CardHeader>
                    <h3 className="text-lg font-bold flex items-center gap-2">
                      <BsFileEarmarkPdf className="text-blue-600" />
                      المستندات الأمنية
                    </h3>
                  </CardHeader>
                  <CardBody>
                    {company?.securityApprovalFile ? (
                      <DocumentCard
                        title={company.securityApprovalFile.split("/").pop()}
                        file={company.securityApprovalFile}
                        icon={BsFileEarmarkPdf}
                      />
                    ) : (
                      <EmptyState title="لا توجد مستندات أمنية" icon={BsFileEarmarkPdf} />
                    )}
                  </CardBody>
                </Card>
              </div>
            )}

            {/* ========== SECURITY SUSPENSION TAB ========== */}
            {activeTab === "securitySuspension" && (
              <div className="space-y-6">
                <Card className={`border-2 ${isSuspended ? 'border-red-200 dark:border-red-800' : 'border-green-200 dark:border-green-800'}`}>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <FaShieldAlt className="text-blue-600 text-2xl" />
                      <h3 className="text-xl font-bold">الوقف الأمني</h3>
                      <Button icon={<FaPlus />} onClick={openSuspensionModal}>
                        إضافة الوقف الأمني
                      </Button>
                    </div>
                  </CardHeader>
                  <CardBody>
                    <div className="flex items-center gap-4 p-4 rounded-lg bg-gray-50 dark:bg-gray-700/30 mb-6">
                      {isSuspended ? (
                        <>
                          <FaExclamationTriangle className="text-red-500 text-2xl" />
                          <div>
                            <p className="text-lg font-semibold text-red-700 dark:text-red-400">الشركة في حالة وقف أمني</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">يوجد موقف أمني مسجل ضد الشركة</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <FaCheckCircle className="text-green-500 text-2xl" />
                          <div>
                            <p className="text-lg font-semibold text-green-700 dark:text-green-400">لا يوجد وقف أمني</p>
                            <p className="text-sm text-gray-600 dark:text-gray-400">الشركة ليس لديها أي موقف أمني مسجل</p>
                          </div>
                        </>
                      )}
                    </div>

                    {isSuspended && (
                      <div className="space-y-6">
                        <InfoRow 
                          label="تاريخ الوقف" 
                          value={suspensionDate ? formatDate(suspensionDate) : "غير محدد"} 
                          icon={BsCalendar}
                        />
                        
                        <div className="py-3 border-b border-gray-100 dark:border-gray-700">
                          <div className="flex items-start gap-3">
                            <FaShieldAlt className="text-gray-400 mt-1 text-lg flex-shrink-0" />
                            <div className="flex-1">
                              <span className="text-sm text-gray-500 dark:text-gray-400 block mb-2">ملاحظات</span>
                              <div className="bg-gray-50 dark:bg-gray-700/30 p-4 rounded-lg">
                                <p className="text-gray-800 dark:text-gray-200 whitespace-pre-wrap">
                                  {suspensionNotes || "لا توجد ملاحظات"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>

                        {suspensionFile && (
                          <div className="py-3 border-b border-gray-100 dark:border-gray-700">
                            <span className="text-sm text-gray-500 dark:text-gray-400 block mb-2">
                              ملف الوقف الأمني
                            </span>
                            <DocumentCard
                              title={suspensionFile.split("/").pop()}
                              file={suspensionFile}
                              icon={BsFileEarmarkPdf}
                            />
                          </div>
                        )}

                        {suspensionHistory.length > 0 && (
                          <div>
                            <h4 className="text-md font-semibold text-gray-800 dark:text-gray-200 mb-3 flex items-center gap-2">
                              <BsClipboardData className="text-blue-500" />
                              سجل التغييرات
                            </h4>
                            <div className="space-y-2">
                              {suspensionHistory.map((item, idx) => (
                                <div key={idx} className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-700/30 rounded-lg">
                                  <span className="text-sm text-gray-700 dark:text-gray-300">{item.status}</span>
                                  <span className="text-xs text-gray-500">{formatDate(item.date)}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </CardBody>
                </Card>
              </div>
            )}
          </div>
        </div>
      </div>
      {isSuspensionModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSuspensionSubmit}
            className="w-full max-w-lg rounded-lg bg-white p-6 shadow-xl dark:bg-gray-800"
            dir="rtl"
          >
            <div className="mb-5 flex items-center justify-between gap-4">
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">تحديث الوقف الأمني</h3>
              <button
                type="button"
                onClick={() => setIsSuspensionModalOpen(false)}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-700"
                aria-label="إغلاق"
              >
                <FaTimes />
              </button>
            </div>

            <div className="space-y-4">
              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  حالة الوقف
                </span>
                <select
                  value={suspensionForm.isSuspended}
                  onChange={(event) => setSuspensionForm((prev) => ({
                    ...prev,
                    isSuspended: event.target.value,
                  }))}
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                >
                  <option value="false">لا يوجد وقف أمني</option>
                  <option value="true">يوجد وقف أمني</option>
                </select>
              </label>

              {suspensionForm.isSuspended === "true" && (
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                    تاريخ الوقف
                  </span>
                  <input
                    type="date"
                    value={suspensionForm.suspensionDate}
                    onChange={(event) => setSuspensionForm((prev) => ({
                      ...prev,
                      suspensionDate: event.target.value,
                    }))}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                    required
                  />
                </label>
              )}

              {suspensionForm.isSuspended === "true" && (
                <label className="block">
                  <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                    ملف الوقف الأمني
                  </span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    onChange={(event) => setSuspensionForm((prev) => ({
                      ...prev,
                      file: event.target.files?.[0] || null,
                    }))}
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 file:ml-3 file:rounded-md file:border-0 file:bg-blue-50 file:px-3 file:py-1.5 file:text-blue-700 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  />
                  {suspensionFile && !suspensionForm.file && (
                    <button
                      type="button"
                      onClick={() => window.open(getFileUrl(suspensionFile), "_blank")}
                      className="mt-2 text-sm text-blue-600 hover:underline"
                    >
                      عرض الملف الحالي
                    </button>
                  )}
                </label>
              )}

              <label className="block">
                <span className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  ملاحظات
                </span>
                <textarea
                  value={suspensionForm.notes}
                  onChange={(event) => setSuspensionForm((prev) => ({
                    ...prev,
                    notes: event.target.value,
                  }))}
                  rows={4}
                  className="w-full resize-none rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-600 dark:bg-gray-700 dark:text-white"
                  placeholder="اكتب سبب الوقف أو أي ملاحظات"
                />
              </label>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsSuspensionModalOpen(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-200 dark:hover:bg-gray-700"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={updateSuspensionMutation.isPending}
                className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {updateSuspensionMutation.isPending ? "جاري الحفظ..." : "حفظ"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
