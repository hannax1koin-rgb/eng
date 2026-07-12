/**
 * BOQ Workflow Stage Page
 * Unified component that renders stage-specific forms and workflows
 */

import React, { useMemo, useState, useCallback, useEffect } from "react";
import { Link, useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Toaster, toast } from "react-hot-toast";
import boqCardTemplateText from "../../../templates/boq-card-template.txt?raw";
import {
  FaArrowLeft,
  FaCheck,
  FaTimesCircle,
  FaFileAlt,
  FaPaperclip,
  FaSave,
  FaExclamationTriangle,
  FaPlus,
  FaDownload,
  FaExternalLinkAlt,
} from "react-icons/fa";
import { BiSolidTrash } from "react-icons/bi";
import { FiFileText } from "react-icons/fi";
import { RiFileExcel2Line, RiFilePdfLine, RiFilePaper2Line } from "react-icons/ri";
import { TbBuilding } from "react-icons/tb";

import {
  getBillOfQuantities,
  getBillOfQuantitie,
  updateBillOfQuantitie,
  transitionBoqWorkflow,
} from "../../../api/billOfQuantitieAPI";
import { getProjectsOptions } from "../../../api/projectApi";
import { getCompaniesOptions } from "../../../api/companyAPI";
import { getUsers, getUsersOptions } from "../../../api/userAPI";
import getFileUrl from "../../../utils/getDownladLink";
import { createSimpleTextPdf } from "../../../utils/simplePdf";
import { formatArabicDate } from "../../../utils/boqWorkflowUtils";

import {
  boqWorkflowStages,
  workflowTransitions,
  classifications,
} from "../../../constants/boqWorkflow";
import {
  getStageFormConfig,
  getEditableFields,
  getRequiredFields,
  getStageRequirements,
} from "../../../constants/boqStageFormConfig";

import Button from "../../ui/Button/Button";
import Card from "../../ui/Card/Card";
import LoadingSpinner from "../../ui/LoadingSpinner/LoadingSpinner";
import FormField from "../../ui/FormField/FormField";
import AppSelect from "../../ui/AppSelect/AppSelect";
import OrganizationalTreeModal from "../../common/OrganizationalTreeModal/OrganizationalTreeModal";
import FileInput from "../../ui/FileInput/FileInput";

import SectionDivider from "../../ui/SectionDivider/SectionDivider";
import { FcTemplate } from "react-icons/fc";
import BoqDistributionStageFields from "./BoqDistributionStageFields";
import {
  buildDistributionPayload,
  getDistributionRows,
  hydrateDistributionFormState,
  validateDistributionForm,
} from "./boqDistributionUtils";

const DISCIPLINES = [
  { value: "GENERAL", label: "اعتيادي" },
  { value: "PLUMBING", label: "صحي" },
  { value: "FIRE_FIGHTING", label: "حريق" },
  { value: "ELECTRICAL", label: "كهرباء" },
  { value: "HVAC", label: "تكييف" },
  { value: "MAINTENANCE", label: "صيانة" },
  { value: "LANDSCAPING", label: "زراعات" },
  { value: "INFRASTRUCTURE", label: "شبكات مرافق" },
  { value: "SWIMMING_POOLS", label: "حمامات سباحة" },
];

const ATTACHMENTS_META = [
  { key: "boqExcel", label: "المقايسة Excel", icon: RiFileExcel2Line },
  { key: "boqPdf", label: "المقايسة PDF", icon: RiFilePdfLine },
  { key: "priceAnalysisPdf", label: "عروض وتحليل أسعار", icon: RiFilePdfLine },
  { key: "approvedDrawingsPdf", label: "اللوحات PDF", icon: RiFilePdfLine },
  { key: "approvedDrawingsDwg", label: "اللوحات DWG", icon: TbBuilding },
  { key: "consultantApprovalPdf", label: "اعتماد الاستشاري", icon: RiFilePdfLine },
  { key: "companyProfilePdf", label: "ملف الشركة", icon: RiFilePaper2Line },
  { key: "brigadeLetterScan", label: "خطاب المقايسة Scan", icon: RiFilePdfLine },
  { key: "consultantReviewScan", label: "مراجعة الاستشاري Scan", icon: RiFilePdfLine },
  { key: "cardGeneratedFile", label: "الكارت المطبوع", icon: RiFilePdfLine },
  { key: "cardScan", label: "الكارت المعتمد Scan", icon: RiFilePdfLine },
  { key: "booklets", label: "الكراسات", icon: RiFilePaper2Line },
  { key: "priceApprovalLetter", label: "خطاب الموافقة", icon: RiFilePdfLine },
  { key: "restudyLetter", label: "خطاب إعادة الدراسة", icon: RiFilePdfLine },
  { key: "contractCopy", label: "نسخة العقد", icon: RiFilePaper2Line },
  { key: "variationMemo", label: "مذكرة التغير", icon: RiFilePaper2Line },
  { key: "finalContractSignature", label: "توقيع المقايسة النهائي", icon: RiFilePdfLine },
];

function getAssignmentsForStage(boq, stageKey) {
  return (boq?.workflow?.assignments || []).filter((assignment) => (assignment.routeStage || assignment.stage) === stageKey);
}

function getBranchName(assignment = {}) {
  return assignment.branchName || assignment.assignedToName || (assignment.specialization === "GENERAL" ? "اعتيادي" : "فرع غير محدد");
}

function getBranchRouteKey(assignment = {}) {
  return assignment.branchKey || encodeURIComponent(getBranchName(assignment));
}

function getEmployeeName(assignment = {}) {
  return assignment.branchReviewerName || assignment.assignedToName || "موظف غير محدد";
}

function getEmployeeRouteKey(assignment = {}) {
  return assignment.branchReviewerKey || encodeURIComponent(getEmployeeName(assignment));
}

function getBranchAssignmentProcedures(stageKey, boq) {
  if (stageKey !== "BRANCH_HEAD_ASSIGNMENT" || !boq?._id) return [];

  const proceduresByBranch = new Map();
  getAssignmentsForStage(boq, "BRANCH_HEAD_ASSIGNMENT").forEach((assignment) => {
    const routeKey = getBranchRouteKey(assignment);
    const branchName = getBranchName(assignment);
    const current = proceduresByBranch.get(routeKey) || {
      routeKey,
      branchName,
      specializations: [],
    };

    current.specializations.push(assignment.specializationLabel || assignment.specialization || "تخصص غير محدد");
    proceduresByBranch.set(routeKey, current);
  });

  return Array.from(proceduresByBranch.values()).map((procedure) => ({
    ...procedure,
    path: `/boq-workflow/steps/${stageKey}/${boq._id}/branch/${procedure.routeKey}`,
  }));
}

function getReviewerReviewProcedures(stageKey, boq) {
  if (stageKey !== "REVIEWER_REVIEW" || !boq?._id) return [];

  const proceduresByEmployee = new Map();
  getAssignmentsForStage(boq, "REVIEWER_REVIEW").forEach((assignment) => {
    const branchRouteKey = getBranchRouteKey(assignment);
    const employeeRouteKey = getEmployeeRouteKey(assignment);
    const routeKey = `${branchRouteKey}/employee/${employeeRouteKey}`;
    const current = proceduresByEmployee.get(routeKey) || {
      routeKey,
      branchName: getBranchName(assignment),
      employeeName: getEmployeeName(assignment),
      specializations: [],
    };

    current.specializations.push(assignment.specializationLabel || assignment.specialization || "تخصص غير محدد");
    proceduresByEmployee.set(routeKey, current);
  });

  return Array.from(proceduresByEmployee.values()).map((procedure) => ({
    ...procedure,
    path: `/boq-workflow/steps/${stageKey}/${boq._id}/branch/${procedure.routeKey}`,
  }));
}

function DocumentCard({ title, file, icon, onDownload }) {
  const fileLabel = typeof file === "string" ? file.split("/").pop()?.split("-")[1] || file.split("/").pop() : (file?.name || "");
  const iconNode = React.createElement(icon, { className: "text-gray-400 text-xl flex-shrink-0" });
  return (
    <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-100">
      <div className="flex items-center gap-3 overflow-hidden">
        {iconNode}
        <div className="overflow-hidden">
          <p className="text-sm font-medium text-gray-700 truncate" title={title}>{title}</p>
          <p className="text-xs text-gray-500 mt-1 truncate" title={fileLabel}>{fileLabel}</p>
        </div>
      </div>
      {file && typeof file === "string" && (
        <Button variant="outline" size="sm" onClick={onDownload} icon={<FaDownload />} />
      )}
    </div>
  );
}


const toNumber = (value) => Number(value || 0);

const formatNumber = (value, options = {}) => new Intl.NumberFormat("ar-EG", {
  minimumFractionDigits: options.minimumFractionDigits ?? 2,
  maximumFractionDigits: options.maximumFractionDigits ?? 2,
}).format(toNumber(value));

const formatCurrency = (value) => `${formatNumber(value)} ج.م`;

function getOriginalTotal(boq) {
  return toNumber(boq?.totalValue || boq?.value || boq?.estimatedValue || boq?.contractValue) ||
    (boq?.disciplines || []).reduce((sum, item) => sum + toNumber(item?.amount), 0);
}

function getManagementReviewTotal(boq) {
  const reviewTotal = (boq?.workflow?.specializationReviews || []).reduce(
    (sum, review) => sum + toNumber(review?.reviewedValue || review?.reviewedWorkValue || review?.businessValueAfterReview || review?.valueAfterReview),
    0
  );
  return reviewTotal || toNumber(boq?.managementValue);
}

function getConsultantReview(boq) {
  return boq?.workflow?.consultantReview || {};
}

function getConsultantReviewValue(boq, formData = {}) {
  return toNumber(formData.consultantValue || boq?.consultantValue || getConsultantReview(boq).value || boq?.workflow?.consultantValue);
}

function getConsultantSteelPrice(boq, formData = {}) {
  return toNumber(formData.newSteelPrice || getConsultantReview(boq).newSteelPrice || boq?.newSteelPrice || boq?.steelPrice);
}

function getConsultantCementPrice(boq, formData = {}) {
  return toNumber(formData.newCementPrice || getConsultantReview(boq).newCementPrice || boq?.newCementPrice || boq?.cementPrice);
}

function getOverrunPercent(baseValue, reviewValue) {
  return baseValue ? ((toNumber(reviewValue) / toNumber(baseValue)) * 100).toFixed(1) : "0.0";
}

function getOldToNewPercent(oldValue, newValue) {
  return toNumber(newValue) ? ((toNumber(oldValue) / toNumber(newValue)) * 100).toFixed(1) : "0.0";
}

function formatPercent(value) {
  if (value === null || value === undefined || value === "") return "—";
  const num = Number(value);
  if (Number.isNaN(num)) return "—";
  return `${num.toFixed(1)}%`;
}

function CardGenerationSection({ boq, formData, setFormData }) {
  const generateCardPdf = useCallback(() => {
    const originalTotal = getOriginalTotal(boq);
    const managementTotal = getManagementReviewTotal(boq);
    const consultantTotal = getConsultantReviewValue(boq, formData) || toNumber(boq?.consultantValue);
    const overallOverrunPercent = getOverrunPercent(originalTotal, consultantTotal || managementTotal);

    const variables = {
      boqNumber: boq?.boqNumber || boq?.boqCode || "—",
      boqName: boq?.name || "—",
      projectName: boq?.project?.name || boq?.projectName || "—",
      projectCode: boq?.projectCode || boq?.project?.code || boq?.project?.projectCode || "—",
      companyName: boq?.company?.companyName || boq?.company?.name || "—",
      originalTotal: formatCurrency(originalTotal),
      managementTotal: formatCurrency(managementTotal),
      consultantTotal: consultantTotal ? formatCurrency(consultantTotal) : "—",
      overallOverrunPercent: `${overallOverrunPercent}%`,
      durationMonths: boq?.projectDuration || boq?.duration || "—",
      area: boq?.area ?? "—",
      squareMeterPrice: boq?.squareMeterPrice || boq?.pricePerMeter || "—",
      steelPrice: boq?.steelPrice ? formatCurrency(boq?.steelPrice) : "—",
      cementPrice: boq?.cementPrice ? formatCurrency(boq?.cementPrice) : "—",
    };

    const filled = String(boqCardTemplateText || "").replaceAll(/\{\{\s*([\w]+)\s*\}\}/g, (match, key) => {
      return Object.prototype.hasOwnProperty.call(variables, key) ? String(variables[key]) : match;
    });

    const lines = filled.split(/\r?\n/);
    const blob = createSimpleTextPdf({
      title: `BOQ Card - ${variables.boqNumber}`,
      lines,
    });

    const fileNameSafe = String(variables.boqNumber || "boq").replaceAll(/[^\w\-]+/g, "_");
    const generatedFileName = `boq-card-${fileNameSafe}.pdf`;
    const file = new File([blob], generatedFileName, { type: "application/pdf" });

    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", generatedFileName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);

    setFormData({ ...formData, cardGeneratedFile: file });
    toast.success("تم توليد وتنزيل ملف الكارت (PDF) — ويمكنك الآن رفعه");
  }, [boq, formData, setFormData]);

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900">
        <RiFilePdfLine /> طباعة الكارت (Generate)
      </h2>
      <p className="text-sm font-bold text-slate-600 leading-7">
        يتم توليد PDF تجريبي من ملف Template نصّي داخل المشروع: <span className="font-black">src/templates/boq-card-template.txt</span>.
        عند تعديل الملف، يتغير محتوى PDF الناتج.
      </p>
      <div className="mt-4 flex flex-col gap-3 md:flex-row">
        <Button onClick={generateCardPdf} icon={<FaDownload />} className="flex-1">
          توليد ملف PDF للكارت
        </Button>
        {formData.cardGeneratedFile && (
          <div className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-bold text-slate-500">الملف المُولَّد (جاهز للرفع)</p>
            <p className="mt-2 truncate text-sm font-black text-slate-800" title={formData.cardGeneratedFile?.name}>
              {formData.cardGeneratedFile?.name}
            </p>
          </div>
        )}
      </div>
    </Card>
  );
}

function BranchHeadApprovalContext({ boq }) {
  const originalTotal = getOriginalTotal(boq);
  const managementTotal = getManagementReviewTotal(boq);
  const overrunRatio = getOldToNewPercent(originalTotal, managementTotal);

  const reviews = boq?.workflow?.specializationReviews || [];
  const lastNewPricePerMeter = reviews
    .map((r) => r?.newPricePerMeter)
    .filter((v) => v !== null && v !== undefined && v !== "")
    .slice(-1)[0];
  const squareMeterNew = lastNewPricePerMeter ?? boq?.squareMeterPrice ?? boq?.pricePerMeter;

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900"><FaFileAlt /> المرحلة 6 — عند رئيس الفرع</h2>
      <div className="grid gap-4 md:grid-cols-4">
        <InfoTile label="قيمة الأعمال بعد المراجعة" value={formatCurrency(managementTotal)} />
        <InfoTile label="نسبة التجاوز (= القيمة القديمة / الجديدة)" value={`${overrunRatio}%`} hint="الجديدة / القديمة × 100" />
        <InfoTile label="سعر المتر المسطح الجديد" value={squareMeterNew ? formatCurrency(squareMeterNew) : "—"} />
        <InfoTile label="القيمة القديمة (إجمالي)" value={formatCurrency(originalTotal)} />
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
        <div className="bg-slate-900 px-4 py-3 text-sm font-black text-white">بيانات مراجعة المرحلة السابقة + المرفقات</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                {["التخصص", "القيمة القديمة", "قيمة الأعمال بعد المراجعة", "نسبة الزيادة", "المرفقات (من المراجع)"].map((head) => (
                  <th key={head} className="p-3 text-right font-black">{head}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {!reviews.length && <tr><td colSpan="5" className="p-5 text-center font-bold text-slate-500">لا توجد مراجعات محفوظة بعد.</td></tr>}
              {reviews.map((review, idx) => (
                <tr key={`${review.specialization}-${idx}`}>
                  <td className="p-3 font-black text-indigo-700">{review.specializationLabel || getDisciplineLabel(review.specialization)}</td>
                  <td className="p-3">{formatCurrency(review.originalValue)}</td>
                  <td className="p-3">{formatCurrency(review.reviewedWorkValue || review.reviewedValue)}</td>
                  <td className="p-3">{formatPercent(review.increasePercent)}</td>
                  <td className="p-3">
                    {Array.isArray(review.attachments) && review.attachments.length ? (
                      <div className="flex flex-wrap gap-2">
                        {review.attachments.map((file, i) => (
                          <Button
                            key={`${file}-${i}`}
                            variant="outline"
                            size="sm"
                            icon={<FaDownload />}
                            onClick={() => window.open(getFileUrl(file), "_blank")}
                          >
                            فتح {i + 1}
                          </Button>
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs font-bold text-slate-500">لا يوجد</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

function BoqOfficerCollectionContext({ boq, formData, setFormData, usersOptions }) {
  const originalTotal = getOriginalTotal(boq);
  const managementTotal = getManagementReviewTotal(boq);
  const overallOverrun = getOldToNewPercent(originalTotal, managementTotal);
  const rows = getSpecializationRows(boq);
  const restudySelected = Array.isArray(formData.restudySpecialties) ? formData.restudySpecialties : [];

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900"><FaFileAlt /> المرحلة 7 — عند ضابط قسم المقايسات</h2>
      <div className="grid gap-4 md:grid-cols-4">
        <InfoTile label="إجمالي قيمة المقايسة" value={formatCurrency(originalTotal)} />
        <InfoTile label="قيمة إجمالي مراجعة الإدارة" value={formatCurrency(managementTotal)} hint="كل تخصص والإجمالي" />
        <InfoTile label="نسبة التجاوز الكلية" value={`${overallOverrun}%`} hint="مراجعة الإدارة / الأصلية × 100" />
        <InfoTile label="عدد التخصصات" value={rows.length ? String(rows.length) : "—"} />
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-black text-slate-900">تعيين المسؤول</p>
          <p className="mt-1 text-xs font-bold text-slate-600">يُستخدم لتوجيه الإشعار للمرحلة التالية.</p>
          <div className="mt-3">
            <AppSelect
              loadOptionsFn={usersOptions}
              isCreatable={false}
              value={formData.assignedTo || null}
              onChange={(val) => setFormData({ ...formData, assignedTo: val })}
              placeholder="اختر المسؤول"
            />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
          <p className="text-sm font-black text-slate-900">إعادة الدراسة</p>
          <p className="mt-1 text-xs font-bold text-slate-600">
            اختر التخصصات المطلوب إعادة دراستها. (الاعتيادي → المراجع مباشرةً، التخصصي → رئيس الفرع)
          </p>
          <div className="mt-4 grid gap-2">
            {rows.map((row) => (
              <label key={row.key} className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
                <span className="font-black text-indigo-700">{row.label}</span>
                <input
                  type="checkbox"
                  checked={restudySelected.includes(row.key)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...restudySelected, row.key]
                      : restudySelected.filter((k) => k !== row.key);
                    setFormData({ ...formData, restudySpecialties: next });
                  }}
                  className="h-5 w-5"
                />
              </label>
            ))}
          </div>
        </div>
      </div>
    </Card>
  );
}

function SubStatusSection({ stageKey, stageConfig, formData, setFormData }) {
  const raw = stageConfig?.subStatuses;
  const options = useMemo(() => {
    if (!raw) return [];
    if (Array.isArray(raw)) {
      return raw.map((label) => ({ value: label, label }));
    }
    if (typeof raw === "object") {
      return Object.entries(raw).map(([value, label]) => ({ value, label }));
    }
    return [];
  }, [raw]);

  if (!options.length) return null;

  const currentValue = formData.subStatus || "";

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900">
        <FcTemplate /> التمام الفرعي
      </h2>
      <FormField label="اختر التمام الفرعي">
        <AppSelect
          options={options}
          isCreatable={false}
          value={currentValue ? options.find((o) => o.value === currentValue) || { value: currentValue, label: currentValue } : null}
          onChange={(val) => setFormData({ ...formData, subStatus: val?.value || "" })}
          placeholder="اختر التمام الفرعي"
        />
      </FormField>
      <p className="mt-2 text-xs font-bold text-slate-600">
        سيتم حفظه عند تنفيذ الإجراء (اعتماد/إتمام/إرسال/إرجاع) لهذه المرحلة: <span className="font-black">{stageKey}</span>
      </p>
    </Card>
  );
}

function BookletsPreparationContext() {
  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900"><FaFileAlt /> المرحلة 12 — المكلف بالكراسات</h2>
      <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
        <p className="text-sm font-black text-amber-950">ملاحظة</p>
        <p className="mt-1 text-sm font-bold text-amber-900 leading-7">
          لا يمكن تحريك المرحلة قبل رفع الكراسات (سيتم منع الإرسال تلقائيًا إذا لم يوجد مرفق كراسات).
        </p>
      </div>
    </Card>
  );
}

function BoqHeadSupplyContext({ boq, formData }) {
  const originalTotal = getOriginalTotal(boq);
  const managementTotal = getManagementReviewTotal(boq);
  const consultantTotal = getConsultantReviewValue(boq, formData) || toNumber(boq?.consultantValue);
  const referenceNew = consultantTotal || managementTotal;
  const overrun = getOldToNewPercent(originalTotal, referenceNew);

  const available = formData.availableForCommitment ?? boq?.availableForCommitment ?? boq?.availableCommitmentValue ?? "";
  const pending = formData.pendingSupplyCommitmentsTotal ?? boq?.pendingSupplyCommitmentsTotal ?? "";
  const receipt = formData.receiptDate ?? boq?.receiptDate ?? "";

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900"><FaFileAlt /> المرحلة 13 — رئيس قسم المقايسات (إرسال للتموين)</h2>
      <div className="grid gap-4 md:grid-cols-4">
        <InfoTile label="نسبة التجاوز" value={`${overrun}%`} hint="القديمة / الجديدة × 100" />
        <InfoTile label="القيمة المتاحة للارتباط" value={available !== "" ? formatCurrency(available) : "—"} />
        <InfoTile label="إجمالي المقايسات جاري الارتباط (التموين)" value={pending !== "" ? formatCurrency(pending) : "—"} />
        <InfoTile label="تاريخ الاستلام بالقسم" value={receipt ? formatArabicDate(receipt) : "—"} />
      </div>
    </Card>
  );
}

function getMissingRequiredAttachments(boq, formData = {}, config = {}) {
  const requiredLabels = config.requiredAttachmentTypes || [];
  if (!requiredLabels.length) return [];

  return requiredLabels.filter((label) => {
    const meta = ATTACHMENTS_META.find((item) => item.label === label);
    if (!meta) return false;
    const uploadedFile = formData.attachments?.[meta.key] || formData[meta.key];
    const existingFile = boq?.attachments?.[meta.key] || boq?.[meta.key];
    return !uploadedFile && !existingFile;
  });
}

function getDisciplineLabel(type) {
  return DISCIPLINES.find((item) => item.value === type)?.label || type || "—";
}

function getSpecializationRows(boq) {
  const reviews = boq?.workflow?.specializationReviews || [];
  if (reviews.length) {
    return reviews.map((review) => ({
      key: review.specialization,
      label: review.specializationLabel || getDisciplineLabel(review.specialization),
      originalValue: review.originalValue,
      managementValue: review.reviewedValue || review.reviewedWorkValue || review.businessValueAfterReview || review.valueAfterReview,
      consultantValue: review.consultantValue,
    }));
  }
  return (boq?.disciplines || []).map((discipline) => ({
    key: discipline.type,
    label: getDisciplineLabel(discipline.type),
    originalValue: discipline.amount,
    managementValue: (boq?.managementDisciplines || []).find((item) => item.type === discipline.type)?.amount,
    consultantValue: (boq?.entityDisciplines || []).find((item) => item.type === discipline.type)?.amount,
  }));
}

function InfoTile({ label, value, hint }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-black text-slate-900">{value || "—"}</p>
      {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

function FileDisplayTile({ label, file }) {
  const fileLabel = typeof file === "string" ? file.split("/").pop() : file?.name;
  return (
    <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-4">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-2 truncate text-sm font-black text-slate-800" title={fileLabel || ""}>{fileLabel || "غير مرفوع"}</p>
      {file && typeof file === "string" && (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => window.open(getFileUrl(file), "_blank")} icon={<FaDownload />}>
          فتح الملف
        </Button>
      )}
    </div>
  );
}


function BOQDetailsCard({ boq }) {
  const disciplineRows = getSpecializationRows(boq);
  const unitName = boq?.organizationalUnit?.name || boq?.organizationalUnit?.[0]?.name || boq?.unit?.name || boq?.unit || "—";
  const attachmentRows = ATTACHMENTS_META.map((meta) => ({ ...meta, file: boq?.attachments?.[meta.key] || boq?.[meta.key] })).filter((item) => item.file);

  return (
    <Card className="rounded-2xl p-6 shadow-sm">
      <h3 className="mb-4 font-black text-slate-900">بيانات المقايسة</h3>
      <div className="grid gap-4 md:grid-cols-4 text-sm">
        <InfoTile label="رقم المقايسة" value={boq?.boqNumber || boq?.boqCode} />
        <InfoTile label="اسم المقايسة" value={boq?.name} />
        <InfoTile label="المشروع" value={boq?.project?.name || boq?.projectName} />
        <InfoTile label="كود المشروع" value={boq?.projectCode || boq?.project?.code || boq?.project?.projectCode} />
        <InfoTile label="الشركة" value={boq?.company?.companyName || boq?.company?.name} />
        <InfoTile label="كود الموافقة الأمنية" value={boq?.securityApprovalCode || boq?.company?.securityApprovalCode} />
        <InfoTile label="تصنيف المقايسة" value={boq?.classification} />
        <InfoTile label="الوحدة التابع لها" value={unitName} />
        <InfoTile label="مدة المشروع" value={boq?.projectDuration || boq?.duration} hint="بالشهور" />
        <InfoTile label="المسطح" value={boq?.area} />
        <InfoTile label="سعر المتر المسطح" value={boq?.squareMeterPrice || boq?.pricePerMeter} />
        <InfoTile label="القيمة الإجمالية" value={formatCurrency(getOriginalTotal(boq))} />
        <InfoTile label="سعر الحديد" value={boq?.steelPrice ? formatCurrency(boq?.steelPrice) : "—"} />
        <InfoTile label="سعر الاسمنت" value={boq?.cementPrice ? formatCurrency(boq?.cementPrice) : "—"} />
        <InfoTile label="نسبة التنفيذ" value={boq?.executionPercentage ? `${boq.executionPercentage}%` : "—"} />
        <InfoTile label="التمام الفرعي" value={boq?.workflow?.currentSubStatus || boq?.subUnit || "—"} />
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
        <div className="bg-slate-900 px-4 py-3 text-sm font-black text-white">التخصصات والتكاليف المسجلة</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead className="bg-slate-100 text-slate-700">
              <tr>
                <th className="p-3 text-right font-black">التخصص</th>
                <th className="p-3 text-right font-black">القيمة المسجلة بالكتيبة</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {!disciplineRows.length && <tr><td colSpan="2" className="p-5 text-center font-bold text-slate-500">لا توجد تخصصات مسجلة.</td></tr>}
              {disciplineRows.map((row) => (
                <tr key={row.key}>
                  <td className="p-3 font-black text-indigo-700">{row.label}</td>
                  <td className="p-3">{formatCurrency(row.originalValue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {boq?.notes && (
        <div className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-bold text-slate-500">ملاحظات</p>
          <p className="mt-2 whitespace-pre-wrap text-sm font-bold text-slate-800">{boq.notes}</p>
        </div>
      )}

      <div className="mt-5 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {attachmentRows.map((item) => <FileDisplayTile key={item.key} label={item.label} file={item.file} />)}
      </div>
    </Card>
  );
}

function ConsultantStageContext({ boq, formData }) {
  const originalTotal = getOriginalTotal(boq);
  const managementTotal = getManagementReviewTotal(boq);
  const consultantValue = getConsultantReviewValue(boq, formData);
  const rows = getSpecializationRows(boq);

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900"><FaFileAlt /> بيانات مراجعة الاستشاري</h2>
      <div className="grid gap-4 md:grid-cols-4">
        <InfoTile label="قيمة المقايسة الأصلية" value={formatCurrency(originalTotal)} />
        <InfoTile label="إجمالي مراجعة الإدارة" value={formatCurrency(managementTotal)} hint="مجموع مراجعات التخصصات" />
        <InfoTile label="قيمة مراجعة الاستشاري" value={consultantValue ? formatCurrency(consultantValue) : "—"} />
        <InfoTile label="نسبة التجاوز" value={`${getOverrunPercent(originalTotal, consultantValue || managementTotal)}%`} hint="قيمة المراجعة / الأصلية × 100" />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <InfoTile label="سعر الحديد الجديد" value={getConsultantSteelPrice(boq, formData) ? formatCurrency(getConsultantSteelPrice(boq, formData)) : "—"} />
        <InfoTile label="سعر الاسمنت الجديد" value={getConsultantCementPrice(boq, formData) ? formatCurrency(getConsultantCementPrice(boq, formData)) : "—"} />
        <FileDisplayTile label="Scan مراجعة الاستشاري" file={formData.consultantScan || boq?.attachments?.consultantReviewScan || getConsultantReview(boq).consultantScan} />
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
        <div className="bg-slate-900 px-4 py-3 text-sm font-black text-white">قيم مراجعة الإدارة المعروضة للاستشاري</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-sm">
            <thead className="bg-slate-100 text-slate-700"><tr>{["التخصص", "قيمة الكتيبة", "قيمة مراجعة الإدارة", "قيمة الاستشاري"].map((head) => <th key={head} className="p-3 text-right font-black">{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {!rows.length && <tr><td colSpan="4" className="p-5 text-center font-bold text-slate-500">لا توجد قيم تخصصية مسجلة.</td></tr>}
              {rows.map((row) => <tr key={row.key}><td className="p-3 font-black text-indigo-700">{row.label}</td><td className="p-3">{formatCurrency(row.originalValue)}</td><td className="p-3">{formatCurrency(row.managementValue)}</td><td className="p-3">{row.consultantValue ? formatCurrency(row.consultantValue) : "—"}</td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

function BattalionApprovalStageContext({ boq, formData, setFormData }) {
  const originalTotal = getOriginalTotal(boq);
  const managementTotal = getManagementReviewTotal(boq);
  const consultantValue = getConsultantReviewValue(boq, formData);
  const restudyValues = formData.perDisciplineRestudyValues || boq?.workflow?.battalionRestudyValues || {};
  const rows = getSpecializationRows(boq);
  const updateRestudyValue = (key, value) => setFormData({ ...formData, perDisciplineRestudyValues: { ...restudyValues, [key]: value } });

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900"><FaFileAlt /> مراجعة الكتيبة بعد الاستشاري</h2>
      <div className="grid gap-4 md:grid-cols-4">
        <InfoTile label="قيمة الكتيبة" value={formatCurrency(originalTotal)} />
        <InfoTile label="قيمة الإدارة" value={formatCurrency(managementTotal)} />
        <InfoTile label="قيمة مراجعة الاستشاري" value={consultantValue ? formatCurrency(consultantValue) : "—"} />
        <InfoTile label="نسبة التجاوز" value={`${getOverrunPercent(originalTotal, consultantValue || managementTotal)}%`} />
      </div>
      <div className="mt-4 grid gap-4 md:grid-cols-4">
        <InfoTile label="سعر الحديد الجديد" value={getConsultantSteelPrice(boq, formData) ? formatCurrency(getConsultantSteelPrice(boq, formData)) : "—"} />
        <InfoTile label="سعر الاسمنت الجديد" value={getConsultantCementPrice(boq, formData) ? formatCurrency(getConsultantCementPrice(boq, formData)) : "—"} />
        <FileDisplayTile label="Scan خطاب الموافقة" file={formData.approvalLetter || boq?.attachments?.priceApprovalLetter} />
        <FileDisplayTile label="Scan خطاب إعادة الدراسة" file={formData.restudyLetter || boq?.attachments?.restudyLetter} />
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border border-slate-200">
        <div className="bg-slate-900 px-4 py-3 text-sm font-black text-white">قيم إعادة الدراسة لكل تخصص</div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-100 text-slate-700"><tr>{["التخصص", "قيمة الكتيبة", "قيمة الإدارة", "قيمة الاستشاري", "قيمة إعادة الدراسة"].map((head) => <th key={head} className="p-3 text-right font-black">{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100">
              {!rows.length && <tr><td colSpan="5" className="p-5 text-center font-bold text-slate-500">لا توجد تخصصات لإدخال قيم إعادة الدراسة.</td></tr>}
              {rows.map((row) => <tr key={row.key}><td className="p-3 font-black text-indigo-700">{row.label}</td><td className="p-3">{formatCurrency(row.originalValue)}</td><td className="p-3">{formatCurrency(row.managementValue)}</td><td className="p-3">{row.consultantValue ? formatCurrency(row.consultantValue) : "—"}</td><td className="p-3"><input type="number" value={restudyValues[row.key] || ""} onChange={(event) => updateRestudyValue(row.key, event.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none" placeholder="قيمة جديدة" /></td></tr>)}
            </tbody>
          </table>
        </div>
      </div>
    </Card>
  );
}

function StageInfo({ stage, config }) {
  return (
    <Card className="mb-6 rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 p-6 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900">{config.title}</h1>
          <p className="mt-1 text-sm text-slate-600">{config.description}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {getStageRequirements(stage.key).map((req) => (
              <span
                key={req}
                className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-sm"
              >
                ✓ {req}
              </span>
            ))}
          </div>
        </div>
        <div className="rounded-xl bg-white p-4 text-center">
          <p className="text-3xl font-black text-indigo-600">{stage.order}</p>
          <p className="text-xs font-bold text-slate-500">المرحلة</p>
        </div>
      </div>
    </Card>
  );
}

function EditableFieldsSection({ stageKey, formData, setFormData, currentBoq }) {
  const editableFields = getEditableFields(stageKey);
  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);

  const classificationOptions = classifications.map((c) => ({ value: c, label: c }));
  const distributionRows = useMemo(() => getDistributionRows(currentBoq), [currentBoq]);

  const { data: officersResponse } = useQuery({
    queryKey: ["boq-distribution-officers"],
    queryFn: () => getUsers({
      limit: 1000,
      filters: JSON.stringify({ role: "OFFICER" }),
    }),
    enabled: stageKey === "BOQ_DEPT_DISTRIBUTION",
  });
  const officerOptions = useMemo(() => (officersResponse?.data || []).map((user) => ({
    value: user._id,
    label: user.fullNameArabic || user.fullNameEnglish || user.username,
  })), [officersResponse]);

  const fieldDefinitions = {
    projectId: { label: "اسم المشروع", type: "select_project" },
    companyId: { label: "اسم الشركة وكود الموافقة الأمنية", type: "select_company" },
    securityApprovalCode: { label: "كود الموافقة الأمنية", type: "text" },
    name: { label: "اسم المقايسة", type: "text" },
    classification: { label: "تصنيف المقايسة", type: "text" },
    disciplines: { label: "التخصصات", type: "textarea" },
    disciplineValues: { label: "قيمة كل تخصص", type: "textarea" },
    duration: { label: "مدة المشروع (بالشهور)", type: "text" },
    area: { label: "المسطح", type: "text" },
    squareMeterPrice: { label: "سعر المتر المسطح", type: "number" },
    steelPrice: { label: "سعر الحديد", type: "number" },
    cementPrice: { label: "سعر الاسمنت", type: "number" },
    executionPercentage: { label: "نسبة التنفيذ", type: "number", suffix: "%" },
    unit: { label: "الوحدة التابع لها", type: "text" },
    notes: { label: "ملاحظات", type: "textarea" },
    attachments: { label: "المرفقات الأساسية", type: "file" },
    scannedDocument: { label: "تسجيل خطاب المقايسة (Scan)", type: "file" },
    receiptDate: { label: "تاريخ الاستلام", type: "date" },
    specialtyAssignments: { label: "توزيع التخصصات", type: "textarea" },
    specialtyReviewers: { label: "تعيين المراجعين حسب التخصصات", type: "select_user", workflowRole: "BRANCH_REVIEWER" },
    specialtyBranches: { label: "توزيع الأفرع التخصصية", type: "select_user", workflowRole: "BRANCH_HEAD" },
    departmentOfficer: { label: "تعيين ضابط القسم", type: "select_user", workflowRole: "BOQ_OFFICER" },
    specialtyReviewerAssignments: { label: "تعيين مراجع لكل تخصص", type: "select_user", workflowRole: "BRANCH_REVIEWER" },
    reviewNotes: { label: "ملاحظات المراجعة", type: "textarea" },
    reviewedValue: { label: "حساب القيمة المراجَعة", type: "number" },
    reviewAttachments: { label: "المرفقات الجديدة إن وجدت", type: "file" },
    approvalNotes: { label: "ملاحظات الاعتماد", type: "textarea" },
    collectionNotes: { label: "ملاحظات التجميع", type: "textarea" },
    consultantValue: { label: "قيمة مراجعة الاستشاري", type: "number" },
    newSteelPrice: { label: "سعر الحديد الجديد", type: "number" },
    newCementPrice: { label: "سعر الاسمنت الجديد", type: "number" },
    consultantScan: { label: "مراجعة الاستشاري (Scan)", type: "file" },
    approvalLetter: { label: "جواب الاعتماد / لا مانع (Scan)", type: "file" },
    restudyLetter: { label: "خطاب إعادة الدراسة (Scan)", type: "file" },
    restudyValues: { label: "القيم الجديدة عند إعادة الدراسة", type: "textarea" },
    cardPdf: { label: "طباعة الكارت (Generate)", type: "file" },
    signedCard: { label: "الكارت (Scan)", type: "file" },
    cardGeneratedFile: { label: "الكارت المطبوع", type: "file" },
    cardScan: { label: "الكارت المعتمد Scan", type: "file" },
    bookletsOfficer: { label: "المسؤول عن الكراسات", type: "select_user" },
    bookletsPreparer: { label: "المكلف بالكراسات", type: "select_user" },
    bookletsUpload: { label: "رفع الكراسات", type: "file" },
    availableForCommitment: { label: "القيمة المتاحة للارتباط", type: "number" },
    pendingSupplyCommitmentsTotal: { label: "إجمالي المقايسات جاري الارتباط (التموين)", type: "number" },
    sendToSupply: { label: "إرسال لفرع التموين", type: "text" },
    returnNote: { label: "ملاحظات الاستيفاء / تعديل الكارت", type: "textarea" },
    supplyApprovalNotes: { label: "ملاحظات اعتماد التموين", type: "textarea" },
    publishingOfficer: { label: "موظف النشر المكلف", type: "text" },
    // يجب عرض كل المستخدمين لهذا الحقل (بدون فلترة حسب workflowRole)
    publishingEmployee: { label: "موظف النشر المكلف", type: "select_user" },
    publishingStatus: { label: "تمام النشر الفرعي", type: "text" },
    publishingNotes: { label: "ملاحظات النشر", type: "textarea" },
    projectConditions: { label: "شروط المشروع", type: "textarea" },
    budgetOfficer: { label: "موظف الميزانية المكلف", type: "text" },
    // يجب عرض كل المستخدمين لهذا الحقل (بدون فلترة حسب workflowRole)
    budgetEmployee: { label: "موظف الميزانية المكلف", type: "select_user" },
    budgetNotes: { label: "ملاحظات الميزانية", type: "textarea" },
    estimatedCost: { label: "التكلفة التقديرية", type: "number" },
    totalContracts: { label: "إجمالي التعاقدات / أوامر التوريد", type: "number" },
    deductedMaterials: { label: "قيمة الخامات / أوامر التوريد المخصومة", type: "number" },
    linkedAmount: { label: "المبلغ المتاح للتعاقد / الربط", type: "number" },
    contractsOfficer: { label: "موظف العقود المكلف", type: "text" },
    // يجب عرض كل المستخدمين لهذا الحقل (بدون فلترة حسب workflowRole)
    contractsEmployee: { label: "موظف العقود المكلف", type: "select_user" },
    publishingProcedure: { label: "إجراء النشر", type: "text" },
    bookletsPurchased: { label: "تم شراء الكراسات", type: "text" },
    projectData: { label: "بيانات المشروع", type: "textarea" },
    companyNomination: { label: "ترشيح الشركات", type: "textarea" },
    workItems: { label: "بنود الأعمال", type: "textarea" },
    contractsPublishingNotes: { label: "ملاحظات نشر العقود", type: "textarea" },
    contractSubCompletion: { label: "التمام الفرعي للعقد", type: "text" },
    contractProcedure: { label: "إجراء العقد", type: "text" },
    technicalFinancialOffer: { label: "العرض الفني والمالي", type: "textarea" },
    signatures: { label: "التوقيعات / الختم / الهيئة", type: "textarea" },
    redistribute: { label: "إعادة التوزيع", type: "textarea" },
    contractCopy: { label: "نسخة العقد", type: "file" },
    variationMemo: { label: "مذكرة التغير", type: "file" },
    contractsReviewNotes: { label: "ملاحظات مراجعة العقود", type: "textarea" },
    newContractsEmployee: { label: "موظف العقود الجديد", type: "text" },
    redistributionNotes: { label: "ملاحظات إعادة التوزيع", type: "textarea" },
    finalInsurance: { label: "التأمين النهائي", type: "text" },
    signedBoq: { label: "توقيع المقايسة", type: "text" },
    timelineReport: { label: "التقرير الزمني الكامل", type: "textarea" },
  };

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900">
        <FcTemplate /> الحقول القابلة للتعديل
      </h2>

      {editableFields.length === 0 ? (
        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
          لا توجد حقول قابلة للتعديل في هذه المرحلة
        </p>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {editableFields.map((fieldName) => {
              const fieldDef = fieldDefinitions[fieldName];
              if (!fieldDef) return null;
              if (fieldName === "securityApprovalCode") return null; // combined
              if (fieldName === "disciplineValues") return null; // combined
              if (fieldName === "attachments") return null; // separate section
              if (fieldName === "disciplines") return null; // Handled below loop
              if (stageKey === "BOQ_DEPT_DISTRIBUTION" && ["specialtyReviewers", "specialtyBranches"].includes(fieldName)) return null;

              return (
                <FormField
                  key={fieldName}
                  label={fieldDef.label}
                  required={getRequiredFields(stageKey).includes(fieldName)}
                >
                  {fieldDef.type === "select_project" ? (
                    <AppSelect
                      loadOptionsFn={getProjectsOptions}
                      isCreatable={false}
                      value={formData[fieldName]}
                      onChange={(val) => setFormData({ ...formData, [fieldName]: val })}
                      placeholder="اختر المشروع"
                    />
                  ) : fieldDef.type === "select_company" ? (
                    <AppSelect
                      loadOptionsFn={getCompaniesOptions}
                      isCreatable={false}
                      value={formData[fieldName]}
                      onChange={(val) => setFormData({ ...formData, [fieldName]: val })}
                      placeholder="اختر الشركة"
                    />
                  ) : fieldDef.type === "select_classification" ? (
                    <AppSelect
                      options={classificationOptions}
                      isCreatable={false}
                      value={formData[fieldName] ? { value: formData[fieldName], label: formData[fieldName] } : null}
                      onChange={(val) => setFormData({ ...formData, [fieldName]: val?.value || "" })}
                      placeholder="اختر تصنيف المقايسة"
                    />
                  ) : fieldDef.type === "select_user" ? (
                    <AppSelect
                      loadOptionsFn={fieldName === "departmentOfficer"
                        ? undefined
                        : (search) => getUsersOptions({ workflowRoles: fieldDef.workflowRole, search, isDeleted: false })}
                      options={fieldName === "departmentOfficer" ? officerOptions : undefined}
                      isCreatable={false}
                      value={formData[fieldName]}
                      onChange={(val) => setFormData({ ...formData, [fieldName]: val })}
                      placeholder={`اختر ${fieldDef.label}`}
                    />
                  ) : fieldName === "unit" ? (
                    <div>
                      <div
                        onClick={() => setIsUnitModalOpen(true)}
                        className="w-full p-2 border rounded-lg cursor-pointer bg-white border-slate-200 hover:border-slate-400 focus:border-indigo-500"
                      >
                        {formData.unit?.name || "اختر الوحدة التابع لها"}
                      </div>
                    </div>
                  ) : fieldDef.type === "textarea" ? (
                    <textarea
                      value={formData[fieldName] || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, [fieldName]: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      rows="4"
                    />
                  ) : fieldDef.type === "file" ? (
                    <div>
                      <input
                        type="file"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          setFormData({
                            ...formData,
                            [fieldName]: file || "",
                          });
                        }}
                        className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                      />
                      {formData[fieldName] && (
                        <p className="mt-2 text-xs text-slate-500">
                          ملف محدد: {typeof formData[fieldName] === "string" ? formData[fieldName] : formData[fieldName].name}
                        </p>
                      )}
                    </div>
                  ) : (
                    <input
                      type={fieldDef.type}
                      value={formData[fieldName] || ""}
                      onChange={(e) =>
                        setFormData({ ...formData, [fieldName]: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                    />
                  )}
                  {fieldDef.suffix && (
                    <span className="ml-2 text-xs text-slate-500">
                      {fieldDef.suffix}
                    </span>
                  )}
                </FormField>
              );
            })}
          </div>

          {stageKey === "BOQ_DEPT_DISTRIBUTION" && (
            <div className="col-span-full mt-6">
              <BoqDistributionStageFields
                boq={currentBoq}
                rows={distributionRows}
                formState={formData}
                onChange={(field, value) => setFormData({ ...formData, [field]: value })}
              />
            </div>
          )}

          {/* Disciplines Section */}
          {editableFields.includes("disciplines") && (
            <div className="col-span-full border border-slate-200 rounded-2xl p-6 bg-slate-50 mt-6">
              <label className="block text-sm font-bold text-slate-700 mb-4">
                التخصصات والتكاليف {getRequiredFields(stageKey).includes("disciplines") && <span className="text-red-500">*</span>}
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(formData.disciplines || []).map((disc, idx) => {
                  const selectedTypes = (formData.disciplines || [])
                    .filter((_, i) => i !== idx)
                    .map((d) => d.type?.value)
                    .filter(Boolean);
                  
                  const availableOptions = DISCIPLINES.filter(
                    (opt) => !selectedTypes.includes(opt.value)
                  );

                  return (
                    <div key={idx} className="border border-slate-200 rounded-lg p-4 bg-white shadow-sm flex items-start justify-between gap-4">
                      <div className="flex-1 space-y-3">
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">نوع التخصص</label>
                          <AppSelect
                            options={availableOptions}
                            isCreatable={false}
                            value={disc.type}
                            onChange={(val) => {
                              const newD = [...(formData.disciplines || [])];
                              newD[idx].type = val;
                              setFormData({ ...formData, disciplines: newD });
                            }}
                            placeholder="اختر التخصص"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">القيمة</label>
                          <input
                            type="number"
                            className="w-full p-2 border border-slate-200 rounded-lg focus:ring-2 focus:border-indigo-500 focus:outline-none text-sm"
                            value={disc.amount || ""}
                            onChange={(e) => {
                              const newD = [...(formData.disciplines || [])];
                              newD[idx].amount = e.target.value;
                              setFormData({ ...formData, disciplines: newD });
                            }}
                          />
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="danger"
                        size="icon"
                        className="mt-6"
                        onClick={() => {
                          const newD = (formData.disciplines || []).filter((_, i) => i !== idx);
                          setFormData({ ...formData, disciplines: newD });
                        }}
                      >
                        <BiSolidTrash />
                      </Button>
                    </div>
                  );
                })}
              </div>
              <Button
                type="button"
                className="mt-4"
                disabled={(formData.disciplines || []).length >= DISCIPLINES.length}
                onClick={() =>
                  setFormData({
                    ...formData,
                    disciplines: [...(formData.disciplines || []), { type: null, amount: "" }],
                  })
                }
                icon={<FaPlus />}
              >
                إضافة تخصص
              </Button>
            </div>
          )}

          <OrganizationalTreeModal
            isOpen={isUnitModalOpen}
            onClose={() => setIsUnitModalOpen(false)}
            onSelect={(unitArr) => {
              setFormData({ ...formData, unit: unitArr[0] });
            }}
            multiple={false}
          />
        </div>
      )}
    </Card>
  );
}

function AttachmentSection({ boq, config, formData, setFormData }) {
  const allowedAttachmentTypes = config.attachmentTypes || [];
  const requiredAttachmentTypes = new Set(config.requiredAttachmentTypes || []);
  const attachments = formData.attachments || {};

  return (
    <Card className="rounded-2xl p-6 shadow-sm mb-6">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900">
        <FaPaperclip /> المرفقات الأساسية
      </h2>

      {allowedAttachmentTypes.length === 0 ? (
        <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
          لا يوجد مرفقات مطلوبة في هذه المرحلة
        </p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {ATTACHMENTS_META.filter((meta) => allowedAttachmentTypes.includes(meta.label)).map((meta) => {
            const existingFile = boq?.attachments?.[meta.key] || boq?.[meta.key];
            return (
              <div key={meta.key} className="space-y-2 border border-slate-200 rounded-xl p-4 bg-white">
                <label className="block text-sm font-bold text-slate-700">
                  {meta.label}
                  {requiredAttachmentTypes.has(meta.label) && <span className="text-red-500"> *</span>}
                </label>
                {existingFile && (
                  <DocumentCard
                    title={meta.label}
                    file={existingFile}
                    icon={meta.icon}
                    onDownload={() => window.open(getFileUrl(existingFile), "_blank")}
                  />
                )}
                <FileInput
                  label={existingFile ? "تحديث الملف" : "إرفاق الملف"}
                  onChange={(files) => {
                    setFormData({
                      ...formData,
                      attachments: {
                        ...attachments,
                        [meta.key]: files?.[0] || null,
                      },
                    });
                  }}
                />
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

const ACTION_LABELS = {
  APPROVE: "اعتماد والانتقال للمرحلة التالية",
  SUBMIT: "إرسال",
  DISTRIBUTE: "توزيع على الأفرع",
  ASSIGN: "تعيين المراجع",
  ASSIGN_REVIEWERS: "تعيين المراجعين",
  COMPLETE: "إتمام المراجعة والانتقال",
  SUBMIT_REVIEW: "رفع المراجعة",
  APPROVE_REVIEWS: "اعتماد المراجعات",
  COMPLETE_COLLECTION: "إتمام التجميع",
  SEND: "إرسال لفرع التموين",
  RETURN: "إعادة للاستيفاء",
  APPROVE_SUPPLY: "اعتماد التموين",
  SEND_TO_CONSULTANT: "إرسال للاستشاري",
  RECORD_CONSULTANT_REVIEW: "تسجيل مراجعة الاستشاري",
  APPROVE_AFTER_CONSULTANT: "اعتماد بعد مراجعة الاستشاري",
  GENERATE_CARD: "طباعة الكارت",
  ATTACH_CARD: "رفع الكارت الموقع",
  ASSIGN_BOOKLETS_PREPARER: "تعيين المكلف بالكراسات",
  UPLOAD_BOOKLETS: "رفع الكراسات",
  COMPLETE_BOOKLETS: "إتمام الكراسات",
  SEND_TO_SUPPLY: "إرسال لفرع التموين",
  REQUEST_MODIFICATIONS: "طلب تعديلات",
};

const RETURN_ACTIONS = new Set(["RETURN", "RETURN_TO_BATTALION", "RESTUDY", "REQUEST_RESTUDY", "REQUEST_RESTUDY_FOR_SPECIALTIES", "REQUEST_RESTUDY_COMPREHENSIVE"]);

function ActionsSection({ stageKey, config, currentBoq, onApprove, onReturn, loading }) {
  const transitions = workflowTransitions[stageKey] || {};
  const configuredActions = config?.allowedActions || [];
  const transitionActions = Object.keys(transitions);
  const configuredTransitionActions = configuredActions.filter((action) =>
    Object.prototype.hasOwnProperty.call(transitions, action)
  );
  const actionKeys = configuredActions.length && configuredTransitionActions.length
    ? configuredTransitionActions
    : transitionActions;
  const hasTransitions = actionKeys.length > 0;
  const branchAssignmentProcedures = getBranchAssignmentProcedures(stageKey, currentBoq);
  const reviewerReviewProcedures = getReviewerReviewProcedures(stageKey, currentBoq);
  const hasBranchAssignmentProcedures = branchAssignmentProcedures.length > 0;
  const hasReviewerReviewProcedures = reviewerReviewProcedures.length > 0;

  return (
    <Card className="rounded-2xl p-6 shadow-sm">
      <h2 className="mb-4 flex items-center gap-2 text-xl font-black text-slate-900">
        <FcTemplate /> الإجراءات المتاحة
      </h2>

      <div className="space-y-3">
        {stageKey === "BRANCH_HEAD_ASSIGNMENT" && (
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div className="mb-3">
              <h3 className="text-base font-black text-amber-950">إجراءات تعيين مراجعي الفروع</h3>
              <p className="mt-1 text-sm leading-6 text-amber-900">
                افتح صفحة كل فرع لتحديد الموظف المسؤول عن مراجعة التخصصات المرسلة إليه.
              </p>
            </div>

            {hasBranchAssignmentProcedures ? (
              <div className="grid gap-3 md:grid-cols-2">
                {branchAssignmentProcedures.map((procedure) => (
                  <Link
                    key={procedure.routeKey}
                    to={procedure.path}
                    className="rounded-2xl border border-amber-300 bg-white p-4 text-amber-950 shadow-sm transition hover:border-[#C8A84B] hover:bg-amber-100"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-black">فتح صفحة {procedure.branchName}</span>
                      <FaExternalLinkAlt className="shrink-0 text-[#1B3A6B]" />
                    </div>
                    <p className="mt-2 text-xs font-bold text-amber-800">
                      {procedure.specializations.length} تخصص: {procedure.specializations.join("، ")}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-white/80 p-4 text-sm font-bold text-amber-900">
                لا توجد فروع بانتظار تعيين مراجع حالياً.
              </p>
            )}
          </div>
        )}

        {stageKey === "REVIEWER_REVIEW" && (
          <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
            <div className="mb-3">
              <h3 className="text-base font-black text-blue-950">إجراءات مراجعة الموظفين</h3>
              <p className="mt-1 text-sm leading-6 text-blue-900">
                افتح صفحة كل موظف لمراجعة التخصصات المسندة إليه وتسجيل القيم والأسعار والمرفقات الخاصة بها.
              </p>
            </div>

            {hasReviewerReviewProcedures ? (
              <div className="grid gap-3 md:grid-cols-2">
                {reviewerReviewProcedures.map((procedure) => (
                  <Link
                    key={procedure.routeKey}
                    to={procedure.path}
                    className="rounded-2xl border border-blue-300 bg-white p-4 text-blue-950 shadow-sm transition hover:border-[#C8A84B] hover:bg-blue-100"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-black">صفحة {procedure.employeeName}</span>
                      <FaExternalLinkAlt className="shrink-0 text-[#1B3A6B]" />
                    </div>
                    <p className="mt-2 text-xs font-bold text-blue-800">الفرع: {procedure.branchName}</p>
                    <p className="mt-1 text-xs font-bold text-blue-800">
                      {procedure.specializations.length} تخصص: {procedure.specializations.join("، ")}
                    </p>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="rounded-xl bg-white/80 p-4 text-sm font-bold text-blue-900">
                لا توجد مراجعات مسندة لموظفين حالياً.
              </p>
            )}
          </div>
        )}

        {actionKeys.map((action) => {
          const isReturn = RETURN_ACTIONS.has(action) || action.startsWith("RETURN") || action.startsWith("RESTUDY") || action.startsWith("REQUEST");
          let label = ACTION_LABELS[action] || action.replace(/_/g, " ");

          if (stageKey === "BOOKLETS_PREPARATION" && action === "COMPLETE") {
            label = "إرسال لرئيس القسم";
          }
          if (stageKey === "BOQ_HEAD_SUPPLY" && action === "SEND") {
            label = "إرسال لفرع التموين";
          }
          if (stageKey === "SUPPLY_APPROVAL" && action === "RETURN") {
            label = "استيفاء (إعادة للمقايسات لتعديل الكارت)";
          }
          if (stageKey === "SUPPLY_APPROVAL" && action === "APPROVE") {
            label = "اعتماد وتسليم لورك فلو مكاتب الإدارة";
          }

          if (isReturn) {
            return (
              <Button
                key={action}
                onClick={() => onReturn(action)}
                disabled={loading}
                variant="secondary"
                icon={<FaTimesCircle />}
                className="w-full"
              >
                {label}
              </Button>
            );
          }

          return (
            <Button
              key={action}
              onClick={() => onApprove(action)}
              disabled={loading}
              variant="primary"
              icon={<FaCheck />}
              className="w-full"
            >
              {label}
            </Button>
          );
        })}

        {!hasTransitions && stageKey !== "BRANCH_HEAD_ASSIGNMENT" && stageKey !== "REVIEWER_REVIEW" && !hasBranchAssignmentProcedures && !hasReviewerReviewProcedures && (
          <p className="rounded-lg bg-gray-50 p-4 text-sm text-gray-600">
            لا توجد إجراءات متاحة في هذه المرحلة
          </p>
        )}
      </div>
    </Card>
  );
}

export default function BOQWorkflowStagePage() {
  const { stageKey, id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [formData, setFormData] = useState({});

  // Get stage info
  const stage = useMemo(
    () => boqWorkflowStages.find((s) => s.key === stageKey),
    [stageKey]
  );
  const stageConfig = getStageFormConfig(stageKey);

  // Fetch BOQ data (list) — only used when no specific id is provided
  const { data: boqsData, isLoading: boqsLoading } = useQuery({
    queryKey: ["boqs-list"],
    queryFn: () =>
      getBillOfQuantities({ page: 1, limit: 100, sortBy: "updatedAt" }),
    enabled: !id,
  });

  // Fetch single BOQ by id — uses the correct single-record endpoint
  const { data: boqData, isLoading: boqLoading } = useQuery({
    queryKey: ["billOfQuantitie", id],
    queryFn: () => getBillOfQuantitie(id),
    enabled: !!id,
  });

  // Get current BOQ
  const currentBoq = useMemo(() => {
    if (id) {
      // getBillOfQuantitie returns { data: { ...boqObject } } — single record, not an array
      return boqData?.data || null;
    }
    if (boqsData?.data) {
      return boqsData.data[0] || null;
    }
    return null;
  }, [id, boqData, boqsData]);

  // Initialize form data from BOQ
  useEffect(() => {
    if (currentBoq) {
      const editableFields = getEditableFields(stageKey);
      const initialData = {};
      editableFields.forEach((field) => {
        if (field === "projectId") {
          initialData.projectId = currentBoq.project ? { value: currentBoq.project._id, label: currentBoq.project.name } : null;
        } else if (field === "companyId") {
          initialData.companyId = currentBoq.company ? { value: currentBoq.company._id, label: currentBoq.company.companyName || currentBoq.company.name } : null;
        } else if (field === "duration") {
          initialData.duration = currentBoq.projectDuration || currentBoq.duration || "";
        } else if (field === "unit") {
          initialData.unit = currentBoq.organizationalUnit?.[0] || currentBoq.organizationalUnit || null;
        } else if (field === "disciplines") {
          initialData.disciplines = Array.isArray(currentBoq.disciplines)
            ? currentBoq.disciplines.map((d) => ({
                type: DISCIPLINES.find((opt) => opt.value === d.type) || { value: d.type, label: d.type },
                amount: d.amount,
              }))
            : [];
        } else if (field === "consultantScan") {
          initialData.consultantScan = currentBoq.attachments?.consultantReviewScan || "";
        } else if (field === "approvalLetter") {
          initialData.approvalLetter = currentBoq.attachments?.priceApprovalLetter || "";
        } else if (field === "restudyLetter") {
          initialData.restudyLetter = currentBoq.attachments?.restudyLetter || "";
        } else if (["cardGeneratedFile", "cardScan", "contractCopy", "variationMemo", "finalContractSignature"].includes(field)) {
          initialData[field] = currentBoq.attachments?.[field] || "";
        } else if (field === "bookletsUpload") {
          initialData.bookletsUpload = currentBoq.attachments?.booklets || "";
        } else if (field === "availableForCommitment") {
          initialData.availableForCommitment = currentBoq.availableForCommitment ?? currentBoq.availableCommitmentValue ?? "";
        } else if (field === "newSteelPrice") {
          initialData.newSteelPrice = getConsultantReview(currentBoq).newSteelPrice || currentBoq.newSteelPrice || "";
        } else if (field === "newCementPrice") {
          initialData.newCementPrice = getConsultantReview(currentBoq).newCementPrice || currentBoq.newCementPrice || "";
        } else if (field === "securityApprovalCode" || field === "disciplineValues") {
          // Skip these as they are combined or handled via other structures
        } else if (["specialtyReviewers", "specialtyBranches", "departmentOfficer", "specialtyReviewerAssignments", "bookletsPreparer", "bookletsOfficer", "publishingEmployee", "budgetEmployee", "contractsEmployee"].includes(field)) {
          // User-select fields: value is stored as { value: _id, label: name }
          const stored = currentBoq[field];
          if (stored && typeof stored === "object" && stored._id) {
            initialData[field] = { value: stored._id, label: stored.fullNameArabic || stored.username || stored._id };
          } else if (stored && typeof stored === "string") {
            initialData[field] = { value: stored, label: stored };
          } else {
            initialData[field] = null;
          }
        } else {
          initialData[field] = currentBoq[field] ?? "";
        }
      });
      if (stageKey === "BOQ_DEPT_DISTRIBUTION") {
        Object.assign(initialData, hydrateDistributionFormState(currentBoq, getDistributionRows(currentBoq), initialData));
      }
      initialData.perDisciplineRestudyValues = currentBoq.workflow?.battalionRestudyValues || {};
      initialData.attachments = {};
      initialData.subStatus = currentBoq.workflow?.currentSubStatus || "";
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFormData(initialData);
    }
  }, [currentBoq, currentBoq?._id, stageKey]);

  // Update mutation
  const updateMutation = useMutation({
    mutationFn: (data) => {
      const submissionData = { ...formData, ...data };
      if (stageKey === "BOQ_DEPT_DISTRIBUTION") {
        return Promise.resolve({ success: true, data: currentBoq });
      }
      const apiFormData = new FormData();

      // Transform complex specific fields back
      if (submissionData.projectId?.value) {
        apiFormData.append("project", submissionData.projectId.value);
      }
      if (submissionData.companyId?.value) {
        apiFormData.append("company", submissionData.companyId.value);
      }
      if (submissionData.duration !== undefined && submissionData.duration !== "") {
        apiFormData.append("projectDuration", submissionData.duration);
      }
      if (submissionData.unit?._id) {
        apiFormData.append("organizationalUnit", submissionData.unit._id);
      }
      if (Array.isArray(submissionData.disciplines)) {
        const discToSave = submissionData.disciplines
          .filter((d) => d.type && d.amount)
          .map((d) => ({ type: d.type.value, amount: Number(d.amount) }));
        if (discToSave.length > 0) {
          apiFormData.append("disciplines", JSON.stringify(discToSave));
        }
      }

      // Append generic text fields and simple files
      const userSelectFields = ["specialtyReviewers", "specialtyBranches", "departmentOfficer", "specialtyReviewerAssignments", "bookletsPreparer", "bookletsOfficer", "publishingEmployee", "budgetEmployee", "contractsEmployee"];
      const skippedKeys = ["projectId", "companyId", "duration", "unit", "disciplines", "attachments", "disciplineValues", "securityApprovalCode", "status", "_id", "workflow", "lifecycle", "changeLogs", "bookletsUpload", "consultantScan", "approvalLetter", "restudyLetter", "cardGeneratedFile", "cardScan", "contractCopy", "variationMemo", "perDisciplineRestudyValues", ...userSelectFields];

      // Append user-select fields as ID strings
      userSelectFields.forEach((key) => {
        const val = submissionData[key];
        if (val?.value) {
          apiFormData.append(key, val.value);
        }
      });

      // Stage-specific upload aliases are mapped to backend attachment keys.
      if (submissionData.consultantScan instanceof File) {
        apiFormData.append("consultantReviewScan", submissionData.consultantScan);
      }
      if (submissionData.approvalLetter instanceof File) {
        apiFormData.append("priceApprovalLetter", submissionData.approvalLetter);
      }
      if (submissionData.restudyLetter instanceof File) {
        apiFormData.append("restudyLetter", submissionData.restudyLetter);
      }

      // Stage-specific upload aliases are mapped to backend attachment keys.
      if (submissionData.cardGeneratedFile instanceof File) {
        apiFormData.append("cardGeneratedFile", submissionData.cardGeneratedFile);
      }
      if (submissionData.cardScan instanceof File) {
        apiFormData.append("cardScan", submissionData.cardScan);
      }
      if (submissionData.contractCopy instanceof File) {
        apiFormData.append("contractCopy", submissionData.contractCopy);
      }
      if (submissionData.variationMemo instanceof File) {
        apiFormData.append("variationMemo", submissionData.variationMemo);
      }

      // Booklets upload is stored as a stage-specific field but backend expects the attachment key 'booklets'
      if (submissionData.bookletsUpload instanceof File) {
        apiFormData.append("booklets", submissionData.bookletsUpload);
      }

      Object.keys(submissionData).forEach((key) => {
        if (!skippedKeys.includes(key)) {
          if (submissionData[key] !== undefined && submissionData[key] !== null && submissionData[key] !== "") {
            apiFormData.append(key, submissionData[key]);
          }
        }
      });

      // Append standard attachments
      if (submissionData.attachments) {
        Object.keys(submissionData.attachments).forEach((attachKey) => {
          if (submissionData.attachments[attachKey] instanceof File) {
            apiFormData.append(attachKey, submissionData.attachments[attachKey]);
          }
        });
      }

      return updateBillOfQuantitie({
        id: currentBoq._id,
        data: apiFormData,
      });
    },
    onSuccess: () => {
      toast.success("تم حفظ البيانات بنجاح");
      queryClient.invalidateQueries({ queryKey: ["boqs-list"] });
      queryClient.invalidateQueries({ queryKey: ["billOfQuantitie", currentBoq._id] });
    },
    onError: (error) => {
      toast.error(error.message || "حدث خطأ أثناء الحفظ");
    },
  });

  const buildTransitionPayload = useCallback((action, nextStage) => {
    const payload = {
      action,
      nextStage,
      note: formData.notes || formData.restudyValues || "",
    };

    if (stageKey === "BOQ_DEPT_DISTRIBUTION" && action === "DISTRIBUTE") {
      const distributionPayload = buildDistributionPayload(formData);
      Object.assign(payload, distributionPayload, {
        note: formData.notes || distributionPayload.note || "",
        departmentOfficer: formData.departmentOfficer?.value || formData.departmentOfficer || null,
      });
    }

    if (formData.subStatus) {
      payload.subStatus = formData.subStatus;
    }

    if (stageKey === "BOQ_OFFICER_COLLECTION") {
      if (formData.assignedTo?.value) payload.assignedTo = formData.assignedTo.value;
      if (action === "RESTUDY") {
        payload.restudySpecializations = Array.isArray(formData.restudySpecialties) ? formData.restudySpecialties : [];
      }
    }

    if (stageKey === "REGISTRATION_CONSULTANT") {
      const originalTotal = getOriginalTotal(currentBoq);
      const consultantValue = getConsultantReviewValue(currentBoq, formData);
      payload.consultantValue = consultantValue;
      payload.newSteelPrice = formData.newSteelPrice;
      payload.newCementPrice = formData.newCementPrice;
      payload.consultantOverrunPercent = getOverrunPercent(originalTotal, consultantValue);
      payload.consultantScan = typeof formData.consultantScan === "string" ? formData.consultantScan : currentBoq?.attachments?.consultantReviewScan;
    }

    if (stageKey === "BATTALION_APPROVAL") {
      payload.perDisciplineValues = formData.perDisciplineRestudyValues || {};
      payload.approvalLetter = typeof formData.approvalLetter === "string" ? formData.approvalLetter : currentBoq?.attachments?.priceApprovalLetter;
      payload.restudyLetter = typeof formData.restudyLetter === "string" ? formData.restudyLetter : currentBoq?.attachments?.restudyLetter;
      payload.restudyValues = formData.restudyValues || "";
    }

    return payload;
  }, [currentBoq, formData, stageKey]);

  // Transition mutation
  const transitionMutation = useMutation({
    mutationFn: ({ action, nextStage }) =>
      transitionBoqWorkflow(currentBoq._id, buildTransitionPayload(action, nextStage)),
    onSuccess: () => {
      toast.success("تم انتقال المقايسة إلى المرحلة التالية");
      queryClient.invalidateQueries({ queryKey: ["boqs-list"] });
      navigate("/boq-workflow");
    },
    onError: (error) => {
      toast.error(error.message || "حدث خطأ أثناء نقل المقايسة");
    },
  });

  const handleApprove = useCallback(
    async (action) => {
      const missingAttachments = getMissingRequiredAttachments(currentBoq, formData, stageConfig);
      if (missingAttachments.length) {
        toast.error(`يجب إرفاق: ${missingAttachments.join("، ")}`);
        return;
      }
      if (stageKey === "BOQ_DEPT_DISTRIBUTION" && action === "DISTRIBUTE") {
        const validationError = validateDistributionForm(formData, getDistributionRows(currentBoq));
        if (validationError) {
          toast.error(validationError);
          return;
        }
      }

      // First save data
      await updateMutation.mutateAsync({});

      // Then transition
      const transitions = workflowTransitions[stageKey] || {};
      const nextStage = transitions[action];

      transitionMutation.mutate({
        action,
        nextStage,
      });
    },
    [currentBoq, formData, stageConfig, stageKey, updateMutation, transitionMutation]
  );

  const handleReturn = useCallback(
    async (action) => {
      const missingAttachments = getMissingRequiredAttachments(currentBoq, formData, stageConfig);
      if (missingAttachments.length && action !== "RETURN") {
        toast.error(`يجب إرفاق: ${missingAttachments.join("، ")}`);
        return;
      }

      await updateMutation.mutateAsync({});

      const transitions = workflowTransitions[stageKey] || {};
      const nextStage = transitions[action];

      transitionMutation.mutate({
        action,
        nextStage,
      });
    },
    [currentBoq, formData, stageConfig, stageKey, updateMutation, transitionMutation]
  );

  const handleSave = useCallback(() => {
    updateMutation.mutate({});
  }, [updateMutation]);

  if (boqsLoading || boqLoading) return <LoadingSpinner />;
  if (!stage) return <div>المرحلة غير موجودة</div>;
  if (stage.isWorkPage === false) {
    return (
      <main dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6">
        <div className="mx-auto max-w-3xl">
          <Card className="rounded-2xl p-8 text-center shadow-sm">
            <h1 className="text-2xl font-black text-slate-900">{stage.owner}</h1>
            <p className="mt-3 text-sm leading-7 text-slate-600">
              هذه حالة تسليم داخلية وليست صفحة عمل داخل فرع المقايسات. تابع المقايسة من workflows مكاتب الإدارة.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link to="/task-workflow">
                <Button variant="primary">فتح workflows المكاتب</Button>
              </Link>
              <Link to="/boq-workflow">
                <Button variant="secondary">العودة لفرع المقايسات</Button>
              </Link>
            </div>
          </Card>
        </div>
      </main>
    );
  }
  if (!currentBoq) return <div>لم يتم العثور على مقايسة</div>;

  const isLoading = updateMutation.isPending || transitionMutation.isPending;

  return (
    <main dir="rtl" className="min-h-screen bg-slate-50 p-4 md:p-6">
      <Toaster position="top-left" />

      <div className="mx-auto max-w-4xl space-y-6">
        {/* Back button */}
        <button
          onClick={() => navigate("/boq-workflow")}
          className="mb-6 flex items-center gap-2 rounded-lg bg-slate-700 px-4 py-2 text-white hover:bg-slate-800"
        >
          <FaArrowLeft /> العودة لصفحة BOQ
        </button>

        {/* Stage Info */}
        <StageInfo stage={stage} config={stageConfig} />

        {/* BOQ Header */}
        <BOQDetailsCard boq={currentBoq} />

        <SubStatusSection stageKey={stageKey} stageConfig={stageConfig} formData={formData} setFormData={setFormData} />

        {stageKey === "BRANCH_HEAD_APPROVAL" && (
          <BranchHeadApprovalContext boq={currentBoq} />
        )}

        {stageKey === "BOQ_OFFICER_COLLECTION" && (
          <BoqOfficerCollectionContext
            boq={currentBoq}
            formData={formData}
            setFormData={setFormData}
            usersOptions={(search) => getUsersOptions({ search, isDeleted: false })}
          />
        )}

        {stageKey === "REGISTRATION_CONSULTANT" && (
          <ConsultantStageContext boq={currentBoq} formData={formData} />
        )}

        {stageKey === "BATTALION_APPROVAL" && (
          <BattalionApprovalStageContext boq={currentBoq} formData={formData} setFormData={setFormData} />
        )}

        {stageKey === "REGISTRATION_CARD" && (
          <CardGenerationSection boq={currentBoq} formData={formData} setFormData={setFormData} />
        )}

        {stageKey === "BOOKLETS_PREPARATION" && (
          <BookletsPreparationContext />
        )}

        {stageKey === "BOQ_HEAD_SUPPLY" && (
          <BoqHeadSupplyContext boq={currentBoq} formData={formData} />
        )}

        {/* Editable Fields */}
        <EditableFieldsSection
          stageKey={stageKey}
          formData={formData}
          setFormData={setFormData}
          currentBoq={currentBoq}
        />

        {/* Attachments */}
        {stageConfig.attachmentTypes && stageConfig.attachmentTypes.length > 0 && (
          <AttachmentSection
            boq={currentBoq}
            config={stageConfig}
            formData={formData}
            setFormData={setFormData}
          />
        )}

        {/* Save Button */}
        <div className="flex gap-2">
          <Button
            onClick={handleSave}
            disabled={isLoading}
            icon={<FaSave />}
            variant="secondary"
            className="flex-1"
          >
            حفظ البيانات
          </Button>
        </div>

        {/* Actions */}
        <ActionsSection
          stageKey={stageKey}
          config={stageConfig}
          currentBoq={currentBoq}
          onApprove={handleApprove}
          onReturn={handleReturn}
          loading={isLoading}
        />

        {/* Warning if blocking requirement exists */}
        {stageConfig.blockingRequirement && (
          <Card className="rounded-2xl border-l-4 border-red-500 bg-red-50 p-6">
            <div className="flex gap-3">
              <FaExclamationTriangle className="mt-1 text-red-600" />
              <div>
                <h4 className="font-black text-red-900">تنبيه مهم</h4>
                <p className="mt-1 text-sm text-red-800">
                  لا يمكن الانتقال للمرحلة التالية قبل استيفاء جميع المتطلبات
                </p>
              </div>
            </div>
          </Card>
        )}
      </div>
    </main>
  );
}
