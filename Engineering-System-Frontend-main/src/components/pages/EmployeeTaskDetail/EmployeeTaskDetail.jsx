import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { getEmployeeDetailedTasks } from "../../../api/workflowActivityAPI";
import Loading from "../../common/Loading/Loading";
import PageTitle from "../../ui/PageTitle/PageTitle";
import {
  HiArrowRight, HiUser, HiBuildingOffice, HiCheckCircle, HiClock,
  HiExclamationCircle, HiChevronDown, HiChevronUp, HiStar, HiCalendar,
  HiShieldCheck, HiArrowRightOnRectangle, HiOutlinePencil, HiOutlineEye,
  HiOutlineDocumentText, HiOutlinePaperClip, HiTag, HiInformationCircle,
  HiIdentification,
} from "react-icons/hi2";
import { MdOutlinePending, MdRefresh, MdWorkHistory, MdTimer, MdOutlineDescription, MdOutlineNumbers } from "react-icons/md";
import { BiTime, BiCalendar, BiUser, BiDetail, BiLogIn, BiSolidUserDetail } from "react-icons/bi";
import { FaRegClock, FaCheckDouble, FaHourglassHalf, FaRegStickyNote, FaExchangeAlt, FaUserFriends } from "react-icons/fa";

const OFFICE_LABELS = {
  follow_up: "مكتب المتابعة", boq_branch: "فرع المقايسات", publishing: "مكتب النشر",
  contracts: "مكتب العقود", supplies: "مكتب التوريدات", purchasing: "مكتب المشتروات",
  maintenance: "مكتب الصيانة", budget: "مكتب الميزانية", accounts: "مكتب الحسابات",
};

const formatDuration = (ms) => {
  if (!ms || ms <= 0) return "—";
  const totalMinutes = Math.floor(ms / 60000);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  if (totalDays >= 1) {
    const remHours = totalHours % 24;
    return remHours > 0 ? `${totalDays} ي ${remHours} س` : `${totalDays} ي`;
  }
  if (totalHours >= 1) {
    const remMins = totalMinutes % 60;
    return remMins > 0 ? `${totalHours} س ${remMins} د` : `${totalHours} س`;
  }
  return `${totalMinutes} د`;
};

const formatDateTime = (d) =>
  d ? new Date(d).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—";

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString("ar-EG", { day: "2-digit", month: "2-digit", year: "numeric" }) : "—";

const formatTime = (d) =>
  d ? new Date(d).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }) : "—";

const timeAgo = (date) => {
  if (!date) return "—";
  const diff = Date.now() - new Date(date).getTime();
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  if (days > 0) return `منذ ${days} ي ${hours} س`;
  if (hours > 0) return `منذ ${hours} س`;
  return `منذ أقل من ساعة`;
};

const roleBadge = (role) => {
  if (!role) return "";
  const styles = {
    "SUPER_ADMIN": "bg-violet-100 text-violet-700 border-violet-200",
    "Admin": "bg-blue-100 text-blue-700 border-blue-200",
    "Manager": "bg-amber-100 text-amber-700 border-amber-200",
    "Employee": "bg-gray-100 text-gray-700 border-gray-200",
  };
  const labels = {
    "SUPER_ADMIN": "مدير عام",
    "Admin": "أدمن",
    "Manager": "مدير",
    "Employee": "موظف",
  };
  return { style: styles[role] || styles.Employee, label: labels[role] || role };
};

const InfoRow = ({ icon, label, value, valueClass }) => (
  <div className="bg-gray-50 rounded-lg p-2">
    <p className="text-[10px] text-gray-400 mb-0.5 flex items-center gap-1">
      {icon && <span className="shrink-0">{icon}</span>}
      {label}
    </p>
    <p className={`text-xs font-bold text-gray-800 ${valueClass || ""}`}>{value || "—"}</p>
  </div>
);

const SKIP_FIELDS = new Set([
  "_id", "__v", "isDeleted", "deletedBy", "changeLogs", "workflow", "lifecycle",
  "createdAt", "updatedAt", "attachments",
]);

const FIELD_LABELS = {
  name: "الاسم", contractName: "اسم العقد", itemName: "اسم الصنف",
  boqNumber: "رقم المقايسة", boqCode: "كود المقايسة",
  contractNumber: "رقم العقد", committeeNumber: "رقم اللجنة",
  classification: "التصنيف", status: "الحالة",
  mainUnit: "التمام الرئيسي", subUnit: "التمام الفرعي",
  mainCompletion: "اكتمال رئيسي", subCompletion: "اكتمال فرعي",
  completionPercentage: "نسبة الإنجاز", receiptDate: "تاريخ الاستلام",
  consultantValue: "قيمة الاستشاري", managementValue: "قيمة الإدارة",
  availableForCommitment: "متاح للالتزام",
  pendingSupplyCommitmentsTotal: "التزامات توريد معلقة",
  isRestudy: "إعادة دراسة", isContracted: "مرتبط بعقد",
  projectDuration: "مدة المشروع", area: "المسطح",
  pricePerMeter: "سعر المتر", steelPrice: "سعر الحديد",
  cementPrice: "سعر الأسمنت", notes: "ملاحظات", internalNotes: "ملاحظات داخلية",
  contractDate: "تاريخ العقد", endDate: "تاريخ النهاية",
  contractValue: "قيمة العقد", totalDisbursed: "إجمالي المصروف",
  remainingValue: "المتبقي", totalSettledMaterials: "مواد مسوى بها",
  projectCost: "تكلفة المشروع", executingBranchName: "الفرع المنفذ",
  branchCode: "كود الفرع", staffType: "نوع العمالة",
  extractType: "نوع المستخلص", paymentNumber: "رقم الدفعة",
  extractValue: "قيمة المستخلص", netExtract: "صافي المستخلص",
  previousDisbursed: "المصروف سابقاً",
  executionPercentage: "نسبة التنفيذ", advanceValue: "قيمة السلفة",
  advancePercentage: "نسبة السلفة", totalDeductedMaterials: "إجمالي خصم المواد",
  netExtractWithoutMaterials: "صافي بدون خامات",
  TotalRawMaterialsIncludedOncontract: "إجمالي خامات العقد",
  totalUnsettledMaterialsOnProjectContracts: "خامات غير مسوى بها",
  procurementType: "نوع التوريد", mainprocurementType: "النوع الرئيسي",
  quantity: "الكمية", category: "التصنيف", value: "القيمة",
  purchaseOrderNumber: "أمر الشراء",
  totalSettledValue: "القيمة المسوى بها",
  disbursementType: "نوع الصرف", disbursedQuantity: "الكمية المنصرفة",
  contractedAt: "تاريخ التعاقد", sourceSubprocurement: "مصدر أمر التوريد",
  approvedQuantity: "الكمية المعتمدة", ironQuantity: "كمية الحديد",
  isDisbursed: "تم الصرف", disbursedAt: "تاريخ الصرف",
  projectName: "المشروع", company: "الشركة", project: "المشروع",
  billOfQuantities: "مقايسة", billOfQuantitie: "مقايسة",
  organizationalUnit: "الوحدة المنظمة", approval_status: "حالة التصديق",
  variationOrders: "أوامر التغيير",
};

function formatFieldValue(key, val) {
  if (val == null || val === "") return null;
  if (key === "mainCompletion" || key === "subCompletion" || key === "isRestudy" || key === "isContracted" || key === "mainCompletion" || key === "isDisbursed") {
    return val ? "نعم" : "لا";
  }
  if (key.toLowerCase().includes("approvalstatus") || key.toLowerCase().includes("approval_status")) {
    return val === false || val === "false" ? "لم يتم التصديق" : val === true || val === "true" ? "تم التصديق" : String(val);
  }
  if (key === "receiptDate" || key === "contractDate" || key === "endDate" || key === "contractedAt" || key === "disbursedAt") {
    return formatDate(val);
  }
  if (key === "completionPercentage" || key === "executionPercentage" || key === "advancePercentage") {
    return `${val}%`;
  }
  if (typeof val === "number" && !Number.isInteger(val) && key.toLowerCase().includes("price")) {
    return Number(val).toLocaleString();
  }
  if (typeof val === "number" && val > 1000) {
    return Number(val).toLocaleString();
  }
  if (typeof val === "object" && val !== null) {
    if (Array.isArray(val)) {
      // For variationOrders array
      if (key === "variationOrders" || key === "variation_orders") {
        return `${val.length} أمر تغيير`;
      }
      return `${val.length} عنصر`;
    }
    // Handle object references (billOfQuantities, project, company, organizationalUnit, etc.)
    if (key === "billOfQuantities" || key === "billOfQuantitie" || key === "boq") {
      return val.boqNumber || val.boqCode || val.name || val._id?.slice(-6) || "مقايسة";
    }
    if (key === "project" || key === "projectId") {
      return val.name || val.projectName || val._id?.slice(-6) || "المشروع";
    }
    if (key === "company" || key === "companyId") {
      return val.companyName || val.name || val._id?.slice(-6) || "الشركة";
    }
    if (key === "organizationalUnit" || key === "organizationalUnitId" || key === "unit") {
      return val.name || val._id?.slice(-6) || "الوحدة المنظمة";
    }
    // Default object formatting
    if (val._id || val.name || val.companyName) return val.name || val.companyName || val._id?.slice(-6);
    return null;
  }
  return String(val);
}

function renderDocFields(doc) {
  if (!doc) return null;
  const rows = [];
  const seenLabels = new Set();

  for (const [key, val] of Object.entries(doc)) {
    if (SKIP_FIELDS.has(key)) continue;
    const formatted = formatFieldValue(key, val);
    if (formatted == null) continue;
    const label = FIELD_LABELS[key] || key;
    if (seenLabels.has(label)) continue;
    seenLabels.add(label);
    rows.push({ key, label, value: formatted });
  }

  return rows;
}

function RelatedDocumentFull({ doc, docType }) {
  if (!doc) return (
    <div className="bg-gray-50 rounded-lg p-3 text-center text-xs text-gray-400">
      لا يوجد مستند مرتبط
    </div>
  );

  const docLabels = {
    BillOfQuantities: "مقايسة", BillOfQuantitie: "مقايسة",
    Contract: "عقد", ExtractAdvance: "مستخلص",
    Procurement: "طلب تدبير", Subprocurement: "أمر توريد",
    AuthenticationRequest: "طلب تصديق",
  };
  const docLabel = docLabels[docType] || docType || "مستند";
  const fields = renderDocFields(doc);

  return (
    <div className="bg-white rounded-xl border border-amber-200 p-4 shadow-sm">
      <p className="text-xs font-bold text-amber-700 mb-3 flex items-center gap-2">
        <HiOutlineDocumentText className="size-4" />
        تفاصيل {docLabel}
        <span className="px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-[10px]">
          #{doc.boqNumber || doc.contractNumber || doc.paymentNumber || doc._id?.slice(-6) || "—"}
        </span>
      </p>

      {doc.name && (doc.name !== doc.contractName) && (
        <div className="mb-2 bg-amber-50 rounded-lg p-2 text-xs font-bold text-amber-800">
          {doc.name}
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-1.5 text-xs">
        {fields.map(({ key, label, value }) => (
          <InfoRow key={key} icon={<HiTag className="size-3 text-amber-500" />} label={label} value={value} />
        ))}
      </div>

      {doc.notes && (
        <div className="mt-2 bg-gray-50 rounded-lg p-2 text-xs text-gray-600">
          <span className="font-medium text-gray-500">ملاحظات:</span> {doc.notes}
        </div>
      )}
      {doc.internalNotes && (
        <div className="mt-1 bg-gray-50 rounded-lg p-2 text-xs text-gray-600">
          <span className="font-medium text-gray-500">ملاحظات داخلية:</span> {doc.internalNotes}
        </div>
      )}

      <div className="mt-2 text-[10px] text-gray-400 flex items-center gap-3">
        <span>أنشئ: {formatDateTime(doc.createdAt)}</span>
        {doc.updatedAt && <span>آخر تحديث: {formatDateTime(doc.updatedAt)}</span>}
      </div>
    </div>
  );
}

function SubCompletionTimeline({ subCompletions }) {
  const gaps = useMemo(() => {
    if (!subCompletions || subCompletions.length < 2) return [];
    return subCompletions.slice(1).map((sc, i) => {
      const prev = subCompletions[i];
      const prevEnd = prev.completedAt ? new Date(prev.completedAt).getTime() : 0;
      const currStart = sc.startedAt ? new Date(sc.startedAt).getTime() : 0;
      return {
        index: i + 1, from: prev.label || `تمام ${i + 1}`,
        to: sc.label || `تمام ${i + 2}`, gapMs: currStart - prevEnd,
      };
    });
  }, [subCompletions]);

  if (!subCompletions || subCompletions.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4">
      <p className="text-xs font-bold text-gray-600 mb-3 flex items-center gap-2">
        <HiCheckCircle className="size-4 text-emerald-500" />
        سجل التمامات ({subCompletions.length})
      </p>
      <div className="space-y-3">
        {subCompletions.map((sc, i) => {
          const prevEnd = i > 0 && subCompletions[i - 1]?.completedAt
            ? new Date(subCompletions[i - 1].completedAt).getTime() : null;
          const currStart = sc.startedAt ? new Date(sc.startedAt).getTime() : null;
          const gapMs = prevEnd && currStart ? currStart - prevEnd : null;

          return (
            <div key={i} className="flex gap-3">
              <div className="flex flex-col items-center">
                <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${
                  sc.status === "completed" ? "bg-emerald-500" : "bg-red-400"
                }`}>
                  {sc.status === "completed" ? <HiCheckCircle className="size-3" /> : "!"}
                </div>
                {i < subCompletions.length - 1 && <div className="w-0.5 flex-1 bg-gray-200 my-1" />}
              </div>
              <div className="flex-1 pb-3">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-bold text-gray-800">{sc.label || `تمام ${i + 1}`}</p>
                  <span className={`text-xs px-2 py-0.5 rounded-full border font-bold ${
                    sc.status === "completed"
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                      : "bg-red-50 text-red-700 border-red-200"
                  }`}>
                    {sc.status === "completed" ? "تم" : "مرتجع"}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2 text-xs text-gray-500">
                  <div><span className="font-medium text-gray-600">البداية:</span> {formatDateTime(sc.startedAt)}</div>
                  <div><span className="font-medium text-gray-600">النهاية:</span> {formatDateTime(sc.completedAt)}</div>
                  <div><span className="font-medium text-gray-600">المدة:</span> <span className="font-bold text-gray-800">{formatDuration(sc.durationMs)}</span></div>
                  {gapMs !== null && gapMs > 0 && (
                    <div><span className="font-medium text-amber-600">فجوة عن السابق:</span> <span className="font-bold text-amber-700">{formatDuration(gapMs)}</span></div>
                  )}
                </div>
                {sc.completedBy && <p className="text-xs text-gray-400 mt-1">بواسطة: {sc.completedBy}</p>}
                {sc.notes && <p className="text-xs text-gray-400 mt-1">ملاحظات: {sc.notes}</p>}
              </div>
            </div>
          );
        })}
      </div>
      {gaps.length > 0 && (
        <div className="mt-3 pt-3 border-t border-dashed border-gray-200">
          <p className="text-xs font-bold text-amber-600 mb-2">الفجوات الزمنية بين التمامات:</p>
          <div className="flex flex-wrap gap-2">
            {gaps.map((g, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-700">
                <MdTimer className="size-3" />
                {g.from} ← {g.to}: {formatDuration(g.gapMs)}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TaskCard({ task, index }) {
  const [expanded, setExpanded] = useState(false);
  const step = task.step || {};
  const subCompletions = step.subCompletions || [];
  const pendingTime = step.pendingTimeMs;
  const isPending = step.status === "pending" || step.status === "in_progress";
  const assignedTo = step.assignedTo || [];

  const statusBadge = {
    completed: "bg-emerald-100 text-emerald-700 border-emerald-200",
    returned: "bg-amber-100 text-amber-700 border-amber-200",
    in_progress: "bg-blue-100 text-blue-700 border-blue-200",
    pending: "bg-gray-100 text-gray-600 border-gray-200",
  };
  const statusLabel = {
    completed: "منجزة", returned: "مرتجعة", in_progress: "جارية", pending: "معلقة",
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden hover:shadow-md transition-all duration-200">
      <div
        className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-gray-50 transition"
        onClick={() => setExpanded((v) => !v)}
      >
        <span className="w-7 h-7 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white text-xs font-bold flex items-center justify-center shrink-0">
          {index + 1}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-gray-800 truncate">{task.taskTitle}</p>
            {step.isReturned && (
              <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-600 text-[10px] font-bold">مرتجع</span>
            )}
          </div>
          <p className="text-xs text-gray-400 flex items-center gap-2 flex-wrap">
            <HiBuildingOffice className="size-3" />
            {OFFICE_LABELS[step.officeKey] || step.officeName || "—"}
            <BiCalendar className="size-3 mr-1" />
            {formatDate(step.receivedAt)}
            <span className="text-gray-300">|</span>
            <span className="text-gray-500">الخطوة {step.order || "—"}</span>
            <span className="text-gray-300">|</span>
            <span className="text-gray-500">الحالة العامة: {task.workflowStatus}</span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          {subCompletions.length > 0 && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-[10px] font-bold">
              <FaCheckDouble className="size-3" />
              {subCompletions.length}
            </span>
          )}
          <span className={`inline-flex items-center px-2.5 py-1 rounded-full border text-xs font-bold ${statusBadge[step.status] || statusBadge.pending}`}>
            {statusLabel[step.status] || "معلقة"}
          </span>
        </div>
        {expanded ? <HiChevronUp className="text-gray-400 shrink-0" /> : <HiChevronDown className="text-gray-400 shrink-0" />}
      </div>

      {expanded && (
        <div className="border-t border-gray-100 px-4 py-4 bg-gray-50/60 space-y-4">
          {/* A: Workflow Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-bold text-gray-600 mb-3 flex items-center gap-2">
              <BiDetail className="size-4 text-amber-500" />
              معلومات سير العمل
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <InfoRow icon={<HiInformationCircle className="size-3" />} label="عنوان المهمة" value={task.taskTitle} />
              <InfoRow icon={<HiInformationCircle className="size-3" />} label="حالة سير العمل" value={task.workflowStatus} />
              <InfoRow icon={<MdOutlineNumbers className="size-3" />} label="الخطوة الحالية" value={task.currentStepOrder} />
              <InfoRow icon={<BiCalendar className="size-3" />} label="تاريخ الإنشاء" value={formatDateTime(task.createdAt)} />
              <InfoRow icon={<BiCalendar className="size-3" />} label="آخر تحديث" value={formatDateTime(task.updatedAt)} />
            </div>
            {task.description && (
              <div className="mt-2 bg-gray-50 rounded-lg p-3">
                <p className="text-[10px] text-gray-400 mb-1 flex items-center gap-1">
                  <MdOutlineDescription className="size-3" />الوصف
                </p>
                <p className="text-xs text-gray-700">{task.description}</p>
              </div>
            )}
          </div>

          {/* B: Step Info */}
          <div className="bg-white rounded-xl border border-gray-200 p-4">
            <p className="text-xs font-bold text-gray-600 mb-3 flex items-center gap-2">
              <BiSolidUserDetail className="size-4 text-amber-500" />
              معلومات الخطوة
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-1.5">
              <InfoRow icon={<MdOutlineNumbers className="size-3" />} label="ترتيب الخطوة" value={step.order} />
              <InfoRow icon={<HiBuildingOffice className="size-3" />} label="المكتب" value={OFFICE_LABELS[step.officeKey] || step.officeName || "—"} />
              <InfoRow icon={<HiTag className="size-3" />} label="الحالة" value={statusLabel[step.status] || step.status} />
              <InfoRow icon={<HiExclamationCircle className="size-3" />} label="مرتجعة" value={step.isReturned ? "نعم" : "لا"} />
              <InfoRow icon={<BiCalendar className="size-3" />} label="تاريخ الاستلام" value={formatDateTime(step.receivedAt)} />
              <InfoRow icon={<BiCalendar className="size-3" />} label="تاريخ الإسناد" value={formatDateTime(step.assignedAt)} />
              <InfoRow icon={<BiCalendar className="size-3" />} label="تاريخ الإنجاز" value={formatDateTime(step.completedAt)} />
              <InfoRow icon={<MdTimer className="size-3" />} label="مدة الإنجاز" value={formatDuration(step.durationMs)} valueClass="text-amber-700" />
              <InfoRow icon={<FaHourglassHalf className="size-3 text-amber-500" />} label="مدة الانتظار" value={pendingTime ? formatDuration(pendingTime) : "—"} />
              {step.subCompletionType && (
                <InfoRow icon={<FaCheckDouble className="size-3" />} label="نوع التمام" value={step.subCompletionType.label || step.subCompletionType.typeId || "—"} />
              )}
            </div>
            {step.notes && (
              <div className="mt-2 bg-gray-50 rounded-lg p-3">
                <p className="text-[10px] text-gray-400 mb-1 flex items-center gap-1">
                  <FaRegStickyNote className="size-3" />ملاحظات
                </p>
                <p className="text-xs text-gray-700">{step.notes}</p>
              </div>
            )}
            {assignedTo.length > 0 && (
              <div className="mt-2 bg-gray-50 rounded-lg p-3">
                <p className="text-[10px] text-gray-400 mb-1.5 flex items-center gap-1">
                  <FaUserFriends className="size-3" />المسند إليهم
                </p>
                <div className="flex flex-wrap gap-2">
                  {assignedTo.map((u, i) => (
                    <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-gray-200 text-xs text-gray-700">
                      <HiUser className="size-3 text-gray-400" />
                      {u.fullNameArabic || u.username || "—"}
                      {u.office && <span className="text-[10px] text-gray-400">({OFFICE_LABELS[u.office] || u.office})</span>}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* C: Related Document */}
          <div>
            <p className="text-xs font-bold text-gray-600 mb-2 flex items-center gap-2">
              <HiOutlineDocumentText className="size-4 text-amber-500" />
              المستند المرتبط
              <span className="text-[10px] text-gray-400 font-normal">({task.relatedDocumentType || "غير محدد"})</span>
            </p>
            <RelatedDocumentFull doc={task.relatedDocument} docType={task.relatedDocumentType} />
          </div>

          {/* D: Sub-completions */}
          <SubCompletionTimeline subCompletions={subCompletions} />

          {/* E: Fulfillment Requests */}
          {step.fulfillmentRequests?.length > 0 && (
            <div className="bg-white rounded-xl border border-red-200 p-4">
              <p className="text-xs font-bold text-red-700 mb-3 flex items-center gap-2">
                <HiExclamationCircle className="size-4" />
                طلبات استيفاء ({step.fulfillmentRequests.length})
              </p>
              <div className="space-y-2">
                {step.fulfillmentRequests.map((f, i) => (
                  <div key={i} className="bg-red-50 rounded-lg border border-red-100 p-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 text-xs">
                      <InfoRow icon={<HiTag className="size-3" />} label="نوع الاستيفاء" value={f.fulfillmentType || "—"} />
                      <InfoRow icon={<BiCalendar className="size-3" />} label="تاريخ الطلب" value={formatDateTime(f.requestedAt)} />
                      <InfoRow icon={<HiBuildingOffice className="size-3" />} label="من مكتب" value={f.fromOfficeName || f.fromOfficeKey || "—"} />
                      <InfoRow icon={<HiBuildingOffice className="size-3" />} label="إلى مكتب" value={f.toOfficeName || f.toOfficeKey || "—"} />
                      {f.requestedBy?.fullNameArabic && (
                        <InfoRow icon={<BiUser className="size-3" />} label="طلب بواسطة" value={f.requestedBy.fullNameArabic} />
                      )}
                      {f.returnedToStepOrder && (
                        <InfoRow icon={<MdOutlineNumbers className="size-3" />} label="أعيد للخطوة" value={f.returnedToStepOrder} />
                      )}
                    </div>
                    {f.notes && (
                      <div className="mt-1 bg-white rounded p-2 text-xs text-gray-600">
                        <span className="font-medium text-red-500">ملاحظات:</span> {f.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function EmployeeTaskDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState("all");
  const [activeTab, setActiveTab] = useState("tasks");

  const { data, isLoading, error, refetch, isFetching } = useQuery({
    queryKey: ["employee-detailed-tasks", id],
    queryFn: () => getEmployeeDetailedTasks(id),
    enabled: !!id,
  });

  const emp = data?.employee;
  const stats = data?.stats;
  const allTasks = data?.tasks || [];
  const loginHistory = emp?.loginHistory || [];

  const filteredTasks = useMemo(() => {
    if (statusFilter === "all") return allTasks;
    return allTasks.filter((t) => t.step?.status === statusFilter);
  }, [allTasks, statusFilter]);

  const taskCounts = useMemo(() => ({
    all: allTasks.length,
    completed: allTasks.filter((t) => t.step?.status === "completed").length,
    in_progress: allTasks.filter((t) => t.step?.status === "in_progress").length,
    pending: allTasks.filter((t) => t.step?.status === "pending").length,
    returned: allTasks.filter((t) => t.step?.status === "returned").length,
  }), [allTasks]);

  const totalCompletionGaps = useMemo(() => {
    let gaps = [];
    allTasks.forEach((task) => {
      const subs = task.step?.subCompletions || [];
      for (let i = 1; i < subs.length; i++) {
        const prevEnd = subs[i - 1].completedAt ? new Date(subs[i - 1].completedAt).getTime() : 0;
        const currStart = subs[i].startedAt ? new Date(subs[i].startedAt).getTime() : 0;
        if (currStart && prevEnd) gaps.push(currStart - prevEnd);
      }
    });
    return gaps;
  }, [allTasks]);

  if (isLoading) return <Loading />;

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <HiExclamationCircle className="size-12 text-red-400 mx-auto mb-3" />
          <p className="text-red-600 font-semibold">حدث خطأ أثناء تحميل البيانات</p>
          <button onClick={() => refetch()} className="mt-4 px-5 py-2 bg-red-600 text-white rounded-xl text-sm hover:bg-red-700 transition">
            إعادة المحاولة
          </button>
        </div>
      </div>
    );
  }

  const tabs = [
    { key: "tasks", label: "المهام", icon: <MdWorkHistory className="size-4" /> },
    { key: "activity", label: "النشاط والتسجيل", icon: <BiLogIn className="size-4" /> },
  ];

  return (
    <div dir="rtl" className="min-h-screen bg-gradient-to-br from-slate-50 via-amber-50/20 to-orange-50/20 p-5">
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-gray-600 hover:text-amber-600 mb-4 transition font-bold"
      >
        <HiArrowRight className="size-5" />
        رجوع
      </button>

      {/* Employee Header */}
      {emp && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-6">
          <div className="flex items-center gap-5 flex-wrap">
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-amber-500 to-orange-600 text-white text-2xl font-bold flex items-center justify-center shadow-lg shadow-amber-200 shrink-0">
              {(emp.fullNameArabic || "?")[0]}
            </div>
            <div className="flex-1 min-w-[200px]">
              <h1 className="text-2xl font-black text-gray-800">{emp.fullNameArabic}</h1>
              <p className="text-sm text-gray-500 flex items-center gap-2 mt-1 flex-wrap">
                <HiUser className="size-4" />
                @{emp.username}
                <span className="text-gray-300">|</span>
                <HiBuildingOffice className="size-4" />
                {OFFICE_LABELS[emp.office] || emp.office || "—"}
                <span className={`px-2 py-0.5 rounded-full border text-xs font-bold ${roleBadge(emp.role).style}`}>
                  {roleBadge(emp.role).label}
                </span>
              </p>
              <div className="flex items-center gap-3 mt-2 text-xs text-gray-400 flex-wrap">
                {emp.lastLogin && (
                  <span className="flex items-center gap-1">
                    <HiArrowRightOnRectangle className="size-3" />
                    آخر تسجيل دخول: {formatDateTime(emp.lastLogin)}
                  </span>
                )}
                {emp.lastActivity && (
                  <span className="flex items-center gap-1">
                    <FaRegClock className="size-3" />
                    آخر نشاط: {timeAgo(emp.lastActivity)}
                  </span>
                )}
                {loginHistory.length > 0 && (
                  <span className="flex items-center gap-1">
                    <BiLogIn className="size-3" />
                    سجل الدخول: {loginHistory.length} مرة
                  </span>
                )}
                {emp.organizationalUnit && (
                  <span className="flex items-center gap-1">
                    <HiBuildingOffice className="size-3" />
                    الوحدة التنظيمية: {emp.organizationalUnit}
                  </span>
                )}
              </div>
            </div>
            <div className="text-left">
              <p className="text-3xl font-black text-amber-600">{stats?.totalCompleted || 0}</p>
              <p className="text-xs text-gray-500">مهمة منجزة</p>
            </div>
          </div>
        </div>
      )}

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
          <div className="bg-white rounded-xl border border-blue-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">إجمالي المهام</p>
            <p className="text-2xl font-black text-gray-800 mt-1">{stats.totalAssigned}</p>
          </div>
          <div className="bg-white rounded-xl border border-emerald-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">منجزة</p>
            <p className="text-2xl font-black text-emerald-600 mt-1">{stats.totalCompleted}</p>
          </div>
          <div className="bg-white rounded-xl border border-blue-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">جارية</p>
            <p className="text-2xl font-black text-blue-600 mt-1">{stats.totalInProgress}</p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">معلقة</p>
            <p className="text-2xl font-black text-gray-600 mt-1">{stats.totalPending}</p>
          </div>
          <div className="bg-white rounded-xl border border-amber-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">مرتجعة</p>
            <p className="text-2xl font-black text-amber-600 mt-1">{stats.totalReturned}</p>
          </div>
          <div className="bg-white rounded-xl border border-violet-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium">متوسط وقت الإنجاز</p>
            <p className="text-lg font-black text-violet-600 mt-1">{formatDuration(stats.avgCompletionMs)}</p>
          </div>
        </div>
      )}

      {/* Extra analytics row */}
      {allTasks.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium flex items-center gap-1"><FaCheckDouble className="size-3 text-amber-500" />إجمالي التمامات</p>
            <p className="text-lg font-black text-amber-700 mt-1">
              {allTasks.reduce((s, t) => s + (t.step?.subCompletions?.length || 0), 0)}
            </p>
          </div>
          <div className="bg-gradient-to-br from-purple-50 to-violet-50 rounded-xl border border-purple-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium flex items-center gap-1"><MdTimer className="size-3 text-purple-500" />مهام بتمامات متعددة</p>
            <p className="text-lg font-black text-purple-700 mt-1">
              {allTasks.filter((t) => (t.step?.subCompletions?.length || 0) > 1).length}
            </p>
          </div>
          <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl border border-emerald-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium flex items-center gap-1"><BiTime className="size-3 text-emerald-500" />متوسط الفجوة بين التمامات</p>
            <p className="text-lg font-black text-emerald-700 mt-1">
              {totalCompletionGaps.length > 0 ? formatDuration(totalCompletionGaps.reduce((a, b) => a + b, 0) / totalCompletionGaps.length) : "—"}
            </p>
          </div>
          <div className="bg-gradient-to-br from-blue-50 to-sky-50 rounded-xl border border-blue-200 p-3 shadow-sm">
            <p className="text-xs text-gray-500 font-medium flex items-center gap-1"><FaHourglassHalf className="size-3 text-blue-500" />أطول مدة انتظار</p>
            <p className="text-lg font-black text-blue-700 mt-1">
              {formatDuration(Math.max(...allTasks.map((t) => t.step?.pendingTimeMs || 0)))}
            </p>
          </div>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-1 mb-4 border-b border-gray-200">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-bold border-b-2 transition-all ${
              activeTab === tab.key
                ? "border-amber-500 text-amber-700"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content: Tasks */}
      {activeTab === "tasks" && (
        <>
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            {[
              { key: "all", label: "الكل", count: taskCounts.all },
              { key: "completed", label: "منجزة", count: taskCounts.completed },
              { key: "in_progress", label: "جارية", count: taskCounts.in_progress },
              { key: "pending", label: "معلقة", count: taskCounts.pending },
              { key: "returned", label: "مرتجعة", count: taskCounts.returned },
            ].map((tab) => (
              <button
                key={tab.key}
                onClick={() => setStatusFilter(tab.key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                  statusFilter === tab.key
                    ? "bg-amber-600 text-white border-amber-600 shadow"
                    : "bg-white text-gray-600 border-gray-200 hover:border-amber-300"
                }`}
              >
                {tab.label}
                <span className={`mr-1.5 px-1.5 py-0.5 rounded-full text-xs ${
                  statusFilter === tab.key ? "bg-white/20" : "bg-gray-100"
                }`}>{tab.count}</span>
              </button>
            ))}
            <button
              onClick={() => refetch()}
              className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition flex items-center gap-1"
            >
              <MdRefresh className={`size-4 ${isFetching ? "animate-spin" : ""}`} />
              تحديث
            </button>
          </div>

          <div className="space-y-3">
            {filteredTasks.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <MdWorkHistory className="size-12 mx-auto mb-3 opacity-50" />
                <p className="font-semibold">لا توجد مهام في هذا التصنيف</p>
              </div>
            ) : (
              filteredTasks.map((task, i) => (
                <TaskCard key={task.workflowId + "_" + (task.step?.order || 0)} task={task} index={i} />
              ))
            )}
          </div>
        </>
      )}

      {/* Tab Content: Activity & Login History */}
      {activeTab === "activity" && (
        <div className="space-y-4">
          {loginHistory.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
              <p className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                <BiLogIn className="size-4 text-amber-500" />
                سجل تسجيل الدخول (آخر {loginHistory.length} مرة)
              </p>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-xs text-right">
                  <thead>
                    <tr className="bg-gray-100 text-gray-600">
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">التاريخ والوقت</th>
                      <th className="px-3 py-2">IP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {loginHistory.map((h, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        <td className="px-3 py-2 text-gray-400">{i + 1}</td>
                        <td className="px-3 py-2 font-semibold text-gray-700">{formatDateTime(h.loggedInAt)}</td>
                        <td className="px-3 py-2 text-gray-500 font-mono">{h.ip || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {loginHistory.length === 0 && (
            <div className="text-center py-16 text-gray-400">
              <BiLogIn className="size-12 mx-auto mb-3 opacity-50" />
              <p className="font-semibold">لا يوجد سجل دخول متاح لهذا المستخدم</p>
            </div>
          )}

          {emp?.lastActivity && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
              <p className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                <FaRegClock className="size-4 text-amber-500" />
                ملخص النشاط
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">آخر ظهور على النظام</p>
                  <p className="text-sm font-bold text-gray-800 mt-1">{timeAgo(emp.lastActivity)}</p>
                  <p className="text-xs text-gray-400">{formatDateTime(emp.lastActivity)}</p>
                </div>
                <div className="bg-gray-50 rounded-lg p-3">
                  <p className="text-xs text-gray-500">آخر تسجيل دخول</p>
                  <p className="text-sm font-bold text-gray-800 mt-1">{emp.lastLogin ? timeAgo(emp.lastLogin) : "—"}</p>
                  <p className="text-xs text-gray-400">{emp.lastLogin ? formatDateTime(emp.lastLogin) : ""}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
