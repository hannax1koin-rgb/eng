import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useSelector } from "react-redux";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import { BiArrowBack, BiTime, BiHistory, BiUserPlus, BiFile, BiCheckCircle } from "react-icons/bi";

import PageTitle from "../../ui/PageTitle/PageTitle";
import Button from "../../ui/Button/Button";
import Loading from "../../common/Loading/Loading";
import { getTaskWorkflowById, getEmployeeTaskWorkflowById, assignTaskEmployees, getAllUsers, advanceTaskWorkflow } from "../../../api/taskWorkflowAPI";
import { toEnglishDigits } from "../../../utils/tablePreferences";
import getFileUrl from "../../../utils/getDownladLink";
import { TASK_OFFICE_LINKS, buildTaskOfficeSearch } from "./taskOfficeNavigation";
import OfficeSubCompletionPicker from "../../common/OfficeSubCompletionPicker/OfficeSubCompletionPicker";
import { getBillOfQuantitie, getBOQDashboard } from "../../../api/billOfQuantitieAPI";
import { getContract, getContractDashboard } from "../../../api/contractAPI";
import { getExtractAdvance } from "../../../api/extractAdvancesApi";
import { getProcurement as getProcurementDocument, getProcurementDashboard } from "../../../api/procurementsAPI";
import { getProcurement as getSubprocurementDocument, getProcurementDashboard as getSubprocurementDashboard } from "../../../api/subprocurementsAPI";
import { getAuthenticationRequest } from "../../../api/authenticationRequestAPI";

const OFFICE_LINKS = {
  publishing: [
    { label: "استكمال بيانات المشروع", path: "/publishing-office/projects-details" },
    { label: "بيانات المشروع", path: "/publishing-office/projects-data" },
    { label: "التحصيلات", path: "/collections" },
    { label: "مبيعات الكراسات", path: "/booklet-sales" },
    { label: "مذكرات النشر", path: "/publication-memos" },
  ],
  contracts: [
    { label: "استكمال بيانات المشروع", path: "/contracts-office/projects-details" },
    { label: "بيانات المشروع", path: "/contracts-office/projects-data" },
    { label: "الإجراءات", path: "/contracts-office/procedures" },
    { label: "التسجيل المالي", path: "/contracts-office/financial-registration" },
    { label: "مبيعات الكراسات", path: "/contracts-office/booklet-sales" },
    { label: "الإجراءات المالية", path: "/contracts-office/financial-actions" },
  ],
  purchasing: [
    { label: "استكمال بيانات المشروع", path: "/procurement-office/projects-details" },
    { label: "محضر اجراءات الفتح و البت الفني", path: "/procurement-office/project-procedures" },
    { label: "محضر اجراءات الفتح والبت المالي", path: "/procurement-office/financial-procedures" },
  ],
  maintenance: [
    { label: "إضافة تقرير صيانة", path: "/maintenance-reports/create" },
  ],
  budget: [
    { label: "تسجيل الموقف المالي للمشروعات", path: "/budget-office/financial-status" },
    { label: "تسجيل المخصص المالي", path: "/budget-office/financial-deductions" },
    { label: "نموذج بيان التعاقد/الموازنة/الصرف", path: "/budget-office/contract-budget-statement/form" },
  ],
  accounts: [
    { label: "تسجيل خطابات الضمان", path: "/guarantee-letters/register" },
    { label: "متابعة خروج و دخول المستخلصات", path: "/guarantee-letters/claims-tracking" },
  ],
  supplies: [
    { label: "متابعة التسويات", path: "/project-collection-followup/settlements" },
    { label: "تسجيل الموقف المالي للمشروع", path: "/project-collection-followup/project-status" },
    { label: "نموذج ضريبة المبيعات - توريدات", path: "/project-collection-followup/sales-tax" },
  ],
};

const OFFICE_DASHBOARD_PATHS = {
  follow_up: { manager: "/follow-up-office/manager-dashboard", employee: "/follow-up-office/employee-dashboard" },
  boq_branch: { manager: "/boq-branch-office/manager-dashboard", employee: "/boq-branch-office/employee-dashboard" },
  publishing: { manager: "/publishing-office/manager-dashboard", employee: "/publishing-office/employee-dashboard" },
  contracts: { manager: "/contracts-office/manager-dashboard", employee: "/contracts-office/employee-dashboard" },
  supplies: { manager: "/supplies-office/manager-dashboard", employee: "/supplies-office/employee-dashboard" },
  purchasing: { manager: "/procurement-office/manager-dashboard", employee: "/procurement-office/employee-dashboard" },
  maintenance: { manager: "/maintenance-office/manager-dashboard", employee: "/maintenance-office/employee-dashboard" },
  budget: { manager: "/budget-office/manager-dashboard", employee: "/budget-office/employee-dashboard" },
  accounts: { manager: "/accounting-office/manager-dashboard", employee: "/accounting-office/employee-dashboard" },
};

const MANAGER_ROLES = ["SUPER_ADMIN", "Admin", "Manager"];
const GLOBAL_MANAGER_ROLES = ["SUPER_ADMIN", "Admin"];

const getOfficeDashboardPath = (officeKey, mode) => OFFICE_DASHBOARD_PATHS[officeKey]?.[mode] || "/";

const STEP_STATUS_LABELS = {
  pending: "انتظار",
  in_progress: "قيد العمل",
  completed: "مكتمل",
  returned: "تم الإرجاع",
};

const TASK_STATUS_DISPLAY = {
  in_progress: { label: "قيد التنفيذ", className: "bg-blue-500 text-white" },
  completed: { label: "مكتمل", className: "bg-green-500 text-white" },
  cancelled: { label: "تم الإرجاع للكتيبة", className: "bg-amber-500 text-white" },
  template: { label: "قالب", className: "bg-gray-500 text-white" },
};

const getUserName = (user) =>
  user?.fullNameArabic || user?.name || user?.username || user?.email || "-";

const formatDateTime = (value) =>
  value ? new Date(value).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }) : "-";

const formatDuration = (durationMs) => {
  if (!durationMs) return "-";
  const hours = Math.floor(durationMs / (1000 * 60 * 60));
  const minutes = Math.max(1, Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60)));
  return hours ? `${hours} ساعة و ${minutes} دقيقة` : `${minutes} دقيقة`;
};

const DOCUMENT_TYPE_LABELS = {
  Contract: "عقد",
  ExtractAdvance: "مستخلص",
  BillOfQuantities: "مقايسة",
  BillOfQuantitie: "مقايسة",
  Procurement: "أمر توريد",
  Subprocurement: "طلب تدبير",
  AuthenticationRequest: "طلب تصديق",
};

const getDocumentId = (document) => (typeof document === "string" ? document : document?._id || document?.id || "");

const fetchRelatedDocumentDetails = async ({ documentType, documentId }) => {
  if (!documentType || !documentId) return null;

  const fetchers = {
    Contract: () => getContract(documentId),
    ExtractAdvance: () => getExtractAdvance(documentId),
    BillOfQuantities: () => getBillOfQuantitie(documentId),
    BillOfQuantitie: () => getBillOfQuantitie(documentId),
    Procurement: () => getProcurementDocument(documentId),
    Subprocurement: () => getSubprocurementDocument(documentId),
    AuthenticationRequest: () => getAuthenticationRequest(documentId),
  };

  const fetcher = fetchers[documentType];
  if (!fetcher) return null;

  const response = await fetcher();
  return response?.data || response || null;
};

const fetchRelatedDocumentDashboard = async ({ documentType, documentId }) => {
  if (!documentType || !documentId) return null;

  const fetchers = {
    Contract: () => getContractDashboard(documentId),
    BillOfQuantities: () => getBOQDashboard(documentId),
    BillOfQuantitie: () => getBOQDashboard(documentId),
    Procurement: () => getProcurementDashboard(documentId),
    Subprocurement: () => getSubprocurementDashboard(documentId),
    AuthenticationRequest: () => getAuthenticationRequest(documentId),
  };

  const fetcher = fetchers[documentType];
  if (!fetcher) return null;

  const response = await fetcher();
  return response?.data || response || null;
};

const FIELD_LABELS = {
  _id: "معرف النظام",
  name: "الاسم",
  title: "العنوان",
  description: "الوصف",
  status: "الحالة",
  project: "المشروع",
  projectName: "اسم المشروع",
  projectCode: "كود المشروع",
  code: "الكود",
  company: "الشركة",
  companyName: "اسم الشركة",
  contract: "العقد",
  contractName: "اسم العقد",
  contractNumber: "رقم العقد",
  billOfQuantities: "المقايسة",
  boqNumber: "رقم المقايسة",
  committeeNumber: "رقم اللجنة",
  paymentNumber: "رقم الدفعة",
  procurementType: "نوع أمر التوريد",
  mainprocurementType: "نوع التدبير الرئيسي",
  classification: "تصنيف المقايسة",
  disciplines: "التخصصات",
  managementDisciplines: "تخصصات الإدارة",
  entityDisciplines: "تخصصات الجهة",
  amount: "القيمة",
  quantity: "الكمية",
  category: "الفئة",
  projectDuration: "مدة المشروع",
  area: "المسطح",
  pricePerMeter: "سعر المتر",
  steelPrice: "سعر الحديد",
  cementPrice: "سعر الأسمنت",
  completionPercentage: "نسبة التنفيذ",
  consultantValue: "قيمة الاستشاري",
  managementValue: "قيمة الإدارة",
  availableForCommitment: "المتاح للارتباط",
  pendingSupplyCommitmentsTotal: "ارتباطات توريد معلقة",
  receiptDate: "تاريخ الاستلام",
  boqCode: "كود المقايسة",
  extractType: "نوع المستخلص",
  extractValue: "قيمة المستخلص",
  previousDisbursed: "السابق صرفه",
  netExtract: "صافي المستخلص",
  totalDeductedMaterials: "إجمالي الخامات المخصومة",
  netExtractWithoutMaterials: "صافي المستخلص بدون خامات",
  advanceValue: "قيمة السلفة",
  advancePercentage: "نسبة السلفة",
  executionPercentage: "نسبة التنفيذ",
  materials: "الخامات",
  materialName: "اسم الخامة",
  currentDeductionQuantity: "كمية الخصم الحالية",
  totalDeduction: "إجمالي الخصم",
  contractAllocation: "تخصيص العقد",
  previouslyDeducted: "السابق خصمه",
  remaining: "المتبقي",
  totalRemaining: "إجمالي المتبقي",
  mainUnit: "التمام الرئيسي",
  subUnit: "التمام الفرعي",
  organizationalUnit: "الوحدة التنظيمية",
  ownerEntity: "الجهة المالكة",
  securityApprovalNumber: "رقم الموافقة الأمنية",
  securityApprovalCode: "كود الموافقة الأمنية",
  createdBy: "أنشئ بواسطة",
  createdAt: "تاريخ الإنشاء",
  updatedAt: "تاريخ التحديث",
  startDate: "تاريخ البداية",
  endDate: "تاريخ النهاية",
  date: "التاريخ",
  total: "الإجمالي",
  value: "القيمة",
  previousValue: "القيمة السابقة",
  newValue: "القيمة الجديدة",
  difference: "الفرق",
  memoNumber: "رقم المذكرة",
  memoDate: "تاريخ المذكرة",
  disbursedQuantity: "الكمية المنصرفة",
  remainingQuantity: "الكمية المتبقية",
  variationOrders: "مذكرات التعديل",
  workflow: "خط السير",
  currentStage: "المرحلة الحالية",
  currentSubStatus: "الحالة الفرعية الحالية",
  assignments: "التكليفات",
  specializationReviews: "مراجعات التخصصات",
  stageLogs: "سجل المراحل",
  lifecycle: "دورة الحياة",
  attachments: "المرفقات",
  changeLogs: "سجل التغييرات",
  changedBy: "تم التغيير بواسطة",
  fromStage: "من مرحلة",
  toStage: "إلى مرحلة",
  fromStatus: "من حالة",
  toStatus: "إلى حالة",
  action: "الإجراء",
  notes: "ملاحظات",
  internalNotes: "ملاحظات داخلية",
  type: "النوع",
  parent: "التابع لـ",
  basicInfo: "البيانات الأساسية",
  reviewStatus: "موقف المراجعة",
  disbursementStatus: "موقف الصرف",
  actionsLog: "سجل الإجراءات",
  files: "الملفات",
};

const HIDDEN_DOCUMENT_FIELDS = new Set(["_id", "id", "__v", "isDeleted", "deletedAt", "deletedBy"]);
const FILE_KEY_PATTERN = /(file|files|attachment|attachments|scan|image|images|pdf|excel|word|dwg|upload|path|url|link)/i;
const FILE_EXTENSION_PATTERN = /\.(pdf|docx?|xlsx?|xlsm|pptx?|png|jpe?g|gif|webp|bmp|tiff?|dwg|zip|rar|7z)(\?.*)?$/i;
const FILE_PATH_PATTERN = /(^https?:\/\/|uploads[\\/]|[\\/]uploads[\\/])/i;
const FILE_VALUE_KEYS = ["path", "url", "href", "fileUrl", "filePath", "downloadUrl", "secure_url", "location"];
const FILE_LABEL_KEYS = ["name", "originalname", "originalName", "fileName", "filename", "title", "label"];
const OBJECT_LABEL_KEYS = [
  "name",
  "fullName",
  "fullNameArabic",
  "fullNameEnglish",
  "nameArabic",
  "displayName",
  "username",
  "companyName",
  "contractName",
  "projectName",
  "projectCode",
  "boqNumber",
  "contractNumber",
  "code",
  "title",
  "label",
  "paymentNumber",
  "procurementType",
  "materialName",
  "type",
];
const MAX_DOCUMENT_FIELDS = 220;
const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

const isPlainObject = (value) =>
  value && typeof value === "object" && !Array.isArray(value) && !(value instanceof Date);

const hasDisplayValue = (value) =>
  value !== undefined && value !== null && String(value).trim() !== "";

const isObjectIdString = (value) => typeof value === "string" && OBJECT_ID_PATTERN.test(value.trim());

const prettifyFieldKey = (key = "") =>
  FIELD_LABELS[key] ||
  key
    .replace(/\[(\d+)\]/g, " $1")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();

const getFieldLabel = (path = []) => {
  const labels = path
    .map((key) => String(key))
    .filter((key) => key && !/^\[\d+\]$/.test(key))
    .map((key) => prettifyFieldKey(key.replace(/\[\d+\]$/, "")))
    .filter(Boolean);

  return labels.filter((label, index) => label !== labels[index - 1]).join(" / ");
};

const looksLikeDate = (value, key = "") =>
  /date|At$/i.test(key) || (typeof value === "string" && /^\d{4}-\d{2}-\d{2}T/.test(value));

const formatDocumentValue = (value, key = "") => {
  if (isObjectIdString(value)) return "";
  if (value instanceof Date || looksLikeDate(value, key)) {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" });
  }
  if (typeof value === "boolean") {
    if (/approvalStatus|approved|isApproved|isAuthorized/i.test(key)) {
      return value ? "معتمد" : "غير معتمد";
    }
    return value ? "نعم" : "لا";
  }
  if (typeof value === "number") return toEnglishDigits(value.toLocaleString("ar-EG"));
  return String(value);
};

const getObjectLabel = (value) => {
  if (!isPlainObject(value)) return "";
  if (hasDisplayValue(value.type) && hasDisplayValue(value.amount)) {
    return `${formatDocumentValue(value.type, "type")}: ${formatDocumentValue(value.amount, "amount")}`;
  }
  if (hasDisplayValue(value.materialName) && hasDisplayValue(value.currentDeductionQuantity)) {
    return `${value.materialName}: ${formatDocumentValue(value.currentDeductionQuantity, "currentDeductionQuantity")}`;
  }
  const key = OBJECT_LABEL_KEYS.find((candidate) => hasDisplayValue(value[candidate]));
  return key ? formatDocumentValue(value[key], key) : "";
};

const isCompactObject = (value) => {
  if (!isPlainObject(value)) return false;
  const visibleKeys = Object.keys(value).filter((key) => !HIDDEN_DOCUMENT_FIELDS.has(key) && hasDisplayValue(value[key]));
  return visibleKeys.length > 0 && visibleKeys.length <= 4 && Boolean(getObjectLabel(value));
};

const isFileString = (value, key = "") => {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return FILE_EXTENSION_PATTERN.test(trimmed) || (FILE_PATH_PATTERN.test(trimmed) && FILE_KEY_PATTERN.test(key));
};

const getFileLabel = (value, fallback = "ملف") => {
  if (isPlainObject(value)) {
    const labelKey = FILE_LABEL_KEYS.find((key) => hasDisplayValue(value[key]));
    if (labelKey) return String(value[labelKey]);
  }
  if (typeof value === "string") {
    const normalized = value.replaceAll("\\", "/").split("?")[0];
    return normalized.split("/").pop() || fallback;
  }
  return fallback;
};

const getFilePathFromObject = (value) => {
  if (!isPlainObject(value)) return "";
  const directKey = FILE_VALUE_KEYS.find((key) => isFileString(value[key], key));
  if (directKey) return value[directKey];
  const stringKey = Object.keys(value).find((key) => typeof value[key] === "string" && isFileString(value[key], key));
  return stringKey ? value[stringKey] : "";
};

const collectDocumentFiles = (value, path = [], files = [], seen = new Set()) => {
  const key = path.at(-1) || "";

  if (typeof value === "string" && isFileString(value, key)) {
    const filePath = value.trim();
    const dedupeKey = filePath.toLowerCase();
    if (!seen.has(dedupeKey)) {
      seen.add(dedupeKey);
      files.push({ label: getFieldLabel(path) || getFileLabel(filePath), path: filePath });
    }
    return files;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => collectDocumentFiles(item, [...path, `[${index + 1}]`], files, seen));
    return files;
  }

  if (isPlainObject(value)) {
    const filePath = getFilePathFromObject(value);
    if (filePath) {
      const dedupeKey = String(filePath).toLowerCase();
      if (!seen.has(dedupeKey)) {
        seen.add(dedupeKey);
        files.push({
          label: getFileLabel(value, getFieldLabel(path) || getFileLabel(filePath)),
          path: filePath,
        });
      }
    }

    Object.entries(value).forEach(([childKey, childValue]) => {
      if (!HIDDEN_DOCUMENT_FIELDS.has(childKey)) {
        collectDocumentFiles(childValue, [...path, childKey], files, seen);
      }
    });
  }

  return files;
};

const flattenDocumentFields = (value, path = [], fields = [], depth = 0) => {
  if (fields.length >= MAX_DOCUMENT_FIELDS || !hasDisplayValue(value)) return fields;

  const key = path.at(-1) || "";
  const normalizedKey = String(key).replace(/\[\d+\]$/, "");
  if (HIDDEN_DOCUMENT_FIELDS.has(normalizedKey)) return fields;
  if (typeof value === "string" && isFileString(value, key)) return fields;
  if (isObjectIdString(value)) return fields;

  if (Array.isArray(value)) {
    if (value.every((item) => isCompactObject(item))) {
      fields.push({
        label: getFieldLabel(path),
        value: value.map((item) => getObjectLabel(item)).filter(Boolean).join("، "),
      });
      return fields;
    }

    const primitiveValues = value.filter((item) => !isPlainObject(item) && !Array.isArray(item) && !isFileString(item, key) && !isObjectIdString(item));
    if (primitiveValues.length === value.length) {
      fields.push({
        label: getFieldLabel(path),
        value: primitiveValues.map((item) => formatDocumentValue(item, key)).join("، "),
      });
      return fields;
    }

    value.forEach((item, index) => {
      flattenDocumentFields(item, [...path, `[${index + 1}]`], fields, depth + 1);
    });
    return fields;
  }

  if (isPlainObject(value)) {
    if (depth > 4) {
      const label = getObjectLabel(value);
      if (label) fields.push({ label: getFieldLabel(path), value: label });
      return fields;
    }

    Object.entries(value).forEach(([childKey, childValue]) => {
      if (HIDDEN_DOCUMENT_FIELDS.has(childKey)) return;
      if (typeof childValue === "string" && isObjectIdString(childValue)) return;
      if (FILE_KEY_PATTERN.test(childKey) && (isFileString(childValue, childKey) || getFilePathFromObject(childValue))) return;
      flattenDocumentFields(childValue, [...path, childKey], fields, depth + 1);
    });
    return fields;
  }

  const formattedValue = formatDocumentValue(value, key);
  if (hasDisplayValue(formattedValue)) {
    fields.push({ label: getFieldLabel(path), value: formattedValue });
  }
  return fields;
};

function RelatedDocumentDetails({ document, documentType, dashboard, isLoading = false }) {
  const fields = flattenDocumentFields(document);
  const dashboardFields = flattenDocumentFields(dashboard);
  const fileSeen = new Set();
  const files = collectDocumentFiles(dashboard, [], collectDocumentFiles(document, [], [], fileSeen), fileSeen);
  const documentLabel =
    document?.name ||
    document?.projectName ||
    document?.contractName ||
    document?.contractNumber ||
    document?.boqNumber ||
    document?.projectCode ||
    "مستند";

  return (
    <div className="border-t pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-gray-800">بيانات المستند المرتبط</h3>
          <p className="mt-1 text-xs text-gray-500">{documentLabel}</p>
        </div>
        <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
          {DOCUMENT_TYPE_LABELS[documentType] || documentType || "مستند"}
        </span>
      </div>

      {isLoading ? (
        <p className="mt-4 text-sm text-gray-400">جاري تحميل بيانات المستند الكاملة...</p>
      ) : null}

      <div className="mt-4 grid max-h-[420px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2">
        {fields.length ? (
          fields.map((field, index) => (
            <div key={`${field.label}-${index}`} className="border-b border-gray-100 pb-2">
              <label className="mb-1 block text-[11px] font-semibold text-gray-400">{field.label}</label>
              <p className="break-words text-sm text-gray-700">{field.value}</p>
            </div>
          ))
        ) : (
          <p className="text-sm text-gray-400">لا توجد بيانات إضافية للمستند.</p>
        )}
      </div>

      {dashboardFields.length ? (
        <div className="mt-5 border-t pt-4">
          <h4 className="text-xs font-bold text-gray-700">بيانات صفحة التفاصيل</h4>
          <div className="mt-3 grid max-h-[320px] grid-cols-1 gap-3 overflow-y-auto pr-1 md:grid-cols-2">
            {dashboardFields.map((field, index) => (
              <div key={`dashboard-${field.label}-${index}`} className="border-b border-gray-100 pb-2">
                <label className="mb-1 block text-[11px] font-semibold text-gray-400">{field.label}</label>
                <p className="break-words text-sm text-gray-700">{field.value}</p>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <div className="mt-5 border-t pt-4">
        <h4 className="text-xs font-bold text-gray-700">ملفات المستند</h4>
        {files.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {files.map((file, index) => (
              <a
                key={`${file.path}-${index}`}
                href={getFileUrl(file.path)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-md border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:border-primary hover:text-primary"
              >
                <BiFile className="h-4 w-4" />
                {file.label}
              </a>
            ))}
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-400">لا توجد ملفات مسجلة على المستند.</p>
        )}
      </div>
    </div>
  );
}

export default function TaskDetailView() {
  const { id, officeKey } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const [selectedEmployees, setSelectedEmployees] = useState([]);
  const isEmployeeDetailRoute = location.pathname.startsWith("/employee-dashboard/");
  const canManageTask = !isEmployeeDetailRoute && MANAGER_ROLES.includes(user?.role);
  const canManageAcrossOffices = GLOBAL_MANAGER_ROLES.includes(user?.role);
  const returnMode = isEmployeeDetailRoute ? "employee" : "manager";

  // Fetch Task Details
  const { data: taskRes, isLoading: isTaskLoading, refetch: refetchTask } = useQuery({
    queryKey: ["task-detail", id, isEmployeeDetailRoute ? "employee" : "manager"],
    queryFn: () => (
      isEmployeeDetailRoute
        ? getEmployeeTaskWorkflowById(officeKey, id)
        : getTaskWorkflowById(id)
    ),
  });

  const task = taskRes?.data;

  // Fetch Employees in the same Office
  const { data: employeesRes, isLoading: isEmployeesLoading } = useQuery({
    queryKey: ["office-employees", officeKey],
    queryFn: () => getAllUsers({ 
      filters: JSON.stringify({ office: officeKey, role: { $in: ["Employee", "SUPER_ADMIN", "Admin", "Manager"] } }),
      limit: 100 
    }),
    enabled: !!officeKey && canManageTask,
  });

  const employees = employeesRes?.data || [];

  const relatedDocumentIdValue = getDocumentId(task?.relatedDocumentId);

   const { data: fullRelatedDocumentRes, isLoading: isRelatedDocumentLoading } = useQuery({
     queryKey: ["task-related-document-full", task?.relatedDocumentType, relatedDocumentIdValue],
     queryFn: () => fetchRelatedDocumentDetails({
       documentType: task?.relatedDocumentType,
       documentId: relatedDocumentIdValue,
     }),
     enabled: !!task?.relatedDocumentType && !!relatedDocumentIdValue,
     staleTime: 30_000,
   });

   const { data: relatedDocumentDashboardRes, isLoading: isRelatedDashboardLoading } = useQuery({
     queryKey: ["task-related-document-dashboard", task?.relatedDocumentType, relatedDocumentIdValue],
     queryFn: () => fetchRelatedDocumentDashboard({
       documentType: task?.relatedDocumentType,
       documentId: relatedDocumentIdValue,
     }),
     enabled: !!task?.relatedDocumentType && !!relatedDocumentIdValue,
     staleTime: 30_000,
   });

  const relatedDocumentForDisplay = fullRelatedDocumentRes || task?.relatedDocumentId;
  const relatedDocumentDashboardForDisplay = relatedDocumentDashboardRes || null;

  const relatedDocumentLabel =
    relatedDocumentForDisplay?.name ||
    relatedDocumentForDisplay?.title ||
    relatedDocumentForDisplay?.projectName ||
    relatedDocumentForDisplay?.contractName ||
    relatedDocumentForDisplay?.contractNumber ||
    relatedDocumentForDisplay?.boqNumber ||
    relatedDocumentForDisplay?.projectCode ||
    task?.relatedDocumentId?.name ||
    task?.relatedDocumentId?.title ||
    task?.relatedDocumentId?.projectName ||
    task?.relatedDocumentId?.contractName ||
    task?.relatedDocumentId?.contractNumber ||
    task?.relatedDocumentId?.boqNumber ||
    task?.relatedDocumentId?.projectCode ||
    "";
  const taskSubtitle = relatedDocumentLabel ? `المستند المرتبط: ${relatedDocumentLabel}` : task?.description || "";

  // Assignment Mutation
  const assignMutation = useMutation({
    mutationFn: (employeeIds) => assignTaskEmployees(id, employeeIds),
    onSuccess: () => {
      toast.success("تم تكليف الموظفين بنجاح");
      refetchTask();
    },
    onError: (err) => {
      toast.error(translateError(err) || "فشل التكليف");
    },
  });

  // Progression Mutation
  const advanceMutation = useMutation({
    mutationFn: (notes) => advanceTaskWorkflow(id, notes),
    onSuccess: (res) => {
      toast.success("\u062a\u0645 \u0625\u0646\u0647\u0627\u0621 \u0627\u0644\u0645\u0647\u0645\u0629 \u0648\u0625\u0631\u0633\u0627\u0644\u0647\u0627 \u0644\u0644\u0645\u0643\u062a\u0628 \u0627\u0644\u062a\u0627\u0644\u064a");
      const updatedTask = res?.data || res;
      const nextStep = updatedTask?.route?.find((step) => step.order === updatedTask.currentStepOrder);
      const destinationOfficeKey = canManageAcrossOffices ? nextStep?.officeKey || officeKey : officeKey;
      navigate(getOfficeDashboardPath(destinationOfficeKey, "manager"));
    },
    onError: (err) => {
      toast.error(translateError(err) || "فشل إرسال المهمة");
    },
  });

  useEffect(() => {
    if (task) {
      const currentStep = task.route.find(s => s.order === (task.currentStepOrder || 1));
      if (currentStep?.assignedTo) {
        setSelectedEmployees(currentStep.assignedTo.map(e => e._id || e));
      }
    }
  }, [task]);

  const handleAssign = () => {
    if (!canManageTask) return;
    if (selectedEmployees.length === 0) {
      toast.error("يرجى اختيار موظف واحد على الأقل");
      return;
    }
    assignMutation.mutate(selectedEmployees);
  };

  const toggleEmployee = (empId) => {
    if (!canManageTask) return;
    setSelectedEmployees(prev => 
      prev.includes(empId) ? prev.filter(id => id !== empId) : [...prev, empId]
    );
  };

  if (isTaskLoading) return <Loading />;
  if (!task) return <div className="p-8 text-center text-red-500">المهمة غير موجودة</div>;

  const currentStep = task.route.find(s => s.order === (task.currentStepOrder || 1));
  const isFinalStep = (task.currentStepOrder || 1) >= task.route.length;
  const taskStatusDisplay = TASK_STATUS_DISPLAY[task.status] || TASK_STATUS_DISPLAY.in_progress;
  
  const timeElapsed = currentStep?.receivedAt ? 
    Math.floor((new Date() - new Date(currentStep.receivedAt)) / (1000 * 60 * 60)) : 0;


  return (
    <div className="p-4 space-y-6 animate-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => navigate(getOfficeDashboardPath(officeKey, returnMode))}
            className="p-2 hover:bg-gray-100 rounded-full transition-colors"
          >
            <BiArrowBack className="w-6 h-6 text-gray-600 rotate-180" />
          </button>
          <PageTitle title={task.taskTitle} subTitle={taskSubtitle} />
        </div>
        <div className="flex gap-2">
          {canManageTask && (
          <Button 
            variant="success" 
            onClick={() => advanceMutation.mutate()}
            disabled={advanceMutation.isPending}
            icon={<BiCheckCircle />}
          >
            {isFinalStep ? "إنهاء المهمة نهائياً" : "إنهاء وإرسال للمكتب التالي"}
          </Button>
          )}
          <span className={`px-4 py-2 rounded-full text-sm font-bold shadow-sm ${taskStatusDisplay.className}`}>
            {taskStatusDisplay.label}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content Area */}
        <div className={`${canManageTask ? "lg:col-span-2" : "lg:col-span-3"} space-y-6`}>
          {/* Metadata Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-full flex items-center justify-center">
                <BiTime size={24} />
              </div>
              <div>
                <p className="text-xs text-gray-500">الوقت المنقضي في المكتب</p>
                <p className="text-lg font-bold text-gray-800">{toEnglishDigits(timeElapsed)} ساعة</p>
              </div>
            </div>
            <div className="bg-white p-5 rounded-xl shadow-sm border border-gray-100 flex items-center gap-4">
              <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-full flex items-center justify-center">
                <BiHistory size={24} />
              </div>
              <div>
                <p className="text-xs text-gray-500">تاريخ الاستلام</p>
                <p className="text-lg font-bold text-gray-800">
                  {currentStep?.receivedAt ? new Date(currentStep.receivedAt).toLocaleDateString("ar-EG") : "-"}
                </p>
              </div>
            </div>
          </div>

          {/* Detailed Info */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b bg-gray-50 font-bold flex items-center gap-2">
              <BiFile className="text-primary" /> تفاصيل المهمة والمستندات
            </div>
            <div className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-y-4 gap-x-8">
                <div>
                  <label className="text-xs text-gray-400 block mb-1">وصف المهمة</label>
                  <p className="text-gray-700">{task?.description || "لا يوجد وصف"}</p>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">المستند المرتبط</label>
                  <p className="text-primary font-bold">
                    {DOCUMENT_TYPE_LABELS[task.relatedDocumentType] || task.relatedDocumentType}: {relatedDocumentLabel || "مستند"}
                  </p>
                </div>
                <div>
                  <label className="text-xs text-gray-400 block mb-1">حالة الإرجاع</label>
                  <p className={currentStep?.isReturned ? "text-red-500 font-bold" : "text-green-600"}>
                    {currentStep?.isReturned ? "تم إرجاع المهمة سابقاً لاستيفاء بيانات" : "مهمة جديدة / مستمرة"}
                  </p>
                </div>
              </div>

              {task.relatedDocumentId ? (
                <RelatedDocumentDetails
                  document={relatedDocumentForDisplay}
                  documentType={task.relatedDocumentType}
                  dashboard={relatedDocumentDashboardForDisplay}
                  isLoading={isRelatedDocumentLoading || isRelatedDashboardLoading}
                />
              ) : null}

              {/* Office Action Pages */}
              {TASK_OFFICE_LINKS[officeKey] && (
                <div className="mt-8 border-t pt-6">
                  <h3 className="text-sm font-bold mb-4 text-gray-800">صفحات المكتب المرتبطة (Auto-fill)</h3>
                  <div className="flex flex-wrap gap-3">
                    {TASK_OFFICE_LINKS[officeKey].map((link, idx) => {
                      const taskSearch = buildTaskOfficeSearch(task, officeKey);

                      return (
                        <Button 
                          key={idx}
                          variant="secondary"
                          onClick={() => navigate(`${link.path}${taskSearch ? `?${taskSearch}` : ""}`)}
                        >
                          {link.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Workflow Path Visualization */}
              <div className="mt-8">
                <label className="text-xs text-gray-400 block mb-3">مسار العمل والتمامات</label>
                <div className="flex items-stretch gap-2 overflow-x-auto pb-2">
                  {task.route.map((step, idx) => {
                    const isCurrent = step.order === (task.currentStepOrder || 1);
                    const isPast = step.order < (task.currentStepOrder || 1);
                    const trailItems = step.subCompletionTrail || [];

                    return (
                      <React.Fragment key={step._id || step.order}>
                        <div className={`shrink-0 w-64 rounded-lg border p-3 text-sm ${
                          isCurrent ? "border-primary bg-primary/5 text-primary ring-2 ring-primary/20" :
                          isPast ? "border-gray-200 bg-gray-50 text-gray-600" : "border-gray-100 bg-white text-gray-400"
                        }`}>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold">{step.officeName}</span>
                            <span className="rounded-full bg-white px-2 py-0.5 text-[10px] shadow-sm">
                              {STEP_STATUS_LABELS[step.status] || step.status || "غير نشط"}
                            </span>
                          </div>
                          <div className="mt-2 grid grid-cols-2 gap-2 text-[10px]">
                            <span>استلام: {formatDateTime(step.receivedAt)}</span>
                            <span>إنهاء: {formatDateTime(step.completedAt)}</span>
                          </div>
                          {trailItems.length ? (
                            <div className="mt-3 space-y-2 border-t border-current/10 pt-2">
                              {trailItems.map((item, itemIndex) => (
                                <div key={`${item.label}-${itemIndex}`} className="rounded-md bg-white/80 px-2 py-1 text-[10px] text-gray-600">
                                  <div className="font-bold text-gray-800">{item.label}</div>
                                  <div>التاريخ: {formatDateTime(item.completedAt)}</div>
                                  <div>المدة: {formatDuration(item.durationMs)}</div>
                                  <div>الموظف: {getUserName(item.completedBy)}</div>
                                </div>
                              ))}
                            </div>
                          ) : null}
                          {step.fulfillmentRequests?.length ? (
                            <div className="mt-3 rounded-md bg-amber-50 px-2 py-1 text-[10px] text-amber-800">
                              آخر استيفاء: {step.fulfillmentRequests.at(-1)?.notes || "-"}
                            </div>
                          ) : null}
                        </div>
                        {idx < task.route.length - 1 && <span className="self-center text-gray-300">←</span>}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>

              {task.fulfillmentLogs?.length ? (
                <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4">
                  <label className="text-xs font-bold text-amber-800">سجل الاستيفاءات</label>
                  <div className="mt-3 space-y-2">
                    {task.fulfillmentLogs.map((log, index) => (
                      <div key={`${log.requestedAt}-${index}`} className="rounded-md bg-white px-3 py-2 text-sm text-gray-700">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-bold text-amber-800">
                            {log.fromOfficeName || "-"} ← {log.toOfficeName || "-"}
                          </span>
                          <span className="text-xs text-gray-500">{formatDateTime(log.requestedAt)}</span>
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                          النوع: {log.fulfillmentType || "-"} | بواسطة: {getUserName(log.requestedBy)}
                        </p>
                        <p className="mt-2 text-sm">{log.notes}</p>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              <OfficeSubCompletionPicker
                officeKey={officeKey}
                taskWorkflowId={id}
                currentValue={currentStep?.subCompletionType?.label}
                taskSnapshot={task}
              />
            </div>
          </div>
        </div>

        {/* Sidebar/Assignment Panel */}
        {canManageTask && (
        <div className="space-y-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden sticky top-4">
            <div className="p-4 border-b bg-primary text-white font-bold flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BiUserPlus size={20} /> تكليف الموظفين
              </div>
              {selectedEmployees.length > 0 && (
                <span className="bg-white/20 px-2 py-0.5 rounded text-xs">
                  {toEnglishDigits(selectedEmployees.length)} مختار
                </span>
              )}
            </div>
            
            <div className="p-4 max-h-[500px] overflow-y-auto space-y-2">
              <p className="text-[10px] text-gray-400 mb-4">
                اختر الموظفين من قسم "{user?.organizationalUnit?.name || "المكتب"}" لتكليفهم بهذه المهمة.
              </p>
              
              {isEmployeesLoading ? (
                <div className="flex justify-center p-4"><Loading /></div>
              ) : employees.length > 0 ? (
                employees.map((emp) => (
                  <div 
                    key={emp._id}
                    onClick={() => toggleEmployee(emp._id)}
                    className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                      selectedEmployees.includes(emp._id) 
                        ? 'border-primary bg-primary/5 ring-1 ring-primary' 
                        : 'border-gray-100 hover:bg-gray-50'
                    }`}
                  >
                    <div className="w-10 h-10 rounded-full border bg-gray-100 flex-shrink-0 overflow-hidden">
                      <img src={emp.avatar || "/avatars/user.png"} alt={emp.fullNameArabic} className="w-full h-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold truncate">{emp.fullNameArabic}</p>
                      <p className="text-[10px] text-gray-500">{emp.role}</p>
                    </div>
                    {selectedEmployees.includes(emp._id) && (
                      <BiCheckCircle className="text-primary w-5 h-5" />
                    )}
                  </div>
                ))
              ) : (
                <div className="text-center py-10 text-gray-400 text-sm italic">
                  لا يوجد موظفين مسجلين في هذا القسم
                </div>
              )}
            </div>

            <div className="p-4 border-t bg-gray-50">
              <Button 
                className="w-full" 
                onClick={handleAssign}
                disabled={assignMutation.isPending || selectedEmployees.length === 0}
              >
                {assignMutation.isPending ? "جاري الحفظ..." : "حفظ التكليفات"}
              </Button>
            </div>
          </div>
        </div>
        )}
      </div>
    </div>
  );
}
