import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import React, { useState } from "react";
import { NavLink, useParams } from "react-router";
import {
  getProcurement,
  getProcurementDashboard,
  updateProcurementStatus,
} from "../../../api/procurementsAPI";
import Loading from "../../common/Loading/Loading";
import NotFound from "../NotFound/NotFound";
import Can from "../../common/Can/Can";
import Button from "../../ui/Button/Button";
import { IoIosArrowForward } from "react-icons/io";
import PageTitle from "../../ui/PageTitle/PageTitle";
import { translateError } from "../../../utils/errorTranslator";
import {
  FaEye,
  FaDownload,
  FaPlus,
  FaExchangeAlt,
  FaFileContract,
  FaDollarSign,
  FaUserTie,
  FaMoneyBillWave,
  FaProjectDiagram,
  FaBuilding,
  FaBackward,
  FaUser,
  FaCalendarAlt,
  FaBoxes,
  FaClipboardList,
  FaShoppingCart,
  FaTruck,
  FaEdit,
  FaSave,
  FaTimes,
} from "react-icons/fa";
import { FaSquareArrowUpRight } from "react-icons/fa6";
import {
  GiConcreteBag,
  GiReceiveMoney,
  GiPayMoney,
} from "react-icons/gi";
import {
  IoMdSwap,
  IoMdGrid,
  IoMdTime,
  IoMdStats,
} from "react-icons/io";
import {
  FiCalendar,
  FiFileText,
  FiClipboard,
  FiCreditCard,
  FiPercent,
  FiTrendingUp,
  FiClock,
  FiDollarSign,
  FiEdit,
} from "react-icons/fi";
import {
  TbBuilding,
  TbCategory,
  TbNumbers,
} from "react-icons/tb";
import {
  RiBuilding2Line,
  RiFileExcel2Line,
  RiFilePdfLine,
  RiUserLine,
} from "react-icons/ri";
import { VscReferences, VscFile, VscOrganization } from "react-icons/vsc";
import {
  BsCashStack,
} from "react-icons/bs";
import { HiOutlineDocumentReport } from "react-icons/hi";
import Card from "../../ui/Card/Card";
import CardHeader from "../../ui/Card/CardHeader";
import CardBody from "../../ui/Card/CardBody";
import getFileUrl from "../../../utils/getDownladLink";
import StepActionModal from "../../common/StepActionModal";
import toast from "react-hot-toast";
import Input from "../../ui/Input/Input";

// ---------- Reusable UI Components ----------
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
    red: "bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400",
    cyan: "bg-cyan-50 dark:bg-cyan-900/20 text-cyan-600 dark:text-cyan-400",
    indigo: "bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400",
    emerald: "bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400",
    amber: "bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400",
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

const InfoRow = ({ label, value, icon: Icon, className = "", isEditable = false, onEdit, onSave, onCancel, isEditing }) => {
  if (isEditable && isEditing) {
    return (
      <div className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 ${className}`}>
        {Icon && <Icon className="text-gray-400 mt-2 text-lg flex-shrink-0" />}
        <div className="flex-1">
          <span className="text-sm text-gray-500 dark:text-gray-400 block mb-2">{label}</span>
          <div className="flex gap-2">
            <input
              type="text"
              defaultValue={value}
              className="flex-1 p-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              id={`edit-${label}`}
            />
            <button onClick={onSave} className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors">
              <FaSave />
            </button>
            <button onClick={onCancel} className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors">
              <FaTimes />
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`flex items-start gap-3 py-3 border-b border-gray-100 dark:border-gray-700 last:border-0 ${className}`}>
      {Icon && <Icon className="text-gray-400 mt-1 text-lg flex-shrink-0" />}
      <div className="flex-1">
        <span className="text-sm text-gray-500 dark:text-gray-400 block mb-1">{label}</span>
        <div className="flex items-center justify-between">
          <span className="text-gray-900 dark:text-white font-medium break-words">{value || "----"}</span>
          {isEditable && (
            <button onClick={onEdit} className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
              <FiEdit className="text-sm" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const DocumentCard = ({ title, file, icon: Icon, onDownload, canReplace, onReplace }) => (
  <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors">
    <div className="flex items-center gap-3 min-w-0 flex-1">
      <Icon className="text-gray-400 text-xl flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-700 dark:text-gray-300 truncate" title={title}>
          {title}
        </p>
        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
          {file?.split("/").pop()?.split("-")[1] || file?.split("/").pop() || ""}
        </p>
      </div>
    </div>
    <div className="flex items-center gap-2 flex-shrink-0">
      <Button variant="outline" size="sm" onClick={onDownload} icon={<FaDownload />} />
      {canReplace && onReplace && (
        <Button variant="outline" size="sm" onClick={onReplace} icon={<IoMdSwap />} />
      )}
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

// Procurement status badge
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
  };

  const meta = STATUS_META[status] || STATUS_META.REVIEW;

  return (
    <span className={`px-4 py-1.5 rounded-full text-sm font-medium border ${meta.className}`}>
      {meta.label}
    </span>
  );
};

// Attachments metadata
const ATTACHMENTS_META = {
  quantityApprovalFile: { label: "ملف اعتماد الكمية", icon: RiFileExcel2Line, color: "green" },
  procurementRequestPdf: { label: "طلب التدبير PDF", icon: RiFilePdfLine, color: "red" },
  procurementRequestExcel: { label: "طلب التدبير Excel", icon: RiFileExcel2Line, color: "blue" },
};

// Disbursement Linear Graph Component
const DisbursementLinearGraph = ({ totalDisbursed = 0, baseValue = 0, rate = 0 }) => {
  const safeRate = Number.isFinite(rate) ? Math.max(0, Math.min(rate, 100)) : 0;
  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6 border border-gray-100 dark:border-gray-700">
      <div className="flex items-center justify-between mb-2">
        <h4 className="font-semibold text-gray-800 dark:text-gray-100">المخطط الخطي لنسبة الصرف</h4>
        <span className="text-sm font-bold text-purple-600 dark:text-purple-400">{safeRate.toFixed(2)}%</span>
      </div>
      <div className="h-3 w-full rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-green-500 to-purple-500 transition-all duration-500"
          style={{ width: `${safeRate}%` }}
        />
      </div>
      <p className="mt-3 text-xs text-gray-500 dark:text-gray-400">
        المعادلة: نسبة الصرف = (إجمالي المنصرف ÷ (القيمة × الكمية)) × 100
      </p>
    </div>
  );
};

// Disbursement History Table Component
const DisbursementHistoryTable = ({ settlements, formatCurrency, formatDate }) => {
  if (!settlements || settlements.length === 0) return null;

  const parsedSettlements = settlements.map(item => {
    if (typeof item === 'string') {
      try {
        return JSON.parse(item);
      } catch {
        return item;
      }
    }
    return item;
  });

  const totalDisbursed = parsedSettlements.reduce((sum, s) => sum + (s.amount || s.settlementValue || 0), 0);

  return (
    <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700">
        <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <BsCashStack className="text-blue-600" />
          حركات الصرف
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
          <thead className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">#</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">نوع الصرف</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">قيمة التسوية</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">الكمية</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">المتبقي بعد الحركة</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">التاريخ</th>
              <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">ملاحظات</th>
            </tr>
          </thead>
          <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
            {parsedSettlements.map((settlement, index) => (
              <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors">
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{index + 1}</td>
                <td className="px-6 py-4 whitespace-nowrap text-sm">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    (settlement.type === 'كلي' || settlement.disbursementType === 'كلي')
                      ? 'bg-purple-100 text-purple-800' 
                      : 'bg-blue-100 text-blue-800'
                  }`}>
                    {settlement.type || settlement.disbursementType || 'جزئي'}
                  </span>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-green-600">
                  {formatCurrency(settlement.amount || settlement.settlementValue || 0)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {(settlement.quantity || 0).toFixed(4)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-700">
                  {formatCurrency(settlement.remainingAfter || 0)}
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                  {formatDate(settlement.date || settlement.createdAt)}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500 max-w-xs truncate">
                  {settlement.notes || '---'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot className="bg-gray-50 dark:bg-gray-800">
            <tr>
              <td colSpan="2" className="px-6 py-3 text-right text-sm font-bold text-gray-700">الإجمالي:</td>
              <td className="px-6 py-3 text-sm font-bold text-green-700">{formatCurrency(totalDisbursed)}</td>
              <td colSpan="4" className="px-6 py-3"></td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};

const formatCurrency = (value) => {
  if (!value && value !== 0) return "----";
  return new Intl.NumberFormat("ar-EG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value) + " ج.م";
};

const formatDate = (date) => {
  if (!date) return "----";
  return new Date(date).toLocaleDateString("ar-EG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
};

const formatDateTime = (date) => {
  if (!date) return "----";
  return new Date(date).toLocaleDateString("ar-EG", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

// ---------- Main Component ----------
export default function SpecificProcurement() {
  const { id } = useParams();
  const [tab, setTab] = useState("dashboard");
  const [showStepModal, setShowStepModal] = useState(false);
  const [stepDirection, setStepDirection] = useState("next");
  const [editingField, setEditingField] = useState(null);
  const [tempValue, setTempValue] = useState("");
  const queryClient = useQueryClient();

  // Fetch procurement details
  const { data, isLoading, isError } = useQuery({
    queryKey: ["procurement", id],
    queryFn: () => getProcurement(id),
    select: (res) => res.data,
  });

  // Fetch dashboard data
  const { data: dashboardData } = useQuery({
    queryKey: ["procurement-dashboard", id],
    queryFn: () => getProcurementDashboard(id),
    select: (res) => res.data,
    enabled: !!id,
  });

  const stepMutation = useMutation({
    mutationFn: ({ stepName, payload }) => updateProcurementStatus(id, stepName, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
      queryClient.invalidateQueries({ queryKey: ["procurement-dashboard", id] });
      toast.success("تم تحديث حالة طلب التوريد بنجاح");
      setShowStepModal(false);
    },
    onError: (error) => {
      toast.error(translateError(error));
    }
  });

  // Update mutation for purchase order and values
  const updateMutation = useMutation({
    mutationFn: async (updateData) => {
      const formData = new FormData();
      Object.keys(updateData).forEach(key => {
        if (updateData[key] !== undefined && updateData[key] !== null) {
          formData.append(key, updateData[key]);
        }
      });
      const { updateProcurement } = await import("../../../api/procurementsAPI");
      return updateProcurement(id, formData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["procurement", id] });
      queryClient.invalidateQueries({ queryKey: ["procurement-dashboard", id] });
      toast.success("تم تحديث البيانات بنجاح");
      setEditingField(null);
      setTempValue("");
    },
    onError: (error) => {
      toast.error(translateError(error));
    }
  });

  const handleEdit = (field, currentValue) => {
    setEditingField(field);
    setTempValue(currentValue || "");
  };

  const handleSave = async (field) => {
    let value = tempValue;
    if (field === "managementValue" || field === "entityValue" || field === "value") {
      value = parseFloat(tempValue);
      if (isNaN(value)) {
        toast.error("القيمة يجب أن تكون رقماً صحيحاً");
        return;
      }
    }
    await updateMutation.mutateAsync({ [field]: value });
  };

  const handleCancel = () => {
    setEditingField(null);
    setTempValue("");
  };

  if (isLoading) return <Loading />;
  if (isError || data == null) return <NotFound />;

  // Calculate values
  const totalValue = data.value * data.quantity;
  const totalSettledValue = data.totalSettledValue || 0;
  const remainingValue = totalValue - totalSettledValue;
  const disbursementRate = totalValue > 0 ? (totalSettledValue / totalValue) * 100 : 0;
  const isFullyDisbursed = remainingValue <= 0 || data.subUnit === "تم الصرف";

  const tabs = [
    { id: "dashboard", label: "لوحة المعلومات", icon: IoMdGrid },
    { id: "disbursement", label: "موقف الصرف", icon: BsCashStack },
    { id: "files", label: "المستندات", icon: FiFileText },
    { id: "variations", label: "مذكرات التعديل", icon: FaExchangeAlt },
    { id: "changeLogs", label: "سجل التغيرات", icon: IoMdTime },
  ];

  // Helper to get organizational unit IDs for permissions
  const handleOrganizationalUnitIDsArray = (units) => units?.map((u) => u._id) || [];

  // ---------- Tab Renderers ----------
  const renderDashboardTab = () => {
    if (!dashboardData) return <Loading />;

    const { basicInfo, reviewStatus, actionsLog } = dashboardData;

    return (
      <div className="space-y-6">
        {/* Basic Info */}
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <IoMdStats className="text-blue-600" />
            معلومات أساسية
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="نوع التوريد" value={basicInfo.procurementType} icon={FaDollarSign} color="blue" />
            <StatCard title="الفئة" value={basicInfo.category} icon={TbBuilding} color="green" />
            <StatCard title="الكمية" value={basicInfo.quantity} icon={GiConcreteBag} color="purple" />
            <StatCard title="القيمة" value={formatCurrency(basicInfo.value)} icon={FaMoneyBillWave} color="orange" />
          </div>
        </div>

        {/* Purchase Order Number - Highlighted Section WITH EDIT */}
        <div>
          <div className="bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-900/20 dark:to-blue-900/20 rounded-xl p-6 border-2 border-indigo-200 dark:border-indigo-800">
            <div className="flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-100 dark:bg-indigo-900/40 p-3 rounded-full">
                  <FaShoppingCart className="text-indigo-600 dark:text-indigo-400 text-2xl" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-indigo-600 dark:text-indigo-400">رقم أمر التوريد</h3>
                  {editingField === "name" ? (
                    <div className="flex gap-2 mt-2">
                      <input
                        type="text"
                        value={tempValue}
                        onChange={(e) => setTempValue(e.target.value)}
                        className="px-3 py-2 border border-indigo-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                        placeholder="أدخل رقم أمر التوريد"
                        autoFocus
                      />
                      <button
                        onClick={() => handleSave("name")}
                        className="px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                        disabled={updateMutation.isPending}
                      >
                        <FaSave />
                      </button>
                      <button
                        onClick={handleCancel}
                        className="px-3 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400 transition-colors"
                      >
                        <FaTimes />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <p className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
                        {data.name || "لم يتم تحديد بعد"}
                      </p>
                      <button
                        onClick={() => handleEdit("name", data.name)}
                        className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg transition-colors"
                        title="تعديل رقم أمر التوريد"
                      >
                        <FaEdit className="text-sm" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
              {data.name && (
                <div className="bg-white dark:bg-gray-800 px-4 py-2 rounded-lg shadow-sm">
                  <span className="text-xs text-gray-500">تم الإضافة</span>
                  <p className="font-mono text-sm font-bold">{data.name}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Review Status Values WITH EDIT for Battalion, Management, Entity */}
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <RiBuilding2Line className="text-blue-600" />
            قيم المراجعة (الكتيبة - الإدارة - الهيئة)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Battalion Value Card - قيم الكتيبة */}
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-900/10 rounded-xl p-6 border border-blue-200 dark:border-blue-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="bg-blue-100 dark:bg-blue-900/40 p-2 rounded-lg">
                    <TbBuilding className="text-blue-600 dark:text-blue-400 text-xl" />
                  </div>
                  <h4 className="text-base font-semibold text-blue-700 dark:text-blue-400">قيمة الكتيبة</h4>
                </div>
                {editingField === "value" ? (
                  <div className="flex gap-2">
                    <button onClick={() => handleSave("value")} className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors">
                      <FaSave />
                    </button>
                    <button onClick={handleCancel} className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors">
                      <FaTimes />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => handleEdit("value", data.value)} className="p-1 text-gray-400 hover:text-blue-600 transition-colors">
                    <FaEdit />
                  </button>
                )}
              </div>
              {editingField === "value" ? (
                <input
                  type="number"
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="أدخل قيمة الكتيبة"
                  autoFocus
                />
              ) : (
                <p className="text-2xl font-bold text-blue-700 dark:text-blue-300">
                  {formatCurrency(data.value)}
                </p>
              )}
            </div>

            {/* Management Value Card - قيم الإدارة */}
            <div className="bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-900/20 dark:to-purple-900/10 rounded-xl p-6 border border-purple-200 dark:border-purple-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="bg-purple-100 dark:bg-purple-900/40 p-2 rounded-lg">
                    <RiBuilding2Line className="text-purple-600 dark:text-purple-400 text-xl" />
                  </div>
                  <h4 className="text-base font-semibold text-purple-700 dark:text-purple-400">قيمة الإدارة</h4>
                </div>
                {editingField === "managementValue" ? (
                  <div className="flex gap-2">
                    <button onClick={() => handleSave("managementValue")} className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors">
                      <FaSave />
                    </button>
                    <button onClick={handleCancel} className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors">
                      <FaTimes />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => handleEdit("managementValue", data.managementValue)} className="p-1 text-gray-400 hover:text-purple-600 transition-colors">
                    <FaEdit />
                  </button>
                )}
              </div>
              {editingField === "managementValue" ? (
                <input
                  type="number"
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  className="w-full px-3 py-2 border border-purple-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  placeholder="أدخل قيمة الإدارة"
                  autoFocus
                />
              ) : (
                <p className="text-2xl font-bold text-purple-700 dark:text-purple-300">
                  {data.managementValue ? formatCurrency(data.managementValue) : "لم تحدد بعد"}
                </p>
              )}
            </div>

            {/* Entity Value Card - قيم الهيئة */}
            <div className="bg-gradient-to-br from-emerald-50 to-emerald-100 dark:from-emerald-900/20 dark:to-emerald-900/10 rounded-xl p-6 border border-emerald-200 dark:border-emerald-800">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className="bg-emerald-100 dark:bg-emerald-900/40 p-2 rounded-lg">
                    <FaUserTie className="text-emerald-600 dark:text-emerald-400 text-xl" />
                  </div>
                  <h4 className="text-base font-semibold text-emerald-700 dark:text-emerald-400">قيمة الهيئة</h4>
                </div>
                {editingField === "entityValue" ? (
                  <div className="flex gap-2">
                    <button onClick={() => handleSave("entityValue")} className="p-1 text-green-600 hover:bg-green-100 rounded transition-colors">
                      <FaSave />
                    </button>
                    <button onClick={handleCancel} className="p-1 text-red-600 hover:bg-red-100 rounded transition-colors">
                      <FaTimes />
                    </button>
                  </div>
                ) : (
                  <button onClick={() => handleEdit("entityValue", data.entityValue)} className="p-1 text-gray-400 hover:text-emerald-600 transition-colors">
                    <FaEdit />
                  </button>
                )}
              </div>
              {editingField === "entityValue" ? (
                <input
                  type="number"
                  value={tempValue}
                  onChange={(e) => setTempValue(e.target.value)}
                  className="w-full px-3 py-2 border border-emerald-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-transparent"
                  placeholder="أدخل قيمة الهيئة"
                  autoFocus
                />
              ) : (
                <p className="text-2xl font-bold text-emerald-700 dark:text-emerald-300">
                  {data.entityValue ? formatCurrency(data.entityValue) : "لم تحدد بعد"}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Disbursement Summary */}
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <BsCashStack className="text-blue-600" />
            ملخص الصرف
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard title="إجمالي القيمة" value={formatCurrency(totalValue)} icon={FaMoneyBillWave} color="blue" />
            <StatCard title="إجمالي المنصرف" value={formatCurrency(totalSettledValue)} icon={FiTrendingUp} color="green" />
            <StatCard title="المتبقي" value={formatCurrency(remainingValue)} icon={GiReceiveMoney} color="orange" />
            <StatCard title="نسبة الصرف" value={`${disbursementRate.toFixed(2)}%`} icon={FiPercent} color="purple" />
          </div>
          <div className="mt-4">
            <DisbursementLinearGraph
              totalDisbursed={totalSettledValue}
              baseValue={totalValue}
              rate={disbursementRate}
            />
          </div>
        </div>


      </div>
    );
  };

  const renderDisbursementTab = () => {
    const disbursementHistory = data?.disbursementHistory || [];
    
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
            <BsCashStack className="text-blue-600" />
            ملخص الصرف
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <StatCard title="إجمالي القيمة" value={formatCurrency(totalValue)} icon={FaMoneyBillWave} color="blue" />
            <StatCard title="إجمالي المنصرف" value={formatCurrency(totalSettledValue)} icon={FiTrendingUp} color="green" />
            <StatCard title="المتبقي" value={formatCurrency(remainingValue)} icon={GiReceiveMoney} color="orange" />
            <StatCard title="الكمية المنصرفة" value={data.disbursedQuantity?.toFixed(4) || 0} icon={FaBoxes} color="cyan" />
          </div>
          <div className="mt-4">
            <DisbursementLinearGraph
              totalDisbursed={totalSettledValue}
              baseValue={totalValue}
              rate={disbursementRate}
            />
          </div>
          {isFullyDisbursed && (
            <div className="mt-4 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
              <p className="text-emerald-700 font-semibold flex items-center gap-2">
                ✓ تم صرف هذه المقايسة بالكامل
              </p>
            </div>
          )}
        </div>

        <DisbursementHistoryTable 
          settlements={disbursementHistory}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
        />
      </div>
    );
  };

  const renderFilesTab = () => {
    const fileFields = [
      { key: "quantityApprovalFile", label: "ملف اعتماد الكمية" },
      { key: "procurementRequestPdf", label: "طلب التدبير PDF" },
      { key: "procurementRequestExcel", label: "طلب التدبير Excel" },
    ];

    const hasFiles = fileFields.some(field => data[field.key]);

    return (
      <div className="space-y-6">
        <Card className="bg-white dark:bg-gray-800">
          <CardHeader>
            <h3 className="text-lg font-bold flex items-center gap-2">
              <FiFileText className="text-blue-600" />
              مستندات الطلب
            </h3>
          </CardHeader>
          <CardBody>
            {hasFiles ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {fileFields.map(({ key, label }) => {
                  const filePath = data[key];
                  if (!filePath) return null;
                  const meta = ATTACHMENTS_META[key] || { icon: VscFile };
                  const IconComponent = meta.icon;

                  return (
                    <DocumentCard
                      key={key}
                      title={label}
                      file={filePath}
                      icon={IconComponent}
                      onDownload={() => window.open(getFileUrl(filePath), "_blank")}
                      canReplace={false}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyState title="لا توجد ملفات مرفقة" icon={FiFileText} />
            )}
          </CardBody>
        </Card>
      </div>
    );
  };

  const renderVariationsTab = () => (
    <Card className="bg-white dark:bg-gray-800">
      <CardHeader>
        <h3 className="text-lg font-bold flex items-center gap-2">
          <FaExchangeAlt className="text-blue-600" />
          مذكرات التعديل
        </h3>
      </CardHeader>
      <CardBody>
        {data.variationOrders?.length > 0 ? (
          <div className="space-y-4">
            {data.variationOrders.map((order, index) => (
              <div
                key={index}
                className={`p-4 border rounded-lg ${
                  order.type === "decrease"
                    ? "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800"
                    : "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800"
                }`}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">النوع</span>
                    <span className={`font-bold ${order.type === "decrease" ? "text-red-600" : "text-green-600"}`}>
                      {order.type === "decrease" ? "خفض" : "رفع"}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">القيمة السابقة</span>
                    <span className="font-medium">{formatCurrency(order.previousValue)}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">القيمة الجديدة</span>
                    <span className="font-medium">{formatCurrency(order.newValue)}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">الفرق</span>
                    <span className={`font-bold ${order.type === "decrease" ? "text-red-600" : "text-green-600"}`}>
                      {formatCurrency(order.difference)}
                    </span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">رقم المذكرة</span>
                    <span className="font-medium">{order.memoNumber || "---"}</span>
                  </div>
                  <div>
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">تاريخ المذكرة</span>
                    <span className="font-medium">{formatDate(order.memoDate)}</span>
                  </div>
                  <div className="lg:col-span-2">
                    <span className="text-sm text-gray-500 dark:text-gray-400 block">ملاحظات</span>
                    <span className="font-medium">{order.notes || "لا يوجد"}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState title="لا توجد مذكرات تعديل" icon={FaExchangeAlt} />
        )}
      </CardBody>
    </Card>
  );

  const renderChangeLogsTab = () => {
    if (!data.changeLogs || data.changeLogs.length === 0) {
      return <EmptyState title="لا توجد سجلات تغيرات" icon={IoMdTime} />;
    }

    return (
      <ol className="relative border-r border-blue-200 dark:border-blue-800 pr-6">
        {data.changeLogs.map((log, index) => (
          <li key={index} className="mb-8 last:mb-0 relative">
            <span className="absolute -right-3 flex items-center justify-center w-6 h-6 bg-blue-100 dark:bg-blue-900 rounded-full ring-2 ring-white dark:ring-gray-800">
              <FiCalendar className="text-blue-600 dark:text-blue-400 text-xs" />
            </span>
            <div className="mb-1 text-sm text-gray-500 dark:text-gray-400">
              {formatDateTime(log.createdAt)}
            </div>
            <div className="mb-2 text-sm text-gray-600 dark:text-gray-400">
              بواسطة: {log.changedBy?.fullNameArabic || log.changedBy?.name || "غير محدد"}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <StatusBadge status={log.fromStage} />
              <span className="text-gray-400">←</span>
              <StatusBadge status={log.toStage} />
            </div>
            {log.notes?.length > 0 && (
              <div className="mt-3 space-y-2">
                {log.notes.map((note, noteIdx) => (
                  <p key={noteIdx} className="text-sm text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-700/50 p-2 rounded">
                    {note}
                  </p>
                ))}
              </div>
            )}
          </li>
        ))}
      </ol>
    );
  };

  return (
    <>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Can action="procurement:read">
              <NavLink to="/procurements">
                <Button variant="ghost" size="sm">
                  <IoIosArrowForward size={20} />
                </Button>
              </NavLink>
            </Can>
            <PageTitle
              title={data.name || data.procurementType}
              subTitle={`تفاصيل طلب تدبير ${data.procurementType || ""}`}
              icon={<FaFileContract className="text-3xl" />}
            />
          </div>
          <div className="flex gap-2 items-center">
            {["REVIEW", "TECHNICAL", "GENERAL"].includes(data.status) && (
              <Can any={[`procurement:step:${data.status}`, "procurement:update"]} unitId={handleOrganizationalUnitIDsArray(data.organizationalUnit)}>
                <Button
                  variant="secondary"
                  icon={<FaSquareArrowUpRight />}
                  disabled={stepMutation.isPending}
                  onClick={() => {
                    setStepDirection("next");
                    setShowStepModal(true);
                  }}
                >
                  رفع امر التوريد
                </Button>
              </Can>
            )}
            {["TECHNICAL", "GENERAL", "SENT"].includes(data.status) && (
              <Can any={[`procurement:step:${data.status}`, "procurement:update"]} unitId={handleOrganizationalUnitIDsArray(data.organizationalUnit)}>
                <Button
                  variant="secondary"
                  icon={<FaBackward />}
                  disabled={stepMutation.isPending}
                  onClick={() => {
                    setStepDirection("prev");
                    setShowStepModal(true);
                  }}
                >
                  استيفاء امر التوريد
                </Button>
              </Can>
            )}
          </div>
        </div>

        {/* Status Badge */}
        <div className="flex items-center gap-4">
          <StatusBadge status={data.status} />
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">
          {/* Sidebar */}
          <div className="space-y-6">
            <Card className="bg-white dark:bg-gray-800 h-fit">
              <CardHeader>
                <h3 className="text-xl font-bold flex items-center gap-2">
                  <FaFileContract className="text-blue-600" />
                  بيانات الطلب
                </h3>
              </CardHeader>
              <CardBody>
                <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    <FaProjectDiagram className="text-gray-400 text-lg" />
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400 block">المشروع</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {data.project?.name || "غير محدد"}
                      </span>
                    </div>
                  </div>
                  {data.project?._id && (
                    <NavLink to={`/projects/read/${data.project._id}`}>
                      <Button variant="ghost" size="xs">
                        <FaEye className="text-primary-500" />
                      </Button>
                    </NavLink>
                  )}
                </div>

                <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-700">
                  <div className="flex items-center gap-3">
                    <FaBuilding className="text-gray-400 text-lg" />
                    <div>
                      <span className="text-sm text-gray-500 dark:text-gray-400 block">الشركة</span>
                      <span className="text-gray-900 dark:text-white font-medium">
                        {data.company?.companyName || "غير محدد"}
                      </span>
                    </div>
                  </div>
                  {data.company?._id && (
                    <NavLink to={`/companies/read/${data.company._id}`}>
                      <Button variant="ghost" size="xs">
                        <FaEye className="text-primary-500" />
                      </Button>
                    </NavLink>
                  )}
                </div>


                <InfoRow label="نوع التوريد" value={data.procurementType} icon={FaDollarSign} />

                <InfoRow label="الفئة" value={data.category} icon={TbCategory} />
                <InfoRow label="الكمية" value={data.quantity} icon={GiConcreteBag} />
                <InfoRow label="القيمة" value={formatCurrency(data.value)} icon={FaMoneyBillWave} />
                <InfoRow label="إجمالي المسدد" value={formatCurrency(totalSettledValue)} icon={FiTrendingUp} />
                <InfoRow label="المتبقي" value={formatCurrency(remainingValue)} icon={GiReceiveMoney} />
                <InfoRow label="الكمية المنصرفة" value={data.disbursedQuantity?.toFixed(4) || 0} icon={FaBoxes} />
                
                {data.mainUnit && <InfoRow label="التمام الرئيسي" value={data.mainUnit} icon={VscOrganization} />}
                {data.subUnit && <InfoRow label="التمام الفرعي" value={data.subUnit} icon={VscOrganization} />}

                <InfoRow 
                  label="رقم أمر التوريد" 
                  value={data.name || "----"} 
                  icon={FaShoppingCart}
                  isEditable={true}
                  onEdit={() => handleEdit("name", data.name)}
                  onSave={() => handleSave("name")}
                  onCancel={handleCancel}
                  isEditing={editingField === "name"}
                />

                <InfoRow 
                  label="قيمة الإدارة" 
                  value={data.managementValue ? formatCurrency(data.managementValue) : "----"} 
                  icon={RiBuilding2Line}
                  isEditable={true}
                  onEdit={() => handleEdit("managementValue", data.managementValue)}
                  onSave={() => handleSave("managementValue")}
                  onCancel={handleCancel}
                  isEditing={editingField === "managementValue"}
                />

                <InfoRow 
                  label="قيمة الهيئة" 
                  value={data.entityValue ? formatCurrency(data.entityValue) : "----"} 
                  icon={FaUserTie}
                  isEditable={true}
                  onEdit={() => handleEdit("entityValue", data.entityValue)}
                  onSave={() => handleSave("entityValue")}
                  onCancel={handleCancel}
                  isEditing={editingField === "entityValue"}
                />

                <InfoRow label="تاريخ الإنشاء" value={formatDate(data.createdAt)} icon={FiCalendar} />

                {data.organizationalUnit?.length > 0 && (
                  <InfoRow
                    label="الوحدة التابعة"
                    value={data.organizationalUnit.map(u => u?.name).filter(Boolean).join("، ") || "-"}
                    icon={VscReferences}
                  />
                )}
              </CardBody>
            </Card>
          </div>

          {/* Main Content */}
          <div className="space-y-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 overflow-x-auto">
              <div className="flex space-x-2 rtl:space-x-reverse min-w-max px-4">
                {tabs.map((tabItem) => (
                  <TabButton
                    key={tabItem.id}
                    active={tab === tabItem.id}
                    onClick={() => setTab(tabItem.id)}
                    icon={tabItem.icon}
                    label={tabItem.label}
                  />
                ))}
              </div>
            </div>

            <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-6">
              {tab === "dashboard" && renderDashboardTab()}
              {tab === "disbursement" && renderDisbursementTab()}
              {tab === "files" && renderFilesTab()}
              {tab === "variations" && renderVariationsTab()}
              {tab === "changeLogs" && renderChangeLogsTab()}
            </div>
          </div>
        </div>
      </div>

      <StepActionModal
        isOpen={showStepModal}
        onClose={() => setShowStepModal(false)}
        title={stepDirection === "next" ? "رفع امر التوريد" : "استيفاء امر التوريد"}
        submitLabel={stepDirection === "next" ? "رفع للمرحلة التالية" : "إرجاع للاستيفاء"}
        fileLabel="مرفق أمر التوريد (اختياري)"
        isSubmitting={stepMutation.isPending}
        onSubmit={(payload) => stepMutation.mutate({ stepName: stepDirection, payload })}
      />
    </>
  );
}