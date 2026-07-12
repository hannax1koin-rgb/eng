import React, { useEffect, useState } from "react";
import { NavLink, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { translateError } from "../../../utils/errorTranslator";
import { FaArrowRight, FaExternalLinkAlt, FaPaperPlane, FaUpload, FaMoneyBillWave, FaBalanceScale, FaChartLine } from "react-icons/fa";
import { MdRule } from "react-icons/md";
import BillOfQuantitieForm from "../BillOfQuantitie/BillOfQuantitieForm";
import { getBillOfQuantitie, submitBoqSpecializationReview, transitionBoqWorkflow } from "../../../api/billOfQuantitieAPI";
import { boqWorkflowStages, getPreviousWorkflowStage, getStageKey, getStageWorkConfig, workflowTransitions } from "../../../constants/boqWorkflow";
import BoqDistributionStageFields from "./BoqDistributionStageFields";
import {
  buildDistributionPayload,
  distributionDisciplineOptions,
  getDistributionRows,
  hydrateDistributionFormState,
  validateDistributionForm,
} from "./boqDistributionUtils";
import { getUsers } from "../../../api/userAPI";

const fieldLabels = {
  project: "المشروع",
  company: "الشركة",
  securityCode: "كود الموافقة الأمنية",
  classification: "التصنيف",
  specializations: "التخصصات",
  attachments: "المرفقات الأساسية",
  notes: "ملاحظات",
  letterScan: "تسجيل خطاب المقايسة (Scan)",
  distribution: "توزيع التخصصات",
  assignments: "التعيينات",
  reviewer: "المسؤول المكلف",
  assignmentNotes: "ملاحظات التعيين",
  reviewedValue: "قيمة الأعمال بعد المراجعة",
  reviewedWorkValue: "قيمة الأعمال بعد المراجعة (إدخال يدوي)",
  reviewAttachments: "مرفقات المراجعة الجديدة",
  approve: "قرار الاعتماد",
  restudy: "إعادة دراسة",
  justification: "مبرر / ملاحظات الإجراء",
  collection: "تجميع المراجعات",
  selectiveRestudy: "التخصصات المطلوب إعادة دراستها",
  consultantValue: "قيمة مراجعة استشاري الهيئة",
  consultantScan: "مراجعة الاستشاري (Scan)",
  newSteelPrice: "سعر الحديد الجديد",
  newCementPrice: "سعر الاسمنت الجديد",
  approvalLetter: "جواب لا مانع / إعادة دراسة (Scan)",
  restudyValues: "القيم الجديدة عند إعادة الدراسة",
  perDisciplineValues: "قيمة مراجعة الاستشاري لكل تخصص",
  cardPdf: "طباعة الكارت (Generate)",
  signedCard: "الكارت (Scan)",
  bookletsOfficer: "المسؤول عن الكراسات",
  bookletsUpload: "رفع الكراسات",
  availableForCommitment: "القيمة المتاحة للارتباط",
  sendToSupply: "إرسال لفرع التموين",
  returnNote: "ملاحظات الاستيفاء / تعديل الكارت",
  publishingOfficer: "موظف النشر المكلف",
  publishingStatus: "تمام النشر الفرعي",
  budgetOfficer: "موظف الميزانية المكلف",
  estimatedCost: "التكلفة التقديرية",
  totalContracts: "إجمالي التعاقدات / أوامر التوريد",
  deductedMaterials: "قيمة الخامات / أوامر التوريد المخصومة",
  linkedAmount: "المبلغ المتاح للتعاقد / الربط",
  contractsOfficer: "موظف العقود المكلف",
  projectData: "بيانات المشروع",
  companyNomination: "ترشيح الشركات",
  workItems: "بنود الأعمال",
  technicalFinancialOffer: "العرض الفني والمالي",
  signatures: "التوقيعات / الختم / الهيئة",
  redistribute: "إعادة توزيع",
  finalInsurance: "التأمين النهائي",
  signedBoq: "توقيع المقايسة",
  timelineReport: "التقرير الزمني الكامل",
};

function RequirementsCard({ config }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white/95 p-5 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
      <div className="border-b border-slate-100 pb-4 mb-4">
        <h2 className="text-lg font-black text-[#1B3A6B]">متطلبات هذه المرحلة</h2>
      </div>
      <ul className="list-disc space-y-2 pr-5 text-sm leading-7 text-slate-700">
        {config.additions.map((item) => <li key={item}>{item}</li>)}
      </ul>
      {Boolean(config.subStatuses?.length) && (
        <p className="mt-4 rounded-xl bg-slate-50 px-4 py-3 text-sm font-bold text-slate-800">التمام الفرعي: {config.subStatuses.join(" / ")}</p>
      )}
    </section>
  );
}

function StageField({ field, value, onChange }) {
  const label = fieldLabels[field] || field;
  const isUpload = field.includes("attachments") || field.includes("Upload") || field.includes("Scan") || field.includes("Pdf") || field.includes("Card") || field.includes("booklets") || field === "letterScan" || field === "approvalLetter" || field === "consultantScan" || field === "signedCard" || field === "technicalFinancialOffer" || field === "signatures" || field === "signedBoq";
  const isNotes = field.includes("notes") || field.includes("justification") || field.includes("Note") || field === "projectData" || field === "companyNomination" || field === "workItems" || field === "restudyValues" || field === "timelineReport";
  const isNumber = ["reviewedValue", "reviewedWorkValue", "consultantValue", "newSteelPrice", "newCementPrice", "availableForCommitment", "estimatedCost", "totalContracts", "deductedMaterials", "linkedAmount", "finalInsurance"].includes(field);
  const isDate = ["receiptDate", "registrationDate"].includes(field);

  if (isUpload) {
    return (
      <label className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center">
        <FaUpload className="mx-auto text-2xl text-[#C8A84B]" />
        <span className="mt-2 block text-sm font-black text-slate-700">{label}</span>
        <input type="file" className="mt-4 w-full text-xs" onChange={(event) => onChange(field, event.target.files?.[0]?.name || "")} />
        {value && <p className="mt-2 rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600">{value}</p>}
      </label>
    );
  }

  if (isNotes) {
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-slate-700">{label}</span>
        <textarea value={value || ""} onChange={(event) => onChange(field, event.target.value)} rows="4" className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]" />
      </label>
    );
  }

  if (isDate) {
    return (
      <label className="block">
        <span className="mb-1 block text-sm font-bold text-slate-700">{label}</span>
        <input type="date" value={value || ""} onChange={(event) => onChange(field, event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]" />
      </label>
    );
  }

  return (
    <label className="block">
      <span className="mb-1 block text-sm font-bold text-slate-700">{label}</span>
      <input type={isNumber ? "number" : "text"} value={value || ""} onChange={(event) => onChange(field, event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]" />
    </label>
  );
}


const actionLabels = {
  BOQ_DEPT_DISTRIBUTION: {
    DISTRIBUTE: "إرسال لأفرع الإدارة التخصصية للمراجعة",
    RETURN: "إعادة للواء",
  },
  BRANCH_HEAD_APPROVAL: {
    APPROVE: "إرسال لقسم المقايسات",
    RESTUDY: "إعادة دراسة",
  },
  BOQ_OFFICER_COLLECTION: {
    APPROVE: "إرسال للمرحلة التالية",
    RESTUDY: "إعادة دراسة انتقائية",
  },
};

function BoqInfoValue({ label, value, hint }) {
  const displayValue = safeRenderValue(value);
  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-xs font-bold text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-black text-[#1B3A6B]">{displayValue || "—"}</p>
      {hint && <p className="mt-1 text-xs leading-6 text-slate-500">{hint}</p>}
    </div>
  );
}


function safeRenderValue(value) {
  if (value === null || value === undefined) return "";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(safeRenderValue).filter(Boolean).join("، ");
  if (typeof value === "object") {
    return value.originalname || value.filename || value.name || value.url || value.path || value.label || JSON.stringify(value);
  }
  return String(value);
}

const toNumber = (value) => Number(value || 0);
const formatNumber = (value, options = {}) => new Intl.NumberFormat("ar-EG", {
  minimumFractionDigits: options.minimumFractionDigits ?? 2,
  maximumFractionDigits: options.maximumFractionDigits ?? 2,
}).format(toNumber(value));

function getBoqOriginalValue(boq) {
  return toNumber(boq?.value || boq?.estimatedValue || boq?.totalValue || boq?.contractValue || boq?.managementValue || (boq?.disciplines || []).reduce((sum, item) => sum + toNumber(item?.amount), 0));
}

function getReviewValue(review) {
  return toNumber(review?.reviewedValue || review?.reviewedWorkValue || review?.businessValueAfterReview || review?.valueAfterReview);
}

function getReviewAssignment(review, boq) {
  const assignments = boq?.workflow?.assignments || [];
  return assignments.find((assignment) =>
    assignment.specialization === review?.specialization &&
    (assignment.branchKey || assignment.branchName || assignment.assignedToName)
  );
}

function getReviewBranchKey(review, boq) {
  const assignment = getReviewAssignment(review, boq);
  return review?.branchKey || review?.branch || review?.branchName || review?.assignment?.branchKey || (assignment ? getBranchRouteKey(assignment) : "");
}

function getReviewBranchName(review, boq) {
  const assignment = getReviewAssignment(review, boq);
  return review?.branchName || review?.branch || review?.assignment?.branchName || (assignment ? getBranchName(assignment) : "");
}

function matchesReviewBranch(review, branchKey, boq) {
  if (!branchKey) return true;
  const reviewBranchKey = getReviewBranchKey(review, boq);
  const reviewBranchName = getReviewBranchName(review, boq);
  const candidates = [reviewBranchKey, encodeURIComponent(reviewBranchKey || ""), reviewBranchName, encodeURIComponent(reviewBranchName || "")];
  return candidates.includes(branchKey);
}

function getOldPricePerSquareMeter(boq) {
  const savedPrice = toNumber(boq?.originalPricePerMeter || boq?.pricePerMeter);
  if (savedPrice) return savedPrice;
  const originalValue = getBoqOriginalValue(boq);
  const area = toNumber(boq?.area);
  return area ? originalValue / area : 0;
}

function getReviewPricePerSquareMeter(review) {
  return toNumber(review?.newPricePerMeter || review?.pricePerMeter || review?.reviewedPricePerMeter || review?.newPricePerSquareMeter);
}

function getBranchPricePerSquareMeter(previousReviews, boq) {
  const editedPrice = [...previousReviews].reverse().map(getReviewPricePerSquareMeter).find(Boolean);
  return editedPrice || getOldPricePerSquareMeter(boq);
}

function getAttachmentLabel(attachment) {
  if (!attachment) return "ملف غير محدد";
  if (typeof attachment === "string") return attachment.split("/").pop();
  return attachment.name || attachment.filename || attachment.originalname || attachment.url || attachment.path || "ملف مراجعة";
}

function getReviewAttachments(review) {
  const attachments = review?.reviewAttachments || review?.attachments || [];
  if (Array.isArray(attachments)) return attachments;
  if (typeof attachments === "object") return Object.values(attachments).filter(Boolean);
  return attachments ? [attachments] : [];
}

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

function matchesBranchRoute(assignment, branchKey) {
  if (!branchKey) return true;
  return [getBranchRouteKey(assignment), encodeURIComponent(getBranchName(assignment)), getBranchName(assignment)].includes(branchKey);
}

function matchesEmployeeRoute(assignment, employeeKey) {
  if (!employeeKey) return true;
  return [getEmployeeRouteKey(assignment), encodeURIComponent(getEmployeeName(assignment)), getEmployeeName(assignment)].includes(employeeKey);
}

const BRANCH_REVIEWER_WORKFLOW_ROLES = ["BRANCH_REVIEWER", "GENERAL_REVIEWER"];

function BranchHeadAssignmentFields({ boq, formState, onChange, onSubmit, isPending, branchKey, basePath }) {
  const allBranchAssignments = getAssignmentsForStage(boq, "BRANCH_HEAD_ASSIGNMENT");
  const branchAssignments = allBranchAssignments.filter((assignment) => matchesBranchRoute(assignment, branchKey));
  const assignments = formState.assignments || branchAssignments;
  const branches = [...new Map(allBranchAssignments.map((assignment) => [getBranchRouteKey(assignment), getBranchName(assignment)])).entries()];

  // Fetch department employees (reviewers) for the dropdown
  const { data: employeesResponse } = useQuery({
    queryKey: ["branch-head-employees"],
    queryFn: () => getUsers({
      limit: 200,
      filters: JSON.stringify({
        workflowRoles: { mode: "in", value: BRANCH_REVIEWER_WORKFLOW_ROLES },
      }),
    }),
    enabled: Boolean(branchKey),
  });

  const employees = employeesResponse?.data || [];

  const updateReviewer = (specialization, value) => {
    onChange("assignments", branchAssignments.map((assignment) => {
      const current = assignments.find((item) => item.specialization === assignment.specialization) || assignment;
      return {
        ...assignment,
        branchReviewerName: assignment.specialization === specialization ? value : current.branchReviewerName || "",
      };
    }));
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-blue-50 p-4 text-sm leading-7 text-blue-950">
        <p className="font-black">الشاشة: عرض بيانات المقايسة + التخصصات المرسلة لهذا الفرع فقط.</p>
        <p>كل فرع له صفحة مستقلة ومسار متوازٍ مستقل، ويمكن لرئيس الفرع اختيار مسؤول مختلف لكل تخصص.</p>
      </div>

      {!branchKey && Boolean(branches.length) && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {branches.map(([routeKey, branchName]) => (
            <NavLink key={routeKey} to={`${basePath}/branch/${routeKey}`} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 font-black text-amber-950 transition hover:bg-amber-100">
              <FaExternalLinkAlt className="ml-2 inline" /> فتح صفحة {branchName}
            </NavLink>
          ))}
        </div>
      )}

      {branches.filter(([routeKey]) => !branchKey || routeKey === branchKey).map(([routeKey, branchName]) => (
        <section key={routeKey} className="overflow-hidden rounded-3xl border border-slate-200">
          <div className="bg-[#1B3A6B] px-5 py-3 text-white">
            <h3 className="font-black">صفحة فرع: {branchName}</h3>
            <p className="text-xs text-blue-100">التخصصات المرسلة لهذا الفرع فقط</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-3 text-right font-black">التخصص</th>
                  <th className="p-3 text-right font-black">القيمة الأصلية</th>
                  <th className="p-3 text-right font-black">اختيار المسؤول من موظفي القسم</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {branchAssignments.filter((assignment) => getBranchRouteKey(assignment) === routeKey).map((assignment) => {
                  const current = assignments.find((item) => item.specialization === assignment.specialization) || assignment;
                  const discipline = (boq?.disciplines || []).find((item) => item.type === assignment.specialization);
                  const isGeneral = assignment.specialization === "GENERAL";
                  return (
                    <tr key={assignment.specialization}>
                      <td className="p-3 font-black text-[#1B3A6B]">{assignment.specializationLabel || assignment.specialization}</td>
                      <td className="p-3 text-slate-700">{discipline?.amount ?? "—"}</td>
                      <td className="p-3">
                        <select
                          value={current.branchReviewerName || ""}
                          onChange={(event) => updateReviewer(assignment.specialization, event.target.value)}
                          className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B] font-black"
                        >
                          <option value="">-- اختر المسؤول --</option>
                          {employees.map((employee) => (
                            <option key={employee._id} value={employee.fullNameArabic}>
                              {employee.fullNameArabic}
                              {employee.workflowRoles?.includes("GENERAL_REVIEWER") && isGeneral ? " (اعتيادي)" : ""}
                              {employee.workflowRoles?.includes("BRANCH_REVIEWER") && !isGeneral ? ` (فرع)` : ""}
                            </option>
                          ))}
                        </select>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {branchKey && (
            <div className="border-t border-slate-200 bg-slate-50 p-4">
              <button
                type="button"
                disabled={isPending}
                onClick={() => onSubmit?.({ assignments: formState.assignments || assignments })}
                className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50"
              >
                <FaPaperPlane className="ml-2 inline" /> حفظ وإرسال تعيينات الموظفين
              </button>
            </div>
          )}
        </section>
      ))}
      {!branchAssignments.length && <p className="rounded-2xl bg-slate-50 p-5 text-center font-bold text-slate-500">لا توجد تخصصات بانتظار صفحة هذا الفرع.</p>}
    </div>
  );
}

function ReviewerReviewFields({ boq, formState, onChange, onSubmit, isPending, branchKey, employeeKey, basePath }) {
  const [validationErrors, setValidationErrors] = useState([]);
  
  const allReviewAssignments = getAssignmentsForStage(boq, "REVIEWER_REVIEW");
  const reviewAssignments = allReviewAssignments.filter((assignment) => matchesBranchRoute(assignment, branchKey) && matchesEmployeeRoute(assignment, employeeKey));
  const employeeRoutes = [...new Map(allReviewAssignments.map((assignment) => {
    const routeKey = `${getBranchRouteKey(assignment)}/employee/${getEmployeeRouteKey(assignment)}`;
    return [routeKey, { branchName: getBranchName(assignment), employeeName: getEmployeeName(assignment) }];
  })).entries()];
  const selectedSpecialization = formState.specialization || reviewAssignments[0]?.specialization || "";
  const selectedAssignment = reviewAssignments.find((assignment) => assignment.specialization === selectedSpecialization) || reviewAssignments[0];
  const discipline = (boq?.disciplines || []).find((item) => item.type === selectedAssignment?.specialization);

  useEffect(() => {
    if (!selectedAssignment) return;
    onChange("specialization", selectedAssignment.specialization);
    onChange("specializationLabel", selectedAssignment.specializationLabel || selectedAssignment.specialization);
    onChange("originalValue", discipline?.amount || 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedAssignment?.specialization, discipline?.amount]);

  // ==================== VALIDATION FUNCTION ====================
  const validateForm = () => {
    const errors = [];

    // Check if a specialization is selected
    if (!selectedAssignment) {
      errors.push("يجب اختيار تخصص للمراجعة");
      return errors;
    }

    // Check reviewed work value
    const reviewedValue = toNumber(formState.reviewedWorkValue);
    if (!reviewedValue || reviewedValue <= 0) {
      errors.push("قيمة الأعمال بعد المراجعة يجب أن تكون أكبر من صفر");
    }

    // Check original value
    const originalValue = toNumber(discipline?.amount);
    if (!originalValue || originalValue <= 0) {
      errors.push("القيمة الأصلية غير صحيحة");
    }

    // Validate price per meter if provided
    if (formState.squareMeterPrice) {
      const pricePerMeter = toNumber(formState.squareMeterPrice);
      if (isNaN(pricePerMeter) || pricePerMeter < 0) {
        errors.push("سعر المتر المسطح الجديد يجب أن يكون قيمة موجبة");
      }
    }

    // Validate steel price if provided
    if (formState.steelPrice) {
      const steelPrice = toNumber(formState.steelPrice);
      if (isNaN(steelPrice) || steelPrice < 0) {
        errors.push("سعر الحديد الجديد يجب أن يكون قيمة موجبة");
      }
    }

    // Validate cement price if provided
    if (formState.cementPrice) {
      const cementPrice = toNumber(formState.cementPrice);
      if (isNaN(cementPrice) || cementPrice < 0) {
        errors.push("سعر الاسمنت الجديد يجب أن يكون قيمة موجبة");
      }
    }

    // Validate execution percentage if provided
    if (formState.executionPercentage) {
      const executionRate = toNumber(formState.executionPercentage);
      if (isNaN(executionRate) || executionRate < 0 || executionRate > 100) {
        errors.push("نسبة التنفيذ الجديدة يجب أن تكون بين 0 و 100");
      }
    }

    // Require justification if cost increase > 20%
    const increasePercent = originalValue && reviewedValue 
      ? ((reviewedValue - originalValue) / originalValue) * 100 
      : 0;
    
    if (increasePercent > 20 && !formState.reviewNotes?.trim()) {
      errors.push("يجب إدخال مبرر عند تجاوز نسبة الزيادة 20%");
    }

    return errors;
  };

  const handleSubmit = () => {
    const errors = validateForm();
    
    if (errors.length > 0) {
      setValidationErrors(errors);
      setTimeout(() => window.scrollTo({ top: 0, behavior: "smooth" }), 100);
      return;
    }

    setValidationErrors([]);

    // Prepare payload with all required fields
    const payload = {
      ...formState,
      specialization: selectedAssignment?.specialization,
      specializationLabel: selectedAssignment?.specializationLabel,
      originalValue: discipline?.amount || 0,
      reviewedValue: formState.reviewedWorkValue,
      newPricePerMeter: formState.squareMeterPrice || null,
      newSteelPrice: formState.steelPrice || null,
      newCementPrice: formState.cementPrice || null,
      newExecutionRate: formState.executionPercentage || null,
      mainUnit: formState.unit || "",
      subUnit: formState.unit || "",
      attachments: formState.attachments || [],
      justification: formState.reviewNotes || "",
      subStatus: formState.subStatus || "جاري المراجعة",
    };

    onSubmit(payload);
  };

  if (!reviewAssignments.length) {
    return (
      <div className="space-y-4">
        <p className="rounded-2xl bg-slate-50 p-5 text-center font-bold text-slate-500">لا توجد تخصصات بانتظار هذه الصفحة حالياً.</p>
        {!employeeKey && Boolean(employeeRoutes.length) && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {employeeRoutes.map(([routeKey, meta]) => (
              <NavLink key={routeKey} to={`${basePath}/branch/${routeKey}`} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 font-black text-amber-950 transition hover:bg-amber-100">
                <FaExternalLinkAlt className="ml-2 inline" /> {meta.branchName} / {meta.employeeName}
              </NavLink>
            ))}
          </div>
        )}
      </div>
    );
  }

  const reviewFields = [
    ["squareMeterPrice", "سعر المتر المسطح الجديد"],
    ["steelPrice", "سعر الحديد الجديد"],
    ["cementPrice", "سعر الاسمنت الجديد"],
    ["executionPercentage", "نسبة التنفيذ الجديدة (0-100%)"],
    ["unit", "الوحدة الرئيسية / الفرعية"],
    ["reviewedWorkValue", "قيمة الأعمال بعد المراجعة *"],
    ["reviewNotes", "ملاحظات المراجعة / المبرر"],
  ];

  const originalValue = toNumber(discipline?.amount);
  const reviewedValue = toNumber(formState.reviewedWorkValue);
  const increasePercent = originalValue && reviewedValue 
    ? ((reviewedValue - originalValue) / originalValue) * 100 
    : 0;

  return (
    <div className="space-y-5">
      {/* ========== VALIDATION ERRORS ========== */}
      {validationErrors.length > 0 && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4">
          <p className="mb-2 font-black text-red-900">❌ هناك أخطاء في النموذج:</p>
          <ul className="space-y-1">
            {validationErrors.map((error, idx) => (
              <li key={idx} className="text-sm text-red-800">• {error}</li>
            ))}
          </ul>
        </div>
      )}

      {/* ========== STAGE INFO ========== */}
      <div className="rounded-2xl bg-blue-50 p-4 text-sm leading-7 text-blue-950">
        <p className="font-black">المرحلة 6 — صفحة الموظف المكلف بالمراجعة</p>
        <p>✓ هذه الصفحة تعرض التخصصات المخصصة لك فقط من بين: {reviewAssignments.map(a => a.specializationLabel || a.specialization).join("، ")}</p>
        <p className="mt-2 font-bold">يمكنك تعديل: سعر المتر المسطح الجديد، سعر الحديد الجديد، سعر الاسمنت الجديد، نسبة التنفيذ، الوحدة، وقيمة الأعمال بعد المراجعة</p>
      </div>

      {/* ========== EMPLOYEE ROUTE LINKS ========== */}
      {!employeeKey && Boolean(employeeRoutes.length) && (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {employeeRoutes.map(([routeKey, meta]) => (
            <NavLink key={routeKey} to={`${basePath}/branch/${routeKey}`} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 font-black text-amber-950 transition hover:bg-amber-100">
              <FaExternalLinkAlt className="ml-2 inline" /> صفحة {meta.employeeName} — {meta.branchName}
            </NavLink>
          ))}
        </div>
      )}

      {/* ========== SPECIALIZATION SELECTOR ========== */}
      {reviewAssignments.length > 1 && (
        <label className="block">
          <span className="mb-1 block text-sm font-bold text-slate-700">اختر التخصص المكلف بالمراجعة *</span>
          <select
            value={selectedSpecialization}
            onChange={(event) => onChange("specialization", event.target.value)}
            className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]"
          >
            {reviewAssignments.map((assignment) => (
              <option key={assignment.specialization} value={assignment.specialization}>
                {assignment.specializationLabel || assignment.specialization} — {assignment.branchReviewerName || assignment.assignedToName || "مكلف"}
              </option>
            ))}
          </select>
        </label>
      )}

      {/* ========== SUMMARY CARDS ========== */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 grid gap-3 md:grid-cols-3">
        <div>
          <p className="text-xs font-bold text-slate-500">القيمة الأصلية</p>
          <p className="mt-2 text-lg font-black text-[#1B3A6B]">{discipline?.amount ? `${formatNumber(discipline.amount)} ج.م` : "—"}</p>
        </div>
        <div>
          <p className="text-xs font-bold text-slate-500">القيمة المراجَعة</p>
          <p className="mt-2 text-lg font-black text-green-700">{formState.reviewedWorkValue ? `${formatNumber(formState.reviewedWorkValue)} ج.م` : "قيد الإدخال"}</p>
        </div>
        <div>
          <p className="text-xs font-bold text-slate-500">نسبة التجاوز / الانخفاض</p>
          <p className={`mt-2 text-lg font-black ${increasePercent > 0 ? "text-amber-700" : increasePercent < 0 ? "text-green-700" : "text-slate-700"}`}>
            {originalValue && formState.reviewedWorkValue ? `${increasePercent > 0 ? "+" : ""}${increasePercent.toFixed(1)}%` : "—"}
          </p>
          {increasePercent > 20 && (
            <p className="mt-1 text-xs font-bold text-red-600">⚠️ تجاوز أكثر من 20% - مبرر مطلوب</p>
          )}
        </div>
      </div>

      {/* ========== FORM FIELDS ========== */}
      <div className="grid gap-4 md:grid-cols-2">
        {reviewFields.map(([field, label]) => {
          const isNotes = field === "reviewNotes";
          const isRequired = ["reviewedWorkValue", "unit"].includes(field);
          return isNotes ? (
            <label key={field} className="md:col-span-2 block">
              <span className="mb-1 block text-sm font-bold text-slate-700">
                {label}
                {increasePercent > 20 && " *"}
              </span>
              <textarea
                value={formState[field] || ""}
                onChange={(event) => onChange(field, event.target.value)}
                rows="3"
                placeholder={increasePercent > 20 ? "أدخل المبرر (مطلوب عند التجاوز > 20%)" : "اختياري"}
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]"
              />
            </label>
          ) : (
            <label key={field} className="block">
              <span className="mb-1 block text-sm font-bold text-slate-700">
                {label}
                {isRequired && " *"}
              </span>
              <input
                type={["executionPercentage", "squareMeterPrice", "steelPrice", "cementPrice"].includes(field) ? "number" : "text"}
                value={formState[field] || ""}
                onChange={(event) => onChange(field, event.target.value)}
                placeholder={isRequired ? "مطلوب" : "اختياري"}
                min={["executionPercentage"].includes(field) ? "0" : undefined}
                max={["executionPercentage"].includes(field) ? "100" : undefined}
                step={["executionPercentage", "squareMeterPrice", "steelPrice", "cementPrice"].includes(field) ? "0.01" : undefined}
                className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]"
              />
            </label>
          );
        })}

        {/* ========== FILE UPLOAD ========== */}
        <label className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center md:col-span-2">
          <FaUpload className="mx-auto text-2xl text-[#C8A84B]" />
          <span className="mt-2 block text-sm font-black text-slate-700">رفع المرفقات الجديدة إن وجدت</span>
          <p className="mt-1 text-xs text-slate-600">يمكنك رفع عدة ملفات (PDF, Excel, Images، إلخ)</p>
          <input type="file" multiple className="mt-4 w-full text-xs" onChange={(event) => onChange("attachments", Array.from(event.target.files || []).map((file) => file.name))} />
          {Boolean(formState.attachments?.length) && (
            <div className="mt-3 space-y-2">
              <p className="text-xs font-bold text-slate-700">الملفات المرفوعة:</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {formState.attachments.map((file, idx) => (
                  <span key={idx} className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-600 border border-slate-200">
                    ✓ {file}
                  </span>
                ))}
              </div>
            </div>
          )}
        </label>
      </div>

      {/* ========== SUB STATUS & SUBMIT ========== */}
      <div className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
        <label className="block flex-1 min-w-[200px]">
          <span className="mb-1 block text-sm font-bold text-slate-700">التمام الفرعي *</span>
          <select value={formState.subStatus || "جاري المراجعة"} onChange={(event) => onChange("subStatus", event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-black text-[#1B3A6B]">
            <option value="جاري المراجعة">جاري المراجعة</option>
            <option value="استيفاء">استيفاء</option>
            <option value="تم المراجعة">تم المراجعة</option>
          </select>
        </label>
        <button 
          type="button" 
          disabled={isPending || !selectedAssignment} 
          onClick={handleSubmit}
          className="rounded-xl bg-[#1B3A6B] px-6 py-3 text-sm font-black text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-[#152850] transition whitespace-nowrap"
        >
          <FaPaperPlane className="ml-2 inline" /> {isPending ? "جاري الحفظ..." : "حفظ مراجعة التخصص"}
        </button>
      </div>

      {/* ========== LEGEND ========== */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
        <p className="font-bold">* الحقول المطلوبة</p>
      </div>
    </div>
  );
}


function BranchHeadApprovalFields({ boq, formState, onChange, onApprove, onRestudy, isPending, branchKey }) {
  const [showRestudyPanel, setShowRestudyPanel] = useState(false);
  const previousReviews = (boq?.workflow?.specializationReviews || []).filter((review) => matchesReviewBranch(review, branchKey, boq));
  const originalValue = previousReviews.length
    ? previousReviews.reduce((sum, review) => sum + toNumber(review.originalValue), 0)
    : getBoqOriginalValue(boq);
  const reviewedValue = previousReviews.reduce((sum, review) => sum + getReviewValue(review), 0) || toNumber(boq?.reviewedValue || boq?.reviewedWorkValue || boq?.businessValueAfterReview);
  const exceedanceRatio = reviewedValue ? originalValue / reviewedValue : 0;
  const newPricePerSquareMeter = getBranchPricePerSquareMeter(previousReviews, boq);

  const approvedSpecializations = [...new Set(previousReviews.map((review) => review.specialization).filter(Boolean))];
  const isBranchApproved = previousReviews.length > 0 && previousReviews.every((review) => review.status === "APPROVED");
  const branchApprovalPayload = {
    ...formState,
    branchKey,
    approvedSpecializations,
    previousReviews,
  };

  const restudyPayload = {
    ...formState,
    branchKey,
    previousReviews,
    reviewAttachmentsOnly: previousReviews.flatMap(getReviewAttachments),
    returnToReviewers: previousReviews.map((review) => ({
      specialization: review.specialization,
      reviewerId: review.reviewerId || review.employeeId || review.createdBy?._id,
      reviewerName: review.reviewerName || review.employeeName || review.createdBy?.fullNameArabic,
    })),
  };

  return (
    <div className="space-y-5">
      {/* Stage Info */}
      <div className="rounded-2xl bg-blue-50 p-4 border border-blue-100 text-sm leading-7 text-blue-950">
        <p className="font-black">المرحلة 7 — رئيس الفرع: اعتماد مراجعة الفرع</p>
        <p className="mt-2">✓ يمكنك اعتماد كل التخصصات الفرعية أو ترجيع للمراجعين لإعادة الدراسة</p>
        <p className="text-xs mt-2 font-bold text-blue-700">📍 <strong>الإجراءات:</strong> اعتماد الفرع (→ ضابط المقايسات) • إعادة دراسة (→ نفس المراجعين)</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <BoqInfoValue label="قيمة الأعمال بعد المراجعة" value={`${formatNumber(reviewedValue)} ج.م`} hint="مجمعة من مراجعة الموظف في المرحلة 6 لهذا الفرع." />
        <BoqInfoValue label="نسبة التجاوز = القيمة القديمة / القيمة الجديدة" value={reviewedValue ? formatNumber(exceedanceRatio, { minimumFractionDigits: 4, maximumFractionDigits: 4 }) : "—"} hint={`القيمة القديمة: ${formatNumber(originalValue)} ج.م`} />
        <BoqInfoValue label="سعر المتر المسطح الجديد" value={newPricePerSquareMeter ? `${formatNumber(newPricePerSquareMeter)} ج.م/م²` : "—"} hint="إذا عدل الموظف سعر المتر المسطح تُعرض قيمته، وإلا تُعرض القيمة القديمة." />
      </div>

      <div className="flex flex-wrap gap-3">
        {isBranchApproved ? (
          <span className="rounded-xl bg-green-100 px-5 py-3 text-sm font-black text-green-800">
            ✓ تم اعتماد هذا الفرع / التخصص
          </span>
        ) : (
          <button type="button" disabled={isPending || !approvedSpecializations.length} onClick={() => onApprove(branchApprovalPayload)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50">
            <FaPaperPlane className="ml-2 inline" /> اعتماد الفرع / إرسال لقسم المقايسات
          </button>
        )}
        <button type="button" disabled={isPending || isBranchApproved} onClick={() => setShowRestudyPanel(true)} className="rounded-xl bg-amber-600 px-5 py-3 text-sm font-black text-white disabled:opacity-50">
          إعادة دراسة
        </button>
      </div>

      {showRestudyPanel && (
        <div className="fixed inset-0 z-50 bg-slate-950/40 p-4" role="dialog" aria-modal="true">
          <aside className="mr-auto h-full w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-xl font-black text-[#1B3A6B]">إعادة دراسة</h3>
                <p className="text-sm text-slate-500">تعرض اللوحة بيانات ومرفقات مراجعة المرحلة 6 فقط لهذا الفرع.</p>
              </div>
              <button type="button" onClick={() => setShowRestudyPanel(false)} className="rounded-full bg-slate-100 px-4 py-2 text-sm font-black text-slate-700">إغلاق</button>
            </div>

            <div className="space-y-3">
              {!previousReviews.length && <p className="rounded-2xl bg-slate-50 p-4 text-center font-bold text-slate-500">لا توجد مراجعات مرحلة 6 مسجلة لهذا الفرع.</p>}
              {previousReviews.map((review, index) => (
                <section key={`${review.specialization || index}-${review.createdAt || index}`} className="rounded-2xl border border-slate-200 p-4">
                  <div className="grid gap-3 md:grid-cols-2">
                    <BoqInfoValue label="التخصص" value={review.specializationLabel || review.specialization || "—"} />
                    <BoqInfoValue label="قيمة المراجعة" value={`${formatNumber(getReviewValue(review))} ج.م`} />
                    <BoqInfoValue label="المراجع" value={review.reviewerName || review.employeeName || review.createdBy?.fullNameArabic || "—"} />
                    <BoqInfoValue label="الحالة" value={review.subStatus || review.status || "—"} />
                  </div>
                  <div className="mt-3 rounded-xl bg-slate-50 p-3">
                    <p className="mb-2 text-sm font-black text-slate-700">مرفقات مراجعة المرحلة 6 فقط</p>
                    {getReviewAttachments(review).length ? (
                      <ul className="list-disc space-y-1 pr-5 text-sm text-slate-600">
                        {getReviewAttachments(review).map((attachment, attachmentIndex) => <li key={`${getAttachmentLabel(attachment)}-${attachmentIndex}`}>{getAttachmentLabel(attachment)}</li>)}
                      </ul>
                    ) : <p className="text-sm text-slate-500">لا توجد مرفقات مراجعة.</p>}
                  </div>
                </section>
              ))}

              <label className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center block">
                <FaUpload className="mx-auto text-2xl text-[#C8A84B]" />
                <span className="mt-2 block text-sm font-black text-slate-700">مرفقات إعادة الدراسة الجديدة</span>
                <input type="file" multiple className="mt-4 w-full text-xs" onChange={(event) => onChange("restudyAttachments", Array.from(event.target.files || []).map((file) => file.name))} />
                {Boolean(formState.restudyAttachments?.length) && <p className="mt-2 text-xs font-bold text-slate-600">{formState.restudyAttachments.join("، ")}</p>}
              </label>

              <label className="block">
                <span className="mb-1 block text-sm font-bold text-slate-700">ملاحظات إعادة الدراسة</span>
                <textarea value={formState.justification || ""} onChange={(event) => onChange("justification", event.target.value)} rows="4" className="w-full rounded-xl border border-slate-200 p-3 outline-none focus:border-[#1B3A6B]" />
              </label>

              <button type="button" disabled={isPending} onClick={() => onRestudy(restudyPayload)} className="w-full rounded-xl bg-amber-600 px-5 py-3 text-sm font-black text-white disabled:opacity-50">
                إرسال إعادة الدراسة للمراجع
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}


function getSpecializationLabel(key) {
  return distributionDisciplineOptions[key]?.specialization || key || "—";
}

function getConsultantValue(boq) {
  return toNumber(boq?.consultantValue || boq?.workflow?.consultantReview?.value || boq?.workflow?.consultantValue);
}

// --- Stage 8: CollectionSummaryFields with selective restudy routing ---
function CollectionSummaryFields({ boq, formState, onChange }) {
  const reviews = boq?.workflow?.specializationReviews || [];
  const originalTotal = reviews.reduce((sum, review) => sum + toNumber(review.originalValue), 0) || getBoqOriginalValue(boq);
  const reviewedTotal = reviews.reduce((sum, review) => sum + getReviewValue(review), 0) || toNumber(boq?.managementValue);
  const overrunPercent = originalTotal ? ((reviewedTotal / originalTotal) * 100).toFixed(1) : "0.0";
  const assignments = boq?.workflow?.assignments || [];
  const completedSpecs = new Set(reviews.filter((review) => ["COMPLETED", "APPROVED", "تم المراجعة"].includes(review.status) || review.subStatus === "تم المراجعة").map((review) => review.specialization));
  const pendingAssignments = assignments.filter((assignment) => assignment.specialization && !completedSpecs.has(assignment.specialization));

  // Determine restudy route for each specialization
  const getRestudyRoute = (specialization) => {
    const assignment = assignments.find((a) => a.specialization === specialization);
    if (assignment?.specialization === "GENERAL") return "المراجع مباشرةً (REVIEWER_REVIEW)";
    return "رئيس الفرع (BRANCH_HEAD_APPROVAL)";
  };

  return (
    <div className="space-y-5">
      {/* Stage Info */}
      <div className="rounded-2xl bg-blue-50 p-4 border border-blue-100 text-sm leading-7 text-blue-950">
        <p className="font-black">المرحلة 8 — ضابط المقايسات: تجميع ومراجعة نهائية</p>
        <p className="mt-2">✓ يمكنك اختيار التخصصات المطلوب إعادة دراستها</p>
        <p className="text-xs mt-2 font-bold text-blue-700">📍 <strong>تحويل إعادة الدراسة:</strong> التخصصات الاعتيادية ترجع للمراجع مباشرة • التخصصات الفرعية ترجع لرئيس الفرع</p>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-3">
        <BoqInfoValue label="إجمالي قيمة المقايسة" value={`${formatNumber(originalTotal)} ج.م`} />
        <BoqInfoValue label="إجمالي مراجعة الإدارة" value={`${formatNumber(reviewedTotal)} ج.م`} hint="مجموع قيم كل تخصص بعد المراجعة." />
        <BoqInfoValue label="نسبة التجاوز الكلية" value={`${overrunPercent}%`} hint="قيمة المراجعة / القيمة الأصلية × 100" />
      </div>

      {/* Specializations Table with Selective Restudy */}
      <div className="overflow-hidden rounded-3xl border border-slate-200">
        <div className="bg-[#1B3A6B] px-5 py-3 text-white"><h3 className="font-black">تجميع مراجعات كل الأقسام — اختر المطلوب إعادة دراستها</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-slate-100 text-slate-700"><tr>{["التخصص", "القيمة الأصلية", "قيمة مراجعة الإدارة", "الحالة", "إعادة دراسة؟", "ستظهر عند"].map((head) => <th key={head} className="p-3 text-right font-black">{head}</th>)}</tr></thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {!reviews.length && <tr><td colSpan="6" className="p-6 text-center font-bold text-slate-500">لم تكتمل مراجعات التخصصات بعد.</td></tr>}
              {reviews.map((review, index) => (
                <tr key={`${review.specialization}-${index}`}>
                  <td className="p-3 font-black text-[#1B3A6B]">{review.specializationLabel || getSpecializationLabel(review.specialization)}</td>
                  <td className="p-3">{formatNumber(review.originalValue)}</td>
                  <td className="p-3">{formatNumber(getReviewValue(review))}</td>
                  <td className="p-3">{review.subStatus || review.status || "—"}</td>
                  <td className="p-3 text-center"><input type="checkbox" checked={(formState.restudySpecializations || []).includes(review.specialization)} onChange={(event) => onChange("restudySpecializations", event.target.checked ? [...(formState.restudySpecializations || []), review.specialization] : (formState.restudySpecializations || []).filter((item) => item !== review.specialization))} /></td>
                  <td className="p-3 text-xs font-bold text-amber-700">{getRestudyRoute(review.specialization)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {Boolean(pendingAssignments.length) && <p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-bold text-amber-900">⚠️ لا يمكن الإرسال قبل اكتمال: {pendingAssignments.map((item) => item.specializationLabel || getSpecializationLabel(item.specialization)).join("، ")}</p>}
      <StageField field="reviewer" value={formState.reviewer} onChange={onChange} />
    </div>
  );
}

function ConsultantReviewFields({ boq, formState, onChange }) {
  const consultantValue = toNumber(formState.consultantValue || getConsultantValue(boq));
  const originalValue = getBoqOriginalValue(boq);
  const consultantOverrun = originalValue ? ((consultantValue / originalValue) * 100).toFixed(1) : "0.0";
  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <BoqInfoValue label="قيمة المقايسة الأصلية" value={`${formatNumber(originalValue)} ج.م`} />
        <BoqInfoValue label="قيمة مراجعة الاستشاري" value={consultantValue ? `${formatNumber(consultantValue)} ج.م` : "—"} />
        <BoqInfoValue label="نسبة التجاوز (تلقائي)" value={`${consultantOverrun}%`} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <label className="block"><span className="mb-1 block text-sm font-bold text-slate-700">التمام الفرعي</span><select value={formState.subStatus || "جاري الإرسال لاستشاري الهيئة الهندسية"} onChange={(event) => onChange("subStatus", event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-black text-[#1B3A6B]"><option>جاري الإرسال لاستشاري الهيئة الهندسية</option><option>جاري المراجعة باستشاري الهيئة الهندسية</option><option>تم المراجعة بالمكتب الاستشاري</option></select></label>
        <StageField field="consultantValue" value={formState.consultantValue} onChange={onChange} />
        <StageField field="newSteelPrice" value={formState.newSteelPrice} onChange={onChange} />
        <StageField field="newCementPrice" value={formState.newCementPrice} onChange={onChange} />
        <StageField field="consultantScan" value={formState.consultantScan} onChange={onChange} />
      </div>
      {formState.subStatus === "تم المراجعة بالمكتب الاستشاري" && (
        <div className="rounded-2xl bg-green-50 border border-green-200 p-4 text-sm font-bold text-green-900">
          <FaChartLine className="ml-2 inline" /> تم المراجعة بالمكتب الاستشاري — يُرجى إدخال قيمة مراجعة الاستشاري والأسعار الجديدة ورفع scan المراجعة.
        </div>
      )}
    </div>
  );
}

function BattalionApprovalFields({ boq, formState, onChange }) {
  const originalValue = getBoqOriginalValue(boq);
  const managementValue = toNumber(boq?.managementValue) || (boq?.workflow?.specializationReviews || []).reduce((sum, review) => sum + getReviewValue(review), 0);
  const consultantValue = toNumber(formState.consultantValue || getConsultantValue(boq));
  const reviews = boq?.workflow?.specializationReviews || [];
  const disciplines = boq?.managementDisciplines || boq?.disciplines || [];
  
  const [isRestudyMode, setIsRestudyMode] = useState(false);

  // Per-discipline consultant values mapping
  const disciplineValues = {};
  reviews.forEach((review) => {
    const specKey = review.specialization;
    const specLabel = review.specializationLabel || getSpecializationLabel(specKey);
    const discipline = disciplines.find((d) => d.type === specKey);
    disciplineValues[specKey] = {
      label: specLabel,
      originalValue: toNumber(review.originalValue || discipline?.amount),
      reviewedValue: getReviewValue(review),
      consultantValue: toNumber(formState.perDisciplineValues?.[specKey] || review.consultantValue || 0),
    };
  });

  const updateDisciplineValue = (specKey, newValue) => {
    const current = formState.perDisciplineValues || {};
    onChange("perDisciplineValues", { ...current, [specKey]: newValue });
  };

  return (
    <div className="space-y-5">
      <div className="grid gap-4 md:grid-cols-3">
        <BoqInfoValue label="قيمة الكتيبة" value={`${formatNumber(originalValue)} ج.م`} />
        <BoqInfoValue label="قيمة الإدارة" value={`${formatNumber(managementValue)} ج.م`} />
        <BoqInfoValue label="قيمة الاستشاري" value={`${formatNumber(consultantValue)} ج.م`} />
      </div>

      {/* Per-discipline consultant values table */}
      {Object.keys(disciplineValues).length > 0 && (
        <div className="overflow-hidden rounded-3xl border border-slate-200">
          <div className="bg-[#1B3A6B] px-5 py-3 text-white"><h3 className="font-black">قيمة مراجعة الاستشاري لكل تخصص</h3></div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-sm">
              <thead className="bg-slate-100 text-slate-700">
                <tr>
                  <th className="p-3 text-right font-black">التخصص</th>
                  <th className="p-3 text-right font-black">القيمة الأصلية</th>
                  <th className="p-3 text-right font-black">قيمة مراجعة الإدارة</th>
                  <th className="p-3 text-right font-black">قيمة مراجعة الاستشاري</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {Object.entries(disciplineValues).map(([specKey, data]) => (
                  <tr key={specKey}>
                    <td className="p-3 font-black text-[#1B3A6B]">{data.label}</td>
                    <td className="p-3">{formatNumber(data.originalValue)}</td>
                    <td className="p-3">{formatNumber(data.reviewedValue)}</td>
                    <td className="p-3">
                      {isRestudyMode ? (
                        <input
                          type="number"
                          value={data.consultantValue || ""}
                          onChange={(e) => updateDisciplineValue(specKey, e.target.value)}
                          className="w-full rounded-xl border border-slate-200 p-2 outline-none focus:border-[#1B3A6B]"
                        />
                      ) : (
                        <span className="font-bold">{formatNumber(data.consultantValue)}</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {isRestudyMode && (
            <p className="bg-amber-50 px-5 py-3 text-sm font-bold text-amber-900">
              <FaBalanceScale className="ml-2 inline" /> الكتيبة تُعيد إدخال القيم الجديدة لكل تخصص — سعر المتر المسطح الجديد والحديد والاسمنت قابل للتعديل في نموذج تعديل المقايسة الكامل بالأسفل.
            </p>
          )}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <StageField field="approvalLetter" value={formState.approvalLetter} onChange={onChange} />
        <StageField field="restudyValues" value={formState.restudyValues} onChange={onChange} />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setIsRestudyMode(!isRestudyMode)}
          className={`rounded-xl px-5 py-3 text-sm font-black text-white ${isRestudyMode ? 'bg-amber-600' : 'bg-slate-600'}`}
        >
          {isRestudyMode ? "وضع إعادة الدراسة (القيم قابلة للتعديل)" : "تفعيل إعادة الدراسة"}
        </button>
      </div>

      <p className="rounded-2xl bg-blue-50 p-4 text-sm font-bold text-blue-950">
        {isRestudyMode
          ? "في حالة إعادة الدراسة: تظهر عند رئيس قسم المقايسات للموافقة وإعادة التوزيع، وتعيد الكتيبة إدخال القيم الجديدة لكل تخصص."
          : "في حالة الموافقة: جواب لا مانع من اعتماد الأسعار (scan) ← إرسال لقسم التسجيل."}
      </p>
    </div>
  );
}

function CardAndBookletsFields({ stageKey, formState, onChange, boq }) {
  if (stageKey === "REGISTRATION_CARD") {
    return <div className="grid gap-4 md:grid-cols-2"><StageField field="cardPdf" value={formState.cardPdf} onChange={onChange} /><StageField field="signedCard" value={formState.signedCard} onChange={onChange} /></div>;
  }
  if (stageKey === "BOQ_OFFICER_BOOKLETS") {
    return (
      <div className="space-y-5">
        {/* Display consultant review and card data */}
        <div className="rounded-2xl bg-blue-50 p-4 border border-blue-100">
          <h3 className="font-black text-[#1B3A6B] mb-3">عرض مراجعة الاستشاري والكارت</h3>
          <div className="grid gap-4 md:grid-cols-3">
            <BoqInfoValue label="قيمة مراجعة الاستشاري" value={boq?.consultantValue ? `${formatNumber(boq.consultantValue)} ج.م` : "—"} />
            <BoqInfoValue label="مرفق مراجعة الاستشاري" value={safeRenderValue(boq?.attachments?.consultantReviewScan || boq?.attachments?.consultantValueFile) || "غير مرفوع"} />
            <BoqInfoValue label="الكارت" value={safeRenderValue(boq?.attachments?.cardGeneratedFile || boq?.attachments?.cardScan) || "غير مرفوع"} />
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <StageField field="bookletsOfficer" value={formState.bookletsOfficer} onChange={onChange} />
          <StageField field="notes" value={formState.notes} onChange={onChange} />
        </div>
      </div>
    );
  }
  return <div className="space-y-4"><StageField field="bookletsUpload" value={formState.bookletsUpload} onChange={onChange} /><p className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm font-black text-amber-900">لا يمكن تحريكها قبل رفع الكراسات.</p></div>;
}

function SupplyBudgetContractsFields({ stageKey, boq, formState, onChange }) {
  const estimatedCost = toNumber(formState.estimatedCost || boq?.estimatedCost || getBoqOriginalValue(boq));
  const totalContracts = toNumber(formState.totalContracts || boq?.totalContracts);
  const deductedMaterials = toNumber(formState.deductedMaterials || boq?.deductedMaterials);
  const available = estimatedCost - totalContracts + deductedMaterials;

  if (stageKey === "BOQ_HEAD_SUPPLY") {
    return (
      <div className="grid gap-4 md:grid-cols-4">
        <BoqInfoValue label="نسبة التجاوز" value={`${formatNumber(toNumber(boq?.workflow?.overrunPercent), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`} />
        <StageField field="availableForCommitment" value={formState.availableForCommitment} onChange={onChange} />
        <BoqInfoValue label="إجمالي المقايسات جاري الارتباط" value={boq?.boqNumber || "—"} hint="التموين — إجمالي المقايسات قيد الإجراء" />
        <BoqInfoValue label="تاريخ الاستلام بالقسم" value={boq?.workflow?.stageArrivedAt ? new Date(boq.workflow.stageArrivedAt).toLocaleDateString("ar-EG") : "—"} />
      </div>
    );
  }

  if (stageKey === "BUDGET_ALLOCATION") {
    return <div className="space-y-4"><div className="grid gap-4 md:grid-cols-3"><StageField field="estimatedCost" value={formState.estimatedCost} onChange={onChange} /><StageField field="totalContracts" value={formState.totalContracts} onChange={onChange} /><StageField field="deductedMaterials" value={formState.deductedMaterials} onChange={onChange} /></div><BoqInfoValue label="المتاح للتعاقد = التكلفة التقديرية - إجمالي التعاقدات + الخصومات" value={`${formatNumber(available)} ج.م`} hint="يُرسل ضمن بيانات الربط على المشروع." /></div>;
  }

  if (["SUPPLY_APPROVAL", "PUBLISHING_REVIEW"].includes(stageKey)) {
    return <div className="grid gap-4 md:grid-cols-2"><label className="block"><span className="mb-1 block text-sm font-bold text-slate-700">التمام الفرعي</span><select value={formState.subStatus || "مراجعة"} onChange={(event) => onChange("subStatus", event.target.value)} className="w-full rounded-xl border border-slate-200 p-3 font-black text-[#1B3A6B]"><option>مراجعة</option><option>استيفاء</option></select></label><StageField field="returnNote" value={formState.returnNote} onChange={onChange} /></div>;
  }

  if (["PUBLISHING_HEAD", "BUDGET_HEAD", "CONTRACTS_HEAD"].includes(stageKey)) {
    const field = stageKey === "PUBLISHING_HEAD" ? "publishingOfficer" : stageKey === "BUDGET_HEAD" ? "budgetOfficer" : "contractsOfficer";
    return <StageField field={field} value={formState[field]} onChange={onChange} />;
  }

  if (stageKey === "CONTRACTS_PUBLISHING") {
    return <div className="grid gap-4 md:grid-cols-2"><StageField field="projectData" value={formState.projectData} onChange={onChange} /><StageField field="companyNomination" value={formState.companyNomination} onChange={onChange} /><StageField field="workItems" value={formState.workItems} onChange={onChange} /></div>;
  }

  if (stageKey === "CONTRACTS_REVIEW") {
    return <div className="grid gap-4 md:grid-cols-2"><StageField field="technicalFinancialOffer" value={formState.technicalFinancialOffer} onChange={onChange} /><StageField field="signatures" value={formState.signatures} onChange={onChange} /><StageField field="redistribute" value={formState.redistribute} onChange={onChange} /></div>;
  }

  if (stageKey === "CONTRACTS_REDISTRIBUTION") {
    return <div className="grid gap-4 md:grid-cols-2"><StageField field="contractsOfficer" value={formState.contractsOfficer} onChange={onChange} /><StageField field="finalInsurance" value={formState.finalInsurance} onChange={onChange} /><StageField field="signedBoq" value={formState.signedBoq} onChange={onChange} /></div>;
  }

  return null;
}

function StageActionsCard({ stageKey, boqId, branchKey, employeeKey }) {
  const queryClient = useQueryClient();
  const actions = Object.entries(workflowTransitions[stageKey] || {});
  const config = getStageWorkConfig(stageKey);
  const stageFields = stageKey === "BRIGADE_REVIEW" ? ["receiptDate", "scannedDocument", "notes"] : (config.primaryFields || []);
  const isDistributionStage = stageKey === "BOQ_DEPT_DISTRIBUTION";
  const isBranchHeadAssignmentStage = stageKey === "BRANCH_HEAD_ASSIGNMENT";
  const isReviewerReviewStage = stageKey === "REVIEWER_REVIEW";
  const isBranchHeadApprovalStage = stageKey === "BRANCH_HEAD_APPROVAL";
  const isCollectionStage = stageKey === "BOQ_OFFICER_COLLECTION";
  const isConsultantStage = stageKey === "REGISTRATION_CONSULTANT";
  const isBattalionApprovalStage = stageKey === "BATTALION_APPROVAL";
  const isCardOrBookletsStage = ["REGISTRATION_CARD", "BOQ_OFFICER_BOOKLETS", "BOOKLETS_PREPARATION"].includes(stageKey);
  const isSupplyBudgetContractsStage = ["BOQ_HEAD_SUPPLY", "SUPPLY_APPROVAL", "PUBLISHING_HEAD", "PUBLISHING_REVIEW", "BUDGET_HEAD", "BUDGET_ALLOCATION", "CONTRACTS_HEAD", "CONTRACTS_PUBLISHING", "CONTRACTS_REVIEW", "CONTRACTS_REDISTRIBUTION"].includes(stageKey);
  const needsBoqWorkflowData = Boolean(boqId) && (isDistributionStage || isBranchHeadAssignmentStage || isReviewerReviewStage || isBranchHeadApprovalStage || isCollectionStage || isConsultantStage || isBattalionApprovalStage || isCardOrBookletsStage || isSupplyBudgetContractsStage);
  const [formState, setFormState] = useState({});
  const basePath = `/boq-workflow/steps/${stageKey}/${boqId}`;

  const { data: boqResponse } = useQuery({
    queryKey: ["billOfQuantitie", boqId],
    queryFn: () => getBillOfQuantitie(boqId),
    enabled: needsBoqWorkflowData,
    select: (res) => res.data,
  });

  const distributionRows = getDistributionRows(boqResponse);

  useEffect(() => {
    if (!isDistributionStage || !boqResponse) return;
    setFormState((current) => hydrateDistributionFormState(boqResponse, distributionRows, current));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boqResponse, isDistributionStage]);


  useEffect(() => {
    if (!isBranchHeadAssignmentStage) return;
    const branchAssignments = getAssignmentsForStage(boqResponse, "BRANCH_HEAD_ASSIGNMENT").filter((assignment) => matchesBranchRoute(assignment, branchKey));
    setFormState((current) => ({
      ...current,
      assignments: branchAssignments.map((assignment) => ({
        ...assignment,
        branchReviewerName: current.assignments?.find((item) => item.specialization === assignment.specialization)?.branchReviewerName || assignment.branchReviewerName || "",
      })),
    }));
  }, [boqResponse, branchKey, isBranchHeadAssignmentStage]);

  const transitionMutation = useMutation({
    mutationFn: ({ id, payload }) => transitionBoqWorkflow(id, payload),
    onSuccess: () => {
      toast.success("تم تنفيذ إجراء المرحلة بنجاح");
      queryClient.invalidateQueries({ queryKey: ["boq-workflow-step", stageKey] });
      queryClient.invalidateQueries({ queryKey: ["boq-workflow-live-list"] });
      queryClient.invalidateQueries({ queryKey: ["billOfQuantitie", boqId] });
      if (!isDistributionStage) setFormState({});
    },
    onError: (error) => toast.error(translateError(error) || "تعذر تنفيذ إجراء المرحلة"),
  });

  const updateField = (field, value) => setFormState((current) => ({ ...current, [field]: value }));
  const reviewMutation = useMutation({
    mutationFn: ({ id, payload }) => submitBoqSpecializationReview(id, payload),
    onSuccess: () => {
      toast.success("تم حفظ مراجعة التخصص بنجاح");
      queryClient.invalidateQueries({ queryKey: ["boq-workflow-step", stageKey] });
      queryClient.invalidateQueries({ queryKey: ["boq-workflow-live-list"] });
      queryClient.invalidateQueries({ queryKey: ["billOfQuantitie", boqId] });
      setFormState({});
    },
    onError: (error) => toast.error(translateError(error) || "تعذر حفظ مراجعة التخصص"),
  });

  const handleReviewSubmit = (payload) => {
    if (!boqId) {
      toast.error("تعذر تحديد المقايسة");
      return;
    }
    reviewMutation.mutate({ id: boqId, payload });
  };


  const handleAction = (action) => {
    if (!boqId) {
      toast.error("تعذر تحديد المقايسة");
      return;
    }

    const payload = {
      action,
      data: formState,
      note: formState.notes || formState.justification || "",
      subStatus: formState.subStatus || "",
    };

    if (isDistributionStage && action === "DISTRIBUTE") {
      const validationError = validateDistributionForm(formState, distributionRows);
      if (validationError) {
        toast.error(validationError);
        return;
      }
      Object.assign(payload, buildDistributionPayload(formState));
    }

    if (isBranchHeadAssignmentStage && action === "ASSIGN") {
      payload.assignments = formState.assignments || [];
    }

    if (isCollectionStage) {
      if (action === "RESTUDY") {
        payload.restudySpecializations = formState.restudySpecializations || [];
        // Determine restudy target per specialization (backend handles dynamic routing)
        payload.restudyTarget = "DYNAMIC";
        payload.subStatus = "إعادة دراسة انتقائية";
      }
    }

    if (isConsultantStage) {
      const originalValue = getBoqOriginalValue(boqResponse);
      payload.consultantValue = formState.consultantValue;
      payload.newSteelPrice = formState.newSteelPrice;
      payload.newCementPrice = formState.newCementPrice;
      payload.consultantOverrunPercent = originalValue ? ((toNumber(formState.consultantValue) / originalValue) * 100).toFixed(1) : "0.0";
    }

    if (isBattalionApprovalStage) {
      payload.perDisciplineValues = formState.perDisciplineValues || {};
    }

    if (stageKey === "BUDGET_ALLOCATION") {
      payload.availableForContracting = toNumber(formState.estimatedCost || boqResponse?.estimatedCost || getBoqOriginalValue(boqResponse)) - toNumber(formState.totalContracts || boqResponse?.totalContracts) + toNumber(formState.deductedMaterials || boqResponse?.deductedMaterials);
      payload.subStatus = payload.subStatus || "ربط على المشروع";
    }

    if (stageKey === "BOOKLETS_PREPARATION" && action === "COMPLETE" && !formState.bookletsUpload) {
      toast.error("لا يمكن الإرسال قبل رفع الكراسات");
      return;
    }

    transitionMutation.mutate({ id: boqId, payload });
  };

  const handleBranchHeadApprove = (approvalData = {}) => {
    if (!boqId) {
      toast.error("تعذر تحديد المقايسة");
      return;
    }
    transitionMutation.mutate({
      id: boqId,
      payload: {
        action: "APPROVE",
        ...approvalData,
        data: approvalData,
        note: approvalData.notes || "",
        subStatus: approvalData.approvedSpecializations?.length
          ? `تم اعتماد ${approvalData.approvedSpecializations.length} تخصص/فرع`
          : "",
      },
    });
  };
  const handleBranchHeadRestudy = (restudyData) => {
    setFormState((current) => ({ ...current, ...restudyData }));
    if (!boqId) {
      toast.error("تعذر تحديد المقايسة");
      return;
    }
    transitionMutation.mutate({
      id: boqId,
      payload: {
        action: "RESTUDY",
        data: restudyData,
        note: restudyData.justification || restudyData.notes || "",
        subStatus: "إعادة دراسة",
      },
    });
  };

  return (
    <section className="rounded-2xl border border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)]">
      <div className="border-b border-slate-100 px-5 py-5 sm:px-7">
        <h2 className="text-lg font-black text-slate-950">إجراءات المرحلة</h2>
        <p className="mt-1 text-sm text-slate-500">
          {isDistributionStage
            ? "تسجيل بيانات توزيع رئيس قسم المقايسات قبل الإرسال المتوازي للفروع."
            : "بيانات المقايسة نفسها قابلة للتعديل في النموذج الكامل بالأسفل بنفس شاشة /bill-of-quantitie/update/:id."}
        </p>
      </div>

      {isDistributionStage ? (
        <div className="mb-5">
          <BoqDistributionStageFields boq={boqResponse} rows={distributionRows} formState={formState} onChange={updateField} />
        </div>
      ) : isBranchHeadAssignmentStage ? (
        <div className="mb-5">
          <BranchHeadAssignmentFields boq={boqResponse} formState={formState} onChange={updateField} onSubmit={({ assignments }) => handleAction("ASSIGN")} isPending={transitionMutation.isPending} branchKey={branchKey} basePath={basePath} />
        </div>
      ) : isReviewerReviewStage ? (
        <div className="mb-5">
          <ReviewerReviewFields boq={boqResponse} formState={formState} onChange={updateField} onSubmit={handleReviewSubmit} isPending={reviewMutation.isPending} branchKey={branchKey} employeeKey={employeeKey} basePath={basePath} />
        </div>
      ) : isBranchHeadApprovalStage ? (
        <div className="mb-5">
          <BranchHeadApprovalFields boq={boqResponse} formState={formState} onChange={updateField} onApprove={handleBranchHeadApprove} onRestudy={handleBranchHeadRestudy} isPending={transitionMutation.isPending} branchKey={branchKey} />
        </div>
      ) : isCollectionStage ? (
        <div className="mb-5">
          <CollectionSummaryFields boq={boqResponse} formState={formState} onChange={updateField} />
        </div>
      ) : isConsultantStage ? (
        <div className="mb-5">
          <ConsultantReviewFields boq={boqResponse} formState={formState} onChange={updateField} />
        </div>
      ) : isBattalionApprovalStage ? (
        <div className="mb-5">
          <BattalionApprovalFields boq={boqResponse} formState={formState} onChange={updateField} />
        </div>
      ) : isCardOrBookletsStage ? (
        <div className="mb-5">
          <CardAndBookletsFields stageKey={stageKey} formState={formState} onChange={updateField} boq={boqResponse} />
        </div>
      ) : isSupplyBudgetContractsStage ? (
        <div className="mb-5">
          <SupplyBudgetContractsFields stageKey={stageKey} boq={boqResponse} formState={formState} onChange={updateField} />
        </div>
      ) : stageFields.length > 0 ? (
        <div className="mb-5 grid gap-4 md:grid-cols-2">
          {stageFields.map((field) => <StageField key={field} field={field} value={formState[field]} onChange={updateField} />)}
        </div>
      ) : (
        <div className="mb-5 rounded-2xl bg-slate-50 p-4 text-sm leading-7 text-slate-600">
          استخدم نموذج تعديل المقايسة الكامل بالأسفل لتسجيل بيانات المشروع والشركة وكود الموافقة الأمنية والتخصصات والقيم والأسعار والمسطح والمدة والمرفقات.
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        {!isReviewerReviewStage && !isBranchHeadApprovalStage && (!isBranchHeadAssignmentStage || branchKey) && actions.map(([action, nextStage]) => (
          <button key={action} disabled={transitionMutation.isPending} onClick={() => handleAction(action)} className="rounded-xl bg-[#1B3A6B] px-5 py-3 text-sm font-black text-white disabled:opacity-50">
            <FaPaperPlane className="ml-2 inline" /> {actionLabels[stageKey]?.[action] || `${action} إلى ${boqWorkflowStages.find((item) => item.key === nextStage)?.owner || nextStage}`}
          </button>
        ))}
        {!isReviewerReviewStage && !isBranchHeadApprovalStage && (!isBranchHeadAssignmentStage || branchKey) && actions.length === 0 && (
          <p className="rounded-2xl bg-slate-50 px-5 py-3 text-sm font-bold text-slate-500">لا توجد إجراءات متاحة لهذه المرحلة حالياً.</p>
        )}
      </div>
    </section>
  );
}

export default function BOQWorkflowStagePage() {
  const { stageKey: stageParam, id, branchKey, employeeKey } = useParams();
  const stageKey = getStageKey(stageParam);
  const stage = boqWorkflowStages.find((item) => item.key === stageKey);
  const config = getStageWorkConfig(stageKey);
  const previousStage = getPreviousWorkflowStage(stageKey);
  const previousStagePath = previousStage && id ? `/boq-workflow/steps/${previousStage.key}/${id}` : previousStage ? `/boq-workflow/steps/${previousStage.key}` : "/boq-workflow";

  const Card = ({ children, className = "" }) => (
    <div className={`rounded-2xl border border-slate-200 bg-white/95 p-0 shadow-[0_18px_60px_rgba(15,23,42,0.08)] ${className}`}>
      {children}
    </div>
  );

  return (
    <div dir="rtl" className="min-h-screen bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.10),transparent_32rem),linear-gradient(180deg,#f8fafc_0%,#eef2f7_100%)] px-3 py-4 text-slate-900 sm:px-5 lg:px-8">
      <div className="mx-auto max-w-10xl space-y-6">
        <Card className="overflow-hidden">
          <div className="border-b border-slate-100 bg-white px-5 py-6 sm:px-7 lg:px-8">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-3">
                <span className="inline-flex w-fit rounded-full border border-primary-100 bg-primary-50 px-3 py-1 text-xs font-bold tracking-wide text-primary-700">
                  صفحة عمل المرحلة
                </span>
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">{stage?.order}. {stage?.owner}</h1>
                  <p className="mt-1 text-sm text-slate-500">{stage?.description}</p>
                </div>
              </div>
              <div className="flex flex-col gap-2">
                <NavLink to={previousStagePath} className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-sm font-black text-white hover:bg-slate-800">
                  <FaArrowRight /> {previousStage ? `السابقة` : "لوحة الإدارة"}
                </NavLink>
                <NavLink to={`/boq-workflow/steps/${stageKey}`} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-black text-slate-700 hover:bg-slate-50">
                  قائمة المرحلة
                </NavLink>
              </div>
            </div>
          </div>
        </Card>

        <RequirementsCard config={config} />
        <StageActionsCard stageKey={stageKey} boqId={id} branchKey={branchKey} employeeKey={employeeKey} />

        {stageKey !== "BOQ_DEPT_DISTRIBUTION" && (
          <Card className="overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-6 sm:px-7 lg:px-8">
              <h2 className="text-xl font-black text-slate-950">تعديل بيانات المقايسة</h2>
              <p className="mt-1 text-sm text-slate-500">هذا هو نفس نموذج صفحة تعديل المقايسة بالكامل، وليس عرض قراءة فقط.</p>
            </div>
            <div className="px-5 py-6 sm:px-7 lg:px-8">
              <BillOfQuantitieForm mode="update" />
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}